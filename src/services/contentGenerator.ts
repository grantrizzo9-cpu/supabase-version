import { generateBlog } from './aiService.js';
import admin from 'firebase-admin';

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
        
        const content = await generateBlog(topic);
        
        // Save to Firestore
        const db = admin.firestore();
        await db.collection('generatedBlogs').add({
            title: topic,
            content: content,
            date: new Date().toISOString(),
            status: 'draft',
            category: 'Bitcoin Marketing'
        });
        
        console.log('Daily content generated and saved successfully.');
    } catch (err) {
        console.error('Error generating daily content:', err);
    }
};
