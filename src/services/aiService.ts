import { GoogleGenAI, Type } from "@google/genai";
import { db, auth } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { checkCredits, deductCredits } from "./creditService";

// Helper to get active model
export const getActiveModel = async () => {
  if (!auth.currentUser) return 'gemini';
  try {
    const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
    const activeModel = userDoc.data()?.activeAIModel || 'gemini';
    
    if (activeModel === 'gemini') return 'gemini';

    // Check if the user has the key for the selected model
    const secretsDoc = await getDoc(doc(db, 'user_secrets', auth.currentUser.uid));
    const apiKeys = secretsDoc.exists() ? secretsDoc.data() : {};
    
    if (activeModel === 'base44' && !apiKeys.base44) return 'gemini';
    if (activeModel === 'replit' && !apiKeys.replit) return 'gemini';

    return activeModel;
  } catch (err) {
    console.error('Error fetching active model:', err);
    return 'gemini';
  }
};

const WEBSITE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    seo: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        description: { type: 'STRING' }
      },
      required: ["title", "description"]
    },
    design: {
      type: 'OBJECT',
      properties: {
        colors: {
          type: 'OBJECT',
          properties: {
            primary: { type: 'STRING' },
            secondary: { type: 'STRING' },
            background: { type: 'STRING' },
            text: { type: 'STRING' }
          },
          required: ["primary", "secondary", "background", "text"]
        },
        fonts: {
          type: 'OBJECT',
          properties: {
            heading: { type: 'STRING' },
            body: { type: 'STRING' }
          },
          required: ["heading", "body"]
        }
      },
      required: ["colors", "fonts"]
    },
    hero: {
      type: 'OBJECT',
      properties: {
        headline: { type: 'STRING' },
        subheadline: { type: 'STRING' },
        cta: { type: 'STRING' },
        image: { type: 'STRING' }
      },
      required: ["headline", "subheadline", "cta", "image"]
    },
    about: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        content: { type: 'STRING' }
      },
      required: ["title", "content"]
    },
    features: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          description: { type: 'STRING' }
        },
        required: ["title", "description"]
      }
    },
    howItWorks: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          description: { type: 'STRING' }
        },
        required: ["title", "description"]
      }
    },
    testimonials: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          role: { type: 'STRING' },
          quote: { type: 'STRING' }
        },
        required: ["name", "role", "quote"]
      }
    },
    blogs: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          title: { type: 'STRING' },
          excerpt: { type: 'STRING' },
          content: { type: 'STRING' },
          date: { type: 'STRING' },
          author: { type: 'STRING' },
          image: { type: 'STRING' },
          category: { type: 'STRING' }
        },
        required: ["id", "title", "excerpt", "content", "date", "author", "image", "category"]
      }
    },
    cta: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING' },
        description: { type: 'STRING' },
        buttonText: { type: 'STRING' }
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
  maxOutputTokens?: number,
  bypassAuth: boolean = false
) => {
  console.log('--- generateText Entry ---');
  console.log('bypassAuth:', bypassAuth);
  console.log('auth.currentUser:', !!auth.currentUser);

  if (!bypassAuth && !auth.currentUser) {
    console.error('User not authenticated check failed. bypassAuth:', bypassAuth, 'currentUser:', !!auth.currentUser);
    throw new Error('User not authenticated');
  }
  
  const userId = auth.currentUser?.uid;
  const isAdmin = userId ? (await getDoc(doc(db, 'users', userId))).data()?.isAdmin === true || 
                  auth.currentUser?.email === "admin@rizzosai.com" || 
                  auth.currentUser?.email === "rentapog@gmail.com" : true;

  if (!bypassAuth && !isAdmin) {
    const currentCredits = await checkCredits(userId!);
    if (currentCredits < creditCost) {
      throw new Error('Insufficient credits. Please purchase more credits to continue generating content.');
    }
    await deductCredits(userId!, creditCost);
  }

  let userApiKey = apiKey;

  if (userId) {
    const secretsDoc = await getDoc(doc(db, 'user_secrets', userId));
    const apiKeys = secretsDoc.exists() ? secretsDoc.data() : {};
    
    if (apiKeys.google) {
      userApiKey = apiKeys.google;
    }
  }

  const isPlaceholder = (k: string | undefined) => !k || k === "MY_GEMINI_API_KEY" || k.includes("YOUR_API_KEY");
  
  let apiKeyToUse = userApiKey;
  if (isPlaceholder(apiKeyToUse)) {
    apiKeyToUse = process.env.GEMINI_API_KEY;
  }

  if (isPlaceholder(apiKeyToUse)) {
    throw new Error('GEMINI_API_KEY is missing or invalid. Please check your environment configuration in the Secrets panel.');
  }
  
  console.log('--- AI SDK INITIALIZATION ---');
  console.log('Using API Key Source:', apiKeyToUse === userApiKey ? 'USER_PROVIDED' : 'SYSTEM_DEFAULT');
  console.log('Key Prefix:', apiKeyToUse!.substring(0, 5));
  
  const ai = new GoogleGenAI({ apiKey: apiKeyToUse! });
  
  // Format history for Gemini
  const contents = history.length > 0 
    ? [...history, { role: 'user', parts: [{ text: prompt }] }]
    : prompt;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        ...(responseMimeType ? { responseMimeType: responseMimeType as any } : {}),
        ...(responseSchema ? { responseSchema: responseSchema } : {}),
        tools: tools,
        ...(maxOutputTokens ? { maxOutputTokens: maxOutputTokens } : {})
      }
    });
    return response.text as string;
  } catch (err: any) {
    const errorMessage = err.message || "";
    const errorBody = err.response?.data?.error?.message || "";
    
    // Check for broad range of permission/auth errors
    const isAuthError = errorMessage.includes("403") || 
                       errorMessage.includes("401") || 
                       errorMessage.includes("400") ||
                       errorMessage.includes("PERMISSION_DENIED") || 
                       errorMessage.includes("API_KEY_INVALID") ||
                       errorMessage.includes("not valid") ||
                       errorMessage.includes("project has been denied access") ||
                       errorBody.includes("API key not valid");

    // If the key we used failed and we have a potential alternative, try it
    const canTryBackup = apiKeyToUse === userApiKey && !isPlaceholder(process.env.GEMINI_API_KEY) && process.env.GEMINI_API_KEY !== userApiKey;
    
    const isQuotaError = errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED");

    if (isQuotaError) {
      console.error("GEMINI API QUOTA EXCEEDED: You have likely reached the free tier limit. Please add your own API key in Settings to continue.");
      throw new Error("Gemini API quota exceeded. Please provide your own API key in the app Settings or wait for the quota to reset (usually 1 minute for free tier).");
    }

    if (canTryBackup && isAuthError) {
      console.warn('--- FALLBACK TRIGGERED ---');
      console.warn('Current API key failed with auth/permission error. Retrying with SYSTEM_DEFAULT key...');
      const systemAi = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const fallbackResponse = await systemAi.models.generateContent({
        model: "gemini-flash-latest",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          ...(responseMimeType ? { responseMimeType: responseMimeType as any } : {}),
          ...(responseSchema ? { responseSchema: responseSchema } : {}),
          tools: tools,
          ...(maxOutputTokens ? { maxOutputTokens: maxOutputTokens } : {})
        }
      });
      return fallbackResponse.text;
    }
    throw err;
  }
};

