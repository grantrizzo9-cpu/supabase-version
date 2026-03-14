import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Globe, 
  Users, 
  Zap, 
  ArrowRight, 
  CheckCircle2,
  X
} from 'lucide-react';
import { db, auth } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface OnboardingModalProps {
  onComplete: () => void;
}

export default function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const handleComplete = async () => {
    if (auth.currentUser) {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        hasCompletedOnboarding: true
      });
    }
    onComplete();
  };

  const steps = [
    {
      title: "Welcome to Rizzo AI",
      desc: "The ultimate infrastructure for affiliate marketers. Let's get you set up for success.",
      icon: Zap,
      color: "text-red-600",
      bg: "bg-red-500/10"
    },
    {
      title: "AI Content Studio",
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
          </div>

          <div className="flex items-center justify-between pt-6">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((s) => (
                <div 
                  key={s} 
                  className={`w-2 h-2 rounded-full transition-colors ${s === step ? 'bg-red-600' : 'bg-zinc-200'}`}
                />
              ))}
            </div>

            <button
              onClick={() => step < totalSteps ? setStep(step + 1) : handleComplete()}
              className="px-8 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2 group"
            >
              {step === totalSteps ? "Get Started" : "Next"}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
