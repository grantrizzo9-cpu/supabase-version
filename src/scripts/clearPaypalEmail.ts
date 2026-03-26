import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function clearPaypalEmail() {
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const serviceAccountPath = path.resolve(__dirname, '../../serviceAccountKey.json');

  let config;
  let serviceAccount;

  try {
    config = JSON.parse(await readFile(configPath, 'utf8'));
    serviceAccount = JSON.parse(await readFile(serviceAccountPath, 'utf8'));
  } catch (err: any) {
    console.error('Error loading configuration files:', err.message);
    return;
  }

  const app = initializeApp({
    credential: cert(serviceAccount),
    projectId: config.projectId,
  });

  const db = getFirestore(app, config.firestoreDatabaseId);

  console.log(`Clearing PayPal email for all users in project ${config.projectId}`);
  
  try {
    const snapshot = await db.collection('affiliateProfiles').get();
    
    for (const doc of snapshot.docs) {
      const data = doc.data();
      if (data.paypalEmail === 'grantrizzo2@gmail.com') {
        console.log(`Clearing PayPal email for user: ${doc.id}`);
        await doc.ref.update({ paypalEmail: '' });
      }
    }
  } catch (e) {
    console.error('Error clearing PayPal emails:', e);
  }
  
  console.log('PayPal email clearing completed.');
}

clearPaypalEmail().catch(console.error);
