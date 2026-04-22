import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

interface Email {
  subject: string;
  body: string;
}

export async function generateFollowUpEmails(websiteContent: string, niche: string, affiliateLink: string): Promise<Email[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing. Please check your environment configuration.');
  }
  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    Analyze the following website content for a niche: ${niche}.
    Website Content: ${websiteContent}
    
    Generate 20 tailored follow-up emails to nurture leads and sell the affiliate offer.
    The emails MUST include the following affiliate link: ${affiliateLink}.
    The emails should be professional, engaging, and persuasive.
    Return the result as a JSON array of objects, where each object has 'subject' and 'body' fields.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 4096, // Increased for email generation
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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
  } catch (error: any) {
    if (error?.message?.includes('API_KEY_INVALID') || error?.message?.includes('expired')) {
      throw new Error('Your Gemini API key is invalid or expired. Please update it in the App Settings (Gear Icon > Secrets).');
    }
    throw error;
  }
}