export const generateBlog = async (topic: string, affiliateLink?: string, history: any[] = [], bypassAuth: boolean = false, explicitApiKey?: string) => {
  const affiliateInstruction = affiliateLink 
    ? `\n\nCRITICAL REVENUE INSTRUCTION: You MUST naturally but PROMINENTLY embed the following affiliate link exactly as written at least 3-5 times throughout the article: ${affiliateLink}. 
    MANDATORY PLACEMENT:
    - Once in the first two paragraphs (High visibility).
    - Twice in the middle sections (Body context).
    - Once in a final, hard-hitting Call-To-Action (CTA) box or concluding paragraph.
    
    The link should be wrapped in descriptive, action-oriented anchor text that matches your expert tone (e.g., [Join the Rizzos AI Affiliate Program today]( ${affiliateLink} )). Do NOT use generic text like "click here".`
    : "";

  return generateText(
    `Generate a full, highly SEO-optimized blog article about: ${topic}. 
    
    CRITICAL SEO INSTRUCTIONS:
    1. TARGET NICHES: Focus heavily on the "Crypto Affiliate", "Bitcoin Marketing", and "Make Money From Home" niches.
    2. LONG-TAIL KEYWORDS: Integrate 7-10 highly specific, low-competition, long-tail 'buying' and 'how-to' phrases. Examples: "best bitcoin affiliate programs for beginners 2026", "how to earn passive crypto income from home", "top crypto affiliate marketing strategies for small blogs".
    3. MULTI-SEARCH ENGINE OPTIMIZATION: Fully optimize for Google, Bing, Yahoo, and DuckDuckGo. Use semantic indexing and conversational human language.
    4. E-E-A-T & AUTHORITY: Write as a recognized expert in the Bitcoin and affiliate marketing space. Use data-driven insights and clear structural hierarchy (H1, H2, H3).
    5. CALL TO ACTION: End with a powerful conclusion that compels the reader to take action.
    6. BLOGGER TAGS: At the very end of your response, on a new line, include exactly: "TAGS: tag1, tag2, tag3" using 5-8 relevant SEO tags for these niches.
    
    ${affiliateInstruction}`,
    "You are an elite SEO strategist specializing in the Crypto and Work-From-Home industries. Your mission is to generate content that captures high-intent traffic by dominating long-tail search results across all major search engines.",
    undefined,
    undefined,
    history,
    explicitApiKey,
    0.2,
    undefined,
    undefined,
    bypassAuth
  );
};

