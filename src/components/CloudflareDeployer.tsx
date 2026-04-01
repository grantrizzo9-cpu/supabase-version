import { useState } from 'react';
import { Loader2, Cloud } from 'lucide-react';

export default function CloudflareDeployer({ projectName }: { projectName: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleDeploy = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('/api/deploy/cloudflare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projectName }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to deploy');
      
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-white rounded-xl border border-zinc-200">
      <h4 className="text-sm font-bold text-zinc-900 mb-2">Deploy to Cloudflare Pages</h4>
      <p className="text-xs text-zinc-500 mb-4">Trigger a new deployment for project: <span className="font-mono">{projectName}</span></p>
      
      <button
        onClick={handleDeploy}
        disabled={loading}
        className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
        Deploy Now
      </button>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {success && <p className="mt-2 text-xs text-green-600">Deployment triggered successfully!</p>}
    </div>
  );
}
