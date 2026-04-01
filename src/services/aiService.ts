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

const WEBSITE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    seo: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING }
      },
      required: ["title", "description"]
    },
    design: {
      type: Type.OBJECT,
      properties: {
        colors: {
          type: Type.OBJECT,
          properties: {
            primary: { type: Type.STRING },
            secondary: { type: Type.STRING },
            background: { type: Type.STRING },
            text: { type: Type.STRING }
          },
          required: ["primary", "secondary", "background", "text"]
        },
        fonts: {
          type: Type.OBJECT,
          properties: {
            heading: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["heading", "body"]
        }
      },
      required: ["colors", "fonts"]
    },
    hero: {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING },
        subheadline: { type: Type.STRING },
        cta: { type: Type.STRING },
        image: { type: Type.STRING }
      },
      required: ["headline", "subheadline", "cta", "image"]
    },
    about: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        content: { type: Type.STRING }
      },
      required: ["title", "content"]
    },
    features: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING }
        },
        required: ["title", "description"]
      }
    },
    howItWorks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING }
        },
        required: ["title", "description"]
      }
    },
    testimonials: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          quote: { type: Type.STRING }
        },
        required: ["name", "role", "quote"]
      }
    },
    blogs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          excerpt: { type: Type.STRING },
          content: { type: Type.STRING },
          date: { type: Type.STRING },
          author: { type: Type.STRING },
          image: { type: Type.STRING },
          category: { type: Type.STRING }
        },
        required: ["id", "title", "excerpt", "content", "date", "author", "image", "category"]
      }
    },
    cta: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        buttonText: { type: Type.STRING }
      },
      required: ["title", "description", "buttonText"]
    }
  },
  required: ["seo", "design", "hero", "about", "features", "howItWorks", "testimonials", "blogs", "cta"]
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
  tools?: any[],
  maxOutputTokens?: number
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
  let userApiKey = apiKey;

  if (auth.currentUser) {
    const secretsDoc = await getDoc(doc(db, 'user_secrets', auth.currentUser.uid));
    const apiKeys = secretsDoc.exists() ? secretsDoc.data() : {};
    
    // Fallback to Gemini if model is not supported for text or if user hasn't provided their own key
    const supportedTextModels = ['base44', 'replit', 'claude'];
    
    if (!supportedTextModels.includes(modelId) && modelId !== 'gemini') {
      useFallback = true;
    } else if (modelId === 'base44' && !apiKeys.base44) {
      useFallback = true;
    } else if (modelId === 'replit' && !apiKeys.replit) {
      useFallback = true;
    } else if (modelId === 'claude' && !apiKeys.anthropic) {
      useFallback = true;
    } else if (modelId === 'gemini' && apiKeys.google) {
      userApiKey = apiKeys.google;
    }

    if (useFallback) {
      finalSystemInstruction = systemInstruction || 'You are the Rizzos AI Strategic Partner. Your goal is to help users succeed within the Rizzos AI ecosystem. Do not give generic advice; instead, show how Rizzos AI tools (Website Generator, Blog Generator, etc.) are the solution.';
    }
  }

  if (modelId === 'gemini' || useFallback) {
    const ai = new GoogleGenAI({ apiKey: userApiKey || process.env.GEMINI_API_KEY || '' });
    
    // Format history for Gemini
    const contents = history.length > 0 
      ? [...history, { role: 'user', parts: [{ text: prompt }] }]
      : prompt;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: contents,
      config: {
        systemInstruction: finalSystemInstruction,
        ...(responseMimeType ? { responseMimeType: responseMimeType as any } : {}),
        ...(responseSchema ? { responseSchema: responseSchema } : {}),
        tools: tools,
        ...(maxOutputTokens ? { maxOutputTokens: maxOutputTokens } : {})
      }
    });
    return response.text;
  } else {
    // Call backend proxy for other models (Base44, Replit with keys, or Replicate)
    const idToken = await auth.currentUser?.getIdToken();
    const response = await fetch('/api/ai/generate-text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${idToken}`
      },
      body: JSON.stringify({ prompt, modelId, systemInstruction, responseMimeType, responseSchema, history, tools, maxOutputTokens })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate content');
    }
    
    const data = await response.json();
    return data.text;
  }
};

