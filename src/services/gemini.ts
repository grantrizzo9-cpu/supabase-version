import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// Simple in-memory cache to reduce API calls
const cache: Record<string, { data: any; timestamp: number }> = {};
const CACHE_DURATION = 1000 * 60 * 60; // 1 hour

const getCachedData = (key: string) => {
  const cached = cache[key];
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
};

const setCachedData = (key: string, data: any) => {
  cache[key] = { data, timestamp: Date.now() };
};

export const generateBlog = async (topic: string) => {
  const cacheKey = `blog_${topic}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a full, SEO-optimized blog article about: ${topic}. Include a title, introduction, subheadings, and a conclusion.`,
  });
  
  const text = response.text;
  setCachedData(cacheKey, text);
  return text;
};

export const keywordResearch = async (topic: string) => {
  const cacheKey = `keywords_${topic}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Perform keyword research for the topic: ${topic}. Return a JSON array of objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            keyword: { type: Type.STRING },
            searchIntent: { type: Type.STRING },
            competition: { type: Type.STRING },
            searchVolume: { type: Type.STRING }
          },
          required: ["keyword", "searchIntent", "competition", "searchVolume"]
        }
      }
    }
  });
  
  const data = JSON.parse(response.text || '[]');
  setCachedData(cacheKey, data);
  return data;
};

export const generateAdCopy = async (productDetails: string) => {
  const cacheKey = `ad_${productDetails}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate ad copy for: ${productDetails}. Include headlines, body text, and hashtags for Facebook, Instagram, and Google Ads.`,
  });
  
  const text = response.text;
  setCachedData(cacheKey, text);
  return text;
};

export const generateVideoScript = async (topic: string) => {
  const cacheKey = `script_${topic}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a video script for a short video about: ${topic}. Include scene descriptions and narration.`,
  });
  
  const text = response.text;
  setCachedData(cacheKey, text);
  return text;
};

export const generateWebsiteContent = async (keywords: string[]) => {
  const keywordsStr = keywords.join(', ');
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate complete JSON content for a themed, single-page affiliate website promoting the RizzoAI Affiliate Program. 
    
RIZZOAI OVERVIEW: RizzoAI is a revolutionary AI-powered platform that allows anyone to build high-converting affiliate websites, generate marketing content (blogs, ads, scripts), and perform keyword research in seconds using advanced AI. It's designed for affiliate marketers who want to automate their business and scale quickly.

UNIQUE ANGLE: The website should be uniquely tailored around these keywords: ${keywordsStr}. Use these keywords to create a specific narrative or focus (e.g., if "Passive Income" is selected, focus on how RizzoAI enables passive income).

WORD COUNT REQUIREMENT: The total word count of the generated content (excluding blogs) should be approximately 800 words. Additionally, generate 10 UNIQUE blog posts. Each blog post should be substantial (approx 300-500 words) and highly relevant to the selected keywords and RizzoAI.

COMPLIANCE: Include a clear "affiliateDisclosure" field. Avoid making any income guarantees. Focus on the educational and informational value of the RizzoAI platform.

STRUCTURE:
1. "hero": headline, subheadline, cta
2. "affiliateDisclosure": A clear, professional statement (approx 50-70 words).
3. "about": title, content (Detailed but concise, approx 200 words, explaining how RizzoAI solves problems related to ${keywordsStr}. Include [AFFILIATE_LINK] markdown links).
4. "features": Array of 6 objects with title and description (Concise, punchy descriptions of RizzoAI features).
5. "howItWorks": Array of 3 steps (title, description).
6. "testimonials": Array of 3 objects with name, role, and quote.
7. "blogs": Array of 10 objects with id (slug), title, excerpt, content, date, author, image (use https://picsum.photos/seed/{slug}/1200/800), category.
8. "cta": title, description, buttonText

CRITICAL LINK INSTRUCTION: Naturally embed the dynamic placeholder [AFFILIATE_LINK] multiple times (at least 3-4 times) throughout the "about", "cta", and each "blog content" using markdown format.

Return ONLY valid JSON.`,
    config: {
      responseMimeType: "application/json"
    }
  });
  return response.text;
};
