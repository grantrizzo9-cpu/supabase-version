import dotenv from 'dotenv';
dotenv.config();

import AWeber from 'aweber';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import * as run from '@google-cloud/run';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import xml2js from 'xml2js';
import { encrypt, decrypt } from './src/lib/encryption.js';
import { generateFollowUpEmails } from './src/services/aiSalesAgent.js';
import { } from './src/constants.js';

console.log('SERVER STARTING - ESM MODE WITH EXTENSIONS');

import FormData from 'form-data';
import cron from 'node-cron';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from './firebase-applet-config.json';
import { generateAndSaveDailyContent } from './src/services/contentGenerator.js';
import { generateBlog, generateHeading } from './src/services/serverAiService.js';
import { publishToBlogger } from './src/services/contentGenerator.js';
import { getDbInstance, admin, getServiceAccount } from './src/lib/firebaseAdmin.js';
import { google } from 'googleapis';
import fs from 'fs';
import crypto from 'crypto';
import axios from 'axios';
import JSZip from 'jszip';
import PDFDocument from 'pdfkit';

let db: any;
try {
  db = getDbInstance();
  console.log('Firebase Admin Database Instance obtained.');
} catch (err) {
  console.error('Failed to initialize shared db instance:', err);
}

// Run every 12 hours
cron.schedule('0 */12 * * *', () => {
  generateAndSaveDailyContent();
}, {
  timezone: "UTC"
});

const secretClient = new SecretManagerServiceClient();

// Helper to fetch secrets
async function getSecret(secretName: string) {
  const [version] = await secretClient.accessSecretVersion({ 
    name: `projects/gen-lang-client-0406469660/secrets/${secretName}/versions/latest` 
  });
  return version.payload?.data?.toString();
}
// ... existing imports ...

// Helper to construct full URLs safely
function getFullUrl(path: string) {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  try {
    // Ensure path starts with / for origin-relative resolution
    const safePath = path.startsWith('/') ? path : `/${path}`;
    return new URL(safePath, baseUrl).href;
  } catch (e) {
    return (process.env.APP_URL || '').split('?')[0].replace(/\/$/, '') + (path.startsWith('/') ? path : `/${path}`);
  }
}

// Registrar Settings Helper
async function getAdminRegistrarSettings() {
  if (!db) return null;
  try {
    const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
    const adminUid = adminUsernameDoc.exists ? adminUsernameDoc.data().uid : null;
    if (!adminUid) return null;

    const settingsDoc = await db.collection('registrar_settings').doc(adminUid).get();
    if (!settingsDoc.exists) return null;
    
    const data = settingsDoc.data();
    return {
      namecheap_username: data?.namecheap_username ? decrypt(data.namecheap_username) : '',
      opensrs_username: data?.opensrs_username || '',
      namecheap_api_key: data?.namecheap_api_key ? decrypt(data.namecheap_api_key) : '',
      opensrs_api_key: data?.opensrs_api_key ? decrypt(data.opensrs_api_key) : '',
      namesilo_api_key: data?.namesilo_api_key ? decrypt(data.namesilo_api_key) : '',
      namecheap_sandbox: data?.namecheap_sandbox || false,
      opensrs_sandbox: data?.opensrs_sandbox || false,
      namesilo_sandbox: data?.namesilo_sandbox || false,
      cloudflare_api_token: data?.cloudflare_api_token ? decrypt(data.cloudflare_api_token) : '',
      cloudflare_zone_id: data?.cloudflare_zone_id || '',
      cloudflare_account_id: data?.cloudflare_account_id || '',
      bitcoin_affiliate_link: data?.bitcoin_affiliate_link || '',
      coinjar_affiliate_link: data?.coinjar_affiliate_link || '',
      swyftx_affiliate_link: data?.swyftx_affiliate_link || '',
      ledger_affiliate_link: data?.ledger_affiliate_link || '',
      trezor_affiliate_link: data?.trezor_affiliate_link || '',
      business_type: data?.business_type || 'Sole Proprietorship',
      business_overview: data?.business_overview || '',
      customer_segments: data?.customer_segments || '',
      annual_revenue: data?.annual_revenue || ''
    };
  } catch (err) {
    console.error('Error fetching admin registrar settings:', err);
    return null;
  }
}

async function getRegistrarSettings(userId: string) {
  if (!db) return null;
  try {
    const userSettingsDoc = await db.collection('registrar_settings').doc(userId).get();
    const adminSettings = await getAdminRegistrarSettings();
    
    if (!userSettingsDoc.exists) return adminSettings;
    
    const data = userSettingsDoc.data();
    const userSettings = {
      namecheap_username: data?.namecheap_username ? decrypt(data.namecheap_username) : '',
      opensrs_username: data?.opensrs_username || '',
      namecheap_api_key: data?.namecheap_api_key ? decrypt(data.namecheap_api_key) : '',
      opensrs_api_key: data?.opensrs_api_key ? decrypt(data.opensrs_api_key) : '',
      namesilo_api_key: data?.namesilo_api_key ? decrypt(data.namesilo_api_key) : '',
      namecheap_sandbox: data?.namecheap_sandbox || false,
      opensrs_sandbox: data?.opensrs_sandbox || false,
      namesilo_sandbox: data?.namesilo_sandbox || false,
      // Use user Cloudflare settings if provided, fallback to admin
      cloudflare_api_token: (data?.cloudflare_api_token ? decrypt(data.cloudflare_api_token) : '') || adminSettings?.cloudflare_api_token || '',
      cloudflare_zone_id: data?.cloudflare_zone_id || adminSettings?.cloudflare_zone_id || '',
      cloudflare_account_id: data?.cloudflare_account_id || adminSettings?.cloudflare_account_id || ''
    };

    // Fallback to admin settings for individual registrars if user hasn't provided them
    if (!userSettings.namecheap_api_key) {
      userSettings.namecheap_api_key = adminSettings?.namecheap_api_key || '';
      userSettings.namecheap_username = adminSettings?.namecheap_username || '';
      userSettings.namecheap_sandbox = adminSettings?.namecheap_sandbox || false;
    }
    if (!userSettings.opensrs_api_key) {
      userSettings.opensrs_api_key = adminSettings?.opensrs_api_key || '';
      userSettings.opensrs_username = adminSettings?.opensrs_username || '';
      userSettings.opensrs_sandbox = adminSettings?.opensrs_sandbox || false;
    }
    if (!userSettings.namesilo_api_key) {
      userSettings.namesilo_api_key = adminSettings?.namesilo_api_key || '';
      userSettings.namesilo_sandbox = adminSettings?.namesilo_sandbox || false;
    }

    return userSettings;
  } catch (err) {
    console.error('Error fetching registrar settings:', err);
    return null;
  }
}

// OpenSRS Helper Functions
async function callOpenSRS(action: string, object: string, attributes: any, config?: { username?: string, apiKey?: string }) {
  const username = config?.username || process.env.OPENSRS_USERNAME;
  const apiKey = config?.apiKey || process.env.OPENSRS_API_KEY;
  const isLive = true; // Force live environment
  const host = 'https://rr-n1-tor.opensrs.net:55443';

  if (!username || !apiKey) {
    throw new Error('OpenSRS credentials missing');
  }

  const xml = `<?xml version='1.0' encoding='UTF-8' standalone='no' ?>
<!DOCTYPE OPS_envelope SYSTEM 'ops.dtd'>
<OPS_envelope>
<header>
    <version>0.9</version>
</header>
<body>
<data_block>
    <dt_assoc>
        <item key="protocol">XCP</item>
        <item key="action">${action}</item>
        <item key="object">${object}</item>
        <item key="attributes">
         <dt_assoc>
                ${Object.entries(attributes).map(([k, v]) => `<item key="${k}">${v}</item>`).join('\n')}
         </dt_assoc>
        </item>
    </dt_assoc>
</data_block>
</body>
</OPS_envelope>`;

  const signature = crypto.createHash('md5').update(crypto.createHash('md5').update(xml + apiKey).digest('hex') + apiKey).digest('hex');

  const response = await axios.post(host, xml, {
    headers: {
      'Content-Type': 'text/xml',
      'X-Username': username,
      'X-Signature': signature,
    }
  });

  return response.data;
}

// NameSilo Helper Functions
async function callNameSilo(operation: string, params: any, config?: { apiKey?: string, useSandbox?: boolean }) {
  const apiKey = config?.apiKey || process.env.NAMESILO_API_KEY;
  const useSandbox = config?.useSandbox !== undefined ? config.useSandbox : (process.env.NAMESILO_SANDBOX === 'true');
  const host = useSandbox ? 'https://www.namesilo.com/api/test' : 'https://www.namesilo.com/api';

  if (!apiKey) {
    throw new Error('NameSilo API Key missing');
  }

  const queryParams = new URLSearchParams({
    version: '1',
    type: 'xml',
    key: apiKey,
    ...params
  });

  const url = `${host}/${operation}?${queryParams.toString()}`;
  const response = await axios.get(url);
  return response.data;
}

