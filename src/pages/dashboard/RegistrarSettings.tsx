import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Loader2, Save } from 'lucide-react';

interface RegistrarSettingsProps {
  user: User;
}

export default function RegistrarSettings({ user }: RegistrarSettingsProps) {
  const [settings, setSettings] = useState({
    namecheap_username: '',
    opensrs_username: '',
    namecheap_api_key: '',
    opensrs_api_key: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch(`/api/registrar/settings/${user.uid}`);
        const data = await response.json();
        if (data.settings) {
          setSettings(data.settings);
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [user.uid]);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch('/api/registrar/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, settings })
      });
      if (response.ok) {
        setMessage('Settings saved successfully!');
      } else {
        setMessage('Failed to save settings.');
      }
    } catch (err) {
      setMessage('Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Registrar Settings</h1>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium">Namecheap Username</label>
          <input 
            type="text" 
            value={settings.namecheap_username}
            onChange={e => setSettings({...settings, namecheap_username: e.target.value})}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Namecheap API Key</label>
          <input 
            type="password" 
            value={settings.namecheap_api_key}
            onChange={e => setSettings({...settings, namecheap_api_key: e.target.value})}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">OpenSRS Username</label>
          <input 
            type="text" 
            value={settings.opensrs_username}
            onChange={e => setSettings({...settings, opensrs_username: e.target.value})}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">OpenSRS API Key</label>
          <input 
            type="password" 
            value={settings.opensrs_api_key}
            onChange={e => setSettings({...settings, opensrs_api_key: e.target.value})}
            className="w-full p-2 border rounded"
          />
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2"
        >
          {saving ? <Loader2 className="animate-spin" /> : <Save size={16} />}
          Save Settings
        </button>
        {message && <p className="text-sm mt-2">{message}</p>}
      </div>
    </div>
  );
}
