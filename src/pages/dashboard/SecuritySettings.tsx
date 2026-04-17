import { useState } from 'react';
import { auth } from '../../firebase';
import { PhoneAuthProvider, signInWithPhoneNumber, RecaptchaVerifier, multiFactor } from 'firebase/auth';

export default function SecuritySettings() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const setupMFA = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // 1. Initialize Recaptcha
      const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
      });

      // 2. Start MFA enrollment
      const multiFactorSession = await multiFactor(user).getSession();
      const phoneInfoOptions = {
        phoneNumber: phoneNumber,
        session: multiFactorSession
      };
      const phoneAuthProvider = new PhoneAuthProvider(auth);
      const verificationId = await phoneAuthProvider.verifyPhoneNumber(phoneInfoOptions, recaptchaVerifier);
      setVerificationId(verificationId);
      setMessage('Verification code sent! Please enter it below.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const verifyMFA = async () => {
    try {
      const user = auth.currentUser;
      if (!user || !verificationId) return;

      const cred = PhoneAuthProvider.credential(verificationId, verificationCode);
      const multiFactorAssertion = (multiFactor as any).phoneAssertion(cred);
      
      await multiFactor(user).enroll(multiFactorAssertion, 'My Phone');
      setMessage('2FA successfully enabled!');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <h2 className="text-2xl font-bold">Security Settings</h2>
      <div className="bg-white p-6 rounded-2xl border border-zinc-200 space-y-4">
        <h3 className="font-bold">Enable SMS 2FA</h3>
        <input 
          type="tel" 
          placeholder="+1234567890" 
          value={phoneNumber} 
          onChange={(e) => setPhoneNumber(e.target.value)}
          className="w-full p-3 rounded-xl border border-zinc-300"
        />
        <button onClick={setupMFA} className="bg-zinc-900 text-white px-6 py-3 rounded-xl font-bold">Send Code</button>
        <div id="recaptcha-container"></div>
        
        {verificationId && (
          <div className="space-y-4">
            <input 
              type="text" 
              placeholder="Verification Code" 
              value={verificationCode} 
              onChange={(e) => setVerificationCode(e.target.value)}
              className="w-full p-3 rounded-xl border border-zinc-300"
            />
            <button onClick={verifyMFA} className="bg-zinc-900 text-white px-6 py-3 rounded-xl font-bold">Verify & Enable</button>
          </div>
        )}
        {error && <p className="text-red-500">{error}</p>}
        {message && <p className="text-emerald-500">{message}</p>}
      </div>
    </div>
  );
}
