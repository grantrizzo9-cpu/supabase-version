import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// Initialize Firebase Admin
const serviceAccountPath = path.join(process.cwd(), 'serviceAccountKey.json');
let serviceAccount: any = null;

if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
} else if (fs.existsSync(serviceAccountPath)) {
  serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
} else {
  console.error('Service account credentials not found');
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}
const db = admin.firestore();

async function updateWallets() {
  console.log('Starting wallet update...');
  const snapshot = await db.collection('affiliateProfiles').get();
  const testWallet = 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh';
  
  let count = 0;
  for (const doc of snapshot.docs) {
    await doc.ref.update({ btcWalletAddress: testWallet });
    console.log(`Updated wallet for ${doc.id}`);
    count++;
  }
  console.log(`Finished updating ${count} wallets.`);
}

updateWallets().catch(console.error);
