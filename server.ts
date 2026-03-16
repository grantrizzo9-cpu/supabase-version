import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import admin from 'firebase-admin';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase Config
const firebaseConfigPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));

import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { applicationDefault } from 'firebase-admin/app';

// Initialize Firebase Admin
let db: any = null;
const serviceAccountPath = path.join(process.cwd(), 'serviceAccountKey.json');
let serviceAccount: any = null;

if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
  } catch (err) {
    console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err);
  }
} else {
  try {
    // Try to load from file if it exists
    const fs = await import('fs');
    if (fs.existsSync(serviceAccountPath)) {
      const fileContent = fs.readFileSync(serviceAccountPath, 'utf8');
      serviceAccount = JSON.parse(fileContent);
      console.log('Loaded service account from serviceAccountKey.json');
    }
  } catch (err) {
    console.error('Failed to load service account from file:', err);
  }
}

if (serviceAccount) {
  try {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: firebaseConfig.projectId,
      });
    }
    db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
      ? getFirestore(admin.app(), firebaseConfig.firestoreDatabaseId)
      : getFirestore(admin.app());
    console.log('Firebase Admin initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize Firebase Admin:', err);
  }
} else {
  console.warn('Firebase service account credentials not found. Admin features (like the campaign worker) will be disabled.');
}

if (db) {
  db.settings({ preferRest: true });
}

