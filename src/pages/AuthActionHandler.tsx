import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { applyActionCode, verifyPasswordResetCode } from 'firebase/auth';

export default function AuthActionHandler() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<string>('Processing your request...');

  useEffect(() => {
    const handleAction = async () => {
      const mode = searchParams.get('mode');
      const oobCode = searchParams.get('oobCode');

      if (!mode || !oobCode) {
        setStatus('Invalid action link.');
        return;
      }

      try {
        if (mode === 'verifyEmail') {
          await applyActionCode(auth, oobCode);
          setStatus('Email verified successfully! Redirecting...');
          setTimeout(() => navigate('/dashboard', { replace: true }), 2000);
        } else if (mode === 'resetPassword') {
          await verifyPasswordResetCode(auth, oobCode);
          // For password reset, we need to redirect to a page where they can enter the new password
          navigate(`/reset-password?oobCode=${oobCode}`, { replace: true });
        } else {
          setStatus('Unsupported action mode.');
        }
      } catch (err: any) {
        console.error('Action handler error:', err);
        setStatus('Failed to process action link. The link may have expired or is invalid.');
      }
    };

    handleAction();
  }, [searchParams, navigate]);

  return (
    <div className="flex items-center justify-center h-screen bg-white text-zinc-900">
      <div className="flex flex-col items-center gap-4">
        {status.includes('Processing') && <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>}
        <p className="text-sm font-bold">{status}</p>
      </div>
    </div>
  );
}
