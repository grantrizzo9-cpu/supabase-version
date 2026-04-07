import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = (process.env.ENCRYPTION_KEY || 'a-very-secret-key-that-should-be-32-bytes-long!!').padEnd(32, ' ').substring(0, 32); // MUST be 32 bytes
const IV_LENGTH = 16;

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export function decrypt(text: string): string {
  console.log('Decrypting:', text);
  console.log('ENCRYPTION_KEY length:', Buffer.from(ENCRYPTION_KEY).length);
  try {
    if (typeof text !== 'string') return '';
    const textParts = text.split(':');
    if (textParts.length !== 2) return text; // Return plain text if not encrypted
    const iv = Buffer.from(textParts[0], 'hex');
    console.log('IV length:', iv.length);
    if (iv.length !== 16) return text; // Return plain text if IV is invalid
    const encryptedText = Buffer.from(textParts[1], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (err) {
    console.error('Decryption failed:', err);
    return text; // Return plain text on failure
  }
}
