import { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateImage, generateText } from '../../../services/aiService';
import { Image as ImageIcon, Loader2, Wand2, TrendingUp } from 'lucide-react';
import { trackInteraction } from '../../../services/interactionTracker';

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);

  // const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }); // Moved inside fetchTrends

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setLoading(true);
    setImageUrl(null);
    await trackInteraction('generate_image', { prompt });
    
    try {
      const url = await generateImage(prompt);
      setImageUrl(url);
    } catch (error) {
      console.error('Image generation failed:', error);
      // alert('Failed to generate image. Please try again later.'); // Removed alert as per guidelines
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!prompt) return;
    setImproving(true);
    await trackInteraction('improve_image_prompt', { prompt });
    try {
      const improvedPrompt = await generateText(`Improve this image prompt to be more descriptive and artistic: "${prompt}"`);
      if (improvedPrompt) {
        setPrompt(improvedPrompt.trim());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setImproving(false);
    }
  };

  const fetchTrends = async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY is missing');
      return;
    }
    const ai = new GoogleGenAI({ apiKey });
    setFetchingTrends(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "What are the top 3 trending image prompt styles for a Bitcoin affiliate program right now? Provide a brief description for each.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                description: { type: Type.STRING }
              }
            }
          }
        },
      });
      
      const trends = JSON.parse(response.text);
      if (trends.length > 0) {
        setPrompt(trends[0].description);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingTrends(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-zinc-900">Nano Banana 2</h2>
      <div className="space-y-4">
        <div className="flex gap-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to create..."
            className="flex-1 p-4 rounded-xl border border-zinc-200 focus:border-red-500 transition-colors resize-none"
            rows={4}
          />
          <div className="flex flex-col gap-2">
            <button
              onClick={fetchTrends}
              disabled={fetchingTrends}
              className="px-4 py-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              title="Fetch Trends"
            >
              {fetchingTrends ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
            </button>
            <button
              onClick={handleImprove}
              disabled={improving || !prompt}
              className="px-4 py-4 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              title="Improve prompt"
            >
              {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
        <button
          onClick={handleGenerateImage}
          disabled={loading || !prompt}
          className="w-full px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
          Generate Image
        </button>
        <button
          onClick={() => { setPrompt(''); setImageUrl(null); }}
          disabled={loading || (!prompt && !imageUrl)}
          className="w-full px-6 py-3 bg-zinc-100 text-zinc-600 rounded-xl font-bold hover:bg-zinc-200 transition-colors disabled:opacity-50"
        >
          Clear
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
