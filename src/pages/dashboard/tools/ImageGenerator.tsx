import { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Image as ImageIcon, Loader2 } from 'lucide-react';

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generateImage = async (retries = 3, delay = 2000) => {
    if (!prompt) return;
    setLoading(true);
    setImageUrl(null);
    
    for (let i = 0; i < retries; i++) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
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
            setImageUrl(`data:image/png;base64,${part.inlineData.data}`);
            setLoading(false);
            return;
          }
        }
        throw new Error('No image data found');
      } catch (error) {
        console.error(`Attempt ${i + 1} failed:`, error);
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        } else {
          alert('Failed to generate image after multiple attempts. Please try again later.');
        }
      }
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-zinc-900">Nano Banana 2</h2>
      <div className="space-y-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the image you want to create..."
          className="w-full p-4 rounded-xl border border-zinc-200 focus:border-red-500 transition-colors"
          rows={4}
        />
        <button
          onClick={() => generateImage()}
          disabled={loading || !prompt}
          className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
          Generate Image
        </button>
      </div>
      {imageUrl && (
        <div className="mt-8">
          <img src={imageUrl} alt="Generated" className="rounded-2xl shadow-lg" referrerPolicy="no-referrer" />
        </div>
      )}
    </div>
  );
}
