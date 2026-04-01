import { auth, db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export const trackInteraction = async (action: string, details: any) => {
  if (!auth.currentUser) return;

  try {
    await addDoc(collection(db, 'user_interactions'), {
      userId: auth.currentUser.uid,
      action,
      details,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error tracking interaction:', error);
  }
};