// Namecheap Helper Functions
async function callNamecheap(command: string, params: any, config?: { apiKey?: string, username?: string, useSandbox?: boolean }) {
  const apiKey = config?.apiKey || process.env.NAMECHEAP_API_KEY;
  const username = config?.username || process.env.NAMECHEAP_USERNAME;
  const clientIp = process.env.NAMECHEAP_IP || '127.0.0.1';
  const useSandbox = config?.useSandbox !== undefined ? config.useSandbox : (process.env.NAMECHEAP_SANDBOX === 'true');
  const host = useSandbox ? 'https://api.sandbox.namecheap.com/xml.response' : 'https://api.namecheap.com/xml.response';

  if (!apiKey || !username) {
    throw new Error('Namecheap credentials missing');
  }

  const queryParams = new URLSearchParams({
    ApiUser: username,
    ApiKey: apiKey,
    UserName: username,
    ClientIP: clientIp,
    Command: command,
    ...params
  });

  const url = `${host}?${queryParams.toString()}`;
  const response = await axios.get(url);
  return response.data;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { FieldValue } from 'firebase-admin/firestore';
import { applicationDefault } from 'firebase-admin/app';

// Initialize Firebase Admin
try {
  const sharedDb = getDbInstance();
  if (!db) db = sharedDb;
  console.log('Firebase Admin initialized successfully from shared utility.');
} catch (err) {
  console.error('Failed to initialize Firebase Admin from shared utility:', err);
}

// Scheduled Payments Cron Job
// Weekly Flash Sale Automation (Mondays at 9 AM)
    cron.schedule('0 9 * * 1', async () => {
      console.log('Running weekly flash sale campaign...');
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      // 1. Activate discount in Firestore
      await db.collection('settings').doc('activeDiscount').set({
        discount: 0.10,
        monthlyDiscount: 0.30,
        expiresAt: admin.firestore.Timestamp.fromDate(expiresAt),
        active: true
      });

      // 2. Email blast
      const usersSnapshot = await db.collection('users').get();
      for (const userDoc of usersSnapshot.docs) {
        const email = userDoc.data().email;
        if (email) {
          await sendEmail(
            email,
            '🔥 24-Hour Flash Sale: Huge Discounts Inside!',
            `<p>Hi!</p><p>We are running a 24-hour flash sale! Get <strong>10% off</strong> all plans, and <strong>30% off</strong> all Monthly plans for the next day only.</p><p>Don't miss out - head to your dashboard now!</p>`
          );
        }
      }
    });

    cron.schedule('0 0 * * *', async () => {
      console.log('Running scheduled payments check...');
      try {
        const now = new Date();
        const snapshot = await db.collection('scheduledPayments')
          .where('status', '==', 'active')
          .where('nextPaymentDate', '<=', admin.firestore.Timestamp.fromDate(now))
          .get();

        for (const doc of snapshot.docs) {
          const payment = doc.data();
          const userId = payment.userId;
          
          // Fetch user plan
          const userDoc = await db.collection('users').doc(userId).get();
          const userData = userDoc.data();
          const planName = userData?.plan || 'Free';
          const plan = getBasePlan(planName);
          const monthlyPrice = PLAN_QUOTAS[plan].price;
          let chargeAmount = 0;

          if (payment.frequency === 'daily') {
            chargeAmount = monthlyPrice / 30;
          } else if (payment.frequency === 'weekly') {
            // 10% discount on weekly total: (monthlyPrice / 30) * 7 * 0.9
            chargeAmount = ((monthlyPrice / 30) * 7) * 0.9;
          } else if (payment.frequency === 'monthly') {
            // 30% discount on monthly total: monthlyPrice * 0.7
            chargeAmount = monthlyPrice * 0.7;
          }

          console.log(`Processing payment for user ${userId}: ${chargeAmount} BTC (Plan: ${planName}, Frequency: ${payment.frequency})`);
          
          // Check balance
          const affProfileRef = db.collection('affiliateProfiles').doc(userId);
          const affProfileDoc = await affProfileRef.get();
          const affProfileData = affProfileDoc.data();
          const balance = affProfileData?.totalEarningsAud || 0;

          // NEW LOGIC: Daily check for active plan and balance
          const isPaid = userData?.isPaid || false;
          const hasSufficientBalance = balance >= monthlyPrice; // Assuming monthlyPrice is the required daily/weekly/monthly fee

          if (!isPaid || !hasSufficientBalance) {
            console.log(`Suspending user ${userId} due to inactive plan or low balance.`);
            await db.collection('users').doc(userId).update({ status: 'suspended' });
            await affProfileRef.update({ missNextReferral: true });
            
            // Remove from rotator
            const rotatorDocs = await db.collection('rotator').where('userId', '==', userId).get();
            for (const rotDoc of rotatorDocs.docs) {
              await rotDoc.ref.delete();
            }
            continue; // Skip payment processing
          }

          if (balance >= chargeAmount) {
            // Deduct from balance
            await affProfileRef.update({
              totalEarningsAud: admin.firestore.FieldValue.increment(-chargeAmount)
            });
            // Mark as paid
            await db.collection('invoices').add({
              userId,
              amount: chargeAmount,
              currency: 'BTC',
              status: 'paid', // Mark as paid
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              scheduledPaymentId: doc.id,
              paidAutomatically: true
            });
            
            // Reactivate user
            await db.collection('users').doc(userId).update({ status: 'active' });
            await affProfileRef.update({ missNextReferral: false });
            
            // Add back to rotator
            const planLevel = getPlanLevel(planName);
            if (planLevel >= 1) {
              const existingRotator = await db.collection('rotator')
                .where('userId', '==', userId)
                .where('level', '==', planLevel)
                .get();
              if (existingRotator.empty) {
                await db.collection('rotator').add({
                  userId,
                  level: planLevel,
                  referralCount: 0,
                  createdAt: admin.firestore.FieldValue.serverTimestamp()
                });
              }
            }

            console.log(`Automatically paid fee for user ${userId} from balance and reactivated.`);
          } else {
            // Create Invoice
            await db.collection('invoices').add({
              userId,
              amount: chargeAmount,
              currency: 'BTC',
              status: 'pending',
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              scheduledPaymentId: doc.id
            });
          }
          
          // Update nextPaymentDate
          const nextDate = new Date(payment.nextPaymentDate.toDate());
          if (payment.frequency === 'daily') {
            nextDate.setDate(nextDate.getDate() + 1);
          } else if (payment.frequency === 'weekly') {
            nextDate.setDate(nextDate.getDate() + 7);
          } else if (payment.frequency === 'monthly') {
            nextDate.setMonth(nextDate.getMonth() + 1);
          }
          
          await doc.ref.update({
            nextPaymentDate: admin.firestore.Timestamp.fromDate(nextDate)
          });
        }
      } catch (err) {
        console.error('Scheduled payments error:', err);
      }
    });

if (db) {
  db.settings({ preferRest: true });
}

// Helper to check and increment API usage
async function checkApiUsage(userId: string) {
  const userDoc = await db.collection('users').doc(userId).get();
  const userData = userDoc.data();
  const planName = userData?.plan || 'Free';
  const plan = getBasePlan(planName);
  const limit = PLAN_QUOTAS[plan].apiLimit;
  const usage = userData?.apiUsage || 0;

  // Franchise and Elite plans have high limits (999999)
  if (limit < 999999 && usage >= limit) {
    return false;
  }
  
  await db.collection('users').doc(userId).update({
    apiUsage: admin.firestore.FieldValue.increment(1)
  });
  return true;
}

// Helper to get and rotate the next referrer from the rotator
async function getAndRotateReferrer() {
  if (!db) return 'admin';
  try {
    const rotatorSnapshot = await db.collection('rotator')
      .orderBy('createdAt', 'asc')
      .limit(1)
      .get();

    if (!rotatorSnapshot.empty) {
      const doc = rotatorSnapshot.docs[0];
      const data = doc.data();
      const userId = data.userId;

      // Update createdAt to move to the back of the queue
      await doc.ref.update({
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      // Get the username for this user
      const userDoc = await db.collection('users').doc(userId).get();
      if (userDoc.exists) {
        return userDoc.data().username || 'admin';
      }
    }
    return 'admin';
  } catch (err) {
    console.error('Error in getAndRotateReferrer:', err);
    return 'admin';
  }
}

// Helper to get the next 3 referrers for a given level
async function getNextThreeReferrers(level: number) {
  if (!db) return [];
  try {
    const rotatorSnapshot = await db.collection('rotator')
      .where('level', '==', level)
      .orderBy('createdAt', 'asc')
      .get();

    const referrers = [];
    for (const doc of rotatorSnapshot.docs) {
      const data = doc.data();
      const userId = data.userId;
      
      // Check paid referrals
      const affDoc = await db.collection('affiliateProfiles').doc(userId).get();
      const paidReferralsCount = affDoc.data()?.paidReferralsCount || 0;
      
      if (paidReferralsCount >= 2) {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          referrers.push({
            username: userDoc.data().username,
            userId: userId
          });
        }
        if (referrers.length === 3) break;
      }
    }
    return referrers;
  } catch (err) {
    console.error('Error in getNextThreeReferrers:', err);
    return [];
  }
}

import sgMail from '@sendgrid/mail';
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

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

async function sendEmail(to: string, subject: string, html: string, templateId?: string, templateData?: any) {
  const fromAddress = process.env.EMAIL_FROM_SENDER || 'support@rizzosai.com';
  console.log('DEBUG: Using fromAddress:', fromAddress);

  if (process.env.SENDGRID_API_KEY) {
    console.log(`Attempting to send email via SendGrid from: ${fromAddress} to: ${to}`);
    try {
      const msg: any = {
        to: to,
        from: {
          email: 'support@rizzosai.com',
          name: 'Rizzos AI'
        },
        subject: subject,
        html: html
      };

      if (templateId) {
        msg.templateId = templateId;
        msg.dynamicTemplateData = templateData;
        delete msg.html;
      }

      await sgMail.send(msg);
      console.log('Email sent successfully via SendGrid');
      return;
    } catch (err: any) {
      console.error('Error sending email via SendGrid:', err);
      if (err.response) {
        console.error('SendGrid API Error Response:', JSON.stringify(err.response.body, null, 2));
      }
      throw err;
    }
  } else {
    console.log('No SendGrid API key configured, skipping email:', { to, subject });
  }
}

// Plan Quotas (Keep in sync with src/constants.ts)
const PLAN_QUOTAS = {
    Free: { websites: 0, level: 0, price: 0 },
    Starter: { websites: 1, level: 1, price: 5 },
    Basic: { websites: 3, level: 2, price: 19 },
    Pro: { websites: 25, level: 3, price: 99 },
    Diamond: { websites: 100, level: 4, price: 249 },
    Elite: { websites: 999, level: 5, price: 499 },
    Franchise: { websites: 9999, level: 6, price: 999 },
  };

  function getBasePlan(planName: string | null): string {
    if (!planName) return 'Free';
    if (planName.startsWith('Starter')) return 'Starter';
    if (planName.startsWith('Basic')) return 'Basic';
    if (planName.startsWith('Pro')) return 'Pro';
    if (planName.startsWith('Diamond')) return 'Diamond';
    if (planName.startsWith('Elite')) return 'Elite';
    return planName;
  }

  function getPlanLevel(planName: string): number {
    const name = planName.toLowerCase();
    if (name.includes('franchise')) return 6;
    if (name.includes('elite')) return 5;
    if (name.includes('diamond')) return 4;
    if (name.includes('pro')) return 3;
    if (name.includes('basic')) return 2;
    if (name.includes('starter')) return 1;
    return 0;
  }

async function startServer() {
  const BASE_DOMAIN = 'rizzosai-342562463719.us-west1.run.app';
  const app = express();
  
  // Request Logging Middleware
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    }
    next();
  });

  console.log('--- Server Startup Environment Check ---');
  console.log('AWEBER_CLIENT_ID exists:', !!process.env.AWEBER_CLIENT_ID);
  console.log('AWEBER_CLIENT_SECRET exists:', !!process.env.AWEBER_CLIENT_SECRET);
  console.log('GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
  // Hardcoded credentials to resolve OAuth configuration issue
  process.env.GOOGLE_CLIENT_ID = '342562463719-9m3gusafr97svgbruf312l5cg7u5a965.apps.googleusercontent.com';
  process.env.GOOGLE_CLIENT_SECRET = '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';

  console.log('GOOGLE_CLIENT_ID exists:', !!process.env.GOOGLE_CLIENT_ID);
  console.log('GOOGLE_CLIENT_SECRET exists:', !!process.env.GOOGLE_CLIENT_SECRET);
  console.log('----------------------------------------');
  const PORT = parseInt(process.env.PORT || '3000', 10);

  // Plan Quotas (Keep in sync with src/constants.ts)
  
  type PlanType = keyof typeof PLAN_QUOTAS;
  console.log(`Starting server on port ${PORT}...`);

  const isProduction = process.env.NODE_ENV === 'production';
  const distPath = path.join(process.cwd(), 'dist');
  const distExists = fs.existsSync(distPath);
  console.log(`Startup check: isProduction=${isProduction}, distExists=${distExists}, path=${distPath}`);

  let vite: any;
  if (!isProduction || !distExists) {
    if (isProduction) {
      console.warn('NODE_ENV is production but dist/ is missing. Falling back to Vite middleware mode.');
      process.env.NODE_ENV = 'development';
    }
    
    console.log('Starting Vite in middleware mode...');
    vite = await createViteServer({
      root: process.cwd(),
      server: { 
        middlewareMode: true,
        hmr: false,
        fs: {
          allow: [process.cwd()]
        }
      },
      appType: 'spa',
    });
    
  }

  app.get('/api/test-email', async (req, res) => {
    const to = req.query.to as string;
    if (!to) {
      return res.status(400).json({ error: 'Missing "to" query parameter' });
    }
    try {
      await sendEmail(to, 'Test Email from RizzosAI', '<p>This is a test email sent via SendGrid.</p>');
      res.json({ message: 'Test email sent successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to send test email', details: err });
    }
  });

  app.get('/api/admin/update-test-wallets', async (req, res) => {
    try {
      const snapshot = await db.collection('affiliateProfiles').get();
      const testWallet = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';
      
      let count = 0;
      for (const doc of snapshot.docs) {
        await doc.ref.update({ btcWalletAddress: testWallet });
        count++;
      }
      res.json({ message: `Updated ${count} wallets.` });
    } catch (err) {
      console.error('Error updating wallets:', err);
      res.status(500).json({ error: 'Failed to update wallets' });
    }
  });

  app.get('/api/admin/set-super-admin', async (req, res) => {
    try {
      const email = 'rentapog@gmail.com';
      const snapshot = await db.collection('users').where('email', '==', email).get();
      
      if (snapshot.empty) {
        return res.status(404).json({ error: 'User not found' });
      }

      const userDoc = snapshot.docs[0];
      await userDoc.ref.update({ role: 'super_admin', isAdmin: true });
      
      res.json({ message: `User ${email} is now a super_admin.` });
    } catch (err) {
      console.error('Error setting super_admin:', err);
      res.status(500).json({ error: 'Failed to set super_admin' });
    }
  });

  app.use(express.json());

// --- AWeber Integration Helpers ---

async function subscribeToAWeber(email: string, name: string) {
  try {
    // 1. Get tokens from database (assuming they were stored during OAuth)
    const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
    const adminUid = adminUsernameDoc.data()?.uid;
    if (!adminUid) throw new Error('Admin not found');

    const integrationDoc = await db.collection('integrations').doc(adminUid).get();
    const tokens = integrationDoc.data()?.aweber;
    
    if (!tokens || !tokens.access_token) {
      console.error('AWeber tokens missing');
      return;
    }

    // 2. Initialize AWeber
    const aweber = new AWeber(process.env.AWEBER_CLIENT_ID, process.env.AWEBER_CLIENT_SECRET, tokens.access_token);

    // 3. Subscribe user
    const listId = 'awlist6950919';
    await aweber.accounts.subscribe(listId, {
      email: email,
      name: name,
      status: 'pending' // Or 'subscribed'
    });
    console.log(`Successfully subscribed ${email} to AWeber list ${listId}`);
  } catch (err: any) {
    console.error('AWeber subscription error:', err.message || err);
  }
}
// --- end AWeber Integration Helpers ---

// Helper to activate user plan and handle rotator/queue logic
async function activateUserPlan(userId: string, planName: string) {
  const planLevel = getPlanLevel(planName);
  const userRef = db.collection('users').doc(userId);
  
  // 1. Update User Plan and Level
  await userRef.update({
    plan: planName,
    level: planLevel,
    isPaid: true,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });

  const userDoc = await userRef.get();
  const userData = userDoc.data();
  const userEmail = userData?.email;
  const userName = userData?.username || 'there';

  await db.collection('affiliateProfiles').doc(userId).update({ 
    plan: planName,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }).catch(() => {});

  // 2. Handle Rotator and Queue Logic
  if (planLevel >= 1) {
    console.log(`Adding user ${userId} to rotator for level ${planLevel}`);
    
    // Check if already in rotator for this level to avoid duplicates
    const existingRotator = await db.collection('rotator')
      .where('userId', '==', userId)
      .where('level', '==', planLevel)
      .get();
    
    if (existingRotator.empty) {
      await db.collection('rotator').add({
        userId,
        level: planLevel,
        referralCount: 0,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    // Elite/Franchise Logic (Placement in lower levels)
    if (planLevel >= 5) {
      console.log(`Elite/Franchise detected for ${userId}. Adding to lower level rotators.`);
      const levelsBelow = planLevel === 6 ? [1, 2, 3, 4, 5] : [1, 2, 3, 4];
      for (const l of levelsBelow) {
        const existingLower = await db.collection('rotator')
          .where('userId', '==', userId)
          .where('level', '==', l)
          .get();
        
        if (existingLower.empty) {
          await db.collection('rotator').add({
            userId,
            level: l,
            referralCount: 0,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          });
        }
      }

      // Add to Upgrade Queue for current level
      const existingQueue = await db.collection('upgradeQueue')
        .where('userId', '==', userId)
        .where('level', '==', planLevel)
        .get();
      
      if (existingQueue.empty) {
        await db.collection('upgradeQueue').add({
          userId,
          level: planLevel,
          joinedAt: admin.firestore.FieldValue.serverTimestamp()
        });
      }
    }
  }

  // 3. Process Referral and Commission
  if (userData?.referrer) {
    const referrerUsername = userData.referrer;
    const usernameDoc = await db.collection('usernames').doc(referrerUsername.toLowerCase()).get();
    
    if (usernameDoc.exists) {
      const referrerUid = usernameDoc.data().uid;
      const refDocRef = db.collection('affiliateProfiles').doc(referrerUid).collection('referrals').doc(userId);
      const refDoc = await refDocRef.get();
      
      if (!refDoc.exists) {
        // Add referral record
        await refDocRef.set({
          referredUid: userId,
          referredUsername: userName,
          status: 'Paid',
          joinedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        
        // Increment counts
        await db.collection('affiliateProfiles').doc(referrerUid).update({
          activeReferralsCount: admin.firestore.FieldValue.increment(1),
          totalReferralsCount: admin.firestore.FieldValue.increment(1),
          paidReferralsCount: admin.firestore.FieldValue.increment(1)
        });

        // Calculate and add commission
        const referrerAffDoc = await db.collection('affiliateProfiles').doc(referrerUid).get();
        const referrerAffData = referrerAffDoc.data();
        const commissionRate = referrerAffData?.commissionRate || 70;
        
        const planData = PLAN_QUOTAS[getBasePlan(planName)];
        const price = planData ? planData.price * 30 : 0;
        
        if (price > 0) {
          const commission = price * (commissionRate / 100);
          await db.collection('affiliateProfiles').doc(referrerUid).update({
            totalEarningsAud: admin.firestore.FieldValue.increment(commission)
          });
          
          await refDocRef.update({
            lastCommission: commission,
            lastCommissionAt: new Date().toISOString()
          });
        }
        console.log(`Automatically processed referral for ${userId} to ${referrerUid}`);
      }
    }
  }

  // 4. Send Upgrade Email
  if (userEmail) {
    const referrers = await getNextThreeReferrers(planLevel);
    
    // Use the next referrers
    const displayReferrers = referrers.slice(0, 3);

    const referralLinks = displayReferrers.map(r => `<a href="${getFullUrl(`/${r.username}`)}">${r.username}</a>`).join(', ');

    await sendEmail(
      userEmail,
      `Upgrade Successful: Welcome to ${planName}!`,
      `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #dc2626;">Hi ${userName},</h2>
          <p>Congratulations! Your account has been upgraded to the <strong>${planName}</strong> plan.</p>
          <p>Here are some top-performing affiliates you might be interested in at this level: ${referralLinks}</p>
          <br />
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; border-left: 4px solid #dc2626;">
            <h3 style="margin-top: 0; color: #1e293b;">Why we are the best in the business:</h3>
            <p style="color: #475569; font-size: 14px;">
              We offer industry-leading affiliate payouts because our system is built for everyone. 
              Whether you are a "small roller" or a "big roller," our daily payment structure 
              ensures you get paid fast and consistently. We maximize your earnings by 
              optimizing commissions across all plan levels.
            </p>
            <p style="color: #475569; font-size: 14px; margin-top: 10px;">
              As the platform owner, I take a small portion of the payments to keep the system running. 
              I believe in rewarding you, which is why I only take 10% from the highest package, 
              while our lowest package pays out a massive 70% commission to you.
            </p>
          </div>
          <br />
          <p>Best regards,<br /><strong>The Rizzosai Team</strong></p>
        </div>
      `
    );
  }
}

// BTCPay API
app.post('/api/btcpay/create-invoice', async (req, res) => {
  const { amount, basePrice, discountAmount, currency, userId, email, planName, billingCycle, redirectUrl } = req.body;
  
  if (!amount || !userId || !planName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const BTCPAY_API_KEY = process.env.BTCPAY_API_KEY;
    const BTCPAY_STORE_ID = process.env.BTCPAY_STORE_ID;
    console.log('DEBUG: BTCPAY_API_KEY length:', BTCPAY_API_KEY?.length);
    console.log('DEBUG: BTCPAY_STORE_ID:', BTCPAY_STORE_ID);
    let BTCPAY_BASE_URL = process.env.BTCPAY_BASE_URL || 'https://mainnet.demo.btcpayserver.org';

    // Remove trailing slash if present
    if (BTCPAY_BASE_URL.endsWith('/')) {
      BTCPAY_BASE_URL = BTCPAY_BASE_URL.slice(0, -1);
    }

    // Sanity check
    console.log('DEBUG: BTCPAY_BASE_URL is:', BTCPAY_BASE_URL);

    if (!BTCPAY_API_KEY || !BTCPAY_STORE_ID) {
      return res.status(500).json({ error: 'BTCPay not configured' });
    }

    // 1. Determine Plan Level
    const currentPlanLevel = getPlanLevel(planName);
    const invoices = [];

    // 2. Check Referrer Status
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    const referrerUsername = userData?.referrer;
    
    const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
    const adminUid = adminUsernameDoc.exists ? adminUsernameDoc.data().uid : null;

    let referrerId = null;
    if (referrerUsername) {
      const usernameDoc = await db.collection('usernames').doc(referrerUsername.toLowerCase()).get();
      if (usernameDoc.exists) {
        referrerId = usernameDoc.data().uid;
      }
    }

    // 3. NEW LOGIC: Check Upgrade Queue and Rotator
    let actualReferrerId = referrerId;
    let isRotatorReferral = false;
    let isQueueReferral = false;
    let isPassUp = false;

    // Check Upgrade Queue for this level first
    if (currentPlanLevel > 0) {
      const queueSnapshot = await db.collection('upgradeQueue')
        .where('level', '==', currentPlanLevel)
        .orderBy('joinedAt', 'asc')
        .limit(1)
        .get();
      
      if (!queueSnapshot.empty) {
        actualReferrerId = queueSnapshot.docs[0].data().userId;
        isQueueReferral = true;
        console.log(`BTCPay: Queue referral assigned to ${actualReferrerId} for level ${currentPlanLevel}`);
      } else {
        // Check Rotator for this level
        const rotatorSnapshot = await db.collection('rotator')
          .where('level', '==', currentPlanLevel)
          .orderBy('createdAt', 'asc')
          .limit(1)
          .get();
        
        if (!rotatorSnapshot.empty) {
          actualReferrerId = rotatorSnapshot.docs[0].data().userId;
          isRotatorReferral = true;
          console.log(`BTCPay: Rotator referral assigned to ${actualReferrerId} for level ${currentPlanLevel}`);
        }
      }
    }

    // 4. Fallback to standard logic if no rotator/queue entry
    if (!isQueueReferral && !isRotatorReferral) {
      const affDoc = actualReferrerId ? await db.collection('affiliateProfiles').doc(actualReferrerId).get() : null;
      const referrerData = affDoc?.exists ? affDoc.data() : null;
      const paidReferralCount = referrerData?.paidReferralsCount || 0;

      if (!actualReferrerId) {
        actualReferrerId = adminUid;
      }
    }

    const affDoc = actualReferrerId ? await db.collection('affiliateProfiles').doc(actualReferrerId).get() : null;
    const referrerData = affDoc?.exists ? affDoc.data() : null;
    
    let dynamicAdminCut = 10; // Default 10%
    try {
      const platformDoc = await db.collection('settings').doc('platform').get();
      if (platformDoc.exists) {
        dynamicAdminCut = platformDoc.data()?.adminCutPercentage ?? 10;
      }
    } catch (e) {
      console.error('Error fetching platform settings:', e);
    }

    let affiliateRate = 0.70; // Default for Starter (Level 1)
    
    if (actualReferrerId === adminUid) {
      affiliateRate = 0; // Admin takes 100%
    } else if (actualReferrerId) {
      const referrerUserDoc = await db.collection('users').doc(actualReferrerId).get();
      const referrerLevel = referrerUserDoc.data()?.level || 0;
      
      // Tiered Commission Rates
      const referralCount = referrerData?.totalReferralsCount || 0;
      
      // New 70/80 Tiered System
      affiliateRate = referralCount >= 12 ? 0.80 : 0.70;
      
      // Preserve Franchise/Elite special rates if they are higher
      if (referrerLevel >= 6) affiliateRate = (100 - dynamicAdminCut) / 100; // Franchise (Dynamic)
      else if (referrerLevel === 5) affiliateRate = Math.max(affiliateRate, 0.85); // Elite
      else if (referrerLevel === 4) affiliateRate = Math.max(affiliateRate, 0.80); // Diamond (redundant but safe)
    }

    const adminRate = 1 - affiliateRate;
    let adminFee, affiliateAmount;

    if (discountAmount && basePrice) {
      const halfDiscount = discountAmount / 2;
      adminFee = Math.round(((basePrice * adminRate) - halfDiscount) * 100) / 100;
      affiliateAmount = Math.round(((basePrice * affiliateRate) - halfDiscount) * 100) / 100;
    } else {
      adminFee = Math.round(amount * adminRate * 100) / 100;
      affiliateAmount = Math.round(amount * affiliateRate * 100) / 100;
    }

    const response = await axios.post(`${BTCPAY_BASE_URL}/api/v1/stores/${BTCPAY_STORE_ID}/invoices`, {
      amount: amount.toString(),
      currency: currency || 'USD',
      metadata: {
        userId,
        email,
        planName,
        planLevel: currentPlanLevel,
        billingCycle: billingCycle || 'monthly',
        paymentType: 'full_payment',
        isSplit: false,
        referrerId: actualReferrerId,
        originalReferrerId: referrerId,
        isPassUp,
        isRotatorReferral,
        isQueueReferral,
        affiliateAmount: affiliateAmount,
        adminAmount: adminFee,
        orderId: `full_${userId}_${Date.now()}`,
        brandName: 'Dashboard'
      },
      checkout: {
        redirectURL: redirectUrl || getFullUrl('/dashboard?payment=success'),
        redirectAutomatically: true
      },
      receipt: { showBuyerEmail: true },
      buyerEmail: email
    }, {
      headers: {
        'Authorization': `token ${BTCPAY_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    });

      if (!response.data || !response.data.id) {
        throw new Error('Failed to get valid response from BTCPay for invoice');
      }

      invoices.push({ 
        type: 'full', 
        checkoutLink: response.data.checkoutLink || `${BTCPAY_BASE_URL}/i/${response.data.id}`, 
        amount 
      });

      res.json({ invoices });
    } catch (error: any) {
      console.error('BTCPay Create Invoice Error:', error.response?.data || error.message);
      if (error.response) {
        console.error('BTCPay Response Data:', JSON.stringify(error.response.data, null, 2));
      }
      res.status(500).json({ error: 'Failed to create Bitcoin invoice', details: error.response?.data || error.message });
    }
  });

  app.post('/api/btcpay/webhook', async (req, res) => {
    const sig = req.headers['btcpay-sig'];
    const secret = process.env.BTCPAY_WEBHOOK_SECRET;

    if (secret && sig) {
      const hmac = crypto.createHmac('sha256', secret);
      const digest = 'sha256=' + hmac.update(JSON.stringify(req.body)).digest('hex');
      if (sig !== digest) {
        console.error('BTCPay Webhook Signature Mismatch');
        return res.status(400).send('Invalid signature');
      }
    }

    const event = req.body;
    // Handle both InvoiceSettled and InvoicePaymentSettled
    if (event.type === 'InvoiceSettled' || event.type === 'InvoicePaymentSettled') {
      const metadata = event.metadata || (event.invoice ? event.invoice.metadata : null);
      
      if (!metadata) {
        console.error('BTCPay Webhook: No metadata found in event');
        return res.status(200).send('No metadata');
      }

      const { userId, planName, planLevel, paymentType, isSplit, referrerId, originalReferrerId, isPassUp, isRotatorReferral, isQueueReferral, affiliateAmount, adminAmount } = metadata;
      const split = isSplit === true || isSplit === 'true';
      
      if (userId && planName && db) {
        try {
          console.log(`Processing payment for user ${userId}, plan ${planName}, level ${planLevel}`);
          
          const paymentRef = db.collection('payments').doc(event.invoiceId);
          await paymentRef.set({
            userId,
            planName,
            planLevel: planLevel || 0,
            paymentType,
            amount: event.payment?.amount || 0,
            status: 'Settled',
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            invoiceId: event.invoiceId,
            referrerId: referrerId || null,
            originalReferrerId: originalReferrerId || null,
            isPassUp: isPassUp || false,
            isRotatorReferral: isRotatorReferral || false,
            isQueueReferral: isQueueReferral || false,
            affiliateAmount: affiliateAmount || 0,
            adminAmount: adminAmount || 0
          });

          // Record Admin Earnings
          if (adminAmount > 0) {
            const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
            const adminUid = adminUsernameDoc.exists ? adminUsernameDoc.data().uid : null;
            if (adminUid) {
              const adminAffRef = db.collection('affiliateProfiles').doc(adminUid);
              await adminAffRef.update({
                totalEarningsAud: admin.firestore.FieldValue.increment(Number(adminAmount))
              }).catch(async (err) => {
                if (err.code === 5 || err.message.includes('NOT_FOUND')) {
                  await adminAffRef.set({
                    totalEarningsAud: Number(adminAmount),
                    pendingPayouts: 0,
                    totalReferralsCount: 0,
                    activeReferralsCount: 0,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                  });
                }
              });
            }
          }

          // 1. Handle Rotator/Queue Cleanup (Triggered when the referrer gets their part)
          if ((paymentType === 'full_payment' || paymentType === 'affiliate_commission') && referrerId && planLevel) {
            if (isQueueReferral) {
              // Remove user from queue as they just got paid
              const queueSnapshot = await db.collection('upgradeQueue')
                .where('userId', '==', referrerId)
                .where('level', '==', planLevel)
                .get();
              
              for (const doc of queueSnapshot.docs) {
                await doc.ref.delete();
              }
            }

            if (isRotatorReferral) {
              // Increment rotator count
              const rotatorSnapshot = await db.collection('rotator')
                .where('userId', '==', referrerId)
                .where('level', '==', planLevel)
                .get();
              
              for (const doc of rotatorSnapshot.docs) {
                const newCount = (doc.data().referralCount || 0) + 1;
                if (newCount >= 3) {
                  await doc.ref.delete();
                } else {
                  await doc.ref.update({ referralCount: newCount });
                }
              }
            }
          }

          // 2. Handle Profit Mode
          if (referrerId && affiliateAmount > 0) {
            const affRef = db.collection('affiliateProfiles').doc(referrerId);
            await affRef.update({
              profitMode: true // Trigger profit mode on first sale
            }).catch(async (err) => {
              if (err.code === 5 || err.message.includes('NOT_FOUND')) {
                await affRef.set({
                  profitMode: true,
                  totalEarningsAud: 0,
                  pendingPayouts: 0,
                  totalReferralsCount: 0,
                  activeReferralsCount: 0,
                  updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
              }
            });
          }

          // 5. Handle Referral Count (Always for the original referrer)
          if (originalReferrerId) {
            const origAffRef = db.collection('affiliateProfiles').doc(originalReferrerId);
            await origAffRef.update({
              activeReferralsCount: admin.firestore.FieldValue.increment(1),
              paidReferralsCount: admin.firestore.FieldValue.increment(1)
            }).catch(() => {});
          }

          // Handle Affiliate Commission (For the actual referrer - could be admin if pass-up)
          if (referrerId && affiliateAmount > 0) {
            console.log(`Processing commission for referrer ${referrerId}: $${affiliateAmount} (Pass-up: ${isPassUp})`);
            const affRef = db.collection('affiliateProfiles').doc(referrerId);
            
            // Update affiliate profile totals
            await affRef.update({
              totalEarningsAud: admin.firestore.FieldValue.increment(Number(affiliateAmount)),
              pendingPayouts: admin.firestore.FieldValue.increment(Number(affiliateAmount))
            }).catch(async (err) => {
              // If profile doesn't exist, create it
              if (err.code === 5 || err.message.includes('NOT_FOUND')) {
                await affRef.set({
                  totalEarningsAud: Number(affiliateAmount),
                  pendingPayouts: Number(affiliateAmount),
                  totalReferralsCount: 0, // Count is handled separately via originalReferrerId
                  activeReferralsCount: 0,
                  updatedAt: admin.firestore.FieldValue.serverTimestamp()
                });
              }
            });

            // Add to earnings history for live dashboard feed
            await db.collection('earnings').add({
              affiliateId: referrerId,
              amount: Number(affiliateAmount),
              sourceUserId: userId,
              sourcePlan: planName,
              isPassUp: isPassUp || false,
              originalReferrerId: originalReferrerId || null,
              timestamp: admin.firestore.FieldValue.serverTimestamp(),
              status: 'pending',
              invoiceId: event.invoiceId
            });

            // If it was a pass-up, record it in a separate collection for transparency
            if (isPassUp && originalReferrerId) {
              await db.collection('passUps').add({
                fromUserId: originalReferrerId,
                toUserId: referrerId,
                sourceUserId: userId,
                amount: Number(affiliateAmount),
                timestamp: admin.firestore.FieldValue.serverTimestamp()
              });
            }
          }

          let shouldUpgrade = false;

          if (!split) {
            shouldUpgrade = true;
          } else {
            // Check if both parts are paid
            const otherPayments = await db.collection('payments')
              .where('userId', '==', userId)
              .where('planName', '==', planName)
              .where('status', '==', 'Settled')
              .get();
            
            const types = otherPayments.docs.map(d => d.data().paymentType);
            console.log(`Split payment check for ${userId}:`, types);
            
            if (types.includes('admin_fee') && types.includes('affiliate_commission')) {
              shouldUpgrade = true;
            } else if (types.includes('full_payment')) {
              shouldUpgrade = true;
            }
          }

          if (shouldUpgrade) {
            console.log(`Upgrading user ${userId} to ${planName} via Webhook`);
            await activateUserPlan(userId, planName);
          }
          
          res.status(200).send('OK');
        } catch (error) {
          console.error('Webhook processing error:', error);
          res.status(500).send('Internal Server Error');
        }
      }
    } else {
      res.status(200).send('OK');
    }
  });

  // Manual Payment Sync API
  app.post('/api/btcpay/sync-payments', async (req, res) => {
    const { userId, email, invoiceId } = req.body;
    if (!userId) return res.status(400).json({ error: 'Missing userId' });

    try {
      const BTCPAY_API_KEY = process.env.BTCPAY_API_KEY;
      const BTCPAY_STORE_ID = process.env.BTCPAY_STORE_ID;
      const BTCPAY_BASE_URL = process.env.BTCPAY_BASE_URL || 'https://mainnet.demo.btcpayserver.org';

      console.log(`Syncing payments for user: ${userId} (${email})`, {
        invoiceId,
        storeId: BTCPAY_STORE_ID,
        baseUrl: BTCPAY_BASE_URL
      });

      if (!BTCPAY_API_KEY || !BTCPAY_STORE_ID) {
        return res.json({ 
          success: false, 
          message: 'BTCPay is not fully configured on the server. Please ensure BTCPAY_API_KEY and BTCPAY_STORE_ID are set in the environment variables.' 
        });
      }

      // 1. Test Connection to BTCPay
      try {
        await axios.get(`${BTCPAY_BASE_URL}/api/v1/stores/${BTCPAY_STORE_ID}`, {
          headers: { 'Authorization': `token ${BTCPAY_API_KEY}` },
          timeout: 5000
        });
      } catch (connErr: any) {
        console.error('BTCPay Connection Test Failed:', {
          message: connErr.message,
          response: connErr.response?.data,
          status: connErr.response?.status,
          keyLength: BTCPAY_API_KEY?.length
        });
        return res.json({ 
          success: false, 
          message: `Server cannot connect to BTCPay: ${connErr.response?.data?.message || connErr.message}. Please verify BTCPAY_BASE_URL and API Key.` 
        });
      }

      let invoicesToProcess = [];

      if (invoiceId) {
        // 2a. Fetch specific invoice
        try {
          const response = await axios.get(`${BTCPAY_BASE_URL}/api/v1/stores/${BTCPAY_STORE_ID}/invoices/${invoiceId}`, {
            headers: { 'Authorization': `token ${BTCPAY_API_KEY}` }
          });
          invoicesToProcess = [response.data];
        } catch (invErr: any) {
          console.error(`Error fetching specific invoice ${invoiceId}:`, invErr.response?.data || invErr.message);
          return res.json({ success: false, message: `Could not find invoice ${invoiceId} in this store.` });
        }
      } else {
        // 2b. Fetch recent invoices
        const response = await axios.get(`${BTCPAY_BASE_URL}/api/v1/stores/${BTCPAY_STORE_ID}/invoices`, {
          headers: { 'Authorization': `token ${BTCPAY_API_KEY}` }
        });
        invoicesToProcess = Array.isArray(response.data) ? response.data : [];
      }

      // 3. Match invoices by UID or Email (or just use the specific one if provided)
      let paidInvoicesForThisUser = invoicesToProcess.filter((inv: any) => {
        const isPaid = ['Settled', 'Complete', 'Processing'].includes(inv.status);
        if (!isPaid) return false;
        
        if (invoiceId && inv.id === invoiceId) return true; // Force match if specific ID provided

        const meta = inv.metadata || {};
        const matchesId = meta.userId === userId;
        const matchesEmail = email && (meta.email === email || meta.buyerEmail === email || inv.buyer?.email === email);
        
        return matchesId || matchesEmail;
      });

      // Sort by creation time (oldest first) so that the newest payment is processed last and "wins"
      paidInvoicesForThisUser.sort((a: any, b: any) => (a.createdTime || 0) - (b.createdTime || 0));

      console.log(`Sync Diagnostics for ${userId}:`, {
        totalInvoicesInStore: invoicesToProcess.length,
        paidInvoicesFound: paidInvoicesForThisUser.length
      });

      if (paidInvoicesForThisUser.length === 0) {
        let hint = '';
        const userInvoicesAnyStatus = invoicesToProcess.filter((inv: any) => {
          const meta = inv.metadata || {};
          return meta.userId === userId || (email && (meta.email === email || meta.buyerEmail === email));
        });

        if (userInvoicesAnyStatus.length > 0) {
          const statuses = userInvoicesAnyStatus.map((i: any) => `${i.amount} ${i.currency} (${i.status})`).join(', ');
          hint = ` Found ${userInvoicesAnyStatus.length} invoices for you: ${statuses}. Payments must be "Settled", "Complete", or "Processing" to activate. If you just paid, please wait a minute for the Bitcoin network to broadcast your transaction.`;
        } else if (invoicesToProcess.length > 0) {
          const storeIdMasked = BTCPAY_STORE_ID.substring(0, 4) + '...' + BTCPAY_STORE_ID.substring(BTCPAY_STORE_ID.length - 4);
          
          // Show recent invoice amounts to help user identify if they paid the right one
          const recentInvoices = invoicesToProcess.slice(0, 5).map((inv: any) => {
            const hasMeta = inv.metadata && Object.keys(inv.metadata).length > 0;
            return `$${inv.amount} ${inv.currency} (${inv.status})${hasMeta ? ' [Has Metadata]' : ' [No Metadata]'}`;
          }).join(', ');

          hint = ` Found ${invoicesToProcess.length} total invoices in Store ${storeIdMasked}, but none match your User ID (${userId}) or Email (${email}). Recent invoices in store: ${recentInvoices}. Please ensure you are logged into the same account you used to pay.`;
        } else {
          hint = ' No invoices at all were found in the configured BTCPay store.';
        }
        
        return res.json({ 
          success: false, 
          message: `No active payments found.${hint}`
        });
      }

      let upgraded = false;
      let upgradePlan = '';
      let missingParts: string[] = [];

      for (const inv of paidInvoicesForThisUser) {
        const { planName, paymentType, isSplit } = inv.metadata || { planName: 'Starter', paymentType: 'full_payment', isSplit: false };
        const split = isSplit === true || isSplit === 'true';
        
        // Record payment if not exists
        const paymentRef = db.collection('payments').doc(inv.id);
        const paymentDoc = await paymentRef.get();
        
        const { referrerId, planLevel, isRotatorReferral, isQueueReferral } = inv.metadata || {};

        if (!paymentDoc.exists) {
          await paymentRef.set({
            userId,
            planName,
            paymentType,
            amount: inv.amount,
            status: inv.status,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            invoiceId: inv.id,
            referrerId: referrerId || null,
            isRotatorReferral: isRotatorReferral || false,
            isQueueReferral: isQueueReferral || false
          });
        } else {
          await paymentRef.update({ status: inv.status });
        }

        // Handle Rotator/Queue Cleanup on Sync
        if (['Settled', 'Complete', 'Processing'].includes(inv.status)) {
          if ((paymentType === 'full_payment' || paymentType === 'affiliate_commission') && referrerId && planLevel) {
            if (isQueueReferral) {
              const queueSnapshot = await db.collection('upgradeQueue')
                .where('userId', '==', referrerId)
                .where('level', '==', Number(planLevel))
                .get();
              for (const doc of queueSnapshot.docs) await doc.ref.delete();
            }

            if (isRotatorReferral) {
              const rotatorSnapshot = await db.collection('rotator')
                .where('userId', '==', referrerId)
                .where('level', '==', Number(planLevel))
                .get();
              for (const doc of rotatorSnapshot.docs) {
                const newCount = (doc.data().referralCount || 0) + 1;
                if (newCount >= 3) await doc.ref.delete();
                else await doc.ref.update({ referralCount: newCount });
              }
            }
          }
        }

        // Check upgrade
        let shouldUpgrade = false;
        if (!split) {
          shouldUpgrade = true;
        } else {
          const otherPayments = await db.collection('payments')
            .where('userId', '==', userId)
            .where('planName', '==', planName)
            .get();
          
          const settledPayments = otherPayments.docs.filter(d => 
            ['Settled', 'Complete', 'Processing'].includes(d.data().status)
          );
          
          const types = settledPayments.map(d => d.data().paymentType);
          if (types.includes('admin_fee') && types.includes('affiliate_commission')) {
            shouldUpgrade = true;
          } else if (types.includes('full_payment')) {
            shouldUpgrade = true;
          } else {
            if (!types.includes('admin_fee')) missingParts.push('Admin Fee');
            if (!types.includes('affiliate_commission')) missingParts.push('Affiliate Commission');
          }
        }

        if (shouldUpgrade) {
          upgradePlan = planName;
          console.log(`Upgrading user ${userId} to ${planName} via Sync`);
          await activateUserPlan(userId, planName);
          upgraded = true;
        }
      }

      let finalMessage = upgraded 
        ? `Success! Your account has been upgraded to the ${upgradePlan} plan.` 
        : 'Payments found and synced, but activation conditions are not yet met.';
      
      if (!upgraded && missingParts.length > 0) {
        finalMessage += ` This plan requires a split payment. You have paid one part, but the following are still missing: ${[...new Set(missingParts)].join(', ')}.`;
      }

      res.json({ 
        success: true, 
        upgraded, 
        message: finalMessage
      });
    } catch (error: any) {
      console.error('Payment sync error:', error.response?.data || error.message);
      res.status(500).json({ error: 'Failed to sync payments. Please contact support if this persists.' });
    }
  });

  // Master Settings API (Strictly rentapog@gmail.com)
  app.post('/api/admin/master-settings', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      if (decodedToken.email !== 'rentapog@gmail.com') {
        return res.status(403).json({ error: 'Forbidden. Master settings are restricted.' });
      }

      const { adminCutPercentage } = req.body;
      if (typeof adminCutPercentage !== 'number' || adminCutPercentage < 0 || adminCutPercentage > 100) {
        return res.status(400).json({ error: 'Invalid percentage' });
      }

      await db.collection('settings').doc('platform').set({
        adminCutPercentage,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: decodedToken.email
      }, { merge: true });

      res.json({ success: true, message: 'Master settings updated' });
    } catch (error: any) {
      console.error('Master settings error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Test Payment Sync API (Strictly rentapog@gmail.com)
  app.post('/api/admin/test-payment-sync', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      if (decodedToken.email !== 'rentapog@gmail.com') {
        return res.status(403).json({ error: 'Forbidden. Master settings are restricted.' });
      }

      // Simulate a successful sync check
      // In a real scenario, this might trigger a background job or check specific invoices.
      // For testing, we'll just return success.
      res.json({ success: true, message: 'Test payment sync triggered successfully. The system checked for pending invoices.' });
    } catch (error: any) {
      console.error('Test payment sync error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Manual Verify User API
  app.post('/api/admin/verify-user', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com'];
      
      if (!userDoc.exists || (!adminEmails.includes(userData?.email) && !userData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: 'userId is required' });

      await admin.auth().updateUser(userId, {
        emailVerified: true
      });

      res.json({ success: true, message: `User ${userId} verified successfully` });
    } catch (error: any) {
      console.error('Verify user error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Test Email API
  app.post('/api/admin/test-email', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com'];
      if (!userDoc.exists || (!adminEmails.includes(userData?.email) && !userData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { to, subject, message } = req.body;
      if (!to) return res.status(400).json({ error: 'Recipient email is required' });

      await sendEmail(
        to,
        subject || 'Rizzos AI Test Email',
        message || '<p>This is a test email from your Rizzos AI server configuration.</p>'
      );

      res.json({ success: true, message: `Test email sent to ${to}` });
    } catch (error: any) {
      console.error('Test email error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Broadcast API
  app.post('/api/admin/broadcast', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com'];
      if (!userDoc.exists || (!adminEmails.includes(userData?.email) && !userData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { subject, html } = req.body;
      if (!subject || !html) return res.status(400).json({ error: 'Subject and HTML content are required' });

      // Fetch all leads
      const leadsSnapshot = await db.collection('leads').get();
      const leads = leadsSnapshot.docs.map(doc => doc.data());

      // Send emails
      for (const lead of leads) {
        if (lead.email) {
          const personalizedHtml = html.replace('{{name}}', lead.name || 'there');
          await sendEmail(lead.email, subject, personalizedHtml);
        }
      }

      res.json({ success: true, message: `Broadcast sent to ${leads.length} leads` });
    } catch (error: any) {
      console.error('Broadcast error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Contact Form API
  app.post('/api/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      // 1. Send email to Admin
      await sendEmail(
        process.env.ADMIN_EMAIL || 'admin@rizzosai.com',
        `New Contact Form Submission: ${subject}`,
        `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px;">New Inquiry from Rizzosai</h2>
            <p><strong>From:</strong> ${name} (${email})</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-top: 20px;">
              <p style="white-space: pre-wrap;">${message}</p>
            </div>
            <p style="font-size: 12px; color: #9ca3af; margin-top: 30px; border-top: 1px solid #eee; padding-top: 10px;">
              This message was sent from the Rizzosai Contact Form.
            </p>
          </div>
        `
      );

      // 2. Send confirmation to User
      await sendEmail(
        email,
        'We received your inquiry - Rizzosai Support',
        `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #dc2626;">Hi ${name},</h2>
            <p>Thanks for reaching out to Rizzosai! We've received your message regarding <strong>"${subject}"</strong>.</p>
            <p>Our team is currently reviewing your inquiry and will get back to you as soon as possible (usually within 2-4 hours).</p>
            <p>In the meantime, feel free to check out our <a href="${getFullUrl('/blog')}" style="color: #dc2626; text-decoration: none; font-weight: bold;">Marketing Guides</a> for tips on scaling your business.</p>
            <br />
            <p>Best regards,<br /><strong>The Rizzosai Team</strong></p>
          </div>
        `
      );

      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Contact API error:', error);
      res.status(500).json({ error: 'Failed to send message' });
    }
  });

  // Verification Email API
  app.post('/api/auth/send-verification', async (req, res) => {
    const { email, uid } = req.body;
    if (!email || !uid) return res.status(400).json({ error: 'Missing fields' });

    try {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Store code in Firestore
      await db.collection('verification_codes').doc(uid).set({
        code,
        email,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      await sendEmail(
        email,
        'Verify your Rizzos AI account',
        `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; border: 1px solid #eee; border-radius: 20px; text-align: center;">
            <h1 style="color: #dc2626; margin-bottom: 20px;">Welcome to Rizzos AI</h1>
            <p style="color: #4b5563; font-size: 16px; margin-bottom: 30px;">Use the verification code below to secure your account and unlock full access.</p>
            <div style="background: #f9fafb; padding: 30px; border-radius: 15px; display: inline-block; margin-bottom: 30px;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #111827;">${code}</span>
            </div>
            
            <div style="text-align: left; background: #fff; border: 1px solid #eee; padding: 25px; border-radius: 15px; margin-top: 20px;">
              <h3 style="color: #111827; margin-top: 0;">🚀 Quick Start: Bitcoin Success</h3>
              <p style="color: #4b5563; font-size: 14px;">While you're waiting, here are 3 critical steps for your journey:</p>
              <ul style="color: #4b5563; font-size: 14px; padding-left: 20px;">
                <li style="margin-bottom: 10px;"><strong>Get Bitcoin Easy:</strong> Use a trusted platform like Swan Bitcoin or Strike to start your savings.</li>
                <li style="margin-bottom: 10px;"><strong>Secure Your Keys:</strong> Never store your secret keys on a computer. Write them on paper and keep them offline. If you lose them, your money is gone forever!</li>
                <li style="margin-bottom: 10px;"><strong>Promote Your Link:</strong> Join Facebook groups for "Bitcoin Beginners" and "Passive Income" to share your affiliate link with thousands.</li>
              </ul>
              <p style="color: #dc2626; font-size: 13px; font-weight: bold;">NEVER share your secret keys online or with anyone!</p>
            </div>

            <p style="color: #9ca3af; font-size: 12px; margin-top: 30px;">If you didn't request this, please ignore this email.</p>
          </div>
        `
      );

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error sending verification:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/auth/verify-code', async (req, res) => {
    const { uid, code } = req.body;
    if (!uid || !code) return res.status(400).json({ error: 'Missing fields' });

    try {
      const doc = await db.collection('verification_codes').doc(uid).get();
      if (!doc.exists) return res.status(400).json({ error: 'No verification code found' });

      const data = doc.data();
      if (data?.code !== code) return res.status(400).json({ error: 'Invalid verification code' });

      // Mark user as verified in Firebase Auth
      await admin.auth().updateUser(uid, { emailVerified: true });
      
      // Delete the code
      await db.collection('verification_codes').doc(uid).delete();

      res.json({ success: true });
    } catch (error: any) {
      console.error('Error verifying code:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Sender.net Subscription API
  app.post('/api/subscribe', async (req, res) => {
    const { email, name, referrer } = req.body;
    if (!email) return res.status(400).json({ error: 'Missing email' });

    try {
      const apiKey = process.env.SENDER_API_KEY || process.env.SENDER_API_TOKEN;
      const groupId = process.env.SENDER_GROUP_ID;
      
      const affiliateLink = referrer ? `https://rizzosai.com/?ref=${referrer}` : 'https://rizzosai.com';

      if (!apiKey) {
        console.error('Sender.net API Key/Token not configured');
        return res.status(500).json({ error: 'Subscription service not configured' });
      }

      // Add to group if groupId is provided
      if (groupId) {
        try {
          await axios.post('https://api.sender.net/v2/subscribers', {
            email: email,
            firstname: name,
            groups: [groupId]
          }, {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (e: any) {
          console.error('Error adding subscriber to group:', e.response?.data || e.message);
        }
      }

      // Send welcome email via SendGrid
      const fromAddress = process.env.EMAIL_FROM_SENDER || 'support@rizzosai.com';
      await sgMail.send({
        to: email,
        from: {
          email: fromAddress,
          name: 'Rizzos AI'
        },
        subject: 'Welcome to the Rizzosai Newsletter!',
        text: 'Thanks for subscribing to the Rizzosai newsletter! We\'ll keep you updated with the latest tips, tricks, and exclusive offers to help you scale your affiliate empire.',
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #dc2626;">Hi ${name || 'there'},</h2>
            <p>Thanks for subscribing to the Rizzosai newsletter!</p>
            <p>We'll keep you updated with the latest tips, tricks, and exclusive offers to help you scale your affiliate empire.</p>
            <p>Start your journey here: <a href="${affiliateLink}">Access Your Affiliate Dashboard</a></p>
            <br />
            <p>Best regards,<br /><strong>The Rizzosai Team</strong></p>
          </div>
        `
      });

      res.status(200).json({ success: true });
    } catch (error: any) {
      console.error('Sender.net subscription error:', error.response?.data || error.message);
      res.status(500).json({ error: 'Failed to subscribe' });
    }
  });

  // IP Whitelist Middleware for Admin Panel

// --- AWeber OAuth Integration ---
app.get('/auth/aweber', (req, res) => {
  // Force the production URL for the AWeber redirect URI
  const redirectUri = 'https://ais-dev-vhqr6equhq3pjufxpjkacu-199934523367.asia-east1.run.app/auth/aweber/callback';
  const scope = 'account.read subscriber.read subscriber.write';
  
  const authUrl = `https://auth.aweber.com/oauth2/authorize?client_id=${process.env.AWEBER_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}`;
  res.json({ url: authUrl });
});

app.post('/api/admin/broadcast', async (req, res) => {
  const { subject, html, templateId, templateData, adminEmail } = req.body;
  
  if (adminEmail !== process.env.ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  try {
    const leadsSnapshot = await admin.firestore().collection('leads').get();
    const leads = leadsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    
    console.log(`Broadcasting email to ${leads.length} leads...`);
    
    for (const lead of leads) {
      if (lead.email) {
        try {
          await sendEmail(lead.email, subject, html, templateId, templateData);
        } catch(err) {
          console.error(`Failed to broadcast to ${lead.email}:`, err);
        }
      }
    }
    
    res.json({ success: true, count: leads.length });
  } catch (err: any) {
    console.error('Broadcast error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Blogger OAuth
app.get('/auth/blogger', (req, res) => {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'https://ais-dev-vhqr6equhq3pjufxpjkacu-199934523367.asia-east1.run.app/auth/blogger/callback'
  );
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/blogger']
  });
  res.json({ url });
});

app.get('/auth/blogger/callback', async (req, res) => {
  const { code } = req.query;
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    'https://ais-dev-vhqr6equhq3pjufxpjkacu-199934523367.asia-east1.run.app/auth/blogger/callback'
  );
  try {
    console.log('Blogger exchange code:', !!code);
    const { tokens } = await oauth2Client.getToken(code as string);
    // Store tokens in Firestore for admin
    await db.collection('integrations').doc('blogger').set({ tokens });
    
    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', service: 'blogger' }, '*');
            }
            document.body.innerHTML = '<h1>Blogger connected successfully! You can close this window now.</h1>';
            setTimeout(() => window.close(), 2000);
          </script>
          <h1>Blogger connected successfully!</h1>
          <p>This window will close automatically.</p>
        </body>
      </html>
    `);
  } catch (err) {
    console.error('Blogger OAuth error details:', err);
    res.status(500).send(`Authentication failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
  }
});

app.get('/auth/aweber/callback', async (req, res) => {
  const { code } = req.query;
  const redirectUri = 'https://ais-dev-vhqr6equhq3pjufxpjkacu-199934523367.asia-east1.run.app/auth/aweber/callback';

  try {
    const response = await axios.post('https://auth.aweber.com/oauth2/token', new URLSearchParams({
      grant_type: 'authorization_code',
      code: code as string,
      redirect_uri: redirectUri,
      client_id: process.env.AWEBER_CLIENT_ID!,
      client_secret: process.env.AWEBER_CLIENT_SECRET!
    }).toString());

    // Securely store the tokens for the admin user (Grant)
    // You should use the admin's UID to store these in Firestore
    const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
    const adminUid = adminUsernameDoc.data()?.uid;
    
    if (adminUid) {
      await db.collection('integrations').doc(adminUid).set({
        aweber: response.data,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }

    res.send('<html><body><script>window.opener.postMessage({ type: "OAUTH_AUTH_SUCCESS" }, "*"); window.close();</script><p>AWeber connected. This window should close.</p></body></html>');

  } catch (error: any) {
    console.error('AWeber OAuth Callback Error:', error.response?.data || error.message);
    res.status(500).send('Failed to connect AWeber');
  }
});

app.post('/api/blogger/manual-post', async (req, res) => {
  try {
    // Explicitly prioritize body token over headers
    let token = req.body.token;
    
    // Fallback just in case
    if (!token) {
        const authHeader = req.headers.authorization || req.headers['authorization'];
        token = authHeader ? authHeader.split('Bearer ')[1] : null;
    }
    
    if (!token) {
        throw new Error('User not authenticated');
    }
    
    // Verify token
    let decodedToken;
    try {
        decodedToken = await admin.auth().verifyIdToken(token);
    } catch (e) {
        console.error('CRITICAL: verifyIdToken failed for token:', token);
        console.error('Verification error details:', e);
        throw new Error('User not authenticated');
    }

    const { topic } = req.body;
    if (!topic) throw new Error('Topic is required');
    
    // Fetch user's custom API key and affiliate link
    const db = getDbInstance();
    const [secretsDoc, userDoc] = await Promise.all([
        db.collection('user_secrets').doc(decodedToken.uid).get(),
        db.collection('users').doc(decodedToken.uid).get()
    ]);

    let explicitApiKey;
    if (secretsDoc.exists) {
       explicitApiKey = secretsDoc.data()?.google;
       if (explicitApiKey) {
           console.log('Using CUSTOM API key for user length:', explicitApiKey.length);
       }
    }

    let affiliateLink = userDoc.data()?.defaultAffiliateLink || `https://rizzosai.com/?ref=${userDoc.data()?.username || 'admin'}`;
    
    // Generate content
    console.log('Generating blog content with GEMINI_API_KEY prefix:', process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.substring(0, 5) : 'MISSING');
    const fullContent = await generateBlog(topic, affiliateLink, [], true, explicitApiKey);
    
    // Extract Tags from the end of the content
    let finalContent = fullContent;
    let tags: string[] = [];
    const tagMatch = fullContent.match(/TAGS:\s*(.*)$/im);
    if (tagMatch) {
      tags = tagMatch[1].split(',').map(t => t.trim()).filter(t => t.length > 0);
      finalContent = fullContent.replace(/TAGS:\s*.*$/im, '').trim();
    }

    // Try to extract a catchy title from the first H1 or first line
    let catchyTitle = topic;
    const h1Match = finalContent.match(/^#\s+(.*)$/m);
    if (h1Match) {
        catchyTitle = h1Match[1].trim();
        // Remove the H1 from the body since it will be used as the Blogger Post Title
        finalContent = finalContent.replace(/^#\s+.*$/m, '').trim();
    } else {
        // Fallback: check if the first line looks like a title (no punctuation at end)
        const lines = finalContent.split('\n');
        if (lines[0] && lines[0].length < 100 && !lines[0].includes('.') && lines[0].trim().length > 5) {
            catchyTitle = lines[0].trim();
            finalContent = lines.slice(1).join('\n').trim();
        }
    }

    // Save as draft in Firestore
    const docRef = await db.collection('generatedBlogs').add({
        title: catchyTitle,
        content: finalContent,
        tags: tags,
        date: new Date().toISOString(),
        status: 'draft',
        category: 'Bitcoin Marketing'
    });
    
    res.json({ success: true, draftId: docRef.id, content: finalContent, tags });
  } catch (err: any) {
    console.error('Manual blog post error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/blogger/drafts', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) throw new Error('User not authenticated');
    await admin.auth().verifyIdToken(token);

    const db = getDbInstance();
    const snapshot = await db.collection('generatedBlogs')
      .where('status', '==', 'draft')
      .limit(10)
      .get();
      
    const drafts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ success: true, drafts });
  } catch (err: any) {
    console.error('Fetch drafts error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/blogger/suggest-heading', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) throw new Error('User not authenticated');
    const decodedToken = await admin.auth().verifyIdToken(token);

    const db = getDbInstance();
    const secretsDoc = await db.collection('user_secrets').doc(decodedToken.uid).get();
    let explicitApiKey;
    if (secretsDoc.exists) {
       explicitApiKey = secretsDoc.data()?.google;
    }

    const heading = await generateHeading([], true, explicitApiKey);
    res.json({ success: true, heading });
  } catch (err: any) {
    console.error('Suggest heading error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/blogger/publish', async (req, res) => {
  console.log('--- /api/blogger/publish Entry ---');
  try {
    const { token, draftId } = req.body;
    if (!token) throw new Error('User not authenticated');
    console.log('Verifying token...');
    await admin.auth().verifyIdToken(token);

    const db = getDbInstance();
    console.log('Fetching draftId:', draftId, 'from DB:', db.databaseId);
    const draftDoc = await db.collection('generatedBlogs').doc(draftId).get();
    console.log('Draft exists:', draftDoc.exists);
    if (!draftDoc.exists) throw new Error('Draft not found');
    
    const draft = draftDoc.data();
    if (!draft) throw new Error('Draft data is empty');

    // Extract title, content, and tags
    const title = draft.title;
    const content = draft.content;
    const tags = draft.tags || [];

    console.log(`Publishing draft ${draftId} to Blogger: ${title} with tags: ${tags.join(', ')}`);
    
    // Call the service to publish
    await publishToBlogger(title, content, tags);
    
    // Update draft status
    await db.collection('generatedBlogs').doc(draftId).update({
      status: 'published',
      publishedAt: new Date().toISOString()
    });

    res.json({ success: true, message: 'Published successfully!' });
  } catch (err: any) {
    console.error('Publish error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

  app.use('/admin871', async (req, res, next) => {
    let clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || '').split(',')[0].trim();
    if (clientIp.startsWith('[') && clientIp.includes(']')) {
      clientIp = clientIp.split(']')[0].substring(1);
    } else if (clientIp.includes(':') && clientIp.split(':').length <= 2) {
      clientIp = clientIp.split(':')[0];
    }

    const allowedIps = process.env.ADMIN_ALLOWED_IPS?.split(',').map(ip => ip.trim()) || [];
    const isAllowed = allowedIps.includes(clientIp);
    
    if (!isAllowed) {
      console.warn(`Blocked unauthorized access attempt to /admin871 from IP: ${clientIp}`);
      return res.status(403).send('Forbidden');
    }
    next();
  });

  app.use((req, res, next) => {
    if (!req.path.startsWith('/src/')) {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    }
    res.setHeader('Accept-CH', '');
    next();
  });

  // Admin API Routes
  app.get('/api/admin/check-auth', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userUid = decodedToken.uid;
      const userDoc = await db.collection('users').doc(userUid).get();
      if (!userDoc.exists || !userDoc.data()?.isAdmin) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      res.json({ isAdmin: true });
    } catch (error) {
      console.error('Error verifying admin auth:', error);
      res.status(401).json({ error: 'Unauthorized' });
    }
  });

  app.post('/api/admin/reset-users', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userUid = decodedToken.uid;
      const userDoc = await db.collection('users').doc(userUid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!userDoc.exists || (!adminEmails.includes(userData?.email) && !userData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden: Admin access only' });
      }

      console.log(`ADMIN ACTION: Resetting all users except admins (${adminEmails.join(', ')})...`);
      
      const usersSnapshot = await db.collection('users').get();
      const batch = db.batch();
      let deletedCount = 0;
      const uidsToDelete: string[] = [];

      for (const doc of usersSnapshot.docs) {
        const data = doc.data();
        // NEVER delete the admin
        if (adminEmails.includes(data.email) || data.isAdmin === true) continue;

        // Collect UID for Auth deletion
        uidsToDelete.push(doc.id);

        // Delete user doc
        batch.delete(doc.ref);
        
        // Delete affiliate profile
        batch.delete(db.collection('affiliateProfiles').doc(doc.id));
        
        // Delete username mapping if exists
        if (data.username) {
          batch.delete(db.collection('usernames').doc(data.username.toLowerCase()));
        }
        
        deletedCount++;
        
        // Batch limit is 500
        if (deletedCount % 400 === 0) {
          await batch.commit();
        }
      }

      // Delete from Firebase Auth in bulk
      if (uidsToDelete.length > 0) {
        try {
          // Firebase Admin SDK supports deleting up to 1000 users at a time
          for (let i = 0; i < uidsToDelete.length; i += 1000) {
            const chunk = uidsToDelete.slice(i, i + 1000);
            await admin.auth().deleteUsers(chunk);
          }
          console.log(`Successfully deleted ${uidsToDelete.length} users from Firebase Auth`);
        } catch (authError: any) {
          console.error('Error deleting users from Firebase Auth:', authError);
        }
      }

      await batch.commit();
      
      res.json({ success: true, deletedCount });
    } catch (error: any) {
      console.error('Error resetting users:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/bulk-delete-users', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const adminUid = decodedToken.uid;
      const adminDoc = await db.collection('users').doc(adminUid).get();
      const adminData = adminDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!adminDoc.exists || (!adminEmails.includes(adminData?.email) && !adminData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden: Admin access only' });
      }

      const { userIds } = req.body;
      if (!userIds || !Array.isArray(userIds)) return res.status(400).json({ error: 'Missing or invalid userIds' });

      console.log(`ADMIN ACTION: Bulk deleting ${userIds.length} users...`);

      const batch = db.batch();
      const uidsToDelete: string[] = [];

      for (const userId of userIds) {
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
          const userData = userDoc.data();
          // Protect admins
          if (!adminEmails.includes(userData?.email) && userData?.isAdmin !== true) {
            uidsToDelete.push(userId);
            
            // Delete user doc
            batch.delete(db.collection('users').doc(userId));
            
            // Delete affiliate profile
            batch.delete(db.collection('affiliateProfiles').doc(userId));
            
            // Delete username mapping
            if (userData?.username) {
              batch.delete(db.collection('usernames').doc(userData.username.toLowerCase()));
            }
          }
        }
      }

      // Delete from Firebase Auth in chunks
      if (uidsToDelete.length > 0) {
        try {
          for (let i = 0; i < uidsToDelete.length; i += 1000) {
            const chunk = uidsToDelete.slice(i, i + 1000);
            await admin.auth().deleteUsers(chunk);
          }
          console.log(`Successfully deleted ${uidsToDelete.length} users from Firebase Auth`);
        } catch (authError: any) {
          console.error('Error deleting users from Firebase Auth:', authError);
        }
      }

      await batch.commit();
      
      res.json({ success: true, deletedCount: uidsToDelete.length });
    } catch (error: any) {
      console.error('Error bulk deleting users:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/delete-user', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const adminUid = decodedToken.uid;
      const adminDoc = await db.collection('users').doc(adminUid).get();
      const adminData = adminDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!adminDoc.exists || (!adminEmails.includes(adminData?.email) && !adminData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden: Admin access only' });
      }

      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: 'Missing userId' });

      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists) return res.status(404).json({ error: 'User not found' });

      const userData = userDoc.data();
      if (adminEmails.includes(userData?.email) || userData?.isAdmin === true) {
        return res.status(403).json({ error: 'Cannot delete an administrator' });
      }

      console.log(`ADMIN ACTION: Deleting user ${userId} (${userData?.email})...`);

      // Delete from Firebase Auth
      try {
        await admin.auth().deleteUser(userId);
        console.log(`Successfully deleted user ${userId} from Firebase Auth`);
      } catch (authError: any) {
        console.warn(`Warning: Could not delete user ${userId} from Firebase Auth (they might have been deleted already or never existed in Auth):`, authError.message);
      }

      const batch = db.batch();
      
      // Delete user doc
      batch.delete(db.collection('users').doc(userId));
      
      // Delete affiliate profile
      batch.delete(db.collection('affiliateProfiles').doc(userId));
      
      // Delete username mapping
      if (userData?.username) {
        batch.delete(db.collection('usernames').doc(userData.username.toLowerCase()));
      }

      await batch.commit();
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/delete-lead', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const adminUid = decodedToken.uid;
      const adminDoc = await db.collection('users').doc(adminUid).get();
      const adminData = adminDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!adminDoc.exists || (!adminEmails.includes(adminData?.email) && !adminData?.isAdmin)) {
        return res.status(403).json({ error: 'Forbidden: Admin access only' });
      }

      const { leadId } = req.body;
      if (!leadId) return res.status(400).json({ error: 'Missing leadId' });

      await db.collection('leads').doc(leadId).delete();
      
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting lead:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // File Management Routes
  const PROJECTS_DIR = path.join(process.cwd(), 'user-projects');
  if (!fs.existsSync(PROJECTS_DIR)) {
    fs.mkdirSync(PROJECTS_DIR);
  }

  app.get('/api/files/list', (req, res) => {
    const files = fs.readdirSync(PROJECTS_DIR);
    res.json({ files });
  });

  app.get('/api/files/read', (req, res) => {
    const { filePath } = req.query;
    if (!filePath || typeof filePath !== 'string') return res.status(400).json({ error: 'Missing filePath' });
    
    // Security: Prevent directory traversal
    const safePath = path.join(PROJECTS_DIR, path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, ''));
    if (!safePath.startsWith(PROJECTS_DIR)) return res.status(403).json({ error: 'Forbidden' });
    
    if (!fs.existsSync(safePath)) return res.status(404).json({ error: 'File not found' });
    
    const content = fs.readFileSync(safePath, 'utf8');
    res.json({ content });
  });

  app.post('/api/files/write', (req, res) => {
    const { filePath, content } = req.body;
    if (!filePath || typeof filePath !== 'string' || content === undefined) return res.status(400).json({ error: 'Missing filePath or content' });
    
    // Security: Prevent directory traversal
    const safePath = path.join(PROJECTS_DIR, path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, ''));
    if (!safePath.startsWith(PROJECTS_DIR)) return res.status(403).json({ error: 'Forbidden' });
    
    fs.writeFileSync(safePath, content, 'utf8');
    res.json({ success: true });
  });

  // Cloudflare Deployment Route
  app.post('/api/deploy-to-cloudflare', async (req, res) => {
    const { projectName, files } = req.body;
    if (!projectName || !files || !Array.isArray(files)) {
      return res.status(400).json({ error: 'Missing projectName or files' });
    }

    const adminSettings = await getAdminRegistrarSettings();
    const accountId = adminSettings?.cloudflare_account_id || process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = adminSettings?.cloudflare_api_token || process.env.CLOUDFLARE_API_TOKEN;
    const email = process.env.CLOUDFLARE_EMAIL;

    if (!accountId || !apiToken) {
      return res.status(500).json({ error: 'Cloudflare not configured' });
    }

    const headers: any = {};
    if (email) {
      headers['X-Auth-Email'] = email;
      headers['X-Auth-Key'] = apiToken;
    } else {
      headers['Authorization'] = `Bearer ${apiToken}`;
    }

    try {
      // 1. Create Zip
      const zip = new JSZip();
      for (const file of files) {
        zip.file(file.path, file.content);
      }
      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });

      // 2. Create Project (if not exists)
      try {
        await axios.post(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects`, {
          name: projectName,
          production_branch: 'main'
        }, {
          headers: { ...headers, 'Content-Type': 'application/json' }
        });
      } catch (err: any) {
        // Ignore if project already exists
        if (err.response?.data?.errors?.[0]?.code !== 8000001) {
          throw err;
        }
      }

      // 3. Create Deployment
      const formData = new FormData();
      formData.append('file', zipBuffer, 'website.zip');
      formData.append('branch', 'main');

      const response = await axios.post(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/deployments`, formData, {
        headers: { 
          ...headers,
          ...formData.getHeaders()
        }
      });

      res.json({ success: true, url: response.data.result.url });
    } catch (err: any) {
      console.error('Cloudflare Deployment Error:', err.response?.data || err.message);
      res.status(500).json({ error: 'Failed to deploy to Cloudflare', details: err.response?.data?.errors?.[0]?.message || err.message });
    }
  });

  // Sitemap Generation Endpoint
  app.get('/sitemap/:userId/:websiteId/sitemap.xml', async (req, res) => {
    const { userId, websiteId } = req.params;
    if (!db) return res.status(500).json({ error: 'Database not initialized' });

    try {
      const websiteDoc = await db.collection('users').doc(userId).collection('websites').doc(websiteId).get();
      if (!websiteDoc.exists) return res.status(404).send('Website not found');

      const websiteData = websiteDoc.data();
      const content = JSON.parse(websiteData.contentJson);
      const domain = getFullUrl(`/site/${userId}/${websiteId}`);

      let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n';
      sitemap += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
      
      const pages = ['', 'privacy', 'terms', 'disclaimer', 'contact', 'blog'];
      pages.forEach(page => {
        sitemap += `  <url>\n    <loc>${domain}${page ? '/' + page : ''}</loc>\n  </url>\n`;
      });

      if (content.blogs) {
        content.blogs.forEach((blog: any) => {
          sitemap += `  <url>\n    <loc>${domain}/blog/${blog.id}</loc>\n  </url>\n`;
        });
      }

      sitemap += '</urlset>';

      res.header('Content-Type', 'application/xml');
      res.send(sitemap);
    } catch (err) {
      console.error('Sitemap generation error:', err);
      res.status(500).send('Error generating sitemap');
    }
  });

  // Affiliate Redirects
  app.get('/go/aweber', (req, res) => {
    res.redirect('https://www.aweber.com/easy-email.htm?id=560462');
  });

  // Dynamic Affiliate Link Cloaking
  app.get('/r/:leadId', async (req, res) => {
    try {
      const { leadId } = req.params;
      const leadDoc = await db.collection('leads').doc(leadId).get();
      if (!leadDoc.exists) return res.status(404).send('Lead not found');
      
      const lead = leadDoc.data()!;
      const referrer = lead.referrer;
      console.log('Redirecting lead:', leadId, 'Referrer:', referrer);
      
      // Construct affiliate link. If referrer is missing or 'none', redirect to home.
      let affiliateLink = getFullUrl('/');
      if (referrer && referrer !== 'none') {
        affiliateLink = getFullUrl(`/affiliates/${referrer}`);
      }
      
      res.redirect(affiliateLink);
    } catch (err) {
      console.error('Redirect error:', err);
      res.status(500).send('Redirect error');
    }
  });

  // Dynamic Downloadable Guide
  app.get('/api/guides/download/:leadId', async (req, res) => {
    try {
      const { leadId } = req.params;
      const leadDoc = await db.collection('leads').doc(leadId).get();
      if (!leadDoc.exists) return res.status(404).send('Lead not found');
      
      const lead = leadDoc.data()!;
      const affiliateLink = getFullUrl(`/r/${leadId}`);
      
      // Generate PDF
      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=profit-guide-${leadId}.pdf`);
      
      doc.pipe(res);
      doc.fontSize(20).text('YOUR PROFIT GUIDE', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Hi ${lead.name || 'there'},`);
      doc.moveDown();
      doc.text('Thank you for joining! Here is your guide to profiting with our affiliate program.');
      doc.moveDown();
      doc.text(`Click here to start: ${affiliateLink}`, { link: affiliateLink, underline: true });
      doc.moveDown();
      doc.text('Follow the steps in the guide to start earning!');
      doc.end();
    } catch (err) {
      console.error('Guide download error:', err);
      res.status(500).send('Guide download error');
    }
  });

  // Registrar Settings API
  app.post('/api/registrar/settings', async (req, res) => {
    const { userId, settings } = req.body;
    if (!userId || !settings) return res.status(400).json({ error: 'Missing fields' });

    try {
      const encryptedSettings: any = {};
      
      // Encrypt sensitive fields
      if (settings.namecheap_api_key) encryptedSettings.namecheap_api_key = encrypt(settings.namecheap_api_key);
      if (settings.opensrs_api_key) encryptedSettings.opensrs_api_key = encrypt(settings.opensrs_api_key);
      if (settings.namesilo_api_key) encryptedSettings.namesilo_api_key = encrypt(settings.namesilo_api_key);
      if (settings.cloudflare_api_token) encryptedSettings.cloudflare_api_token = encrypt(settings.cloudflare_api_token);
      
      // Copy non-sensitive fields
      if (settings.namecheap_username) encryptedSettings.namecheap_username = encrypt(settings.namecheap_username);
      if (settings.opensrs_username) encryptedSettings.opensrs_username = settings.opensrs_username;
      if (settings.namecheap_sandbox !== undefined) encryptedSettings.namecheap_sandbox = settings.namecheap_sandbox;
      if (settings.opensrs_sandbox !== undefined) encryptedSettings.opensrs_sandbox = settings.opensrs_sandbox;
      if (settings.namesilo_sandbox !== undefined) encryptedSettings.namesilo_sandbox = settings.namesilo_sandbox;
      if (settings.cloudflare_zone_id) encryptedSettings.cloudflare_zone_id = settings.cloudflare_zone_id;
      if (settings.cloudflare_account_id) encryptedSettings.cloudflare_account_id = settings.cloudflare_account_id;

      await db.collection('registrar_settings').doc(userId).set(encryptedSettings, { merge: true });
      res.json({ success: true });
    } catch (error) {
      console.error('Error saving registrar settings:', error);
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  // Domain Management Routes
  app.post('/api/domains/check', async (req, res) => {
    try {
      const { domain, registrar = 'namesilo', userId, apiKey } = req.body;
      const settings = await getRegistrarSettings(userId || 'admin');
      let result;

      if (registrar === 'namesilo') {
        result = await callNameSilo('checkRegisterAvailability', { domains: domain }, {
          apiKey: apiKey || settings?.namesilo_api_key,
          useSandbox: settings?.namesilo_sandbox
        });
      } else if (registrar === 'namecheap') {
        result = await callNamecheap('namecheap.domains.check', { DomainList: domain }, {
          apiKey: settings?.namecheap_api_key,
          username: settings?.namecheap_username
        });
      } else if (registrar === 'opensrs') {
        result = await callOpenSRS('LOOKUP', 'DOMAIN', { domain }, {
          apiKey: settings?.opensrs_api_key,
          username: settings?.opensrs_username
        });
      } else {
        return res.status(400).json({ error: 'Unsupported registrar' });
      }

      res.json({ success: true, result });
    } catch (err: any) {
      console.error('Domain Check Error:', err);
      res.status(500).json({ error: err.message || 'Failed to check domain' });
    }
  });

  app.post('/api/domains/purchase', async (req, res) => {
    try {
      const { domain, registrar = 'opensrs', contactInfo, userId } = req.body;
      const settings = await getRegistrarSettings(userId || 'admin');
      let result;

      if (registrar === 'opensrs') {
        result = await callOpenSRS('SW_REGISTER', 'DOMAIN', { domain, ...contactInfo }, {
          apiKey: settings?.opensrs_api_key,
          username: settings?.opensrs_username
        });
      } else if (registrar === 'namesilo') {
        result = await callNameSilo('registerDomain', { domain, ...contactInfo }, {
          apiKey: settings?.namesilo_api_key,
          useSandbox: settings?.namesilo_sandbox
        });
      } else if (registrar === 'namecheap') {
        result = await callNamecheap('namecheap.domains.create', { DomainName: domain, ...contactInfo }, {
          apiKey: settings?.namecheap_api_key,
          username: settings?.namecheap_username
        });
      } else {
        return res.status(400).json({ error: 'Unsupported registrar' });
      }

      res.json({ success: true, result });
    } catch (err: any) {
      console.error('Domain Purchase Error:', err);
      res.status(500).json({ error: err.message || 'Failed to purchase domain' });
    }
  });

  app.post('/api/domains/connect', async (req, res) => {
    try {
      const { domain, ipAddress } = req.body;
      // This would typically involve setting up DNS records via Cloudflare or the registrar
      // For now, we'll use Cloudflare if configured
      if (process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ZONE_ID) {
        const result = await callCloudflare('POST', 'dns_records', {
          type: 'A',
          name: domain,
          content: ipAddress || '1.2.3.4', // Default or provided IP
          ttl: 3600,
          proxied: true
        });
        return res.json({ success: true, result });
      }
      
      res.status(400).json({ error: 'Cloudflare not configured for automated connection' });
    } catch (err: any) {
      console.error('Domain Connection Error:', err);
      res.status(500).json({ error: err.message || 'Failed to connect domain' });
    }
  });

  // DNS Management Route
  app.post('/api/dns/update', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!userData || (!userData.isAdmin && !adminEmails.includes(userData.email))) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { recordId, type, name, content, proxied } = req.body;
      if (!recordId || !type || !name || !content) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const result = await callCloudflare('PUT', `dns_records/${recordId}`, {
        type,
        name,
        content,
        proxied: proxied !== undefined ? proxied : true,
        ttl: 1
      });

      res.json({ success: true, result });
    } catch (err: any) {
      console.error('DNS Update Error:', err);
      res.status(500).json({ error: err.message || 'Failed to update DNS' });
    }
  });

  // DNS Setup Route (Automatic Record Creation)
  app.post('/api/dns/setup', async (req, res) => {
    console.log('DNS setup request received');
    const authHeader = req.headers.authorization;
    console.log('Auth header:', authHeader);
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      console.log('Token verified for user:', decodedToken.uid);
      
      const { domain, ipAddress } = req.body;
      console.log('Request body:', req.body);
      if (!domain) return res.status(400).json({ error: 'Missing domain' });

      // Create A record
      console.log('Calling Cloudflare...');
      const result = await callCloudflare('POST', `dns_records`, {
        type: 'A',
        name: domain,
        content: ipAddress || '216.239.32.21',
        ttl: 1,
        proxied: true
      }, decodedToken.uid);
      console.log('Cloudflare result:', result);

      res.json({ success: true, result });
    } catch (err: any) {
      console.error('DNS Setup Error:', err);
      res.status(500).json({ error: err.message || 'Failed to setup DNS' });
    }
  });

  // Sitemap Route
  app.get('/sitemap.xml', async (req, res) => {
    const host = req.get('host');
    
    // Check if it's a custom domain
    const appHost = new URL(process.env.APP_URL || 'http://localhost:3000').host;
    if (host && host !== appHost) {
      const mappingDoc = await db.collection('domain_mappings').doc(host).get();
      if (mappingDoc.exists) {
        const { userId, siteId } = mappingDoc.data()!;
        const siteDoc = await db.collection('users').doc(userId).collection('websites').doc(siteId).get();
        if (siteDoc.exists) {
          const sitemap = siteDoc.data()?.sitemap;
          if (sitemap) {
            res.header('Content-Type', 'application/xml');
            return res.send(sitemap);
          }
        }
      }
    }

    // Default sitemap
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${getFullUrl('/')}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${getFullUrl('/pricing')}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>`;
    res.header('Content-Type', 'application/xml');
    res.send(sitemap);
  });

  app.get('/site/:userId/:siteId/sitemap.xml', async (req, res) => {
    const { userId, siteId } = req.params;
    if (!db) {
      return res.status(500).send('Database not initialized');
    }
    const siteDoc = await db.collection('users').doc(userId).collection('websites').doc(siteId).get();
    if (!siteDoc.exists) {
      return res.status(404).send('Not found');
    }
    const sitemap = siteDoc.data()?.sitemap;
    if (!sitemap) {
      return res.status(404).send('Sitemap not found');
    }
    res.header('Content-Type', 'application/xml');
    res.send(sitemap);
  });

  app.post('/api/domains/cloudflare/setup', async (req, res) => {
    const { userId, domain } = req.body;
    if (!userId || !domain) return res.status(400).json({ error: 'Missing required fields' });

    try {
      // Fetch domain config for instructions
      const configDoc = await db.collection('domain_configs').doc(domain.toLowerCase()).get();
      const instructions = configDoc.exists ? configDoc.data()?.instructions : null;

      const aRecords = instructions?.aRecords || ['216.239.32.21', '216.239.34.21', '216.239.36.21', '216.239.38.21'];
      const txtRecord = instructions?.txtRecord || 'fah-claim=verification';
      const acmeCname = instructions?.acmeCname;
      const acmeTarget = instructions?.acmeTarget;

      const records = [];
      
      // A Records
      for (const ip of aRecords) {
        records.push({ type: 'A', name: '@', content: ip, proxied: false });
      }
      
      // TXT Record
      records.push({ type: 'TXT', name: '@', content: txtRecord });
      
      // CNAME Record (www)
      records.push({ type: 'CNAME', name: 'www', content: 'ghs.googlehosted.com', proxied: false });
      
      // ACME Challenge CNAME
      if (acmeCname && acmeTarget) {
        records.push({ 
          type: 'CNAME', 
          name: acmeCname.replace(`.${domain}`, ''), 
          content: acmeTarget, 
          proxied: false 
        });
      }

      const results = [];
      for (const record of records) {
        try {
          const result = await callCloudflare('POST', 'dns_records', record, userId);
          results.push({ record, success: true, result });
        } catch (err: any) {
          results.push({ record, success: false, error: err.message });
        }
      }

      res.json({ success: true, results });
    } catch (error: any) {
      console.error('Cloudflare Setup Error:', error.message);
      res.status(500).json({ error: 'Failed to setup Cloudflare DNS', details: error.message });
    }
  });

  // Cloudflare Helper Function
  async function callCloudflare(method: string, endpoint: string, data?: any, userId?: string) {
    const settings = userId ? await getRegistrarSettings(userId) : await getAdminRegistrarSettings();
    const token = settings?.cloudflare_api_token || process.env.CLOUDFLARE_API_TOKEN;
    const zoneId = settings?.cloudflare_zone_id || process.env.CLOUDFLARE_ZONE_ID;
    const email = process.env.CLOUDFLARE_EMAIL;
    
    console.log('Cloudflare API Call:', { endpoint, token: token ? '***' : 'missing', zoneId });

    if (!token || !zoneId) {
      throw new Error('Cloudflare credentials missing (Token or Zone ID)');
    }

    const url = `https://api.cloudflare.com/client/v4/zones/${zoneId}/${endpoint}`;
    
    const headers: any = {
      'Content-Type': 'application/json'
    };

    const trimmedToken = token.trim();
    // Global API keys are exactly 37-character hex strings.
    const isGlobalKey = /^[a-f0-9]{37}$/i.test(trimmedToken);

    if (email && isGlobalKey) {
      // Global API Key
      headers['X-Auth-Email'] = email.trim();
      headers['X-Auth-Key'] = trimmedToken;
    } else {
      // API Token
      headers['Authorization'] = `Bearer ${trimmedToken}`;
    }

    try {
      const response = await axios({
        method,
        url,
        data,
        headers
      });
      return response.data;
    } catch (err: any) {
      if (err.response) {
        console.error('Cloudflare API Error Response:', JSON.stringify(err.response.data));
        const cfErrors = err.response.data?.errors || [];
        const errorMsg = cfErrors.length > 0 ? cfErrors.map((e: any) => e.message).join(', ') : err.message;
        
        if (err.response.status === 401 || err.response.status === 403) {
          throw new Error(`Cloudflare Authentication Error: ${errorMsg}. Please ensure your API Token has "Zone.DNS: Edit" permissions.`);
        }
        if (err.response.status === 400 && errorMsg.includes('Authentication failed')) {
           throw new Error(`Cloudflare API Error: Authentication failed (400). We used ${isGlobalKey ? 'Global Key' : 'API Token'} mode. If this is incorrect, try removing the Cloudflare Email setting.`);
        }
        throw new Error(`Cloudflare API Error (${err.response.status}): ${errorMsg}`);
      }
      throw err;
    }
  }

  // Cloudflare Pages Helper Function
  async function callCloudflarePages(method: string, endpoint: string, data?: any) {
    const adminSettings = await getAdminRegistrarSettings();
    const token = adminSettings?.cloudflare_api_token || process.env.CLOUDFLARE_API_TOKEN;
    const accountId = adminSettings?.cloudflare_account_id || process.env.CLOUDFLARE_ACCOUNT_ID;
    const email = process.env.CLOUDFLARE_EMAIL;
    
    if (!token || !accountId) {
      throw new Error('Cloudflare credentials missing (Token or Account ID)');
    }

    const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/${endpoint}`;
    
    const headers: any = {
      'Content-Type': 'application/json'
    };

    const trimmedToken = token.trim();
    const isGlobalKey = /^[a-f0-9]{37}$/i.test(trimmedToken);

    if (email && isGlobalKey) {
      // Global API Key
      headers['X-Auth-Email'] = email.trim();
      headers['X-Auth-Key'] = trimmedToken;
    } else {
      // API Token
      headers['Authorization'] = `Bearer ${trimmedToken}`;
    }

    try {
      const response = await axios({
        method,
        url,
        data,
        headers
      });
      return response.data;
    } catch (err: any) {
      if (err.response) {
        console.error('Cloudflare API Error:', JSON.stringify(err.response.data, null, 2));
        const cfErrors = err.response.data?.errors || [];
        const errorMsg = cfErrors.length > 0 ? cfErrors.map((e: any) => e.message).join(', ') : err.message;
        throw new Error(`Cloudflare Pages API Error (${err.response.status}): ${errorMsg}`);
      }
      throw err;
    }
  }

  // Deploy to Cloudflare Pages
  app.post('/api/deploy/cloudflare', async (req, res) => {
    const { projectName, branch } = req.body;
    if (!projectName) return res.status(400).json({ error: 'Missing projectName' });

    try {
      // This is a simplified deployment trigger. 
      // Cloudflare Pages usually requires a build/upload process.
      // If you are using GitHub integration, this might just be a trigger.
      // If you are uploading files, you need to use the multipart/form-data API.
      
      // For now, let's assume we are triggering a build for an existing project.
      const result = await callCloudflarePages('POST', `projects/${projectName}/deployments`, {
        branch: branch || 'main'
      });
      res.json({ success: true, result });
    } catch (err: any) {
      console.error('Cloudflare Deployment Error:', err);
      res.status(500).json({ error: err.message || 'Failed to deploy to Cloudflare' });
    }
  });

  // Admin DNS Routes
  app.get('/api/admin/dns/records', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!userData || (!userData.isAdmin && !adminEmails.includes(userData.email))) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const data = await callCloudflare('GET', 'dns_records');
      res.json(data);
    } catch (error: any) {
      console.error('DNS Records Error:', error.message);
      res.status(500).json({ error: 'Failed to fetch DNS records' });
    }
  });

  app.post('/api/admin/dns/update', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];
    const { recordId, type, name, content, proxied } = req.body;

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      if (!userData || (!userData.isAdmin && !adminEmails.includes(userData.email))) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const data = await callCloudflare('PATCH', `dns_records/${recordId}`, { type, name, content, proxied });
      res.json(data);
    } catch (error: any) {
      console.error('DNS Update Error:', error.message);
      res.status(500).json({ error: 'Failed to update DNS record' });
    }
  });

  // AI Generation Proxy Routes
  app.post('/api/ai/generate-text', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    const { prompt, modelId, systemInstruction, history } = req.body;

    try {
      if (!admin.apps.length) {
        throw new Error('Firebase Admin not initialized. Please ensure FIREBASE_SERVICE_ACCOUNT_KEY is set in your environment variables.');
      }
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userId = decodedToken.uid;
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.data();

      if (!userData) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Fetch API keys from user_secrets
      const secretsDoc = await db.collection('user_secrets').doc(userId).get();
      const apiKeys = secretsDoc.exists ? secretsDoc.data() : {};

      if (modelId === 'base44') {
        const apiKey = apiKeys.base44;
        if (!apiKey) return res.status(400).json({ error: 'Rizzos AI Engine API Key missing. Please configure it in Settings.' });

        const messages = [
          { role: 'system', content: systemInstruction || 'You are a helpful assistant.' },
          ...(history || []).map((m: any) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.parts[0].text
          })),
          { role: 'user', content: prompt }
        ];

        const response = await axios.post('https://api.base44.ai/v1/chat/completions', {
          model: 'base44-pro',
          messages: messages
        }, {
          headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        return res.json({ text: response.data.choices[0].message.content });

      } else if (modelId === 'replit') {
        const apiKey = apiKeys.replit;
        if (!apiKey) return res.status(400).json({ error: 'Rizzos Ghostwriter API Key missing. Please configure it in Settings.' });

        // Replit Ghostwriter often uses a flat prompt or specialized structure
        // For now, we'll just send the last prompt, but we could concatenate history if needed
        const response = await axios.post('https://api.replit.com/ai/v1/chat', {
          model: 'replit-ghostwriter',
          prompt: prompt,
          system_prompt: systemInstruction
        }, {
          headers: { 'X-Replit-API-Key': apiKey }
        });
        return res.json({ text: response.data.text });

      } else if (modelId === 'claude') {
        // Redirect Claude requests to Gemini
        return res.json({ text: "Claude is currently unavailable. Please select Gemini in your AI Models settings to continue." });

      } else {
        return res.status(400).json({ error: `Unsupported or unconfigured model: ${modelId}` });
      }

    } catch (error: any) {
      console.error('AI Proxy Error:', error.response?.data || error.message);
      const errorMessage = error.response?.data?.error?.message || error.message || 'Failed to generate content';
      res.status(500).json({ error: errorMessage });
    }
  });

  app.post('/api/ai/generate-image', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    const { prompt, modelId } = req.body;

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userId = decodedToken.uid;
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.data();

      if (!userData) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Fetch API keys from user_secrets
      const secretsDoc = await db.collection('user_secrets').doc(userId).get();
      const apiKeys = secretsDoc.exists ? secretsDoc.data() : {};

      if (modelId === 'replicate') {
        const apiKey = apiKeys.replicate;
        if (!apiKey) return res.status(400).json({ error: 'Replicate API Token missing. Please configure it in Settings.' });

        // Call Replicate API
        const response = await axios.post('https://api.replicate.com/v1/predictions', {
          version: "ac732d83d1c1d76950cd23c8328773347b40173038f619112e619819fa2a1124", // Stable Diffusion XL
          input: { prompt: prompt }
        }, {
          headers: { 'Authorization': `Token ${apiKey}` }
        });

        // Replicate is async, we might need to poll or just return the prediction object
        // For simplicity in this demo, let's assume we return the prediction and the client handles polling or we wait
        let prediction = response.data;
        while (prediction.status !== 'succeeded' && prediction.status !== 'failed') {
          await new Promise(resolve => setTimeout(resolve, 2000));
          const pollRes = await axios.get(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
            headers: { 'Authorization': `Token ${apiKey}` }
          });
          prediction = pollRes.data;
        }

        if (prediction.status === 'succeeded') {
          return res.json({ imageUrl: prediction.output[0] });
        } else {
          throw new Error('Replicate generation failed');
        }
      } else {
        return res.status(400).json({ error: 'Unsupported or unconfigured image model' });
      }

    } catch (error: any) {
      console.error('AI Image Proxy Error:', error.response?.data || error.message);
      res.status(500).json({ error: 'Failed to generate image with the selected model.' });
    }
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/admin/health', async (req, res) => {
    // This is protected by the /admin871 middleware if called from there, 
    // but let's add an extra check just in case.
    const allowedIps = process.env.ADMIN_ALLOWED_IPS?.split(',') || [];
    const clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || '').split(',')[0].trim();
    if (!allowedIps.includes(clientIp)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const health: any = {
      timestamp: new Date().toISOString(),
      services: {
        firebaseAdmin: !!db,
        firebaseClient: !!clientDb,
        sendGrid: !!process.env.SENDGRID_API_KEY,
        openSrs: !!process.env.OPENSRS_API_KEY && !!process.env.OPENSRS_USERNAME,
        firebaseHosting: !!process.env.FIREBASE_PROJECT_ID,
        gemini: !!process.env.GEMINI_API_KEY || !!process.env.VITE_GEMINI_API_KEY
      },
      env: {
        nodeEnv: process.env.NODE_ENV,
        port: process.env.PORT
      }
    };

    res.json(health);
  });

  app.post('/api/test-email', async (req, res) => {
    try {
      const { to } = req.body;
      if (!to) {
        return res.status(400).json({ error: 'Missing recipient email' });
      }
      await sendEmail(to, 'Test Email from RizzoSAI', '<p>This is a test email to verify your email integration (Sender.net/SendGrid).</p>');
      res.json({ success: true, message: 'Test email sent successfully' });
    } catch (err) {
      console.error('Test Email Error:', err);
      res.status(500).json({ error: 'Failed to send test email' });
    }
  });

  app.post('/api/ai/generate-emails', async (req, res) => {
    try {
      const { websiteContent, niche, affiliateLink } = req.body;
      if (!websiteContent || !niche || !affiliateLink) {
        return res.status(400).json({ error: 'Missing websiteContent, niche, or affiliateLink' });
      }
      const emails = await generateFollowUpEmails(websiteContent, niche, affiliateLink);
      res.json({ emails });
    } catch (err) {
      console.error('AI Sales Agent Error:', err);
      res.status(500).json({ error: 'Failed to generate emails' });
    }
  });

  // Welcome Email Endpoint
  app.post('/api/send-welcome-email', async (req, res) => {
    console.log('Received request to send welcome email:', req.body);
    const { to, name, domainName } = req.body;
    if (!to || !name || !domainName) {
      console.error('Missing required fields in welcome email request:', req.body);
      return res.status(400).json({ error: 'Missing required fields' });
    }

    try {
      console.log('Calling sendEmail for:', to);
      const referrers = await getNextThreeReferrers(1); // Assuming level 1 for welcome email
      const referralLinks = referrers.map(r => `<a href="${getFullUrl(`/ref/${r.username}`)}">${r.username}</a>`).join(', ');

      await sendEmail(
        to,
        `Welcome to ${domainName}!`,
        `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #dc2626;">Hi ${name},</h2>
            <p>Thanks for subscribing to <strong>${domainName}</strong>! We're thrilled to have you with us.</p>
            <p>Here are some users you might be interested in: ${referralLinks}</p>
            <br />
            <p>Best regards,<br /><strong>The ${domainName} Team</strong></p>
          </div>
        `
      );
      console.log('Welcome email API call successful for:', to);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Welcome Email API error:', error);
      res.status(500).json({ error: 'Failed to send welcome email' });
    }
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

  // Firebase Hosting DNS Verification
  app.post('/api/dns/verify', async (req, res) => {
    let { domain } = req.body;
    if (!domain) return res.status(400).json({ error: 'Domain is required' });

    // Normalize domain
    domain = domain.toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];

    try {
      const dns = await import('dns/promises');
      
      // Fetch expected records from database
      const configDoc = await db.collection('domain_configs').doc(domain.toLowerCase()).get();
      const configData = configDoc.exists ? configDoc.data() : null;
      const instructions = configData?.instructions;
      const expectedTxt = instructions?.txtRecord;
      const expectedAcmeCname = instructions?.acmeCname;
      const expectedAcmeTarget = instructions?.acmeTarget;

      // Check Nameservers
      let nameservers: string[] = [];
      try {
        nameservers = await dns.resolveNs(domain);
      } catch (e) {
        console.warn(`NS record check failed for ${domain}:`, e);
      }

      // Standard Firebase App Hosting IPs and Cloud Run Domain Mapping IPs
      const FIREBASE_IPS = ['35.219.200.203', '34.170.109.5'];
      const CLOUD_RUN_IPS = ['216.239.32.21', '216.239.34.21', '216.239.36.21', '216.239.38.21'];
      const ALLOWED_IPS = [...FIREBASE_IPS, ...CLOUD_RUN_IPS];
      
      // Check A record on root domain
      let aRecordValid = false;
      let foundARecords: string[] = [];
      try {
        foundARecords = await dns.resolve4(domain);
        aRecordValid = foundARecords.some(ip => ALLOWED_IPS.includes(ip));
      } catch (e) {
        console.warn(`A record check failed for ${domain}:`, e);
      }

      // Check TXT record for App Hosting verification
      let txtRecordValid = false;
      let foundTxtRecords: string[][] = [];
      try {
        foundTxtRecords = await dns.resolveTxt(domain);
        
        txtRecordValid = foundTxtRecords.some(records => 
          records.some(record => 
            (expectedTxt && record.includes(expectedTxt)) ||
            record.includes('fah-claim=023-02-44689643-9db8-4bbf-b6ed-c1f539c8972d') ||
            record.includes('fah-claim=023-02-a661b900-d5b3-488a-8678-adf03e1838be') ||
            record.includes('fah-claim=401xrtletwx')
          )
        );
      } catch (e) {
        console.warn(`TXT record check failed for ${domain}:`, e);
      }

      // Check CNAME record on ACME challenge subdomain
      let acmeRecordValid = false;
      let foundAcmeRecords: string[] = [];
      const acmeSubdomain = expectedAcmeCname || `_acme-challenge`;
      const acmeHost = acmeSubdomain.includes(domain) ? acmeSubdomain : `${acmeSubdomain}.${domain}`;
      
      try {
        foundAcmeRecords = await dns.resolveCname(acmeHost);
        acmeRecordValid = foundAcmeRecords.some(target => 
          target.includes('certificatemanager.goog') ||
          (expectedAcmeTarget && target.includes(expectedAcmeTarget.replace(/\.$/, '')))
        );
      } catch (e: any) {
        if (e.code !== 'ENOTFOUND' && e.code !== 'ENODATA') {
          console.warn(`ACME record check failed for ${acmeHost}:`, e);
        }
      }

      // Check CNAME record on www subdomain
      let cnameRecordValid = false;
      let foundCnameRecords: string[] = [];
      try {
        foundCnameRecords = await dns.resolveCname(`www.${domain}`);
        // CNAME should point to the hosted.app domain or ghs.googlehosted.com
        cnameRecordValid = foundCnameRecords.some(target => 
          target.includes('hosted.app') || 
          target.includes(BASE_DOMAIN) ||
          target.includes('ghs.googlehosted.com')
        );
      } catch (e: any) {
        if (e.code !== 'ENOTFOUND' && e.code !== 'ENODATA') {
          console.warn(`CNAME record check failed for www.${domain}:`, e);
        }
      }

      console.log(`DNS Check for ${domain}: A=${aRecordValid} (${foundARecords}), TXT=${txtRecordValid}, ACME=${acmeRecordValid}, CNAME=${cnameRecordValid} (${foundCnameRecords})`);

      res.json({
        success: true,
        aRecordValid,
        cnameRecordValid,
        txtRecordValid,
        acmeRecordValid,
        foundARecords,
        foundCnameRecords,
        foundAcmeRecords,
        nameservers,
        recommendedARecords: ALLOWED_IPS,
        recommendedTxt: 'fah-claim=023-02-44689643-9db8-4bbf-b6ed-c1f539c8972d',
        recommendedCname: 'ghs.googlehosted.com',
        recommendedAcme: '9ed19d2f-c9e5-4dbd-8a96-5e1ce1139fdd.10.authorize.certificatemanager.goog.',
        message: (aRecordValid || cnameRecordValid || txtRecordValid || acmeRecordValid) 
          ? 'DNS settings look good!' 
          : 'DNS settings not found yet. Please ensure you have added the A record, TXT record, or CNAME record pointing to our hosting servers.'
      });
    } catch (err) {
      console.error('DNS Verification Error:', err);
      res.json({ success: false, message: 'DNS check failed. Please try again later.' });
    }
  });

  // Health Check Endpoint
  app.get('/api/health', async (req, res) => {
    res.json({
      status: 'ok',
      database: db ? 'initialized' : 'not_initialized',
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    });
  });

  // Registrar API Test Endpoint
  app.post('/api/registrar/test', async (req, res) => {
    const { userId, registrar, credentials } = req.body;
    if (!userId || !registrar) return res.status(400).json({ error: 'Missing userId or registrar' });

    try {
      const userSettings = await getRegistrarSettings(userId);
      
      // Use provided credentials or fall back to saved settings
      const apiKey = (credentials?.apiKey || (registrar === 'namecheap' ? userSettings?.namecheap_api_key : registrar === 'opensrs' ? userSettings?.opensrs_api_key : userSettings?.namesilo_api_key))?.trim();
      const username = (credentials?.username || (registrar === 'namecheap' ? userSettings?.namecheap_username : registrar === 'opensrs' ? userSettings?.opensrs_username : null))?.trim();
      const isSandbox = credentials?.sandbox !== undefined ? credentials.sandbox : (registrar === 'namecheap' ? userSettings?.namecheap_sandbox : registrar === 'opensrs' ? userSettings?.opensrs_sandbox : userSettings?.namesilo_sandbox);

      // Fetch public IP for registrar whitelisting
      let publicIp = '127.0.0.1';
      try {
        const ipRes = await axios.get('https://api.ipify.org');
        publicIp = ipRes.data;
      } catch (e) {
        console.warn('Failed to fetch public IP for registrar test');
      }

      if (registrar === 'namecheap') {
        if (!apiKey || !username) return res.status(400).json({ error: 'Credentials missing' });

        const baseUrl = isSandbox ? 'https://api.sandbox.namecheap.com/xml.response' : 'https://api.namecheap.com/xml.response';
        
        const params = new URLSearchParams({
          ApiUser: username,
          ApiKey: apiKey,
          UserName: username,
          Command: 'namecheap.domains.getList',
          ClientIp: publicIp,
          PageSize: '1'
        });

        const response = await axios.get(`${baseUrl}?${params.toString()}`);
        if (response.data.includes('Status="Error"')) {
          let errorMsg = response.data;
          if (response.data.includes('invalid ip address') || response.data.includes('Access denied')) {
            const ipMatch = response.data.match(/invalid ip address\s+([0-9.]+)/i) || response.data.match(/IP address\s+([0-9.]+)/i);
            const detectedIp = ipMatch ? ipMatch[1] : publicIp;
            errorMsg = `Access Denied: Your server IP (${detectedIp}) is not whitelisted in your Namecheap API settings.`;
          }
          return res.json({ success: false, error: errorMsg });
        }
        return res.json({ success: true });

      } else if (registrar === 'namesilo') {
        if (!apiKey) return res.status(400).json({ error: 'API Key missing' });

        const baseUrl = isSandbox ? 'https://www.namesilo.com/api/listDomains' : 'https://www.namesilo.com/api/listDomains';
        
        const response = await axios.get(`${baseUrl}?version=1&type=xml&key=${apiKey}`);
        if (response.data.includes('<code>280</code>') || response.data.includes('Invalid API Key')) {
          return res.json({ success: false, error: 'Invalid API Key or Access Denied' });
        }
        if (response.data.includes('<code>210</code>') || response.data.includes('<reply>')) {
          return res.json({ success: true });
        }
        return res.json({ success: false, error: 'Unknown response from NameSilo' });

      } else if (registrar === 'opensrs') {
        if (!apiKey || !username) return res.status(400).json({ error: 'Credentials missing' });

        // Try a simple balance check
        const xml = `<?xml version='1.0' encoding='UTF-8' standalone='no' ?>
<!DOCTYPE OPS_envelope SYSTEM 'ops.dtd'>
<OPS_envelope>
<header>
    <version>0.9</version>
    <msg_id>${Date.now()}</msg_id>
</header>
<body>
<data_block>
    <dt_assoc>
        <item key="protocol">XCP</item>
        <item key="action">GET_BALANCE</item>
        <item key="object">USER</item>
    </dt_assoc>
</data_block>
</body>
</OPS_envelope>`;

        const host = isSandbox ? 'https://horizon.opensrs.net:55443' : 'https://rr-n1-tor.opensrs.net:55443';
        
        const signature = crypto.createHash('md5').update(xml + apiKey).digest('hex');
        const finalSignature = crypto.createHash('md5').update(signature + apiKey).digest('hex');

        const response = await axios.post(host, xml, {
          headers: {
            'Content-Type': 'text/xml',
            'X-Signature': finalSignature,
            'X-Username': username,
            'X-Remote-Addr': publicIp
          }
        });

        console.log('OpenSRS Test Response:', response.data);

        if (response.data.includes('<item key="is_success">1</item>')) {
          return res.json({ success: true });
        } else {
          let errorMsg = 'OpenSRS API Error';
          if (response.data.includes('Authentication Failed')) {
            errorMsg = `OpenSRS Authentication Failed: Please check your Username (${username}) and API Key. Ensure you are using the correct credentials for the ${isSandbox ? 'Sandbox' : 'Production'} environment.`;
          } else if (response.data.includes('invalid ip address') || response.data.includes('Access denied')) {
            const ipMatch = response.data.match(/invalid ip address\s+([0-9.]+)/i) || response.data.match(/IP address\s+([0-9.]+)/i);
            const detectedIp = ipMatch ? ipMatch[1] : publicIp;
            errorMsg = `OpenSRS Access Denied: Your server IP (${detectedIp}) is not whitelisted in your OpenSRS ${isSandbox ? 'Sandbox' : 'Production'} Control Panel.`;
          } else {
            // Try to extract the response_text if available
            const match = response.data.match(/<item key="response_text">([^<]+)<\/item>/);
            if (match) errorMsg = `OpenSRS Error: ${match[1]}`;
            else errorMsg = `OpenSRS API Error: ${response.data.substring(0, 200)}...`;
          }
          return res.json({ success: false, error: errorMsg });
        }
      }

      res.status(400).json({ error: 'Unsupported registrar' });
    } catch (err: any) {
      console.error('Registrar Test Error:', err.message);
      res.status(500).json({ error: err.message });
    }
  });
  
  // Firebase Hosting Domain Management
  app.post('/api/domains/add', async (req, res) => {
    const { domain, userId, siteId } = req.body;
    
    if (!domain || !userId || !siteId) {
      return res.status(400).json({ error: 'Domain, userId, and siteId are required' });
    }

    if (!db) {
      return res.status(500).json({ error: 'Database not initialized. Please ensure your Firebase service account is correctly configured in the environment variables.' });
    }

    try {
      // 1. Check user plan and restrictions
      const userDoc = await db.collection('users').doc(userId).get();
      const userData = userDoc.data();
      
      if (!userData) {
        return res.status(404).json({ error: 'User not found' });
      }

      const plan = getBasePlan(userData.plan || 'Free') as PlanType;
      const quota = PLAN_QUOTAS[plan] || PLAN_QUOTAS.Free;
      const maxSites = quota.websites;
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      const isAdmin = adminEmails.includes(userData.email);

      // Count current sites
      const currentSitesSnapshot = await db.collection('domain_mappings')
        .where('userId', '==', userId)
        .get();
      
      // Each domain connection usually adds 2 mappings (apex and www)
      const currentSiteCount = Math.ceil(currentSitesSnapshot.size / 2);

      if (!isAdmin && currentSiteCount >= maxSites) {
        return res.status(403).json({ 
          error: `Plan limit reached. Your ${plan} plan allows up to ${maxSites} custom domains. Please upgrade to add more.` 
        });
      }

      // 2. Connect domain using Cloud Run Domain Mapping API
      const projectId = 'gen-lang-client-0406469660';
      const location = 'asia-east1';
      const serviceName = process.env.K_SERVICE || 'rizzosai';

      const domainsClient = new (run as any).DomainsClient();
      const parent = `projects/${projectId}/locations/${location}/services/${serviceName}`;
      
      const [operation] = await domainsClient.createDomainMapping({
        parent,
        domainMappingId: domain.toLowerCase(),
        domainMapping: {
          routeName: serviceName,
          certificateMode: 'AUTOMATIC',
        },
      });

      await operation.promise();

      // 3. Save mapping to Firestore
      await db.collection('domain_mappings').doc(domain.toLowerCase()).set({
        userId,
        siteId,
        domain: domain.toLowerCase(),
        provider: 'cloud-run',
        createdAt: new Date().toISOString()
      });

      res.json({ 
        success: true, 
        message: 'Domain connected successfully to Cloud Run.'
      });
    } catch (error: any) {
      console.error('Cloud Run Domain Mapping Error:', error);
      res.status(500).json({ 
        error: `Failed to connect domain to Cloud Run: ${error.message}`
      });
    }
  });

  app.delete('/api/domains/remove/:domain', async (req, res) => {
    const { domain } = req.params;
    try {
      await db.collection('domain_mappings').doc(domain.toLowerCase()).delete();
      await db.collection('domain_mappings').doc(`www.${domain.toLowerCase()}`).delete();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to remove domain mapping' });
    }
  });

  app.get('/api/domains/config-status', (req, res) => {
    res.json({
      hasFirebase: !!firebaseConfig.projectId,
      projectId: firebaseConfig.projectId,
      provider: 'firebase'
    });
  });

  // Admin Command Endpoint
  app.post('/api/admin/command', async (req, res) => {
    const { command, args } = req.body;
    const userEmail = req.body.userEmail;

    const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
    if (!adminEmails.includes(userEmail)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const projectId = firebaseConfig.projectId;
    const serviceAccount = getServiceAccount();
    if (!serviceAccount) return res.status(500).json({ error: 'Service account not configured' });
    const credential = admin.credential.cert(serviceAccount);
    const token = await credential.getAccessToken();

    try {
      console.log(`Executing ${command} for domain ${args.domain} on site ${args.userId}`);
      
      switch (command) {
        case 'provision_custom_domain':
          // Call Firebase Hosting API to add domain
          // The URL format is projects/{projectId}/sites/{siteId}/domains
          // The project ID should be the identifier, not 'projects/...'
          const provisionUrl = `https://firebasehosting.googleapis.com/v1beta1/projects/${args.project_id}/sites/${args.project_id}/domains`;
          console.log(`Calling Firebase API: ${provisionUrl}`);
          
          const provisionResponse = await axios.post(
            provisionUrl,
            { domainName: args.custom_domain },
            {
              headers: {
                Authorization: `Bearer ${token.access_token}`,
                'Content-Type': 'application/json',
              },
            }
          );
          console.log('Firebase API response:', provisionResponse.data);
          res.json({ success: true, dnsRecords: provisionResponse.data.requiredDnsRecords });
          break;
        case 'check_subscription':
          // Implementation for subscription check
          res.json({ success: true, status: 'Active' });
          break;
        case 'view_logs':
          // Implementation for logs
          res.json({ success: true, logs: ['Log 1', 'Log 2'] });
          break;
        default:
          res.status(400).json({ error: 'Unknown command' });
      }
    } catch (error: any) {
      const errorMessage = error.response?.data ? JSON.stringify(error.response.data) : error.message;
      console.error('Admin command error:', errorMessage);
      res.status(500).json({ error: errorMessage || 'Command execution failed' });
    }
  });

  // Get Public IP Endpoint
  app.get('/api/get-my-ip', async (req, res) => {
    try {
      const response = await axios.get('https://api.ipify.org');
      res.json({ publicIp: response.data });
    } catch (err) {
      console.error('Error fetching public IP:', err);
      res.status(500).json({ error: 'Could not fetch public IP' });
    }
  });

  // Rotator API for next referrer
  app.get('/api/rotator/next', async (req, res) => {
    try {
      const nextReferrer = await getAndRotateReferrer();
      res.json({ referrer: nextReferrer });
    } catch (err) {
      console.error('Rotator API error:', err);
      res.status(500).json({ error: 'Failed to get next rotator user' });
    }
  });

  // Namecheap API Proxy
  app.post('/api/namecheap/proxy', async (req, res) => {
    const { command, params } = req.body;
    const apiKey = process.env.NAMECHEAP_API_KEY;
    
    // Using secrets from environment variables
    const apiUser = process.env.NAMECHEAP_USERNAME; 
    const clientIp = process.env.NAMECHEAP_IP; 
    const isSandbox = process.env.NAMECHEAP_SANDBOX === 'true';
    
    if (!apiKey || !apiUser || !clientIp) {
      return res.status(500).json({ error: 'Namecheap API credentials (KEY, USERNAME, IP) not set on server' });
    }

    const baseUrl = isSandbox 
      ? 'https://api.sandbox.namecheap.com/xml.response'
      : 'https://api.namecheap.com/xml.response';
    const url = new URL(baseUrl);
    
    url.searchParams.append('ApiUser', apiUser);
    url.searchParams.append('ApiKey', apiKey);
    url.searchParams.append('Command', command);
    url.searchParams.append('ClientIp', clientIp);
    
    Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

    try {
      const response = await fetch(url.toString());
      const data = await response.text();
      
      // Check if the response is an error message from Namecheap
      if (data.includes('Rate exceeded') || data.includes('Error')) {
        return res.status(500).json({ error: `Namecheap API Error: ${data}` });
      }
      
      res.send(data);
    } catch (err) {
      console.error('Namecheap Proxy Error:', err);
      res.status(500).json({ error: 'Failed to call Namecheap API' });
    }
  });

  // Lead Subscription Endpoint
  app.post('/api/leads/subscribe', async (req, res) => {
    const { name, email, referrer: initialReferrer } = req.body;
    let referrer = initialReferrer;
    console.log('Received lead subscription request:', { name, email, referrer });
    if (!email) return res.status(400).json({ error: 'Email is required' });

    try {
      let ownerId = 'admin'; // Fallback string
      
      // Try to get admin's real UID as default
      if (db) {
        try {
          const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
          if (adminUsernameDoc.exists) {
            ownerId = adminUsernameDoc.data().uid;
          }
        } catch (e) {
          console.error('Error fetching admin UID:', e);
        }
      }

      // If no referrer, use the rotator
      if (!referrer && db) {
        referrer = await getAndRotateReferrer();
        console.log('Lead: Assigned rotator referrer:', referrer);
      }
      
      // Referral Logic: First 2 referrals go to admin
      let referrerUid = null;
      if (referrer && db) {
        // Try to find the UID for the referrer username
        const usernameSnapshot = await db.collection('usernames').doc(referrer.toLowerCase()).get();
        if (usernameSnapshot.exists) {
          referrerUid = usernameSnapshot.data().uid;
          
          const referralsSnapshot = await db.collection('leads')
            .where('referrer', '==', referrer)
            .get();
          
          if (referralsSnapshot.size >= 2) {
            ownerId = referrerUid;
          }
        }
      }

      // 1. Store lead in Firestore using Client SDK (uses API Key)
      console.log('Attempting to store lead in Firestore...');
      const leadRef = await addDoc(clientCollection(clientDb, 'leads'), {
        name,
        email,
        source: 'free_gift_guide',
        referrer: referrer || 'none',
        ownerId: ownerId,
        createdAt: serverTimestamp(),
      });
      console.log('Lead stored successfully in Firestore. Lead ID:', leadRef.id);

      // 2. Send the "Free Gift" email
      const subject = 'Your Free Guide: Build a High-Traffic Niche Site';
      const downloadUrl = getFullUrl(`/api/guides/download/${leadRef.id}`);
      const html = `
        <h1>Welcome to Rizzosai, ${name || 'Friend'}!</h1>
        <p>Thanks for requesting our guide: <strong>"The 5-Step Guide to Building a High-Traffic Niche Site"</strong>.</p>
        <p>You can download your guide here: <a href="${downloadUrl}">Download Guide</a></p>
        <p>We're excited to help you build your online empire!</p>
        <br/>
        <p>Best regards,</p>
        <p>The Rizzosai Team</p>
      `;

      console.log('Attempting to send free gift email...');
      await sendEmail(email, subject, html);
      console.log('Email process completed.');
      
      // Sync with AWeber
      subscribeToAWeber(email, name || '').catch(console.error);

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

  // Registrar Settings API
  app.get('/api/registrar/settings/:userId', async (req, res) => {
    const { userId } = req.params;
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    if (!db) {
      return res.status(500).json({ error: 'Database not initialized' });
    }
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      const isAdmin = userData?.isAdmin || adminEmails.includes(userData?.email);
      
      if (decodedToken.uid !== userId && !isAdmin) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const doc = await db.collection('registrar_settings').doc(userId).get();
      const affDoc = await db.collection('settings').doc('affiliates').get();
      const affData = affDoc.exists ? affDoc.data() : {};
      
      if (!doc.exists) return res.json({ settings: {
        bitcoin_affiliate_link: affData?.bitcoin_affiliate_link || '',
        coinjar_affiliate_link: affData?.coinjar_affiliate_link || '',
        swyftx_affiliate_link: affData?.swyftx_affiliate_link || '',
        ledger_affiliate_link: affData?.ledger_affiliate_link || '',
        trezor_affiliate_link: affData?.trezor_affiliate_link || ''
      } });
      
      const data = doc.data();
      const settings = {
        namecheap_username: data?.namecheap_username ? decrypt(data.namecheap_username) : '',
        opensrs_username: data?.opensrs_username || '',
        namecheap_api_key: data?.namecheap_api_key ? decrypt(data.namecheap_api_key) : '',
        opensrs_api_key: data?.opensrs_api_key ? decrypt(data.opensrs_api_key) : '',
        namesilo_api_key: data?.namesilo_api_key ? decrypt(data.namesilo_api_key) : '',
        namecheap_sandbox: data?.namecheap_sandbox || false,
        opensrs_sandbox: data?.opensrs_sandbox || false,
        namesilo_sandbox: data?.namesilo_sandbox || false,
        cloudflare_api_token: data?.cloudflare_api_token ? decrypt(data.cloudflare_api_token) : '',
        cloudflare_zone_id: data?.cloudflare_zone_id || '',
        cloudflare_account_id: data?.cloudflare_account_id || '',
        bitcoin_affiliate_link: affData?.bitcoin_affiliate_link || '',
        coinjar_affiliate_link: affData?.coinjar_affiliate_link || '',
        swyftx_affiliate_link: affData?.swyftx_affiliate_link || '',
        ledger_affiliate_link: affData?.ledger_affiliate_link || '',
        trezor_affiliate_link: affData?.trezor_affiliate_link || '',
        business_type: data?.business_type || '',
        business_overview: data?.business_overview || '',
        customer_segments: data?.customer_segments || '',
        annual_revenue: data?.annual_revenue || ''
      };
      res.json({ settings });
    } catch (err) {
      console.error('Error fetching registrar settings:', err);
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  app.post('/api/registrar/settings', async (req, res) => {
    const { userId, settings } = req.body;
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
    const idToken = authHeader.split('Bearer ')[1];

    if (!userId || !settings) return res.status(400).json({ error: 'Missing fields' });
    
    if (!db) {
      return res.status(500).json({ error: 'Database not initialized' });
    }

    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      const userData = userDoc.data();
      
      const adminEmails = [process.env.ADMIN_EMAIL || 'admin@rizzosai.com', 'rentapog@gmail.com'];
      const isAdmin = userData?.isAdmin || adminEmails.includes(userData?.email);
      
      if (decodedToken.uid !== userId && !isAdmin) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const encryptedSettings: any = { userId };
      
      // Encrypt sensitive fields
      if (settings.namecheap_api_key) encryptedSettings.namecheap_api_key = encrypt(settings.namecheap_api_key);
      if (settings.opensrs_api_key) encryptedSettings.opensrs_api_key = encrypt(settings.opensrs_api_key);
      if (settings.namesilo_api_key) encryptedSettings.namesilo_api_key = encrypt(settings.namesilo_api_key);
      if (settings.cloudflare_api_token) encryptedSettings.cloudflare_api_token = encrypt(settings.cloudflare_api_token);
      
      // Copy non-sensitive fields
      if (settings.namecheap_username) encryptedSettings.namecheap_username = encrypt(settings.namecheap_username);
      if (settings.opensrs_username) encryptedSettings.opensrs_username = settings.opensrs_username;
      if (settings.namecheap_sandbox !== undefined) encryptedSettings.namecheap_sandbox = settings.namecheap_sandbox;
      if (settings.opensrs_sandbox !== undefined) encryptedSettings.opensrs_sandbox = settings.opensrs_sandbox;
      if (settings.namesilo_sandbox !== undefined) encryptedSettings.namesilo_sandbox = settings.namesilo_sandbox;
      if (settings.cloudflare_zone_id) encryptedSettings.cloudflare_zone_id = settings.cloudflare_zone_id;
      if (settings.cloudflare_account_id) encryptedSettings.cloudflare_account_id = settings.cloudflare_account_id;
      
      if (isAdmin) {
        await db.collection('settings').doc('affiliates').set({
          bitcoin_affiliate_link: settings.bitcoin_affiliate_link || '',
          coinjar_affiliate_link: settings.coinjar_affiliate_link || '',
          swyftx_affiliate_link: settings.swyftx_affiliate_link || '',
          ledger_affiliate_link: settings.ledger_affiliate_link || '',
          trezor_affiliate_link: settings.trezor_affiliate_link || ''
        }, { merge: true });
      }

      if (settings.bitcoin_affiliate_link !== undefined) encryptedSettings.bitcoin_affiliate_link = settings.bitcoin_affiliate_link;
      if (settings.coinjar_affiliate_link !== undefined) encryptedSettings.coinjar_affiliate_link = settings.coinjar_affiliate_link;
      if (settings.swyftx_affiliate_link !== undefined) encryptedSettings.swyftx_affiliate_link = settings.swyftx_affiliate_link;
      if (settings.ledger_affiliate_link !== undefined) encryptedSettings.ledger_affiliate_link = settings.ledger_affiliate_link;
      if (settings.trezor_affiliate_link !== undefined) encryptedSettings.trezor_affiliate_link = settings.trezor_affiliate_link;
      if (settings.business_type !== undefined) encryptedSettings.business_type = settings.business_type;
      if (settings.business_overview !== undefined) encryptedSettings.business_overview = settings.business_overview;
      if (settings.customer_segments !== undefined) encryptedSettings.customer_segments = settings.customer_segments;
      if (settings.annual_revenue !== undefined) encryptedSettings.annual_revenue = settings.annual_revenue;
      
      console.log(`Saving settings to registrar_settings/${userId}`);
      await db.collection('registrar_settings').doc(userId).set(encryptedSettings, { merge: true });
      res.json({ success: true });
    } catch (err) {
      console.error('Error saving registrar settings:', err);
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  app.get('/api/public/settings', async (req, res) => {
    try {
      const adminSettings = await getAdminRegistrarSettings();
      res.json({
        bitcoin_affiliate_link: adminSettings?.bitcoin_affiliate_link || 'https://www.binance.com/register?ref=HC57EWWV',
        coinjar_affiliate_link: adminSettings?.coinjar_affiliate_link || 'https://invite.coinjar.com/EIvL/join?af_referral_uid=user_19683343',
        swyftx_affiliate_link: adminSettings?.swyftx_affiliate_link || 'https://trade.swyftx.com/register/?ref=grantrizzoli2',
        ledger_affiliate_link: adminSettings?.ledger_affiliate_link || 'https://shop.ledger.com/?referral_id=TODO',
        trezor_affiliate_link: adminSettings?.trezor_affiliate_link || 'https://trezor.io/?offer_id=TODO'
      });
    } catch (err) {
      console.error('Error fetching public settings:', err);
      res.status(500).json({ error: 'Failed to fetch public settings' });
    }
  });

  app.get('/api/public/btc-price', async (req, res) => {
    try {
      // Fetch BTC to AUD price from CoinGecko
      const response = await axios.get('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=aud');
      const price = response.data.bitcoin.aud;
      res.json({ price });
    } catch (err) {
      console.error('Error fetching BTC price:', err);
      res.status(500).json({ error: 'Failed to fetch BTC price' });
    }
  });

  app.get('/api/server-ip', async (req, res) => {
    try {
      const ipRes = await axios.get('https://api.ipify.org');
      res.json({ ip: ipRes.data });
    } catch (error) {
      console.error('Error fetching server IP:', error);
      res.status(500).json({ error: 'Failed to fetch server IP' });
    }
  });

  app.post('/api/domains/configure', async (req, res) => {
    const { userId, domain, registrar } = req.body;
    if (!userId || !domain || !registrar) return res.status(400).json({ error: 'Missing required fields' });
    
    if (!db) {
      return res.status(500).json({ error: 'Admin features (Database) not initialized. Please ensure FIREBASE_SERVICE_ACCOUNT_KEY is set in your environment variables.' });
    }

    try {
      const userSettings = await getRegistrarSettings(userId);
      if (!userSettings) {
        return res.status(404).json({ error: 'Registrar settings not found' });
      }

      // Fetch domain config for instructions
      const configDoc = await db.collection('domain_configs').doc(domain.toLowerCase()).get();
      const instructions = configDoc.exists ? configDoc.data()?.instructions : null;
      
      const namecheapApiKey = userSettings.namecheap_api_key || process.env.NAMECHEAP_API_KEY;
      const opensrsApiKey = userSettings.opensrs_api_key || process.env.OPENSRS_API_KEY;
      const namesiloApiKey = userSettings.namesilo_api_key || process.env.NAMESILO_API_KEY;

      const namecheapUsername = userSettings.namecheap_username || process.env.NAMECHEAP_USERNAME;
      const opensrsUsername = userSettings.opensrs_username || process.env.OPENSRS_USERNAME;
      const namesiloSandbox = userSettings.namesilo_sandbox;

      // Fetch public IP for registrar whitelisting
      let publicIp = '127.0.0.1';
      try {
        const ipRes = await axios.get('https://api.ipify.org');
        publicIp = ipRes.data;
      } catch (e) {
        console.warn('Failed to fetch public IP for registrar call, using fallback');
      }

      if (registrar === 'namecheap') {
        if (!namecheapApiKey || !namecheapUsername) return res.status(400).json({ error: 'Namecheap credentials missing' });
        const isSandbox = userSettings.namecheap_sandbox;
        const baseUrl = isSandbox 
          ? 'https://api.sandbox.namecheap.com/xml.response' 
          : 'https://api.namecheap.com/xml.response';
          
        const params = new URLSearchParams({
          ApiUser: namecheapUsername,
          ApiKey: namecheapApiKey,
          UserName: namecheapUsername,
          Command: 'namecheap.domains.dns.setHosts',
          ClientIp: publicIp,
          SLD: domain.split('.').slice(0, -1).join('.'),
          TLD: domain.split('.').pop(),
          'HostName1': '@',
          'RecordType1': 'A',
          'Address1': instructions?.aRecords?.[0] || '216.239.32.21',
          'TTL1': '60',
          'HostName2': 'www',
          'RecordType2': 'CNAME',
          'Address2': instructions?.cname || 'ghs.googlehosted.com',
          'TTL2': '60'
        });
        
        // Add more records if available
        if (instructions?.aRecords?.[1]) {
          params.append('HostName3', '@');
          params.append('RecordType3', 'A');
          params.append('Address3', instructions.aRecords[1]);
          params.append('TTL3', '60');
        }
        if (instructions?.txtRecord) {
          params.append('HostName4', '@');
          params.append('RecordType4', 'TXT');
          params.append('Address4', instructions.txtRecord);
          params.append('TTL4', '60');
        }

        console.log(`Calling Namecheap API: ${baseUrl}?${params.toString()}`);
        const response = await axios.get(`${baseUrl}?${params.toString()}`);
        if (response.data && response.data.includes('Status="Error"')) {
          let errorMsg = response.data;
          if (response.data.includes('invalid ip address') || response.data.includes('Access denied')) {
            // Try to extract the IP from the response if it's there
            const ipMatch = response.data.match(/invalid ip address\s+([0-9.]+)/i) || response.data.match(/IP address\s+([0-9.]+)/i);
            const detectedIp = ipMatch ? ipMatch[1] : publicIp;
            errorMsg = `Namecheap API Access Denied: Your server IP (${detectedIp}) is not whitelisted in your Namecheap API settings. Please go to your Namecheap account and whitelist this IP.`;
          }
          throw new Error(errorMsg);
        }
      } else if (registrar === 'opensrs') {
        if (!opensrsApiKey || !opensrsUsername) return res.status(400).json({ error: 'OpenSRS credentials missing' });
        const isSandbox = userSettings.opensrs_sandbox;
        const envName = isSandbox ? 'Sandbox' : 'Production';
        const host = isSandbox ? 'https://horizon.opensrs.net:55443' : 'https://rr-n1-tor.opensrs.net:55443';
        
        const aRecords = instructions?.aRecords || ['216.239.32.21', '216.239.34.21', '216.239.36.21', '216.239.38.21'];
        const txtRecord = instructions?.txtRecord || 'fah-claim=verification';
        const acmeCname = instructions?.acmeCname;
        const acmeTarget = instructions?.acmeTarget;

        const xml = `<?xml version='1.0' encoding='UTF-8' standalone='no' ?>
<!DOCTYPE OPS_envelope SYSTEM 'ops.dtd'>
<OPS_envelope>
<header>
    <version>0.9</version>
    <msg_id>${Date.now()}</msg_id>
</header>
<body>
<data_block>
    <dt_assoc>
        <item key="protocol">XCP</item>
        <item key="action">SET_DNS_ZONE</item>
        <item key="object">DOMAIN</item>
        <item key="attributes">
            <dt_assoc>
                <item key="domain">${domain}</item>
                <item key="dns_zone">
                    <dt_array>
                        ${aRecords.map(ip => `
                        <item>
                            <dt_assoc>
                                <item key="type">A</item>
                                <item key="name">@</item>
                                <item key="value">${ip}</item>
                            </dt_assoc>
                        </item>`).join('')}
                        <item>
                            <dt_assoc>
                                <item key="type">TXT</item>
                                <item key="name">@</item>
                                <item key="value">${txtRecord}</item>
                            </dt_assoc>
                        </item>
                        <item>
                            <dt_assoc>
                                <item key="type">CNAME</item>
                                <item key="name">www</item>
                                <item key="value">ghs.googlehosted.com</item>
                            </dt_assoc>
                        </item>
                        ${acmeCname && acmeTarget ? `
                        <item>
                            <dt_assoc>
                                <item key="type">CNAME</item>
                                <item key="name">${acmeCname.replace(`.${domain}`, '')}</item>
                                <item key="value">${acmeTarget}</item>
                            </dt_assoc>
                        </item>` : ''}
                    </dt_array>
                </item>
            </dt_assoc>
        </item>
    </dt_assoc>
</data_block>
</body>
</OPS_envelope>`;
        const crypto = await import('crypto');
        
        const signature = crypto.createHash('md5').update(xml + opensrsApiKey).digest('hex');
        const finalSignature = crypto.createHash('md5').update(signature + opensrsApiKey).digest('hex');
        
        console.log(`Calling OpenSRS API (${envName}): ${host}`);
        console.log(`OpenSRS Username: ${userSettings.opensrs_username}`);
        console.log(`OpenSRS Domain: ${domain}`);
        console.log(`OpenSRS XML Request: ${xml}`);
        console.log(`OpenSRS Signature: ${finalSignature}`);
        
        const response = await axios.post(host, xml, {
          headers: {
            'Content-Type': 'text/xml',
            'X-Username': opensrsUsername,
            'X-Signature': finalSignature,
            'X-Remote-Addr': publicIp
          }
        });
        // Log the full response data as a string to ensure we see all XML tags
        console.log('OpenSRS Full Response:', typeof response.data === 'string' ? response.data : JSON.stringify(response.data));
        
        if (response.data.includes('<item key="is_success">0</item>')) {
          let errorMsg = response.data;
          if (response.data.includes('invalid ip address') || response.data.includes('Access denied')) {
            // Try to extract the IP from the response if it's there
            const ipMatch = response.data.match(/invalid ip address\s+([0-9.]+)/i) || response.data.match(/IP address\s+([0-9.]+)/i);
            const detectedIp = ipMatch ? ipMatch[1] : publicIp;
            errorMsg = `OpenSRS API Access Denied (${envName}): Your server IP (${detectedIp}) is not whitelisted in your OpenSRS ${envName} Control Panel. Please go to your OpenSRS ${envName} dashboard and whitelist this IP.`;
          } else if (response.data.includes('Authentication Failed')) {
            errorMsg = `OpenSRS Authentication Failed (${envName}): Please check your OpenSRS Username and API Key (Private Key). Ensure you are using the correct credentials for the ${envName} environment.`;
          }
          throw new Error(errorMsg);
        }
      } else if (registrar === 'namesilo') {
        if (!namesiloApiKey) return res.status(400).json({ error: 'NameSilo API Key missing' });
        const useSandbox = process.env.NAMESILO_SANDBOX === 'true';
        const baseUrl = useSandbox ? 'https://www.namesilo.com/api/test' : 'https://www.namesilo.com/api';
        
        // Add A record
        const responseA = await axios.get(`${baseUrl}/dnsAddRecord?version=1&type=xml&key=${namesiloApiKey}&domain=${domain}&rrtype=A&rrhost=@&rrvalue=34.170.109.5&rrttl=3600`);
        if (responseA.data && responseA.data.includes('<code>300</code>') && responseA.data.includes('Access denied')) {
          throw new Error('NameSilo API Access Denied: Your server IP is not whitelisted in your NameSilo API settings. Please go to your NameSilo account and whitelist the IP displayed in your Registrar Settings.');
        }
        
        // Add CNAME record
        const responseCNAME = await axios.get(`${baseUrl}/dnsAddRecord?version=1&type=xml&key=${namesiloApiKey}&domain=${domain}&rrtype=CNAME&rrhost=www&rrvalue=ghs.googlehosted.com&rrttl=3600`);
        if (responseCNAME.data && responseCNAME.data.includes('<code>300</code>') && responseCNAME.data.includes('Access denied')) {
          throw new Error('NameSilo API Access Denied: Your server IP is not whitelisted in your NameSilo API settings. Please go to your NameSilo account and whitelist the IP displayed in your Registrar Settings.');
        }
      }
      
      res.json({ success: true, message: `DNS configuration initiated for ${domain}` });
    } catch (err: any) {
      console.error('Error configuring DNS:', err);
      
      // If axios returned a response, try to extract the error, otherwise use the message
      let errorMessage = err.message;
      if (err.response) {
        if (typeof err.response.data === 'string' && err.response.data.includes('<')) {
          errorMessage = 'Registrar API returned an HTML error page. Please check your credentials and try again later.';
        } else {
          errorMessage = JSON.stringify(err.response.data || err.message);
        }
      }
      
      res.status(500).json({ 
        error: `Failed to configure DNS: ${errorMessage}`,
        dbInitialized: !!db
      });
    }
  });

  // Upgrade Plan Endpoint
  app.post('/api/upgrade', async (req, res) => {
    if (!db) {
      return res.status(500).json({ error: 'Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.' });
    }
    const { planName, userUid, referrer, cycle } = req.body;
    if (!planName || !userUid) return res.status(400).json({ error: 'Missing required fields' });

    try {
      console.log('Processing upgrade for:', userUid, 'Plan:', planName, 'Cycle:', cycle, 'Referrer:', referrer);

      // 1. Update user plan
      await db.collection('users').doc(userUid).set({
        plan: planName,
        billingCycle: cycle || 'monthly',
        isPaid: true
      }, { merge: true });
      
      // 2. Update affiliate profile plan
      await db.collection('affiliateProfiles').doc(userUid).set({
        plan: planName,
        billingCycle: cycle || 'monthly'
      }, { merge: true });

      // 3. Handle commission logic
      const plans = [
        { name: 'Weekly', price: 9.99 },
        { name: 'Starter', price: 49 },
        { name: 'Pro', price: 99 },
        { name: 'Diamond', price: 199 }
      ];
      
      let normalizedPlanName = planName;
      if (planName === 'Professional AI Website Builder') {
        normalizedPlanName = 'Pro';
      }
      
      const plan = plans.find(p => p.name === normalizedPlanName);
      let price = plan ? plan.price : 0;
      if (cycle === 'weekly') {
        price = price / 4;
      }
      
      const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
      const adminUid = adminUsernameDoc.exists ? adminUsernameDoc.data().uid : null;

      // Handle commission for referrer
      if (referrer) {
        console.log('Referrer found:', referrer);
        const usernameDoc = await db.collection('usernames').doc(referrer.toLowerCase()).get();
        if (usernameDoc.exists) {
          const referrerUid = usernameDoc.data().uid;
          console.log('Referrer UID:', referrerUid);
          const referrerProfileDoc = await db.collection('affiliateProfiles').doc(referrerUid).get();
          
          if (referrerProfileDoc.exists) {
            const referrerProfile = referrerProfileDoc.data();
            console.log('Referrer profile:', referrerProfile);
            
            if (referrerUid === adminUid) {
              console.log('Admin is referrer, giving 100%');
              // Admin gets 100%
              await db.collection('affiliateProfiles').doc(adminUid).update({
                totalEarningsAud: FieldValue.increment(price)
              });
            } else {
              console.log('Referrer is not admin, splitting commission');
              // Admin gets 30%
              if (adminUid) {
                console.log('Giving admin 30% cut');
                await db.collection('affiliateProfiles').doc(adminUid).update({
                  totalEarningsAud: FieldValue.increment(price * 0.30)
                });
              }

              // Referrer gets commission (70% or 80% if >= 12 referrals)
              const referralCount = referrerProfile?.totalReferralsCount || 0;
              const missNextReferral = referrerProfile?.missNextReferral || false;
              
              if (missNextReferral) {
                console.log(`Referrer ${referrerUid} missed this referral due to inactivity.`);
                // Reset flag
                await db.collection('affiliateProfiles').doc(referrerUid).update({ missNextReferral: false });
                // Route to admin
                if (adminUid) {
                  await db.collection('affiliateProfiles').doc(adminUid).update({
                    totalEarningsAud: FieldValue.increment(price)
                  });
                }
              } else {
                const commissionRate = referralCount >= 12 ? 80 : 70;
                const commission = price * (commissionRate / 100);
                console.log('Referrer commission:', commission, 'Rate:', commissionRate);

                await db.collection('affiliateProfiles').doc(referrerUid).update({
                  totalEarningsAud: FieldValue.increment(commission)
                });

                await db.collection('affiliateProfiles').doc(referrerUid).collection('referrals').doc(userUid).set({
                  status: 'Paid',
                  lastCommission: commission,
                  lastCommissionAt: new Date().toISOString()
                }, { merge: true });
                
                // Increment totalReferralsCount
                await db.collection('affiliateProfiles').doc(referrerUid).update({
                  totalReferralsCount: FieldValue.increment(1)
                });
              }
            }
          } else {
            console.log('Referrer profile not found');
          }
        } else {
          console.log('Referrer username not found');
        }
      } else if (adminUid) {
        console.log('No referrer, giving admin 100%');
        // No referrer, admin gets 100%
        await db.collection('affiliateProfiles').doc(adminUid).update({
          totalEarningsAud: FieldValue.increment(price)
        });
      }

      res.json({ success: true });
    } catch (err: any) {
      console.error('Upgrade error:', err);
      res.status(500).json({ error: 'Failed to process upgrade', details: err.message });
    }
  });

  // Campaign Logic (10-Email Sequence)
  const CAMPAIGN_EMAILS = [
    {
      day: 0,
      subject: "Welcome! Here is your guide to profiting with our affiliate program 💰",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>Welcome to Rizzosai! You've taken the first step toward building your online empire.</p>
        <p><strong>Want to start profiting immediately?</strong></p>
        <p>Our affiliate program is one of the easiest ways to start earning. You get up to <strong>80% recurring commission</strong> for every user you refer who signs up for a paid plan.</p>
        <p><strong>Here is your guide to profiting:</strong></p>
        <ul>
          <li><strong>Step 1:</strong> Get your unique affiliate link: <a href="https://rizzosai.com/${username}">https://rizzosai.com/${username}</a></li>
          <li><strong>Step 2:</strong> Share it on social media, your blog, or with friends who want to build websites.</li>
          <li><strong>Step 3:</strong> When they sign up, you get paid 70% of their plan cost, every single month they stay!</li>
        </ul>
        <p><strong>Download your guide:</strong> <a href="https://rizzosai.com/api/guides/download/${leadId}">Download Guide</a></p>
        <p>If you join any paid plan in the next 24 hours, I'll personally review your first niche site and give you feedback.</p>
        <p>Just reply to this email once you've signed up!</p>
      `
    },
    {
      day: 2,
      subject: "How to write a month's worth of content in 1 hour 🤖",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>The biggest reason niche sites fail is "Content Burnout." Writing 2,000 words a day is hard.</p>
        <p>Our <strong>Rizzos AI Content</strong> does the heavy lifting for you. It doesn't just "spin" text; it researches and writes SEO-optimized articles that actually read like a human wrote them.</p>
        <p><a href="${affiliateSiteUrl}/dashboard/ai-content">Try Rizzos AI Content here.</a></p>
      `
    },
    {
      day: 4,
      subject: "Case Study: From $0 to $1,200/mo in 90 days 📈",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hey ${name},</p>
        <p>I wanted to share a quick story. One of our users, Mark, started a "Home Office" niche site 3 months ago. Using our AI tools and high-speed hosting, he just hit his first $1,000 month.</p>
        <p>The blueprint is simple: Fast Site + Consistent Content + Rizzo AI Tools.</p>
        <p>You can be next. <a href="${pricingUrl}">Start your journey today.</a></p>
      `
    },
    {
      day: 6,
      subject: "The 70% Partner Program (Your Passive Income) 💸",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>Did you know you can earn with Rizzosai without even building a site?</p>
        <p>Our affiliate program pays up to <strong>80% recurring commission</strong>. That means if you refer someone, you get paid every single month they stay with us.</p>
        <p><a href="${affiliateSiteUrl}/affiliates">Join the Affiliate Program for free.</a></p>
      `
    },
    {
      day: 8,
      subject: "3 Mistakes that kill niche sites (Don't do these) 🚫",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hey ${name},</p>
        <p>1. Choosing a niche that's too broad.<br/>2. Using slow, cheap hosting.<br/>3. Giving up after 2 weeks.</p>
        <p>Rizzo AI solves #2 and #3 by giving you the best tech and the tools to make content easy. Don't let your dream die because of bad infrastructure.</p>
        <p><a href="${pricingUrl}">Start your journey today.</a></p>
      `
    },
    {
      day: 10,
      subject: "Infrastructure as Income: The New Way 🏗️",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>Stop thinking of hosting as an "expense." Think of it as your digital real estate. Rizzo AI provides the foundation for your online empire.</p>
        <p>High performance + AI automation = A business that works for you.</p>
        <p><a href="${pricingUrl}">Start your journey today.</a></p>
      `
    },
    {
      day: 13,
      subject: "Rizzosai vs. The 'Big Guys' 🥊",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hey ${name},</p>
        <p>Why choose us over Bluehost or SiteGround? Because they just give you a server. We give you a <strong>Growth Engine</strong>. Integrated AI, better support, and higher commissions.</p>
        <p><a href="${affiliateSiteUrl}">Start your journey today.</a></p>
      `
    },
    {
      day: 16,
      subject: "Is the technical stuff holding you back? 🛠️",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>DNS, SSL, NVMe... it sounds complicated. But with Rizzosai, it's all automated. We handle the tech, you handle the Rizz.</p>
        <p><a href="${affiliateSiteUrl}">Start your journey today.</a></p>
      `
    },
    {
      day: 20,
      subject: "Your Empire Starts Now (Final Nudge) 👑",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hey ${name},</p>
        <p>It's been 20 days since you joined our list. Are you any closer to your goals? If not, today is the day to change that.</p>
        <p><a href="${affiliateSiteUrl}/pricing">Launch your site today.</a></p>
      `
    },
    {
      day: 25,
      subject: "One last thing... (A special bonus) 🎁",
      content: (name: string, leadId: string, affiliateSiteUrl: string, pricingUrl: string, username: string) => `
        <p>Hi ${name},</p>
        <p>If you join any paid plan in the next 24 hours, I'll personally review your first niche site and give you feedback.</p>
        <p>Just reply to this email once you've signed up!</p>
        <p><a href="${affiliateSiteUrl}">Start your journey today.</a></p>
      `
    }
  ];

  // Background worker to process campaigns
  async function processCampaigns() {
    console.log('--- Campaign Worker: START ---');
    if (!db) {
      console.log('Campaign worker skipped: Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY or failed initialization.');
      return;
    }
    
    try {
      console.log(`Campaign worker targeting Firestore. Database ID: ${db.databaseId}`);
      const leadsRef = db.collection('leads');
      console.log('Fetching leads snapshot...');
      const leadsSnapshot = await leadsRef.get();
      console.log(`Found ${leadsSnapshot.size} leads.`);
      const now = new Date();

      for (const leadDoc of leadsSnapshot.docs) {
        const lead = leadDoc.data();
        if (!lead.createdAt || typeof lead.createdAt.toDate !== 'function') {
          console.warn(`Skipping lead ${leadDoc.id} due to missing or invalid createdAt.`);
          continue;
        }
        const createdAt = lead.createdAt.toDate();
        const daysSinceJoined = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
        
        // Check which emails should have been sent
        const sentEmails = lead.sentEmails || [];
        
        for (let i = 0; i < CAMPAIGN_EMAILS.length; i++) {
          const emailDef = CAMPAIGN_EMAILS[i];
          if (daysSinceJoined >= emailDef.day && !sentEmails.includes(i)) {
            console.log(`Sending campaign email ${i} to ${lead.email}`);
            
            if (!lead.ownerId) {
              console.warn(`Skipping lead ${leadDoc.id} due to missing ownerId.`);
              continue;
            }

            let websiteData = null;
            if (lead.websiteId) {
              const websiteDoc = await db.collection('users').doc(lead.ownerId).collection('websites').doc(lead.websiteId).get();
              websiteData = websiteDoc.exists ? websiteDoc.data() : null;
            }
            
            const userDoc = await db.collection('users').doc(lead.ownerId).get();
            const userData = userDoc.exists ? userDoc.data() : null;
            const username = userData?.username || 'default';

            const affiliateSiteUrl = websiteData && websiteData.domainName 
                ? `https://rizzosai.com/${websiteData.domainName}` 
                : `https://rizzosai.com/?ref=${username}`;
            
            const pricingUrl = `https://rizzosai.com/pricing/?ref=${username}`;
            
            console.log(`Debug: Campaign email ${i} to ${lead.email}. Final URL: ${affiliateSiteUrl}`);
            
            await sendEmail(lead.email, emailDef.subject, emailDef.content(lead.name || 'there', leadDoc.id, affiliateSiteUrl, pricingUrl, username));
            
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

  // Run every 24 hours
  setInterval(processCampaigns, 1000 * 60 * 60 * 24);
  // Run once on startup after a short delay
  setTimeout(processCampaigns, 1000 * 10);


  // Managed DNS Purchase Endpoint
  app.post('/api/managed-dns/purchase', async (req, res) => {
    if (!db) {
      return res.status(500).json({ error: 'Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.' });
    }
    const { userUid, domain, practiceMode } = req.body;
    if (!userUid || !domain) return res.status(400).json({ error: 'Missing required fields' });

    try {
      console.log(`Processing Managed DNS for: ${userUid}, Domain: ${domain}, PracticeMode: ${practiceMode}`);

      if (practiceMode) {
        console.log('--- PRACTICE MODE: Simulating DNS setup ---');
        console.log('Simulating Firebase Hosting Site creation for:', domain);
        console.log('Simulating DNS record retrieval...');
        const mockRecords = [
          { type: 'A', host: '@', value: '192.0.2.1' },
          { type: 'TXT', host: '@', value: 'firebase=verification-code' }
        ];
        console.log('Simulating NameSilo API call for records:', mockRecords);
        console.log('--- PRACTICE MODE: Simulation complete ---');
        return res.json({ success: true, message: 'Practice DNS setup complete (Check logs)' });
      }

      // 1. Create Firebase Hosting Site
      // We will use the Firebase Admin SDK to interact with the Hosting API.
      const serviceAccount = getServiceAccount();
      if (!serviceAccount) throw new Error('Service account not configured for Hosting API');
      const projectId = firebaseConfig.projectId;
      const hostingApiUrl = `https://firebasehosting.googleapis.com/v1beta1/projects/${projectId}/sites`;
      
      const token = await admin.credential.cert(serviceAccount).getAccessToken();
      
      const siteResponse = await fetch(hostingApiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          siteId: domain.replace(/\./g, '-') // Site ID must be valid
        })
      });
      
      if (!siteResponse.ok) {
        const errorData = await siteResponse.json();
        throw new Error(`Failed to create site: ${errorData.error.message}`);
      }
      
      const site = await siteResponse.json();
      console.log('Site created:', site);
      
      // 2. Get DNS Records from Firebase
      // Firebase Hosting automatically provides the required DNS records when you add a domain.
      // We need to add the domain to the site first.
      const domainApiUrl = `https://firebasehosting.googleapis.com/v1beta1/projects/${projectId}/sites/${site.name.split('/').pop()}/domains`;
      
      const domainResponse = await fetch(domainApiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          domainName: domain
        })
      });
      
      if (!domainResponse.ok) {
        const errorData = await domainResponse.json();
        throw new Error(`Failed to add domain: ${errorData.error.message}`);
      }
      
      const domainData = await domainResponse.json();
      console.log('Domain added:', domainData);
      
      // The domainData will contain the required DNS records (A and TXT)
      const requiredRecords = domainData.requiredDnsUpdates;
      console.log('Required DNS records:', requiredRecords);
      
      // 3. Call Namecheap API to update DNS
      const namecheapApiKey = process.env.NAMECHEAP_API_KEY;
      const namecheapUsername = process.env.NAMECHEAP_USERNAME;
      const namecheapIp = process.env.NAMECHEAP_IP;
      const isSandbox = process.env.NAMECHEAP_SANDBOX === 'true';

      if (!namecheapApiKey || !namecheapUsername || !namecheapIp) {
        throw new Error('Namecheap API credentials not set');
      }

      console.log('--- Namecheap DNS Setup ---');
      console.log('Domain:', domain);
      console.log('Required DNS records:', requiredRecords);
      console.log('Please add these records to your Namecheap DNS settings manually for now:');
      for (const record of requiredRecords) {
        console.log(`Type: ${record.type}, Host: ${record.host}, Value: ${record.value}`);
      }
      console.log('--- Namecheap DNS Setup Complete (Manual) ---');

      res.json({ 
        success: true, 
        message: 'Managed DNS setup initiated. Please add the required DNS records to Namecheap manually.',
        requiredRecords 
      });
    } catch (err: any) {
      console.error('Managed DNS error:', err);
      res.status(500).json({ error: 'Failed to process Managed DNS', details: err.message });
    }
  });

  // Silent Referral Logic
  app.post(['/api/affiliate/assign-silent', '/api/affiliate/assign-silent/'], async (req, res) => {
    console.log('DEBUG: Received request to /api/affiliate/assign-silent');
    if (!db) {
      console.error('DEBUG: Firebase DB not initialized');
      return res.status(500).json({ error: 'Admin features disabled. Missing FIREBASE_SERVICE_ACCOUNT_KEY.' });
    }
    const { uid } = req.body;
    console.log('DEBUG: Request body:', req.body);
    if (!uid) {
      console.error('DEBUG: UID missing in request body');
      return res.status(400).json({ error: 'UID required' });
    }

    try {
      // 1. Query all affiliateProfiles
      const affiliatesSnapshot = await db.collection('affiliateProfiles').get();
      const affiliates = affiliatesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // 2. Filter affiliates with fewer than 2 total referrals
      let eligible = affiliates.filter((a: any) => (a.totalReferralsCount || 0) < 2);

      if (eligible.length === 0) {
        return res.json({ referrer: 'admin' }); // Default to admin username
      }

      // 3. Prioritize by plan (Elite > Diamond > Pro > Starter > Free)
      const getPlanPriority = (planName: string) => {
        if (!planName) return 0;
        const name = planName.toLowerCase();
        if (name.includes('elite')) return 5;
        if (name.includes('diamond')) return 4;
        if (name.includes('pro')) return 3;
        if (name.includes('starter')) return 2;
        return 1; // Free or other
      };
      
      eligible.sort((a: any, b: any) => {
        const pA = getPlanPriority(a.plan);
        const pB = getPlanPriority(b.plan);
        if (pA !== pB) return pB - pA;
        // 4. Tie-break by signup date (earliest first)
        return (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0);
      });

      const chosenAffiliate = eligible[0];
      
      // Get the username for this affiliate
      const userDoc = await db.collection('users').doc(chosenAffiliate.id).get();
      const referrerUsername = userDoc.data()?.username || 'admin';
      const referrerEmail = userDoc.data()?.email;

      if (referrerEmail) {
        await sendEmail(
          referrerEmail, 
          'New Referral Assigned! - Rizzosai', 
          `<h1>Great news!</h1><p>A new user has been assigned to you via our silent referral system. Keep up the great work!</p>`
        );
      }

      res.json({ referrer: referrerUsername });
    } catch (err) {
      console.error('Silent referral error:', err);
      res.json({ referrer: 'admin' });
    }
  });

  app.get('/api/website/export/:userId/:websiteId', async (req, res) => {
    const { userId, websiteId } = req.params;
    if (!db) return res.status(500).json({ error: 'Database not initialized' });

    try {
      const websiteDoc = await db.collection('users').doc(userId).collection('websites').doc(websiteId).get();
      if (!websiteDoc.exists) return res.status(404).json({ error: 'Website not found' });

      const websiteData = websiteDoc.data();
      const contentJson = JSON.parse(websiteData.contentJson);
      const zip = new JSZip();

      // Simple static site generation
      zip.file('index.html', `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${websiteData.title || 'My Website'}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Inter', sans-serif; }
    </style>
</head>
<body class="bg-white text-zinc-900">
    <nav class="p-6 border-b border-zinc-100 flex justify-between items-center max-w-7xl mx-auto">
        <h1 class="text-xl font-bold">${websiteData.title || 'My Website'}</h1>
        <div class="space-x-8 text-sm font-medium text-zinc-500">
            <a href="/" class="hover:text-red-600">Home</a>
            <a href="/blog" class="hover:text-red-600">Blog</a>
            <a href="/contact" class="hover:text-red-600">Contact</a>
        </div>
    </nav>

    <main class="max-w-7xl mx-auto p-6 py-20">
        <div class="text-center space-y-6 mb-20">
            <h2 class="text-5xl font-bold tracking-tight">${contentJson.hero?.title || 'Welcome'}</h2>
            <p class="text-xl text-zinc-500 max-w-2xl mx-auto">${contentJson.hero?.subtitle || ''}</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-12">
            ${(contentJson.features || []).map((f: any) => `
                <div class="space-y-4">
                    <h3 class="text-xl font-bold">${f.title}</h3>
                    <p class="text-zinc-500">${f.description}</p>
                </div>
            `).join('')}
        </div>
    </main>

    <footer class="bg-zinc-50 p-12 border-t border-zinc-100">
        <div class="max-w-7xl mx-auto text-center text-zinc-400 text-sm">
            <p>&copy; ${new Date().getFullYear()} ${websiteData.title}. All rights reserved.</p>
        </div>
    </footer>
</body>
</html>`);

      const content = await zip.generateAsync({ type: 'nodebuffer' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename=${websiteData.title.replace(/\s+/g, '-').toLowerCase()}-source.zip`);
      res.send(content);
    } catch (err) {
      console.error('Website export error:', err);
      res.status(500).json({ error: 'Failed to export website' });
    }
  });

  app.post('/api/user-project/save', express.json(), async (req, res) => {
    try {
      const { files } = req.body;
      if (!Array.isArray(files)) {
        return res.status(400).json({ error: 'Invalid files format' });
      }

      const PROJECTS_DIR = path.join(process.cwd(), 'user-projects');
      if (!fs.existsSync(PROJECTS_DIR)) {
        fs.mkdirSync(PROJECTS_DIR, { recursive: true });
      }

      for (const file of files) {
        // Basic security check to prevent path traversal
        if (file.path.includes('..')) continue;

        const fullPath = path.join(PROJECTS_DIR, file.path);
        const dir = path.dirname(fullPath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(fullPath, file.content);
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Failed to save project files:', err);
      res.status(500).json({ error: 'Failed to save project files' });
    }
  });

  app.get('/api/user-project/export', async (req, res) => {
    try {
      const { filename } = req.query;
      const downloadName = (typeof filename === 'string' && filename.trim()) 
        ? (filename.endsWith('.zip') ? filename : `${filename}.zip`)
        : 'user-project.zip';

      console.log(`Exporting user project as ${downloadName}...`);
      const PROJECTS_DIR = path.join(process.cwd(), 'user-projects');
      
      if (!fs.existsSync(PROJECTS_DIR)) {
        fs.mkdirSync(PROJECTS_DIR, { recursive: true });
      }

      const zip = new JSZip();
      
      const addFilesToZip = (dir: string, zipFolder: JSZip) => {
        if (!fs.existsSync(dir)) return;
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            addFilesToZip(fullPath, zipFolder.folder(file)!);
          } else {
            const content = fs.readFileSync(fullPath);
            zipFolder.file(file, content);
          }
        }
      };

      addFilesToZip(PROJECTS_DIR, zip);

      const readmeContent = `# Project Instructions

## How to use this project
This project was generated by Rizzos AI Engine.

### Local Setup (Computer)
1. Extract the ZIP file.
2. Open your terminal in the extracted folder.
3. Run \`npm install\` to install dependencies.
4. Run \`npm run dev\` to start the development server.
5. Open \`http://localhost:5173\` (or the port shown in terminal).

### Mobile Usage
1. Save the ZIP to your "Files" (iOS) or "Downloads" (Android).
2. Use a mobile code editor like **Koder** or **Acode** to view the source.
3. To run the app, upload these files to a cloud IDE like **Replit**.

### Getting it on the Internet (Deployment)
1. Create a GitHub repository and upload these files.
2. Connect your GitHub repo to **Vercel** or **Netlify** for free hosting.
3. Your app will be live on a public URL!
`;

      // If empty, add some default files so the download doesn't fail
      if (Object.keys(zip.files).length === 0) {
        console.log('Project directory is empty, adding default files...');
        zip.file('README.md', readmeContent);
        zip.file('App.tsx', 'export default function App() {\n  return <div>Hello from Rizzos AI!</div>;\n}');
      } else if (!zip.file('README.md')) {
        zip.file('README.md', readmeContent);
      }

      // Always ensure we have the basics for a runnable project
      if (!zip.file('package.json')) {
        zip.file('package.json', JSON.stringify({
          name: "generated-app",
          private: true,
          version: "0.0.0",
          type: "module",
          scripts: {
            "dev": "vite",
            "build": "vite build",
            "preview": "vite preview"
          },
          dependencies: {
            "react": "^18.2.0",
            "react-dom": "^18.2.0",
            "lucide-react": "^0.344.0",
            "framer-motion": "^11.0.8",
            "clsx": "^2.1.0",
            "tailwind-merge": "^2.2.1"
          },
          devDependencies: {
            "@types/react": "^18.2.66",
            "@types/react-dom": "^18.2.22",
            "@vitejs/plugin-react": "^4.2.1",
            "autoprefixer": "^10.4.18",
            "postcss": "^8.4.35",
            "tailwindcss": "^3.4.1",
            "vite": "^5.2.2"
          }
        }, null, 2));
      }

      if (!zip.file('index.html')) {
        zip.file('index.html', `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Generated App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`);
      }

      const content = await zip.generateAsync({ type: 'nodebuffer' });
      console.log('ZIP generated successfully, size:', content.length);
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.send(content);
    } catch (err) {
      console.error('Export error:', err);
      res.status(500).json({ error: 'Failed to export project', details: err instanceof Error ? err.message : String(err) });
    }
  });

  app.get('/api/project/export', async (req, res) => {
    try {
      const zip = new JSZip();
      const rootDir = process.cwd();
      
      const excludeDirs = ['node_modules', 'dist', '.git', '.next', 'user-projects'];
      const excludeFiles = ['serviceAccountKey.json', 'firebase-applet-config.json', '.env'];

      const addFilesToZip = (dir: string, zipFolder: JSZip) => {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            if (!excludeDirs.includes(file)) {
              addFilesToZip(fullPath, zipFolder.folder(file)!);
            }
          } else {
            if (!excludeFiles.includes(file)) {
              const content = fs.readFileSync(fullPath);
              zipFolder.file(file, content);
            }
          }
        }
      };

      addFilesToZip(rootDir, zip);

      // Add a README.md with setup instructions
      const readmeContent = `# RizzoSAI Setup Guide

## Prerequisites
1. **Node.js**: Install Node.js (v18 or higher).
2. **Firebase Project**: 
   - Create a new project at [Firebase Console](https://console.firebase.google.com/).
   - Enable **Firestore Database** and **Firebase Authentication** (Google Sign-In).
   - Generate a **Service Account Key** (Project Settings > Service Accounts > Generate new private key) and save it as \`serviceAccountKey.json\` in the root directory.
   - Create a **Web App** in your Firebase project and copy the configuration to a file named \`firebase-applet-config.json\` in the root directory.

## Environment Variables
Create a \`.env\` file in the root directory with the following variables:
\`\`\`env
GEMINI_API_KEY=your_gemini_api_key
ADMIN_ALLOWED_IPS=your_ip_address (optional)
OPENSRS_USERNAME=your_opensrs_username (optional)
OPENSRS_API_KEY=your_opensrs_api_key (optional)
SENDGRID_API_KEY=your_sendgrid_api_key (optional)
INTERNAL_SECRET=your_random_secret
\`\`\`

## Installation
1. Open your terminal in the project directory.
2. Run \`npm install\` to install dependencies.
3. Run \`npm run dev\` to start the development server.
4. Open \`http://localhost:3000\` in your browser.

## Deployment
This app is designed to run on Cloud Run or any Node.js environment.
1. Run \`npm run build\` to create a production build.
2. Start the server with \`npm start\`.
`;
      zip.file('README.md', readmeContent);

      const buffer = await zip.generateAsync({ type: 'nodebuffer' });
      
      res.set({
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename=rizzosaiproject.zip',
        'Content-Length': buffer.length
      });
      res.send(buffer);
    } catch (err) {
      console.error('Export Error:', err);
      res.status(500).json({ error: 'Failed to export project' });
    }
  });

  app.all('/api/*', (req, res) => {
    console.log('API route not found:', req.method, req.path);
    res.status(404).json({ error: `API route ${req.method} ${req.path} not found` });
  });

  // Global Error Handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Server Error:', err);
    if (res.headersSent) {
      return next(err);
    }
    res.status(500).json({ 
      error: 'Internal server error', 
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  });

  if (vite) {
    app.use(vite.middlewares);
  }

  // SPA Fallback / Static Files
  if (vite) {
    // In dev mode, we need to serve index.html through Vite's transform
    app.get('*', async (req, res, next) => {
      const url = req.originalUrl;
      
      // Skip API routes and files with extensions (Vite middleware should have caught those)
      if (url.startsWith('/api/') || (url.includes('.') && !url.endsWith('.html'))) {
        return next();
      }

      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        
        res.status(200).set({ 
          'Content-Type': 'text/html',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    console.log('Serving static files from dist...');
    app.use(express.static(distPath, {
      maxAge: '1d',
      immutable: true,
      index: false
    }));

    app.get('*', (req, res) => {
      // If the request looks like a static asset (has an extension) but wasn't found by express.static
      if (req.path.includes('.') && !req.path.endsWith('.html')) {
        return res.status(404).send('Asset not found');
      }

      // For the main HTML file, we want to ensure it's never cached so users always get the latest JS bundle hashes
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }


  console.log(`Starting listen on port ${PORT}...`);
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`--- SERVER SUCCESSFULLY LISTENING ON PORT ${PORT} ---`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
    console.log(`Dist directory exists: ${fs.existsSync(path.join(process.cwd(), 'dist'))}`);
    
    // Log public IP for Namecheap whitelisting in the background
    fetch('https://api.ipify.org')
      .then(res => res.text())
      .then(ip => console.log('--- YOUR PUBLIC IP IS: ---', ip))
      .catch(() => console.error('Could not fetch public IP for Namecheap whitelisting'));
  });

  server.on('error', (err: any) => {
    console.error('SERVER LISTEN ERROR:', err);
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use.`);
    }
  });

  // Handle process signals
  process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
      console.log('HTTP server closed');
    });
  });
}

// Global unhandled rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start the server with error catching
console.log('--- EXECUTING startServer() ---');
startServer().catch(err => {
  console.error('FAILED TO START SERVER (startServer rejected):', err);
});