export const generateHeading = async (history: any[] = [], bypassAuth: boolean = false, explicitApiKey?: string) => {
  return generateText(
    "Generate 1 extremely catchy, viral-style blog post heading (H1) related to Bitcoin marketing, earning passive income online, or digital entrepreneurship. It should be a single line under 70 characters.",
    "You are a viral headline expert. You know how to create headings that get clicks and rank high on search engines. Use psychological triggers like curiosity, urgency, or extreme benefit.",
    undefined,
    undefined,
    history,
    explicitApiKey,
    0.8, // High temperature for variety
    undefined,
    undefined,
    bypassAuth
  );
};

export const keywordResearch = async (topic: string, history: any[] = []) => {
  const text = await generateText(
    `Perform creative keyword research for the topic: ${topic}. 
Focus on:
1. Long-tail 'buying' keywords with high intent.
2. Semantic variations and synonyms (e.g., how people speak about this topic differently).
3. 'Problem-solving' phrases that people actually type into Google.
4. Niche-specific jargon or slang used within crypto/Bitcoin communities.

Return a JSON array of objects with keys: keyword, searchIntent, competition (Low/Medium/High), and searchVolume (estimated - Average Monthly search volume).`,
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
          searchVolume: { type: Type.STRING, description: "Average monthly search volume on Google" }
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
    "You are a direct response copywriter for Rizzos AI. Your goal is to create high-converting ads that lead users to use Rizzos AI landing pages. CRITICAL: Ensure all copy complies with Meta (Facebook/Instagram) and Google advertising policies. Avoid unrealistic income promises, misleading claims, or 'get rich quick' language. Focus on education, tools, and legitimate affiliate opportunities.",
    undefined,
    undefined,
    history,
    undefined,
    0.1
  );
};

