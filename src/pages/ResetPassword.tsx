import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { confirmPasswordReset } from 'firebase/auth';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const oobCode = searchParams.get('oobCode');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oobCode) return;
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setStatus('Password reset successfully! Redirecting...');
      setTimeout(() => navigate('/auth', { replace: true }), 2000);
    } catch (err: any) {
      setStatus('Failed to reset password: ' + err.message);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-zinc-50">
      <form onSubmit={handleReset} className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md space-y-4">
        <h2 className="text-xl font-bold">Set New Password</h2>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New Password"
          className="w-full p-3 border rounded-lg"
          required
        />
        <button type="submit" className="w-full p-3 bg-red-600 text-white rounded-lg font-bold">
          Reset Password
        </button>
        {status && <p className="text-sm text-center font-bold">{status}</p>}
      </form>
    </div>
  );
}
