import { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Mail, Loader2 } from 'lucide-react';

export default function EmailGenerator() {
  const [niche, setNiche] = useState('');
  const [generatedEmail, setGeneratedEmail] = useState('');
  const [subjectLines, setSubjectLines] = useState<string[]>([]);
  const [loadingEmail, setLoadingEmail] = useState(false);

  const generateEmail = async () => {
    if (!niche) return;
    setLoadingEmail(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Write a compelling marketing email for a niche in: ${niche}. The goal is to get subscribers to join an email list. Explain why an email list is crucial for their business and emphasize that without one, they are leaving money on the table. Keep it professional, persuasive, and actionable. Also, provide 3 compelling subject lines for this email.`,
        config: {
          seed: Math.floor(Math.random() * 1000000),
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              emailBody: { type: Type.STRING },
              subjectLines: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["emailBody", "subjectLines"]
          }
        }
      });

      const result = JSON.parse(response.text || '{}');
      setGeneratedEmail(result.emailBody || '');
      setSubjectLines(result.subjectLines || []);
    } catch (error) {
      console.error('Error generating email:', error);
    } finally {
      setLoadingEmail(false);
    }
  };

  return (
    <div className="p-8 rounded-3xl bg-white border border-zinc-100 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <Mail className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-bold text-zinc-900">AI Email Generator</h3>
      </div>
      <p className="text-zinc-600 mb-6">
        An email list is your most valuable asset. It allows you to build a direct relationship with your audience, drive traffic to your content, and monetize your niche. <strong>If you aren't building an email list, you are literally leaving money on the table.</strong>
      </p>
      <p className="text-zinc-600 mb-6">
        Enter your niche below, and our AI will generate a persuasive email and compelling subject lines to help you start building your list today.
      </p>
      <div className="flex flex-col gap-4">
        <input
          type="text"
          placeholder="e.g., Home Office Setup, Vegan Cooking, Digital Marketing"
          value={niche}
          onChange={(e) => setNiche(e.target.value)}
          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 focus:outline-none focus:border-blue-500 transition-all text-zinc-900"
        />
        <button 
          onClick={generateEmail}
          disabled={loadingEmail || !niche}
          className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all disabled:bg-zinc-300 flex items-center justify-center gap-2"
        >
          {loadingEmail ? <><Loader2 className="w-5 h-5 animate-spin" /> Generating...</> : 'Generate Email'}
        </button>
      </div>
      {generatedEmail && (
        <div className="mt-8 p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
          <h4 className="font-bold text-zinc-900 mb-4">Suggested Subject Lines:</h4>
          <ul className="list-disc pl-5 mb-6 text-zinc-700">
            {subjectLines.map((line, index) => (
              <li key={index} className="font-medium">{line}</li>
            ))}
          </ul>
          <h4 className="font-bold text-zinc-900 mb-4">Generated Email:</h4>
          <div className="text-zinc-700 whitespace-pre-wrap font-mono text-sm">
            {generatedEmail}
          </div>
        </div>
      )}
    </div>
  );
}
