'use client';

import { useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Download from 'yet-another-react-lightbox/plugins/download';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';

import { cn } from '@/lib/utils';
import type { Attachment } from '@/lib/types';
import type { AttachmentGroupProps } from './types';

// The grid holds four. With more, the last one says how many are behind it.
const SHOWN = 4;

// Loads the server-generated thumbnail when present, falling back to
// the full image once if that thumbnail is missing/expired (e.g.
// images uploaded before thumbnails existed, or optimistic sends where
// `url` is a local blob and there's no thumbnail at all).
function Shot({
  file,
  label,
  more,
  onOpen,
}: {
  file: Attachment;
  label: string;
  more: number;
  onOpen: () => void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [tall, setTall] = useState(false);
  const src =
    file.thumbnailUrl && !thumbFailed ? file.thumbnailUrl : file.url;

  return (
    <button
      type="button"
      className={cn('window', tall && 'tall')}
      onClick={onOpen}
      aria-label={label}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={(e) =>
          setTall(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)
        }
        onError={() => {
          if (file.thumbnailUrl && !thumbFailed) setThumbFailed(true);
        }}
      />
      {more > 0 && <span>+{more}</span>}
    </button>
  );
}

export function ImageContent({ attachments }: AttachmentGroupProps) {
  // -1 = closed; otherwise the slide index the viewer opened at.
  const [index, setIndex] = useState(-1);
  const count = attachments.length;

  const slides = attachments.map((img) => ({
    src: img.url,
    alt: img.fileName,
    thumbnail: img.thumbnailUrl ?? undefined,
    download: { url: img.url, filename: img.fileName },
  }));

  // Thumbnails strip only earns its space with more than one image.
  const plugins =
    count > 1 ? [Zoom, Counter, Download, Thumbnails] : [Zoom, Download];

  return (
    <>
      <div className={`shots n${Math.min(count, SHOWN)}`}>
        {attachments.slice(0, SHOWN).map((img, i) => (
          <Shot
            key={img.id}
            file={img}
            label={
              count > 1
                ? `Open photo ${i + 1} of ${count}, ${img.fileName}`
                : `Open ${img.fileName}`
            }
            more={i === SHOWN - 1 ? count - SHOWN : 0}
            onOpen={() => setIndex(i)}
          />
        ))}
      </div>

      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        slides={slides}
        plugins={plugins}
        carousel={{ finite: true }}
        controller={{ closeOnBackdropClick: true }}
        styles={{
          root: {
            '--yarl__color_backdrop': 'rgb(13 16 24 / 0.96)',
            '--yarl__thumbnails_container_background_color':
              'rgb(13 16 24 / 0.96)',
            '--yarl__thumbnails_thumbnail_background': '#0b0e14',
            '--yarl__thumbnails_thumbnail_border_color': 'transparent',
            '--yarl__thumbnails_thumbnail_active_border_color': '#dfe4f1',
          },
        }}
        thumbnails={{
          width: 84,
          height: 60,
          border: 2,
          borderRadius: 6,
          padding: 0,
          gap: 10,
          vignette: false,
        }}
        zoom={{ maxZoomPixelRatio: 3 }}
      />
    </>
  );
}
