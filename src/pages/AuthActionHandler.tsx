import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase';
import { checkActionCode } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';

export default function AuthActionHandler() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleAction = async () => {
      const mode = searchParams.get('mode');
      const oobCode = searchParams.get('oobCode');

      if (!mode || !oobCode) {
        setError('Invalid action link.');
        return;
      }

      try {
        // 1. Validate the action code and get the email
        const actionInfo = await checkActionCode(auth, oobCode);
        const email = actionInfo.data.email;

        // 2. Find the user's username in Firestore
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', email));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setError('User not found.');
          return;
        }

        const userData = querySnapshot.docs[0].data();
        const username = userData.username || 'user';

        // 3. Redirect to the dynamic URL
        navigate(`/${username}?mode=${mode}&oobCode=${oobCode}`, { replace: true });
      } catch (err: any) {
        console.error('Action handler error:', err);
        setError('Failed to process action link. The link may have expired.');
      }
    };

    handleAction();
  }, [searchParams, navigate]);

  if (error) {
    return <div className="p-10 text-center text-red-600">{error}</div>;
  }

  return (
    <div className="flex items-center justify-center h-screen bg-white text-zinc-900">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
        <p className="text-sm font-bold">Processing your request...</p>
      </div>
    </div>
  );
}
