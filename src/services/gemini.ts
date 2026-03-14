import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const generateBlog = async (topic: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate a full, SEO-optimized blog article about: ${topic}. Include a title, introduction, subheadings, and a conclusion.`,
  });
  return response.text;
};

export const keywordResearch = async (topic: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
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
  return JSON.parse(response.text || '[]');
};

export const generateAdCopy = async (productDetails: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate ad copy for: ${productDetails}. Include headlines, body text, and hashtags for Facebook, Instagram, and Google Ads.`,
  });
  return response.text;
};

export const generateVideoScript = async (topic: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate a video script for a short video about: ${topic}. Include scene descriptions and narration.`,
  });
  return response.text;
};

export const generateWebsiteContent = async (niche: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Generate complete JSON content for a themed, single-page affiliate website in the niche: ${niche}. Include sections for Hero, About, Features, Testimonials, and a Call to Action.`,
    config: {
      responseMimeType: "application/json"
    }
  });
  return response.text;
};
