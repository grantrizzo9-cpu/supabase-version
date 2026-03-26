import { GoogleGenAI, Type } from "@google/genai";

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
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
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
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const cacheKey = `keywords_${topic}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Perform keyword research for the topic: ${topic}. Focus on finding a mix of high-volume keywords and specific, long-tail keywords to help with ranking. Return a JSON array of objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated).`,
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
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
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
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const cacheKey = `script_${topic}`;
  const cached = getCachedData(cacheKey);
  if (cached) return cached;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a detailed, engaging video script for a short video explaining: ${topic}. The script should be in clear, natural English, focusing on explaining what the topic is, why it matters, and how it works. Include detailed scene descriptions for the visuals and clear, informative narration.`,
  });
  
  const text = response.text;
  setCachedData(cacheKey, text);
  return text;
};

export const generateWebsiteContent = async (prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate complete JSON content for a professional, high-converting, single-page website based on the following description: "${prompt}".

The website should be uniquely tailored to the user's request. If they ask for a carpentry website, make it about carpentry. If they ask for a dog walking service, make it about dog walking. 

WORD COUNT REQUIREMENT: The total word count of the generated content (excluding blogs) should be approximately 800 words. Additionally, generate 6 UNIQUE blog posts related to the niche. Each blog post should be substantial (approx 300-500 words) and highly relevant.

STRUCTURE:
1. "seo": title (max 60 chars), description (max 160 chars).
2. "design": colors (primary, secondary, background, text - use hex codes), fonts (heading, body - choose from popular Google Fonts like Inter, Playfair Display, Space Grotesk, etc.).
3. "hero": headline, subheadline, cta (Call to Action text), image (use https://image.pollinations.ai/prompt/{hero_image_description}?width=1200&height=800&nologo=true).
4. "about": title, content (Detailed but concise, approx 200 words, explaining the business/service).
5. "features": Array of 6 objects with title and description (Concise, punchy descriptions of services/features).
6. "howItWorks": Array of 3 steps (title, description).
7. "testimonials": Array of 3 objects with name, role, and quote.
8. "blogs": Array of 6 objects with id (slug), title, excerpt, content, date, author, image (use https://image.pollinations.ai/prompt/{blog_post_topic}?width=1200&height=800&nologo=true), category.
9. "cta": title, description, buttonText

CRITICAL LINK INSTRUCTION: Naturally embed the dynamic placeholder [DYNAMIC_AFFILIATE_LINK] multiple times (at least 3-4 times) throughout the "about", "cta", and each "blog content" using markdown format. This will be replaced by the user's dynamic affiliate link.

Return ONLY valid JSON.`,
    config: {
      responseMimeType: "application/json"
    }
  });
  return response.text;
};

export const regenerateSection = async (
  currentJson: string,
  sectionName: string,
  prompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `You are an expert web copywriter and designer.
I have a website represented by this JSON:
\`\`\`json
${currentJson}
\`\`\`

The user wants to update the "${sectionName}" section with the following instruction:
"${prompt}"

Return the ENTIRE updated JSON for the website. Keep the exact same structure, but update the "${sectionName}" section according to the user's instruction. If the instruction implies changing other sections to match, you may do so, but primarily focus on "${sectionName}".

CRITICAL: Return ONLY valid JSON. Do not include markdown formatting like \`\`\`json.`,
    config: {
      responseMimeType: "application/json"
    }
  });
  return response.text;
};
