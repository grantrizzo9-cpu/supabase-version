import { keywordResearch } from './src/services/aiService.js';

async function runResearch() {
    try {
        const keywords = await keywordResearch('Bitcoin Affiliate Marketing');
        console.log(JSON.stringify(keywords, null, 2));
    } catch (err) {
        console.error(err);
    }
}
runResearch();
