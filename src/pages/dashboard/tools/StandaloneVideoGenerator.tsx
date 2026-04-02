import VideoGeneratorComponent from '../../../components/VideoGenerator';
import { Video } from 'lucide-react';

export default function StandaloneVideoGenerator() {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Video className="w-8 h-8 text-red-600" />
        <h1 className="text-3xl font-bold text-zinc-900">AI Video Generator</h1>
      </div>
      <p className="text-zinc-600">
        Describe the video you want to create, and our AI will bring it to life.
      </p>
      <VideoGeneratorComponent />
    </div>
  );
}
