import { GoogleGenAI } from "@google/genai";
import { admin } from "../lib/firebaseAdmin.js";

const getDb = () => admin.firestore();

export const generateBlog = async (topic: string, affiliateLink: string, history: any[] = [], bypassAuth = false, explicitApiKey?: string) => {
  const apiKey = explicitApiKey || process.env.GEMINI_API_KEY!;
  const ai = new GoogleGenAI({ apiKey });
  const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `Write a professional, SEO-optimized blog post about "${topic}". 
  Include a catchy title, introduction, subheadings, and a conclusion.
  Make sure to naturally include this affiliate link: ${affiliateLink}.
  At the end of the post, add a section called "TAGS:" with 5-10 comma-separated SEO keywords.`;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      console.error('CRITICAL: Gemini API Quota Exceeded on SERVER. Check API Keys.');
    }
    console.error('Error generating blog in serverAiService:', error);
    throw error;
  }
};

export const generateHeading = async (history: any[] = [], bypassAuth = false, explicitApiKey?: string) => {
  const apiKey = explicitApiKey || process.env.GEMINI_API_KEY!;
  const ai = new GoogleGenAI({ apiKey });
  const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = "Generate a catchy, viral headline for a new blog post about Bitcoin affiliate marketing or passive income.";

  try {
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      console.error('CRITICAL: Gemini API Quota Exceeded on SERVER (Heading).');
    }
    console.error('Error generating heading in serverAiService:', error);
    throw error;
  }
};

export const generateText = async (prompt: string, bypassAuth = false, explicitApiKey?: string) => {
  const apiKey = explicitApiKey || process.env.GEMINI_API_KEY!;
  const ai = new GoogleGenAI({ apiKey });
  const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

  try {
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      console.error('CRITICAL: Gemini API Quota Exceeded on SERVER (Text).');
    }
    console.error('Error in generateText in serverAiService:', error);
    throw error;
  }
};
