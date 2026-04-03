import { X } from 'lucide-react';
import { toolGuides } from '../constants/toolGuides';

interface ToolGuideModalProps {
  toolId: keyof typeof toolGuides;
  onClose: () => void;
}

export default function ToolGuideModal({ toolId, onClose }: ToolGuideModalProps) {
  const guide = toolGuides[toolId];
  if (!guide) return null;

  return (
    <div className="fixed inset-0 bg-zinc-900/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-zinc-900">{guide.title}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-900">
            <X className="w-6 h-6" />
          </button>
        </div>
        <p className="text-zinc-600 mb-6">{guide.description}</p>
        <ol className="list-decimal list-inside space-y-3 text-zinc-800">
          {guide.steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
