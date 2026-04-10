import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Globe, 
  Users, 
  Zap, 
  ArrowRight, 
  CheckCircle2,
  X,
  User
} from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, updateDoc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface OnboardingModalProps {
  onComplete: () => void;
}

export default function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(1);
  const [username, setUsername] = useState('');
  const [originalUsername, setOriginalUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [loading, setLoading] = useState(false);
  const totalSteps = 6;

  useEffect(() => {
    const fetchUser = async () => {
      if (auth.currentUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setUsername(data.username || '');
            setOriginalUsername(data.username || '');
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${auth.currentUser.uid}`);
        }
      }
    };
    fetchUser();
  }, []);

  const handleComplete = async () => {
    if (!auth.currentUser) {
      return;
    }
    setLoading(true);

    try {
      if (username !== originalUsername) {
        // Check if username exists
        const usernameDoc = await getDoc(doc(db, 'usernames', username.toLowerCase()));
        if (usernameDoc.exists()) {
          setUsernameError('Username already taken');
          setLoading(false);
          return;
        }

      // Update username
      try {
        await updateDoc(doc(db, 'users', auth.currentUser?.uid), {
          username: username.toLowerCase()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser?.uid}`);
      }

      // Reserve new username
      try {
        await setDoc(doc(db, 'usernames', username.toLowerCase()), {
          uid: auth.currentUser?.uid
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `usernames/${username.toLowerCase()}`);
      }

      // Delete old username
      if (originalUsername) {
        try {
          await deleteDoc(doc(db, 'usernames', originalUsername.toLowerCase()));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `usernames/${originalUsername.toLowerCase()}`);
        }
      }
    }

    try {
      await updateDoc(doc(db, 'users', auth.currentUser?.uid), {
        hasCompletedOnboarding: true
      });
      console.log('OnboardingModal.tsx: Onboarding completed, calling onComplete');
      onComplete();
    } catch (err) {
      console.error('OnboardingModal.tsx: Error updating onboarding status', err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${auth.currentUser?.uid}`);
    }
  } catch (err: any) {
    setUsernameError(err.message);
    setLoading(false);
  }
};

  const steps = [
    {
      title: "Welcome to Rizzosai",
      desc: "The ultimate infrastructure for affiliate marketers. Let's get you set up for success.",
      icon: Zap,
      color: "text-red-600",
      bg: "bg-red-500/10"
    },
    {
      title: "Choose Your Username",
      desc: "Pick a unique username for your affiliate links.",
      icon: User,
      color: "text-emerald-600",
      bg: "bg-emerald-500/10",
      isUsernameStep: true
    },
    {
      title: "Rizzos AI Content",
      desc: "Generate high-converting blogs, ads, and video scripts in seconds. Your content empire starts here.",
      icon: Sparkles,
      color: "text-blue-600",
      bg: "bg-blue-500/10"
    },
    {
      title: "1-Click Websites",
      desc: "Launch themed affiliate sites instantly. We handle the hosting, you handle the traffic.",
      icon: Globe,
      color: "text-purple-600",
      bg: "bg-purple-500/10"
    },
    {
      title: "Affiliate Program",
      desc: "Earn up to 75% commission on every referral. Our unique silent referral system helps you grow faster.",
      icon: Users,
      color: "text-orange-600",
      bg: "bg-orange-500/10"
    },
    {
      title: "Activating Your Account",
      desc: "We use Bitcoin for instant, secure account activation. It's easier than you think!",
      icon: Zap,
      color: "text-orange-500",
      bg: "bg-orange-500/10",
      isBitcoinStep: true
    }
  ];

  const currentStep = steps[step - 1];
  const Icon = currentStep.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-white/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg bg-white border border-zinc-100 rounded-3xl overflow-hidden relative shadow-2xl"
      >
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-zinc-100">
          <motion.div 
            className="h-full bg-red-600"
            initial={{ width: 0 }}
            animate={{ width: `${(step / totalSteps) * 100}%` }}
          />
        </div>

        <div className="p-10 text-center space-y-8">
          <div className={`w-20 h-20 ${currentStep.bg} ${currentStep.color} rounded-3xl flex items-center justify-center mx-auto`}>
            <Icon className="w-10 h-10" />
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900">{currentStep.title}</h2>
            <p className="text-zinc-500 leading-relaxed">{currentStep.desc}</p>
            
            {currentStep.isUsernameStep && (
              <div className="mt-4">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameError('');
                  }}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl py-3 px-4 focus:outline-none focus:border-red-500 transition-all text-zinc-900"
                  placeholder="Enter your username"
                />
                {usernameError && <p className="text-red-600 text-sm mt-2">{usernameError}</p>}
              </div>
            )}

            {currentStep.isBitcoinStep && (
              <div className="mt-4 p-6 bg-zinc-50 rounded-2xl border border-zinc-100 text-left space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold shrink-0">1</div>
                  <p className="text-sm text-zinc-600"><strong>Choose an Exchange:</strong> Use trusted apps like <strong>Binance</strong>, <strong>Strike</strong>, or <strong>CoinJar</strong>.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold shrink-0">2</div>
                  <p className="text-sm text-zinc-600"><strong>Confirm Identity:</strong> You'll need a photo of your ID. It's standard and secure.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold shrink-0">3</div>
                  <p className="text-sm text-zinc-600"><strong>Copy & Paste:</strong> Never type a Bitcoin address. Always press and hold to copy, then paste it.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0">4</div>
                  <p className="text-sm text-zinc-600"><strong>Self-Custody:</strong> Never keep large amounts on exchanges. Move your savings to your own secure wallet.</p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0">5</div>
                  <p className="text-sm text-zinc-600"><strong>Get Paid:</strong> You must paste your wallet address in <strong>Settings</strong> to receive your commissions!</p>
                </div>
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl">
                  <p className="text-[10px] font-black text-red-600 uppercase tracking-tighter text-center">
                    Double check every letter of the address before sending!
                  </p>
                </div>
                <p className="text-[11px] text-zinc-400 text-center italic">A detailed guide will be available on your dashboard.</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-6">
            <div className="flex items-center gap-4">
              {step > 1 && (
                <button
                  onClick={() => setStep(step - 1)}
                  className="text-sm font-bold text-zinc-400 hover:text-zinc-900 transition-colors"
                >
                  Back
                </button>
              )}
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <div 
                    key={s} 
                    className={`w-2 h-2 rounded-full transition-colors ${s === step ? 'bg-red-600' : 'bg-zinc-200'}`}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={() => step < totalSteps ? setStep(step + 1) : handleComplete()}
              disabled={loading || (currentStep.isUsernameStep && !username)}
              className="px-8 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2 group disabled:opacity-50"
            >
              {loading ? 'Processing...' : step === totalSteps ? "Get Started" : "Next"}
              {!loading && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
