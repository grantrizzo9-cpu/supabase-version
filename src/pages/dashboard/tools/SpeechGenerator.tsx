import { useState } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, Loader2 } from 'lucide-react';
import { trackInteraction } from '../../../services/interactionTracker';

export default function SpeechGenerator() {
  const [text, setText] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSpeech = async (retries = 3, delay = 2000) => {
    if (!text) return;
    setLoading(true);
    setAudioUrl(null);
    setError(null);
    await trackInteraction('generate_speech', { text });
    
    for (let i = 0; i < retries; i++) {
      try {
        const apiKey = process.env.GEMINI_API_KEY || '';
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
          model: "gemini-3.1-flash-tts-preview",
          contents: [{ parts: [{ text: text }] }],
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

        const candidate = response.candidates?.[0];
        
        if (candidate?.finishReason === 'SAFETY') {
          throw new Error('The content was flagged by the safety filter. Please try different text.');
        }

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
          const cleanBase64 = base64Audio.replace(/\s/g, '');
          try {
            const byteCharacters = atob(cleanBase64);
            const pcmData = new Uint8Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              pcmData[i] = byteCharacters.charCodeAt(i);
            }
            
            // Add WAV header (44 bytes) for 16-bit Mono PCM at 24000Hz
            const sampleRate = 24000;
            const numChannels = 1;
            const bitsPerSample = 16;
            const header = new ArrayBuffer(44);
            const view = new DataView(header);

            // RIFF identifier
            view.setUint32(0, 0x52494646, false); // "RIFF"
            // File length
            view.setUint32(4, 36 + pcmData.length, true);
            // RIFF type
            view.setUint32(8, 0x57415645, false); // "WAVE"
            // Format chunk identifier
            view.setUint32(12, 0x666d7420, false); // "fmt "
            // Format chunk length
            view.setUint32(16, 16, true);
            // Sample format (1 is PCM)
            view.setUint16(20, 1, true);
            // Channel count
            view.setUint16(22, numChannels, true);
            // Sample rate
            view.setUint32(24, sampleRate, true);
            // Byte rate (sample rate * block align)
            view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
            // Block align (channel count * bytes per sample)
            view.setUint16(32, numChannels * (bitsPerSample / 8), true);
            // Bits per sample
            view.setUint16(34, bitsPerSample, true);
            // Data chunk identifier
            view.setUint32(36, 0x64617461, false); // "data"
            // Data chunk length
            view.setUint32(40, pcmData.length, true);

            const blob = new Blob([header, pcmData], { type: 'audio/wav' });
            const url = URL.createObjectURL(blob);
            
            setAudioUrl(url);
            setLoading(false);
            return;
          } catch (e) {
            console.error('Error processing audio:', e);
            throw new Error('Failed to process audio data.');
          }
        }
        throw new Error('No audio data was returned. The model might have generated text instead.');
      } catch (err: any) {
        console.error(`Attempt ${i + 1} failed:`, err);
        if (i === retries - 1) {
          setError(err.message || 'An unexpected error occurred.');
        } else {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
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
        
        {error && (
          <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm">
            {error}
          </div>
        )}

        <button
          onClick={() => generateSpeech()}
          disabled={loading || !text}
          className="px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
          Generate Speech
        </button>
        <button
          onClick={() => { setText(''); setAudioUrl(null); setError(null); }}
          disabled={loading || (!text && !audioUrl)}
          className="px-6 py-3 bg-zinc-100 text-zinc-600 rounded-xl font-bold hover:bg-zinc-200 transition-colors disabled:opacity-50"
        >
          Clear
        </button>
      </div>
      {audioUrl && (
        <div className="mt-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-200">
          <p className="text-xs font-bold text-zinc-400 uppercase mb-4 tracking-wider">Generated Audio</p>
          <audio key={audioUrl} controls src={audioUrl} className="w-full" autoPlay />
        </div>
      )}
    </div>
  );
}
