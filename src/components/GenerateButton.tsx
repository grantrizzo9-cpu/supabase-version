import React from 'react';
import { Sparkles, Loader2 } from 'lucide-react';

interface GenerateButtonProps {
  onGenerate: () => Promise<void>;
  isLoading: boolean;
}

export const GenerateButton: React.FC<GenerateButtonProps> = ({ onGenerate, isLoading }) => {
  return (
    <button
      onClick={onGenerate}
      disabled={isLoading}
      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-all disabled:opacity-50"
      title="Generate with AI"
    >
      {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
    </button>
  );
};
