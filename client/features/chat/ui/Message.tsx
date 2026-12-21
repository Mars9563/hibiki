'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import type { MessageEntry } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Attachments, isWide } from '../messages';

const TRUNCATE_LIMIT = 300;

// Cut between characters, not inside an emoji.
const shorten = (text: string) =>
  [...text].slice(0, TRUNCATE_LIMIT).join('').trimEnd();

interface MessageProps {
  entry: MessageEntry;
  /** The first of a run from one person, which gets the pointed corner. */
  first: boolean;
}

export function Message({ entry, first }: MessageProps) {
  const { message, status } = entry;
  const { content } = message;
  const attachments = message.attachments ?? [];
  const isPending = status === 'pending';
  const sentAt = new Date(message.created_at);

  const [isExpanded, setIsExpanded] = useState(false);
  // Only a message that has just come in or gone out moves into place;
  // the ones already in the conversation are simply there.
  const [isFresh] = useState(() => Date.now() - sentAt.getTime() < 4000);

  const isLong = (content?.length ?? 0) > TRUNCATE_LIMIT;

  async function copy() {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy. Select the text instead.');
    }
  }

  return (
    <div
      tabIndex={0}
      className={cn(
        'msg',
        first && 'first',
        attachments.length > 0 && 'has',
        isWide(attachments) && 'wide',
        isPending && 'pending',
        isFresh && 'fresh-key'
      )}
    >
      {first && (
        <i className="tail" aria-hidden="true">
          <i />
        </i>
      )}
      <Attachments attachments={attachments} inert={isPending} />

      {content && (
        <p>{isLong && !isExpanded ? `${shorten(content)}…` : content}</p>
      )}
      {isLong && (
        <button
          type="button"
          className="more"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'Show less' : 'Read more'}
        </button>
      )}

      {status === 'failed' && <span className="bad">Not sent</span>}

      <div className="side">
        {isPending ? (
          <span>Sending</span>
        ) : (
          <time dateTime={message.created_at}>{format(sentAt, 'h:mm a')}</time>
        )}
        {content && (
          <button type="button" onClick={copy} aria-label="Copy message">
            <Copy className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
