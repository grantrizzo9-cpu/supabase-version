import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function migrate() {
  // Load config files using fs to be more robust
  const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
  const serviceAccountPath = path.resolve(__dirname, '../../serviceAccountKey.json');

  let config;
  let serviceAccount;

  try {
    config = JSON.parse(await readFile(configPath, 'utf8'));
    serviceAccount = JSON.parse(await readFile(serviceAccountPath, 'utf8'));
  } catch (err: any) {
    console.error('Error loading configuration files:', err.message);
    console.log('Make sure both firebase-applet-config.json and serviceAccountKey.json exist in the root folder.');
    return;
  }

  // Initialize Firebase Admin using the service account key
  const app = initializeApp({
    credential: cert(serviceAccount),
    projectId: config.projectId,
  });

  // Target the specific named database
  const db = getFirestore(app, config.firestoreDatabaseId);

  console.log(`Starting migration: hostproai -> rizzosai for project ${config.projectId}, database ${config.firestoreDatabaseId}`);
  
  const collections = ['users', 'affiliateProfiles', 'contentProjects', 'leads', 'usernames'];
  
  for (const collectionName of collections) {
    console.log(`Processing collection: ${collectionName}`);
    try {
      const snapshot = await db.collection(collectionName).get();
      
      for (const doc of snapshot.docs) {
        const data = doc.data();
        let updated = false;
        const newData = { ...data };
        
        // Recursive function to replace string values
        const replaceInObject = (obj: any) => {
          for (const key in obj) {
            if (typeof obj[key] === 'string') {
              if (obj[key].includes('hostproai')) {
                obj[key] = obj[key].replace(/hostproai/g, 'rizzosai');
                updated = true;
              }
            } else if (typeof obj[key] === 'object' && obj[key] !== null) {
              replaceInObject(obj[key]);
            }
          }
        };
        
        replaceInObject(newData);
        
        if (updated) {
          console.log(`Updating document: ${doc.id}`);
          await doc.ref.update(newData);
        }
      }
    } catch (e) {
      console.error(`Error processing collection ${collectionName}:`, e);
    }
  }
  
  console.log('Migration completed.');
}

migrate().catch(console.error);
