import { GoogleGenAI, Type } from "@google/genai";
import { db, auth } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { checkCredits, deductCredits } from "./creditService";

// Helper to get active model
export const getActiveModel = async () => {
  if (!auth.currentUser) return 'gemini';
  try {
    const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
    return userDoc.data()?.activeAIModel || 'gemini';
  } catch (err) {
    console.error('Error fetching active model:', err);
    return 'gemini';
  }
};

// Generic generate text function
export const generateText = async (
  prompt: string, 
  systemInstruction?: string, 
  responseMimeType?: string, 
  responseSchema?: any,
  history: any[] = [],
  apiKey?: string,
  creditCost: number = 1,
  tools?: any[] // Added tools parameter
) => {
  if (!auth.currentUser) throw new Error('User not authenticated');
  const userId = auth.currentUser.uid;
  const currentCredits = await checkCredits(userId);
  if (currentCredits < creditCost) {
    throw new Error('Insufficient credits');
  }
  await deductCredits(userId, creditCost);

  const modelId = await getActiveModel();
  
  // Check for API keys to determine if we should fallback to Gemini
  let useFallback = false;
  let finalSystemInstruction = systemInstruction;

  if (modelId === 'base44' || modelId === 'replit') {
    if (auth.currentUser) {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const apiKeys = userDoc.data()?.apiKeys || {};
      
      if (modelId === 'base44' && !apiKeys.base44) {
        useFallback = true;
        finalSystemInstruction = systemInstruction || 'You are Rizzos AI Engine, a high-performance AI processing unit. Provide expert-level analysis and content generation.';
      } else if (modelId === 'replit' && !apiKeys.replit) {
        useFallback = true;
        finalSystemInstruction = systemInstruction || 'You are Rizzos Ghostwriter, a full AI-powered IDE assistant. Help the user with code generation, debugging, and architectural advice.';
      }
    }
  }

  if (modelId === 'gemini' || useFallback) {
    const ai = new GoogleGenAI({ apiKey: apiKey || process.env.GEMINI_API_KEY || '' });
    
    // Format history for Gemini
    const contents = history.length > 0 
      ? [...history, { role: 'user', parts: [{ text: prompt }] }]
      : prompt;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents,
        config: {
          systemInstruction: finalSystemInstruction,
          responseMimeType: responseMimeType as any,
          responseSchema: responseSchema,
          tools: tools, // Pass tools here
          maxOutputTokens: 2048 // Added to avoid token limit errors
        }
      });
      return response.text;
    } catch (error: any) {
      if (error?.message?.includes('API_KEY_INVALID') || error?.message?.includes('expired')) {
        throw new Error('Your Gemini API key is invalid or expired. Please update it in the App Settings (Gear Icon > Secrets).');
      }
      throw error;
    }
  } else {
    // Call backend proxy for other models (Base44, Replit with keys, or Replicate)
    const idToken = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/ai/generate-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ prompt, modelId, systemInstruction, responseMimeType, responseSchema, history, tools }) // Pass tools here
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate content');
    }
    
    const data = await response.json();
    return data.text;
  }
};

export const generateBlog = async (topic: string) => {
  return generateText(
    `Generate a full, SEO-optimized blog article about: ${topic}. Include a title, introduction, subheadings, and a conclusion.`,
    "You are an expert blog writer.",
    undefined,
    undefined,
    [],
    undefined,
    0.2
  );
};

export const keywordResearch = async (topic: string) => {
  const text = await generateText(
    `Perform keyword research for the topic: ${topic}. Focus on finding a mix of high-volume keywords and specific, long-tail keywords to help with ranking. Return a JSON array of objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated).`,
    "You are an SEO expert.",
    "application/json",
    {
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
    },
    [],
    undefined,
    0.2
  );
  return JSON.parse(text || '[]');
};

export const generateAdCopy = async (productDetails: string) => {
  return generateText(
    `Generate ad copy for: ${productDetails}. Include headlines, body text, and hashtags for Facebook, Instagram, and Google Ads.`,
    "You are a direct response copywriter.",
    undefined,
    undefined,
    [],
    undefined,
    0.1
  );
};

export const generateVideoScript = async (topic: string) => {
  return generateText(
    `Generate a detailed, engaging video script for a short video explaining: ${topic}. The script should be in clear, natural English, focusing on explaining what the topic is, why it matters, and how it works. Include detailed scene descriptions for the visuals and clear, informative narration.`,
    "You are a professional scriptwriter.",
    undefined,
    undefined,
    [],
    undefined,
    1
  );
};

export const regenerateSection = async (
  currentJson: string,
  sectionName: string,
  prompt: string
): Promise<string> => {
  return generateText(
    `You are an expert web copywriter and designer.
I have a website represented by this JSON:
\`\`\`json
${currentJson}
\`\`\`

The user wants to update the "${sectionName}" section with the following instruction:
"${prompt}"

Return the ENTIRE updated JSON for the website. Keep the exact same structure, but update the "${sectionName}" section according to the user's instruction. If the instruction implies changing other sections to match, you may do so, but primarily focus on "${sectionName}".

CRITICAL: Return ONLY valid JSON. Do not include markdown formatting like \`\`\`json.`,
    "You are an expert web designer.",
    "application/json",
    undefined,
    [],
    undefined,
    0.5
  );
};

// Specialized website generation
export const generateWebsiteContent = async (prompt: string) => {
  if (!auth.currentUser) throw new Error('User not authenticated');
  const userId = auth.currentUser.uid;
  const currentCredits = await checkCredits(userId);
  if (currentCredits < 1) {
    throw new Error('Insufficient credits');
  }
  await deductCredits(userId, 1);

  const modelId = await getActiveModel();
  const systemInstruction = `Generate complete JSON content for a professional, high-converting, single-page website based on the following description: "${prompt}".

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

Return ONLY valid JSON.`;

  if (modelId === 'gemini') {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        maxOutputTokens: 4096 // Increased for website generation
      }
    });
    return response.text;
  } else {
    // Call backend proxy
    const idToken = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/ai/generate-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ prompt, modelId, systemInstruction })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate website content');
    }
    
    const data = await response.json();
    return data.text;
  }
};

// Image generation
export const generateImage = async (prompt: string) => {
  const modelId = await getActiveModel();
  
  if (modelId === 'gemini') {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image-preview',
      contents: { parts: [{ text: `Generate an image representing: ${prompt}` }] },
      config: {
        imageConfig: { aspectRatio: "1:1", imageSize: "1K" },
        systemInstruction: "Generate an image based on the prompt."
      }
    });
    
    for (const part of response.candidates![0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error('No image data found');
  } else if (modelId === 'replicate') {
    const idToken = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/ai/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ prompt, modelId })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate image');
    }
    
    const data = await response.json();
    return data.imageUrl;
  } else {
    // Fallback to Gemini if model doesn't support images
    return generateImageWithGemini(prompt);
  }
};

const generateImageWithGemini = async (prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-image-preview',
    contents: { parts: [{ text: `Generate an image representing: ${prompt}` }] },
    config: {
      imageConfig: { aspectRatio: "1:1", imageSize: "1K" },
      systemInstruction: "Generate an image based on the prompt."
    }
  });
  
  for (const part of response.candidates![0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error('No image data found');
};
