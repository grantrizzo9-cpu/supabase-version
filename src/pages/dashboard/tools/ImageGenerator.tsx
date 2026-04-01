import { useState } from 'react';
import { generateImage } from '../../../services/aiService';
import { Image as ImageIcon, Loader2 } from 'lucide-react';

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateImage = async () => {
    if (!prompt) return;
    setLoading(true);
    setImageUrl(null);
    
    try {
      const url = await generateImage(prompt);
      setImageUrl(url);
    } catch (error) {
      console.error('Image generation failed:', error);
      alert('Failed to generate image. Please try again later.');
    } finally {
      setLoading(false);
    }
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
          onClick={handleGenerateImage}
          disabled={loading || !prompt}
          className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
          Generate Image
        </button>
        <button
          onClick={() => { setPrompt(''); setImageUrl(null); }}
          disabled={loading || (!prompt && !imageUrl)}
          className="px-6 py-3 bg-zinc-100 text-zinc-600 rounded-xl font-bold hover:bg-zinc-200 transition-colors disabled:opacity-50"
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
