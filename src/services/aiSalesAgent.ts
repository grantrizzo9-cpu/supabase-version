import { Type, ThinkingLevel } from "@google/genai";
import { generateText } from "./serverAiService.js";

interface Email {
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

  try {
    const responseText = await generateText(
      prompt,
      "You are an expert sales copywriter specialized in conversion-driven email sequences.",
      "application/json",
      {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["subject", "body"]
        }
      },
      [],
      undefined,
      1, // creditCost
      undefined,
      4096, // maxOutputTokens
      true // bypassAuth
    );

    return JSON.parse(responseText || "[]");
  } catch (error: any) {
    console.error('Error generating follow-up emails:', error);
    throw error;
  }
}
