import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';

// Read config from root
const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

let loadedServiceAccount: any = null;

export function getServiceAccount() {
    if (loadedServiceAccount) return loadedServiceAccount;
    
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
        try {
            const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY.trim();
            if (key.startsWith('{')) {
                loadedServiceAccount = JSON.parse(key);
                return loadedServiceAccount;
            }
        } catch (err) {}
    }
    
    const serviceAccountPath = path.join(process.cwd(), 'serviceAccountKey.json');
    if (fs.existsSync(serviceAccountPath)) {
        try {
            loadedServiceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
            return loadedServiceAccount;
        } catch (err) {}
    }
    
    return null;
}

export function getDbInstance() {
    if (admin.apps.length > 0) {
        const app = admin.apps[0]!;
        return firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
            ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
            : getFirestore(app);
    }

    const serviceAccount = getServiceAccount();
    let credential = serviceAccount ? admin.credential.cert(serviceAccount) : admin.credential.applicationDefault();
    let projectId = serviceAccount?.project_id || firebaseConfig.projectId;

    const app = admin.initializeApp({
        credential,
        projectId: projectId
    });
    
    console.log('--- Firebase Admin: INITIALIZED with Project:', projectId, 'Database:', firebaseConfig.firestoreDatabaseId || '(default)', '---');
    
    return firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
        ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
        : getFirestore(app);
}

export { admin };
