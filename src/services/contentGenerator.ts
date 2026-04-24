import { generateBlog } from './serverAiService.js';
import { getDbInstance, admin } from '../lib/firebaseAdmin.js';
import { google } from 'googleapis';
import { marked } from 'marked';

export const publishToBlogger = async (title: string, content: string, labels: string[] = []) => {
    console.log('--- publishToBlogger START ---');
    try {
        const db = getDbInstance();
        console.log('Using Firestore Database ID:', db.databaseId);
        
        const integrationDoc = await db.collection('integrations').doc('blogger').get();
        console.log('Blogger Integration Doc Exists:', integrationDoc.exists);
        
        if (!integrationDoc.exists) {
            console.error('Blogger integration doc not found in collection "integrations" with doc ID "blogger"');
            throw new Error('Blogger not connected');
        }
        
        const tokens = integrationDoc.data()?.tokens;
        if (!tokens) {
            console.error('Tokens missing in integration doc');
            throw new Error('Blogger tokens missing');
        }
        
        if (!tokens.refresh_token) {
            console.warn('Blogger refresh token is missing. User needs to reconnect.');
            throw new Error('Blogger session expired or refresh token missing. Please go to Settings and RECONNECT Blogger integration to fix this.');
        }

        const oauth2Client = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            'https://ais-dev-vhqr6equhq3pjufxpjkacu-199934523367.asia-east1.run.app/auth/blogger/callback'
        );
        oauth2Client.setCredentials(tokens);
        
        const blogger = google.blogger({ version: 'v3', auth: oauth2Client });
        // Assuming the first blog is used (need to fetch blog list first actually)
        const blogs = await blogger.blogs.listByUser({ userId: 'self' });
        const blogId = blogs.data.items?.[0].id;
        
        if (!blogId) throw new Error('No blogger blog found');
        
        // Convert Markdown to HTML for Blogger
        const htmlContent = await marked.parse(content);
        
        await blogger.posts.insert({
            blogId: blogId,
            requestBody: {
                title,
                content: htmlContent,
                labels: labels.length > 0 ? labels : undefined
            }
        });
        console.log('Post published to Blogger successfully as HTML with labels:', labels);
        return true;
    } catch (err) {
        console.error('Error publishing to Blogger:', err);
        throw err; // Rethrow to let the API know it failed
    }
};

export const generateAndSaveDailyContent = async () => {
    try {
        console.log('Starting daily AI content generation...');
        const db = getDbInstance();
        
        // Fetch admin user data for affiliate link and API key fallback
        let adminUid: string | undefined;
        const adminUsernameDoc = await db.collection('usernames').doc('admin').get();
        if (adminUsernameDoc.exists) {
            adminUid = adminUsernameDoc.data()?.uid;
        } else {
            // Check by email
            const adminUserQuery = await db.collection('users').where('email', '==', 'admin@rizzosai.com').limit(1).get();
            if (!adminUserQuery.empty) {
                adminUid = adminUserQuery.docs[0].id;
            }
        }

        let affiliateLink = 'https://rizzosai.com';
        let adminApiKey: string | undefined;
        
        if (adminUid) {
            const adminDoc = await db.collection('users').doc(adminUid).get();
            affiliateLink = adminDoc?.data()?.defaultAffiliateLink || `https://rizzosai.com/?ref=admin`;
            
            // Fetch admin secret key as fallback
            const secretsDoc = await db.collection('user_secrets').doc(adminUid).get();
            if (secretsDoc.exists) {
                adminApiKey = secretsDoc.data()?.google;
            }
        }

        // Topics for Bitcoin affiliate marketing
        const topics = [
            'How to start Bitcoin affiliate marketing',
            'Best Bitcoin affiliate programs for 2026',
            'How to earn passive income with Bitcoin',
            'Maximizing your Bitcoin affiliate commissions'
        ];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        
        const fullContent = await generateBlog(topic, affiliateLink, [], true, adminApiKey);
        
        // Extract Tags
        let finalContent = fullContent;
        let tags: string[] = [];
        const tagMatch = fullContent.match(/TAGS:\s*(.*)$/im);
        if (tagMatch) {
            tags = tagMatch[1].split(',').map(t => t.trim()).filter(t => t.length > 0);
            finalContent = fullContent.replace(/TAGS:\s*.*$/im, '').trim();
        }

        // Try to extract a catchy title
        let catchyTitle = topic;
        const h1Match = finalContent.match(/^#\s+(.*)$/m);
        if (h1Match) {
            catchyTitle = h1Match[1].trim();
            finalContent = finalContent.replace(/^#\s+.*$/m, '').trim();
        } else {
            const lines = finalContent.split('\n');
            if (lines[0] && lines[0].length < 100 && !lines[0].includes('.') && lines[0].trim().length > 5) {
                catchyTitle = lines[0].trim();
                finalContent = lines.slice(1).join('\n').trim();
            }
        }

        // Save to Firestore draft
        const docRef = await db.collection('generatedBlogs').add({
            title: catchyTitle,
            content: finalContent,
            tags: tags,
            date: new Date().toISOString(),
            status: 'draft',
            category: 'Bitcoin Marketing'
        });
        
        // Directly publish to Blogger
        await publishToBlogger(catchyTitle, finalContent, tags);
        
        console.log('Daily content generated and published successfully with affiliate link:', affiliateLink);
    } catch (err) {
        console.error('Error generating daily content:', err);
    }
};
