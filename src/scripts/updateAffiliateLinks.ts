import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function updateAffiliateLinks() {
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const serviceAccountPath = path.resolve(__dirname, 'serviceAccountKey.json');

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

  console.log(`Updating default affiliate links for all users in project ${config.projectId}`);
  
  try {
    const snapshot = await db.collection('users').get();
    
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const username = data.username;
      
      if (username) {
        const newLink = `rizzosai.com/?ref=${username}`;
        console.log(`Updating user ${doc.id} (username: ${username}) to link: ${newLink}`);
        await doc.ref.update({ defaultAffiliateLink: newLink });
      } else {
        console.log(`Skipping user ${doc.id} - no username found.`);
      }
    }
  } catch (e) {
    console.error('Error updating affiliate links:', e);
  }
  
  console.log('Affiliate link update completed.');
}

updateAffiliateLinks().catch(console.error);