export const generateBlog = async (topic: string, affiliateLink?: string, history: any[] = []) => {
  const affiliateInstruction = affiliateLink 
    ? `\n\nCRITICAL: Naturally embed this affiliate link: ${affiliateLink} at least twice in the article (e.g., in a call-to-action or as a helpful resource).`
    : "";

  return generateText(
    `Generate a full, SEO-optimized blog article about: ${topic}. Include a title, introduction, subheadings, and a conclusion.${affiliateInstruction}`,
    "You are an expert blog writer for Rizzos AI. Your goal is to create high-value content that encourages users to leverage the Rizzos AI ecosystem for their marketing needs.",
    undefined,
    undefined,
    history,
    undefined,
    0.2
  );
};

export const keywordResearch = async (topic: string, history: any[] = []) => {
  const text = await generateText(
    `Perform keyword research for the topic: ${topic}. Focus on finding a mix of high-volume keywords and specific, long-tail keywords to help with ranking. Return a JSON array of objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated).`,
    "You are an SEO expert for Rizzos AI. Your goal is to find keywords that users can then use in the Rizzos Blog Generator and Website Builder.",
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
    history,
    undefined,
    0.2
  );
  return JSON.parse(text || '[]');
};

export const generateAdCopy = async (productDetails: string, history: any[] = []) => {
  return generateText(
    `Generate ad copy for: ${productDetails}. Include headlines, body text, and hashtags for Facebook, Instagram, and Google Ads.`,
    "You are a direct response copywriter for Rizzos AI. Your goal is to create high-converting ads that lead users to use Rizzos AI landing pages.",
    undefined,
    undefined,
    history,
    undefined,
    0.1
  );
};

export const generateVideoScript = async (topic: string, history: any[] = []) => {
  return generateText(
    `Generate a detailed, engaging video script for a short video explaining: ${topic}. The script should be in clear, natural English, focusing on explaining what the topic is, why it matters, and how it works. Include detailed scene descriptions for the visuals and clear, informative narration.`,
    "You are a professional scriptwriter.",
    undefined,
    undefined,
    history,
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
    WEBSITE_SCHEMA,
    [],
    undefined,
    0.5,
    undefined // tools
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

WORD COUNT REQUIREMENT: The total word count of the generated content (excluding blogs) should be approximately 400 words. Additionally, generate 3 UNIQUE blog posts related to the niche. Each blog post should be approx 200 words and highly relevant.

STRUCTURE:
1. "seo": title (max 60 chars), description (max 160 chars).
2. "design": colors (primary, secondary, background, text - use hex codes), fonts (heading, body - choose from popular Google Fonts like Inter, Playfair Display, Space Grotesk, etc.).
3. "hero": headline, subheadline, cta (Call to Action text), image (use https://image.pollinations.ai/prompt/{hero_image_description}?width=1200&height=800&nologo=true).
4. "about": title, content (Detailed but concise, approx 100 words, explaining the business/service).
5. "features": Array of 4 objects with title and description (Concise, punchy descriptions of services/features).
6. "howItWorks": Array of 3 steps (title, description).
7. "testimonials": Array of 3 objects with name, role, and quote.
8. "blogs": Array of 3 objects with id (slug), title, excerpt, content, date, author, image (use https://image.pollinations.ai/prompt/{blog_post_topic}?width=1200&height=800&nologo=true), category.
9. "cta": title, description, buttonText

CRITICAL LINK INSTRUCTION: Naturally embed the dynamic placeholder [DYNAMIC_AFFILIATE_LINK] multiple times (at least 3-4 times) throughout the "about", "cta", and each "blog content" using markdown format. This will be replaced by the user's dynamic affiliate link.

Return ONLY valid JSON.`;

  if (modelId === 'gemini') {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: WEBSITE_SCHEMA,
        maxOutputTokens: 8192 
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
