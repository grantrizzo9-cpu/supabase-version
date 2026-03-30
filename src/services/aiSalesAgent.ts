import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface Email {
  subject: string;
  body: string;
}

export async function generateFollowUpEmails(websiteContent: string, niche: string, affiliateLink: string): Promise<Email[]> {
  const prompt = `
    Analyze the following website content for a niche: ${niche}.
    Website Content: ${websiteContent}
    
    Generate 20 tailored follow-up emails to nurture leads and sell the affiliate offer.
    The emails MUST include the following affiliate link: ${affiliateLink}.
    The emails should be professional, engaging, and persuasive.
    Return the result as a JSON array of objects, where each object has 'subject' and 'body' fields.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["subject", "body"]
        }
      }
    }
  });

  return JSON.parse(response.text || "[]");
}
