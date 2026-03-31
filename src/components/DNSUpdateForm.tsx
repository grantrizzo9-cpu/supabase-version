import React, { useState } from 'react';
import { Loader2, Save, Server } from 'lucide-react';

interface DNSUpdateFormProps {
  onUpdateSuccess: (result: any) => void;
  onUpdateError: (error: string) => void;
}

export default function DNSUpdateForm({ onUpdateSuccess, onUpdateError }: DNSUpdateFormProps) {
  const [recordId, setRecordId] = useState('');
  const [type, setType] = useState('A');
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [proxied, setProxied] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Assuming we have a way to get the ID token. 
      // In a real app, this would come from Firebase auth.
      const idToken = await (window as any).firebase.auth().currentUser?.getIdToken();
      
      const response = await fetch('/api/dns/update', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({ recordId, type, name, content, proxied })
      });
      const data = await response.json();
      if (data.success) {
        onUpdateSuccess(data.result);
      } else {
        onUpdateError(data.error || 'Failed to update DNS');
      }
    } catch (err: any) {
      onUpdateError(err.message || 'Failed to update DNS');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
      <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
        <Server className="w-5 h-5" /> Update DNS Record
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input type="text" placeholder="Record ID" value={recordId} onChange={e => setRecordId(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2" required />
        <select value={type} onChange={e => setType(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2">
          <option value="A">A</option>
          <option value="CNAME">CNAME</option>
          <option value="TXT">TXT</option>
        </select>
        <input type="text" placeholder="Name (e.g. @)" value={name} onChange={e => setName(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2" required />
        <input type="text" placeholder="Content" value={content} onChange={e => setContent(e.target.value)} className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2" required />
      </div>
      <label className="flex items-center gap-2 text-sm text-zinc-600">
        <input type="checkbox" checked={proxied} onChange={e => setProxied(e.target.checked)} />
        Proxied (Cloudflare)
      </label>
      <button type="submit" disabled={loading} className="w-full bg-zinc-900 text-white py-2 rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2">
        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
        Update Record
      </button>
    </form>
  );
}
