import { BookOpen, ShieldCheck, Wallet } from 'lucide-react';

export default function CryptoGuides() {
  const guides = [
    {
      title: "Binance ID Verification",
      steps: [
        "1. Go to Binance.com and click 'Register'.",
        "2. Follow the prompts to create your account.",
        "3. Once logged in, go to your Profile icon and select 'Identification'.",
        "4. Click 'Verify' and follow the instructions to upload your ID (Passport or Driver's License) and take a selfie.",
        "5. Wait for the verification process to complete."
      ]
    },
    {
      title: "CoinSpot ID Verification",
      steps: [
        "1. Go to CoinSpot.com.au and click 'Register'.",
        "2. Create your account and log in.",
        "3. Click on your profile icon and select 'Account'.",
        "4. Go to the 'Verification' tab.",
        "5. Follow the steps to verify your identity using your ID documents."
      ]
    },
    {
      title: "Swyftx ID Verification",
      steps: [
        "1. Go to Swyftx.com.au and click 'Sign Up'.",
        "2. Create your account and log in.",
        "3. Navigate to your profile settings.",
        "4. Select 'Verification' and follow the prompts to verify your identity."
      ]
    }
  ];

  return (
    <div className="p-8 space-y-10">
      <div className="bg-zinc-900 text-white p-8 rounded-3xl space-y-4">
        <h2 className="text-3xl font-bold">Crypto ID Verification Guides</h2>
        <p className="text-zinc-300">
          Getting verified is the first step to buying Bitcoin. Follow these simple guides to get started.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {guides.map((guide, index) => (
          <div key={index} className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-4">
            <div className="flex items-center gap-4">
              <ShieldCheck className="text-red-500 w-8 h-8" />
              <h3 className="text-xl font-bold">{guide.title}</h3>
            </div>
            <ul className="space-y-2 text-zinc-600">
              {guide.steps.map((step, stepIndex) => (
                <li key={stepIndex}>{step}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
