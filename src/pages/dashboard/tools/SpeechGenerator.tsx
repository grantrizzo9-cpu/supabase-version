import { useState } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, Loader2 } from 'lucide-react';

export default function SpeechGenerator() {
  const [text, setText] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generateSpeech = async (retries = 3, delay = 2000) => {
    if (!text) return;
    setLoading(true);
    setAudioUrl(null);
    
    for (let i = 0; i < retries; i++) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
          },
        });

        console.log('Speech Response:', JSON.stringify(response, null, 2));

        // TTS models often return the audio in a different part structure
        const candidate = response.candidates?.[0];
        const parts = candidate?.content?.parts;
        
        let base64Audio: string | undefined;
        let mimeType: string | undefined;
        
        if (parts) {
          for (const part of parts) {
            if (part.inlineData?.data) {
              base64Audio = part.inlineData.data;
              mimeType = part.inlineData.mimeType;
              break;
            }
          }
        }

        if (base64Audio) {
          console.log('Base64 audio length:', base64Audio.length);
          // Convert base64 to Blob
          const byteCharacters = atob(base64Audio);
          console.log('Byte characters length:', byteCharacters.length);
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const blob = new Blob([byteArray], { type: mimeType || 'audio/wav' });
          console.log('Blob created:', blob.size, 'bytes, type:', blob.type);
          const url = URL.createObjectURL(blob);
          console.log('Blob URL:', url);
          
          setAudioUrl(url);
          setLoading(false);
          return;
        }
        throw new Error('No audio data found in response');
      } catch (error) {
        console.error(`Attempt ${i + 1} failed:`, error);
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        } else {
          alert('Failed to generate speech after multiple attempts. Please try again later.');
        }
      }
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-zinc-900">Generate Speech</h2>
      <div className="space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to convert to speech..."
          className="w-full p-4 rounded-xl border border-zinc-200 focus:border-red-500 transition-colors"
          rows={4}
        />
        <button
          onClick={() => generateSpeech()}
          disabled={loading || !text}
          className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
          Generate Speech
        </button>
      </div>
      {audioUrl && (
        <div className="mt-8">
          <audio controls src={audioUrl} className="w-full" />
        </div>
      )}
    </div>
  );
}
