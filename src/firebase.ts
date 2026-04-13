import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
console.log('firebase.ts: Firebase initialized');
export const auth = getAuth(app);
console.log('firebase.ts: Auth initialized');

// Initialize Firestore. If databaseId is (default), we can omit it.
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);
console.log('firebase.ts: Firestore initialized');

export { multiFactor } from 'firebase/auth';
