import { Link } from 'react-router-dom';
import { Check, Zap, Star, Shield } from 'lucide-react';
import Footer from '../components/Footer';

export default function Pricing() {
  const plans = [
    {
      name: 'Starter',
      price: '$47',
      desc: 'Essential infrastructure for those starting their affiliate marketing journey.',
      features: [
        'AI Blog Generator (10/mo)',
        'Basic Keyword Research',
        'Hosting for 1 Website',
        '70% Affiliate Commission',
        'Email Support'
      ],
      color: 'zinc',
      cta: 'Get Started'
    },
    {
      name: 'Pro',
      price: '$97',
      desc: 'Advanced tools for marketers ready to scale their content production.',
      features: [
        'Advanced AI Content Studio',
        'Deep Keyword Analysis',
        'Hosting for 5 Websites',
        '70% Affiliate Commission',
        'Priority Support',
        'Marketing Strategy Guides'
      ],
      color: 'emerald',
      cta: 'Go Pro',
      popular: true
    },
    {
      name: 'Diamond',
      price: '$197',
      desc: 'The ultimate infrastructure for serious affiliate entrepreneurs.',
      features: [
        'Elite AI Content Studio',
        'Unlimited* Hosted Websites',
        'Custom Domain Support',
        '75% Commission (10+ Ref)',
        'VIP Priority Support',
        'All Marketing Masterclasses'
      ],
      color: 'blue',
      cta: 'Get Diamond'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-900 py-32 px-6">
      <div className="max-w-7xl mx-auto text-center mb-20">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 leading-tight">
          Simple, Transparent <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-600 to-blue-600">Pricing for Growth.</span>
        </h1>
        <p className="text-xl text-zinc-600 max-w-2xl mx-auto">
          Choose the plan that fits your ambition. All plans include our core AI engine and high-performance hosting.
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <div 
            key={plan.name}
            className={cn(
              "relative p-10 rounded-3xl bg-zinc-50 border transition-all hover:translate-y-[-8px]",
              plan.popular ? "border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.1)]" : "border-zinc-100"
            )}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-red-600 text-white text-xs font-bold uppercase tracking-widest rounded-full">
                Most Popular
              </div>
            )}
            <div className="mb-8">
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-4xl font-bold">{plan.price}</span>
                <span className="text-zinc-500">/month</span>
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed">{plan.desc}</p>
            </div>
            
            <ul className="space-y-4 mb-10">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-zinc-600">
                  <Check className="w-5 h-5 text-red-600 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>

            <Link 
              to="/auth"
              className={cn(
                "block w-full py-4 text-center font-bold rounded-xl transition-all",
                plan.popular 
                  ? "bg-red-600 text-white hover:bg-red-700" 
                  : "bg-zinc-200 text-zinc-900 hover:bg-zinc-300"
              )}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>

      <div className="max-w-3xl mx-auto mt-32 p-10 rounded-3xl bg-zinc-50 border border-zinc-100 text-center">
        <Shield className="w-12 h-12 text-red-600 mx-auto mb-6" />
        <h3 className="text-2xl font-bold mb-4">Secure Payment with PayPal</h3>
        <p className="text-zinc-600 mb-8">
          We use PayPal for all subscriptions to ensure your security and provide easy management of your billing.
        </p>
        <div className="flex items-center justify-center gap-8 opacity-50 grayscale">
          <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" className="h-8" />
        </div>
      </div>
      <Footer />
    </div>
  );
}

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