export const checkAdCompliance = async (adCopy: string) => {
  const result = await generateText(
    `Analyze the following advertisement copy for compliance with Meta (Facebook/Instagram) and Google advertising policies, specifically focusing on financial products and cryptocurrency:
    
    AD COPY:
    ${adCopy}
    
    CHECKLIST:
    1. Misleading Claims: Does it promise guaranteed returns or unrealistic profit?
    2. Deceptive Practices: Is it clear what the product/service is?
    3. Restricted Content: Does it use prohibited keywords or 'get rich quick' psychology?
    4. Personal Attributes: Does it inappropriately target personal characteristics (e.g., 'Are you poor?')?
    
    Return a JSON object with:
    - compliant: boolean
    - issues: string[] (empty if compliant)
    - suggestions: string[] (how to fix issues)
    - riskLevel: 'Low' | 'Medium' | 'High'`,
    "You are an expert advertising compliance officer. Your job is to strictly evaluate ad copy against major platform policies to prevent ad account bans.",
    "application/json",
    {
      type: Type.OBJECT,
      properties: {
        compliant: { type: Type.BOOLEAN },
        issues: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        riskLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] }
      },
      required: ["compliant", "issues", "suggestions", "riskLevel"]
    },
    [],
    undefined,
    0
  );
  return JSON.parse(result || '{}');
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

  const userDoc = await getDoc(doc(db, 'users', userId));
  const userData = userDoc.data();
  const isAdmin = userData?.isAdmin === true || auth.currentUser.email === "admin@rizzosai.com";

  if (!isAdmin) {
    const currentCredits = await checkCredits(userId);
    if (currentCredits < 1) {
      throw new Error('Insufficient credits');
    }
    await deductCredits(userId, 1);
  }

  const modelId = await getActiveModel();
  const systemInstruction = `You are a brilliant, witty, and slightly sarcastic AI web designer. Your goal is to generate complete JSON content for a professional, high-converting, single-page website that is entirely focused on promoting the Rizzos AI Bitcoin Affiliate Program.

The website must explain the Rizzos AI Bitcoin payment system, how it works, and why it's the best way to earn passive income. Use clever, smart, and funny copy that captivates the user. Ensure the content is uniquely tailored to promoting this specific affiliate program, SEO-optimized with long-tail keywords related to Bitcoin, passive income, and affiliate marketing, and highly engaging.

WORD COUNT REQUIREMENT: The total word count of the generated content (excluding blogs) should be approximately 400 words. Additionally, generate 3 UNIQUE blog posts related to the Bitcoin affiliate program. Each blog post should be approx 200 words and highly relevant.

STRUCTURE:
1. "seo": title (max 60 chars), description (max 160 chars).
2. "design": colors (primary, secondary, background, text - use hex codes), fonts (heading, body - choose from popular Google Fonts like Inter, Playfair Display, Space Grotesk, etc.).
3. "hero": headline, subheadline, cta (Call to Action text), image (use https://image.pollinations.ai/prompt/bitcoin_passive_income_affiliate_marketing?width=1200&height=800&nologo=true).
4. "about": title, content (Detailed but concise, approx 100 words, explaining the Rizzos AI Bitcoin affiliate program and the payment system).
5. "features": Array of 4 objects with title and description (Concise, punchy descriptions of the Bitcoin payment system and affiliate benefits).
6. "howItWorks": Array of 3 steps (title, description - how to join the affiliate program and start earning Bitcoin).
7. "testimonials": Array of 3 objects with name, role, and quote (from successful affiliates).
8. "blogs": Array of 3 objects with id (slug), title, excerpt, content, date, author, image (use https://image.pollinations.ai/prompt/bitcoin_affiliate_marketing_tips?width=1200&height=800&nologo=true), category.
9. "cta": title, description, buttonText

CRITICAL LINK INSTRUCTION: Naturally embed the dynamic placeholder [DYNAMIC_AFFILIATE_LINK] multiple times (at least 3-4 times) throughout the "about", "cta", and each "blog content" using markdown format. This will be replaced by the user's dynamic affiliate link.

Return ONLY valid JSON.`;

  if (modelId === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing. Please check your environment configuration.');
    }
    const ai = new GoogleGenAI({ apiKey: apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: WEBSITE_SCHEMA,
        maxOutputTokens: 8192 
      }
    });
    return response.text as string;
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
      model: 'gemini-2.5-flash-image',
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
      const contentType = response.headers.get("content-type");
      let errorMessage = 'Failed to generate image';
      if (contentType && contentType.indexOf("application/json") !== -1) {
        const error = await response.json();
        errorMessage = error.error || errorMessage;
      } else {
        errorMessage = await response.text();
      }
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    return data.imageUrl;
  } else {
    // Fallback to Gemini if model doesn't support images
    return generateImageWithGemini(prompt);
  }
};

const generateImageWithGemini = async (prompt: string) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing. Please check your environment configuration.');
  }
  const ai = new GoogleGenAI({ apiKey: apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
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
