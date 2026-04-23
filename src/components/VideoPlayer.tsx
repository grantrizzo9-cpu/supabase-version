import React from 'react';
import ReactPlayer from 'react-player';
import { Play } from 'lucide-react';

interface VideoPlayerProps {
  url: string;
  thumbnail?: string;
}

export default function VideoPlayer({ url, thumbnail }: VideoPlayerProps) {
  const Player = ReactPlayer as any;

  return (
    <div className="relative aspect-video w-full rounded-[40px] overflow-hidden bg-zinc-100 shadow-2xl border border-zinc-200 group">
      <Player
        url={url}
        width="100%"
        height="100%"
        controls={true}
        light={thumbnail || true}
        playIcon={
          <div className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center text-white shadow-xl transform group-hover:scale-110 transition-transform duration-300">
            <Play className="w-8 h-8 fill-white" />
          </div>
        }
      />
    </div>
  );
}
