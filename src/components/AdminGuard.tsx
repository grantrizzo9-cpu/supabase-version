import { useState } from 'react';

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [code, setCode] = useState('');

  if (authenticated) {
    return <>{children}</>;
  }

  return (
    <div className="flex items-center justify-center h-screen bg-white">
      <div className="p-8 bg-white border border-zinc-100 rounded-3xl shadow-xl">
        <h2 className="text-2xl font-bold mb-4">Admin Access</h2>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter secret code"
          className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3 px-4 mb-4"
        />
        <button
          onClick={() => {
            if (code === import.meta.env.VITE_ADMIN_SECRET_CODE) {
              setAuthenticated(true);
            } else {
              alert('Incorrect code');
            }
          }}
          className="w-full py-3 bg-red-600 text-white font-bold rounded-xl"
        >
          Access Admin Panel
        </button>
      </div>
    </div>
  );
}
