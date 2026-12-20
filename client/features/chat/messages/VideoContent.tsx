'use client';

import { useEffect, useRef } from 'react';
import { Maximize } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Attachment } from '@/lib/types';
import { Knob } from './Knob';
import type { AttachmentGroupProps } from './types';
import { timeLabel, usePlayer } from './usePlayer';

function Film({ file }: { file: Attachment }) {
  const ref = useRef<HTMLVideoElement>(null);
  const { playing, at, duration, toggle, seek } = usePlayer(ref);

  // The browser's own controls are only wanted in full screen.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const sync = () => {
      video.controls = document.fullscreenElement === video;
    };
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  function openFullScreen() {
    const video = ref.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!video) return;
    // iPhones have no requestFullscreen, only their own version for video.
    if (video.requestFullscreen) void video.requestFullscreen();
    else video.webkitEnterFullscreen?.();
  }

  return (
    <div className={cn('window film', playing && 'on')}>
      <video
        ref={ref}
        src={file.url}
        playsInline
        preload="metadata"
        onClick={() => {
          if (!document.fullscreenElement) toggle();
        }}
      />
      <Knob
        name={file.fileName}
        playing={playing}
        at={at}
        duration={duration}
        onToggle={toggle}
        onSeek={seek}
      />
      <button
        type="button"
        className="full"
        onClick={openFullScreen}
        aria-label="Full screen"
      >
        <Maximize className="size-4" />
      </button>
      <span className="left">{timeLabel(at, duration)}</span>
    </div>
  );
}

export function VideoContent({ attachments }: AttachmentGroupProps) {
  return attachments.map((file) => <Film key={file.id} file={file} />);
}
