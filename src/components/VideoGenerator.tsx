import { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Loader2, Video } from 'lucide-react';
import { trackInteraction } from '../services/interactionTracker';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function VideoGenerator({ defaultPrompt }: { defaultPrompt?: string }) {
  const [prompt, setPrompt] = useState(defaultPrompt || '');
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Update prompt if defaultPrompt changes
  useEffect(() => {
    if (defaultPrompt) setPrompt(defaultPrompt);
  }, [defaultPrompt]);

  const checkApiKey = async () => {
    if (!(await window.aistudio.hasSelectedApiKey())) {
      await window.aistudio.openSelectKey();
      return false;
    }
    return true;
  };

  const generateVideo = async () => {
    console.log('VideoGenerator: Generate Video clicked');
    if (!prompt) {
      console.log('VideoGenerator: No prompt');
      return;
    }
    
    console.log('VideoGenerator: Checking API Key');
    if (!(await checkApiKey())) {
      console.log('VideoGenerator: API Key check failed');
      return;
    }

    console.log('VideoGenerator: API Key check passed');
    setLoading(true);
    setError(null);
    setVideoUrl(null);
    
    try {
      console.log('VideoGenerator: Tracking interaction');
      await trackInteraction('generate_video_real', { prompt });

      const apiKey = process.env.API_KEY;
      console.log('VideoGenerator: API_KEY exists:', !!apiKey);

      if (!apiKey) {
        throw new Error('API Key not found. Please select an API key in the settings.');
      }

      const ai = new GoogleGenAI({ apiKey });
      
      console.log('VideoGenerator: Calling generateVideos');
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-lite-generate-preview',
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      console.log('VideoGenerator: Operation started', operation);

      while (!operation.done) {
        console.log('VideoGenerator: Polling...');
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      console.log('VideoGenerator: Operation done', operation);

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        console.log('VideoGenerator: Fetching video from', downloadLink);
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': apiKey,
          },
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch video: ${response.statusText}`);
        }
        const blob = await response.blob();
        setVideoUrl(URL.createObjectURL(blob));
        console.log('VideoGenerator: Video set');
      } else {
        throw new Error('Failed to generate video.');
      }
    } catch (err: any) {
      console.error('Video generation error:', err);
      setError(err.message || 'An error occurred during video generation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm space-y-6">
      <div className="flex items-center gap-3">
        <Video className="w-6 h-6 text-red-600" />
        <h3 className="text-xl font-bold text-zinc-900">AI Video Generator</h3>
      </div>
      
      <p className="text-zinc-600">
        Describe the video you want to create, and our AI will bring it to life.
      </p>

      <div className="flex flex-col gap-4">
        <textarea
          placeholder="e.g., A neon hologram of a cat driving at top speed"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 focus:outline-none focus:border-red-500 transition-all text-zinc-900 min-h-[100px]"
        />
        <button 
          onClick={generateVideo}
          disabled={loading || !prompt}
          className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all disabled:bg-zinc-300 flex items-center justify-center gap-2"
        >
          {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Generating (this may take a few minutes)...</> : 'Generate Video'}
        </button>
      </div>

      {error && <p className="text-red-600 font-bold">{error}</p>}

      {videoUrl && (
        <div className="mt-8">
          <h4 className="font-bold text-zinc-900 mb-4">Generated Video:</h4>
          <video src={videoUrl} controls className="w-full rounded-2xl border border-zinc-200" />
        </div>
      )}
    </div>
  );
}