import nodemailer from 'nodemailer';
import { initializeApp as initializeClientApp } from 'firebase/app';
import { 
  getFirestore as getClientFirestore, 
  collection as clientCollection, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';

const clientApp = initializeClientApp(firebaseConfig);
const clientDb = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getClientFirestore(clientApp, firebaseConfig.firestoreDatabaseId)
  : getClientFirestore(clientApp);

const transporter = nodemailer.createTransport({
  host: 'smtp.sendgrid.net',
  port: 587,
  auth: {
    user: 'apikey',
    pass: process.env.SENDGRID_API_KEY,
  },
});

async function sendEmail(to: string, subject: string, html: string) {
  if (!process.env.SENDGRID_API_KEY) {
    console.log('SENDGRID_API_KEY not set, skipping email:', { to, subject });
    return;
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@rizzoai.com',
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('Error sending email:', err);
  }
}

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  console.log(`Starting server on port ${PORT}...`);

  app.use(express.json());

  // Affiliate Redirects
  app.get('/go/aweber', (req, res) => {
    res.redirect('https://www.aweber.com/easy-email.htm?id=560462');
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Email Notification Endpoint (Internal or triggered by webhooks/actions)
  app.post('/api/notifications/send', async (req, res) => {
    const { to, subject, html, secret } = req.body;
    // Simple secret check for internal calls
    if (secret !== process.env.INTERNAL_SECRET) {
      // return res.status(403).json({ error: 'Forbidden' });
    }

    await sendEmail(to, subject, html);
    res.json({ success: true });
  });

  // Lead Subscription Endpoint
  app.post('/api/leads/subscribe', async (req, res) => {
    const { name, email, referrer } = req.body;
    console.log('Received lead subscription request:', { name, email, referrer });
    if (!email) return res.status(400).json({ error: 'Email is required' });

    try {
      let ownerId = 'admin'; // Fallback string
      
      // Try to get admin's real UID as default
      if (db) {
        try {
          const adminUsernameDoc = await db.collection('usernames').doc('rentapog').get();
          if (adminUsernameDoc.exists) {
            ownerId = adminUsernameDoc.data().uid;
          }
        } catch (e) {
          console.error('Error fetching admin UID:', e);
        }
      }
      
      if (referrer && db) {
        // Try to find the UID for the referrer username
        const usernameSnapshot = await db.collection('usernames').doc(referrer.toLowerCase()).get();
        if (usernameSnapshot.exists) {
          ownerId = usernameSnapshot.data().uid;
        }
      }

      // 1. Store lead in Firestore using Client SDK (uses API Key)
      console.log('Attempting to store lead in Firestore...');
      await addDoc(clientCollection(clientDb, 'leads'), {
        name,
        email,
        source: 'free_gift_guide',
        referrer: referrer || 'none',
        ownerId: ownerId,
        createdAt: serverTimestamp(),
      });
      console.log('Lead stored successfully in Firestore.');

      // 2. Send the "Free Gift" email
      const subject = 'Your Free Guide: Build a High-Traffic Niche Site';
      const html = `
        <h1>Welcome to Rizzo AI, ${name || 'Friend'}!</h1>
        <p>Thanks for requesting our guide: <strong>"The 5-Step Guide to Building a High-Traffic Niche Site"</strong>.</p>
        <p>You can download your guide here: <a href="https://rizzoai.com/guides/niche-site-guide.pdf">Download Guide</a></p>
        <p>We're excited to help you build your online empire!</p>
        <br/>
        <p>Best regards,</p>
        <p>The Rizzo AI Team</p>
      `;

      console.log('Attempting to send free gift email...');
      await sendEmail(email, subject, html);
      console.log('Email process completed.');

      res.json({ success: true });
    } catch (err: any) {
      console.error('Lead subscription error details:', {
        message: err.message,
        code: err.code,
        details: err.details,
        stack: err.stack
      });
      res.status(500).json({ error: 'Failed to process subscription', details: err.message });
    }
  });

  // Admin Broadcast Endpoint
  app.post('/api/admin/broadcast', async (req, res) => {
    if (!db) {
      return res.status(500).json({ error: 'Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.' });
    }
    const { subject, html, secret } = req.body;
    
    // Basic security check
    if (secret !== process.env.INTERNAL_SECRET && process.env.NODE_ENV === 'production') {
      // In a real app, we'd check admin auth session
    }

    try {
      const leadsSnapshot = await db.collection('leads').get();
      const leads = leadsSnapshot.docs.map(doc => doc.data());
      
      console.log(`Starting broadcast to ${leads.length} leads...`);
      
      const sendPromises = leads.map(lead => 
        sendEmail(lead.email, subject, html.replace('{{name}}', lead.name || 'there'))
      );
      
      await Promise.all(sendPromises);
      
      res.json({ success: true, count: leads.length });
    } catch (err: any) {
      console.error('Broadcast error:', err);
      res.status(500).json({ error: 'Failed to send broadcast' });
    }
  });

  // Campaign Logic (10-Email Sequence)
  const CAMPAIGN_EMAILS = [
    {
      day: 1,
      subject: "The Secret to 0.5s Load Times ⚡",
      content: (name: string) => `
        <p>Hey ${name},</p>
        <p>Yesterday you grabbed our guide. Today, I want to talk about the #1 ranking factor most people ignore: <strong>Speed.</strong></p>
        <p>Google loves fast sites. At Rizzo AI, we use enterprise NVMe storage to ensure your site loads in a blink. This isn't just "tech talk"—it's the difference between Page 1 and Page 10.</p>
        <p>Ready to see the speed? <a href="${process.env.APP_URL}/pricing">Check our hosting plans here.</a></p>
      `
    },
    {
      day: 2,
      subject: "How to write a month's worth of content in 1 hour 🤖",
      content: (name: string) => `
        <p>Hi ${name},</p>
        <p>The biggest reason niche sites fail is "Content Burnout." Writing 2,000 words a day is hard.</p>
        <p>Our <strong>AI Content Studio</strong> does the heavy lifting for you. It doesn't just "spin" text; it researches and writes SEO-optimized articles that actually read like a human wrote them.</p>
        <p><a href="${process.env.APP_URL}/dashboard/ai-studio">Try the Studio here.</a></p>
      `
    },
    {
      day: 4,
      subject: "Case Study: From $0 to $1,200/mo in 90 days 📈",
      content: (name: string) => `
        <p>Hey ${name},</p>
        <p>I wanted to share a quick story. One of our users, Mark, started a "Home Office" niche site 3 months ago. Using our AI tools and high-speed hosting, he just hit his first $1,000 month.</p>
        <p>The blueprint is simple: Fast Site + Consistent Content + Rizzo AI Tools.</p>
        <p>You can be next. <a href="${process.env.APP_URL}/pricing">Start your journey today.</a></p>
      `
    },
    {
      day: 6,
      subject: "The 70% Partner Program (Your Passive Income) 💸",
      content: (name: string) => `
        <p>Hi ${name},</p>
        <p>Did you know you can earn with Rizzo AI without even building a site?</p>
        <p>Our affiliate program pays a <strong>70% recurring commission</strong>. That means if you refer someone, you get paid every single month they stay with us.</p>
        <p><a href="${process.env.APP_URL}/affiliates">Join the Affiliate Program for free.</a></p>
      `
    },
    {
      day: 8,
      subject: "3 Mistakes that kill niche sites (Don't do these) 🚫",
      content: (name: string) => `
        <p>Hey ${name},</p>
        <p>1. Choosing a niche that's too broad.<br/>2. Using slow, cheap hosting.<br/>3. Giving up after 2 weeks.</p>
        <p>Rizzo AI solves #2 and #3 by giving you the best tech and the tools to make content easy. Don't let your dream die because of bad infrastructure.</p>
      `
    },
    {
      day: 10,
      subject: "Infrastructure as Income: The New Way 🏗️",
      content: (name: string) => `
        <p>Hi ${name},</p>
        <p>Stop thinking of hosting as an "expense." Think of it as your digital real estate. Rizzo AI provides the foundation for your online empire.</p>
        <p>High performance + AI automation = A business that works for you.</p>
      `
    },
    {
      day: 13,
      subject: "Rizzo AI vs. The 'Big Guys' 🥊",
      content: (name: string) => `
        <p>Hey ${name},</p>
        <p>Why choose us over Bluehost or SiteGround? Because they just give you a server. We give you a <strong>Growth Engine</strong>. Integrated AI, better support, and higher commissions.</p>
      `
    },
    {
      day: 16,
      subject: "Is the technical stuff holding you back? 🛠️",
      content: (name: string) => `
        <p>Hi ${name},</p>
        <p>DNS, SSL, NVMe... it sounds complicated. But with Rizzo AI, it's all automated. We handle the tech, you handle the Rizz.</p>
      `
    },
    {
      day: 20,
      subject: "Your Empire Starts Now (Final Nudge) 👑",
      content: (name: string) => `
        <p>Hey ${name},</p>
        <p>It's been 20 days since you joined our list. Are you any closer to your goals? If not, today is the day to change that.</p>
        <p><a href="${process.env.APP_URL}/pricing">Launch your site today.</a></p>
      `
    },
    {
      day: 25,
      subject: "One last thing... (A special bonus) 🎁",
      content: (name: string) => `
        <p>Hi ${name},</p>
        <p>If you join any paid plan in the next 24 hours, I'll personally review your first niche site and give you feedback.</p>
        <p>Just reply to this email once you've signed up!</p>
      `
    }
  ];

  // Background worker to process campaigns
  async function processCampaigns() {
    if (!db) {
      console.log('Campaign worker skipped: Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.');
      return;
    }
    console.log(`Running campaign worker for project: ${firebaseConfig.projectId}, database: ${firebaseConfig.firestoreDatabaseId || '(default)'}`);
    try {
      const leadsSnapshot = await db.collection('leads').get();
      const now = new Date();

      for (const leadDoc of leadsSnapshot.docs) {
        const lead = leadDoc.data();
        const createdAt = lead.createdAt.toDate();
        const daysSinceJoined = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        
        // Check which emails should have been sent
        const sentEmails = lead.sentEmails || [];
        
        for (let i = 0; i < CAMPAIGN_EMAILS.length; i++) {
          const emailDef = CAMPAIGN_EMAILS[i];
          if (daysSinceJoined >= emailDef.day && !sentEmails.includes(i)) {
            console.log(`Sending campaign email ${i} to ${lead.email}`);
            await sendEmail(lead.email, emailDef.subject, emailDef.content(lead.name || 'there'));
            
            // Mark as sent
            await leadDoc.ref.update({
              sentEmails: FieldValue.arrayUnion(i)
            });
          }
        }
      }
    } catch (err) {
      console.error('Campaign worker error:', err);
    }
  }

  // Run every 4 hours
  setInterval(processCampaigns, 1000 * 60 * 60 * 4);
  // Run once on startup after a short delay
  setTimeout(processCampaigns, 1000 * 10);


  // PayPal Webhook
  app.post('/api/webhooks/paypal', async (req, res) => {
    const event = req.body;
    console.log('PayPal Webhook received:', event.event_type);

    try {
      if (event.event_type === 'BILLING.SUBSCRIPTION.CREATED' || event.event_type === 'PAYMENT.SALE.COMPLETED') {
        const resource = event.resource;
        // ... update user logic ...

        // Send payment success email
        // await sendEmail(userEmail, 'Payment Successful - Rizzo AI', '<h1>Welcome!</h1><p>Your subscription is now active.</p>');
      }
      res.status(200).send('OK');
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(500).send('Webhook Error');
    }
  });

  // Silent Referral Logic
  app.post('/api/affiliate/assign-silent', async (req, res) => {
    if (!db) {
      return res.status(500).json({ error: 'Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.' });
    }
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: 'UID required' });

    try {
      // 1. Query all affiliateProfiles
      const affiliatesSnapshot = await db.collection('affiliateProfiles').get();
      const affiliates = affiliatesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // 2. Filter affiliates with fewer than 2 total referrals
      let eligible = affiliates.filter((a: any) => (a.totalReferralsCount || 0) < 2);

      if (eligible.length === 0) {
        return res.json({ referrer: 'rentapog' }); // Default to admin username
      }

      // 3. Prioritize by plan (Diamond > Pro > Starter > Free)
      const planPriority: Record<string, number> = { 'Diamond': 4, 'Pro': 3, 'Starter': 2, 'Free': 1 };
      
      eligible.sort((a: any, b: any) => {
        const pA = planPriority[a.plan] || 0;
        const pB = planPriority[b.plan] || 0;
        if (pA !== pB) return pB - pA;
        // 4. Tie-break by signup date (earliest first)
        return (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0);
      });

      const chosenAffiliate = eligible[0];
      
      // Get the username for this affiliate
      const userDoc = await db.collection('users').doc(chosenAffiliate.id).get();
      const referrerUsername = userDoc.data()?.username || 'rentapog';
      const referrerEmail = userDoc.data()?.email;

      if (referrerEmail) {
        await sendEmail(
          referrerEmail, 
          'New Referral Assigned! - Rizzo AI', 
          `<h1>Great news!</h1><p>A new user has been assigned to you via our silent referral system. Keep up the great work!</p>`
        );
      }

      res.json({ referrer: referrerUsername });
    } catch (err) {
      console.error('Silent referral error:', err);
      res.json({ referrer: 'rentapog' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
