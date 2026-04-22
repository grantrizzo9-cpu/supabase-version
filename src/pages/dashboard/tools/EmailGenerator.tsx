import { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { generateText } from '../../../services/aiService';
import { Mail, Loader2, Copy, Check, ListChecks, MessageSquare, ExternalLink, Wand2, TrendingUp, Mic, MicOff } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { auth, db } from '../../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { trackInteraction } from '../../../services/interactionTracker';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import 'regenerator-runtime/runtime';

interface GeneratedEmail {
  subject: string;
  body: string;
}

export default function EmailGenerator() {
  const [niche, setNiche] = useState('');
  const [type, setType] = useState<'list-building' | 'follow-up'>('list-building');
  const [count, setCount] = useState(1);
  const [emails, setEmails] = useState<GeneratedEmail[]>([]);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [improving, setImproving] = useState(false);
  const [fetchingTrends, setFetchingTrends] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [referrer, setReferrer] = useState<string | null>(null);
  
  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  useEffect(() => {
    if (transcript) {
      setNiche(transcript);
    }
  }, [transcript]);

  // const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }); // Moved inside fetchTrends

  useEffect(() => {
    const fetchUser = async () => {
      if (auth.currentUser) {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setUsername(data.username);
          setReferrer(data.referrer);
        }
      }
    };
    fetchUser();
  }, []);

  // Silent Referral System: Use referrer's link if available, otherwise the user's own link
  const activeRef = referrer || username;
  const affiliateLink = activeRef ? `https://rizzosai.com/?ref=${activeRef}` : 'https://rizzosai.com';

  const generateEmails = async () => {
    if (!niche) return;
    setLoadingEmail(true);
    setEmails([]);
    setError(null);
    await trackInteraction('generate_emails', { niche, type, count });
    try {
      const affiliateInstruction = `IMPORTANT: Naturally include the user's affiliate link (${affiliateLink}) in a call-to-action within each email. The link should point to Rizzos AI as the solution for their business needs.`;

      const prompt = type === 'list-building' 
        ? `Write ${count} compelling marketing email(s) for a niche in: ${niche}. The goal is to get subscribers to join an email list. Explain why an email list is crucial for their business and emphasize that without one, they are leaving money on the table. Keep it professional, persuasive, and actionable. ${count > 10 ? 'Keep each email concise but high-impact.' : ''} ${affiliateInstruction}`
        : `Write a sequence of ${count} persuasive follow-up emails for a niche in: ${niche}. These emails should nurture leads who have already joined the list, providing value and eventually leading to a sale or specific action. Ensure a logical progression throughout the sequence. ${count > 10 ? 'Keep each email concise but high-impact.' : ''} ${affiliateInstruction}`;

      const text = await generateText(
        `${prompt} Provide a subject line for each email. Return the result as a JSON array of objects with 'subject' and 'body' fields.`,
        "You are an expert email marketer.",
        "application/json",
        {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              subject: { type: "STRING" },
              body: { type: "STRING" }
            },
            required: ["subject", "body"]
          }
        },
        [],
        undefined,
        0.1 * count, // Cost scales with count
        undefined,
        Math.min(8192, Math.max(4096, count * 600)) // Cap at 8192 for Flash model stability
      );

      const result = JSON.parse(text || '[]');
      if (Array.isArray(result) && result.length > 0) {
        setEmails(result);
      } else {
        throw new Error('No emails were generated. Please try again with a smaller count or a clearer niche.');
      }
    } catch (err: any) {
      console.error('Error generating email:', err);
      setError(err.message || 'An unexpected error occurred while generating your emails.');
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleImprove = async () => {
    if (!niche) return;
    setImproving(true);
    await trackInteraction('improve_niche', { niche });
    try {
      const improvedNiche = await generateText(`Improve this niche description to be more specific and profitable for marketing: "${niche}"`);
      if (improvedNiche) {
        setNiche(improvedNiche.trim());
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
        contents: "What are the top 3 trending email marketing niches for a Bitcoin affiliate program right now? Provide a brief description for each.",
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
        setNiche(trends[0].description);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingTrends(false);
    }
  };

  const copyToClipboard = async (text: string, index: number) => {
    await trackInteraction('copy_email', { index });
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <Mail className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-bold text-zinc-900">AI Email Generator</h3>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <div className="space-y-6">
          <p className="text-zinc-600">
            An email list is your most valuable asset. It allows you to build a direct relationship with your audience, drive traffic to your content, and monetize your niche. <strong>If you aren't building an email list, you are literally leaving money on the table.</strong>
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wider">Your Niche</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g., Home Office Setup, Vegan Cooking, Digital Marketing"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 focus:outline-none focus:border-blue-500 transition-all text-zinc-900"
                />
                {browserSupportsSpeechRecognition && (
                  <button
                    onClick={() => listening ? SpeechRecognition.stopListening() : SpeechRecognition.startListening({ continuous: true })}
                    className={cn(
                      "px-4 py-3 rounded-xl transition-all flex items-center justify-center gap-2",
                      listening ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    )}
                    title={listening ? "Stop recording" : "Start recording"}
                  >
                    {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                )}
                <button
                  onClick={fetchTrends}
                  disabled={fetchingTrends}
                  className="px-4 py-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  title="Fetch Trends"
                >
                  {fetchingTrends ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
                </button>
                <button
                  onClick={handleImprove}
                  disabled={improving || !niche}
                  className="px-4 py-3 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  title="Improve niche"
                >
                  {improving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wider">Email Type</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setType('list-building')}
                    className={cn(
                      "flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2",
                      type === 'list-building' 
                        ? "bg-blue-50 border-blue-200 text-blue-600" 
                        : "bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300"
                    )}
                  >
                    <ListChecks className="w-4 h-4" />
                    List Building
                  </button>
                  <button
                    onClick={() => setType('follow-up')}
                    className={cn(
                      "flex-1 py-2 px-3 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2",
                      type === 'follow-up' 
                        ? "bg-blue-50 border-blue-200 text-blue-600" 
                        : "bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300"
                    )}
                  >
                    <MessageSquare className="w-4 h-4" />
                    Follow-up
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2 uppercase tracking-wider">Count (1-20)</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={count}
                  onChange={(e) => setCount(Math.min(20, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-2 px-4 focus:outline-none focus:border-blue-500 transition-all text-zinc-900"
                />
              </div>
            </div>

            <button 
              onClick={generateEmails}
              disabled={loadingEmail || !niche}
              className="w-full px-6 py-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:bg-zinc-300 flex items-center justify-center gap-2"
            >
              {loadingEmail ? <><Loader2 className="w-5 h-5 animate-spin" /> Generating {count} Emails...</> : `Generate ${count} Email${count > 1 ? 's' : ''}`}
            </button>
            <button 
              onClick={() => setEmails([])}
              disabled={loadingEmail || emails.length === 0}
              className="w-full px-6 py-4 bg-zinc-100 text-zinc-600 font-bold rounded-xl hover:bg-zinc-200 transition-all disabled:bg-zinc-300 flex items-center justify-center gap-2"
            >
              Clear Results
            </button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm font-medium">
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-100 flex flex-col justify-center text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-blue-600" />
          </div>
          <h4 className="text-lg font-bold text-zinc-900 mb-2">Ready to Build Your List?</h4>
          <p className="text-sm text-zinc-500 mb-4">
            Our AI will craft persuasive copy designed to convert visitors into loyal subscribers. Choose "Follow-up" to create a sequence that keeps them engaged!
          </p>
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-left">
            <div className="flex items-center gap-2 text-blue-600 font-bold text-xs uppercase tracking-wider mb-1">
              <ExternalLink className="w-3 h-3" /> {referrer ? 'Silent Referral Link' : 'Your Affiliate Link'}
            </div>
            <code className="text-[10px] text-blue-800 break-all font-mono">
              {affiliateLink}
            </code>
            <p className="text-[10px] text-blue-600 mt-2 italic">
              {referrer 
                ? `This link (from your referrer ${referrer}) will be automatically embedded in your generated emails.`
                : 'This link will be automatically embedded in your generated emails.'}
            </p>
          </div>
        </div>
      </div>

      {emails.length > 0 && (
        <div className="space-y-8 mt-12">
          <div className="flex items-center justify-between">
            <h4 className="text-xl font-bold text-zinc-900">Generated Sequence</h4>
            <span className="text-sm text-zinc-500 font-medium">{emails.length} Emails Ready</span>
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            {emails.map((email, index) => (
              <div key={index} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                <div className="bg-zinc-50 px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 bg-blue-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {index + 1}
                    </span>
                    <h5 className="font-bold text-zinc-900 truncate max-w-md">
                      Subject: {email.subject}
                    </h5>
                  </div>
                  <button
                    onClick={() => copyToClipboard(`${email.subject}\n\n${email.body}`, index)}
                    className="p-2 hover:bg-zinc-200 rounded-lg transition-all text-zinc-500"
                    title="Copy to clipboard"
                  >
                    {copiedIndex === index ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <div className="p-6">
                  <div className="text-zinc-700 whitespace-pre-wrap font-mono text-sm leading-relaxed">
                    {email.body}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
