import { generateBlog } from './aiService.js';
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
        // Topics for Bitcoin affiliate marketing
        const topics = [
            'How to start Bitcoin affiliate marketing',
            'Best Bitcoin affiliate programs for 2026',
            'How to earn passive income with Bitcoin',
            'Maximizing your Bitcoin affiliate commissions'
        ];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        
        const content = await generateBlog(topic, undefined, [], true);
        
        // Save to Firestore draft
        const db = getDbInstance();
        const docRef = await db.collection('generatedBlogs').add({
            title: topic,
            content: content,
            date: new Date().toISOString(),
            status: 'draft',
            category: 'Bitcoin Marketing'
        });
        
        // Directly publish to Blogger
        await publishToBlogger(topic, content as string);
        
        console.log('Daily content generated and published successfully.');
    } catch (err) {
        console.error('Error generating daily content:', err);
    }
};
