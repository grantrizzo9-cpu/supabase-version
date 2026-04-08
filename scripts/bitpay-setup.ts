
import * as BitPaySDK from 'bitpay-sdk';
import * as fs from 'fs';
import * as path from 'path';

async function setupBitPay() {
  const KEY_FILE = path.join(process.cwd(), 'bitpay_private.key');
  
  // 1. Generate or load private key
  let privateKey: string;
  if (fs.existsSync(KEY_FILE)) {
    privateKey = fs.readFileSync(KEY_FILE, 'utf8');
    console.log('Using existing private key found in bitpay_private.key');
  } else {
    // Generate a new key
    const keyUtils = new BitPaySDK.KeyUtils();
    privateKey = keyUtils.generate_keypair().getPrivate().toString('hex');
    fs.writeFileSync(KEY_FILE, privateKey);
    console.log('Generated new private key and saved to bitpay_private.key');
  }

  // 2. Initialize client for Sandbox
  // We use a dummy token initially to get the pairing code
  const client = new BitPaySDK.Client(
    null, 
    BitPaySDK.Env.Test, 
    privateKey
  );

  try {
    // 3. Request a pairing code for the 'pos' (Point of Sale) facade
    // This is the standard facade for creating invoices and payouts
    const pairingCode = await client.createPosToken();
    
    console.log('\n==================================================');
    console.log('BITPAY PAIRING CODE GENERATED');
    console.log('==================================================\n');
    console.log('Your Pairing Code is:', pairingCode);
    console.log('\n1. Go to your BitPay Sandbox Dashboard (test.bitpay.com)');
    console.log('2. Go to Dashboard -> API Tokens');
    console.log('3. Click "Add New Token"');
    console.log('4. Enter the Pairing Code above and click "Approve"');
    console.log('\n==================================================\n');
    
  } catch (error: any) {
    console.error('Error generating pairing code:', error.message);
  }
}

setupBitPay();
