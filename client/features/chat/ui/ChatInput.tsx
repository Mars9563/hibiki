'use client';

import { useEffect, useState } from 'react';
import { ArrowUp, Plus } from 'lucide-react';
import type { ChatRoom } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  useClearStagedFiles,
  useIsUploadingAttachment,
  useSendAttachmentMessage,
  useSendMessage,
  useStagedFiles,
} from '@/store/selectors';
import { StagedFiles } from './StagedFiles';
import { useAttachmentPicker } from './useAttachmentPicker';

// Warns on tab close/refresh only while an attachment is actively
// uploading — that's the one moment leaving early actually loses
// something. Browsers show their own text in the dialog.
function useBeforeUnloadWarning(isActive: boolean) {
  useEffect(() => {
    if (!isActive) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isActive]);
}

export function ChatInput({ room }: { room: ChatRoom }) {
  // Unsent text stays with the chat it was written in.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const text = drafts[room.roomId] ?? '';
  const setText = (value: string) =>
    setDrafts((all) => ({ ...all, [room.roomId]: value }));

  const sendMessage = useSendMessage();
  const sendAttachmentMessage = useSendAttachmentMessage();
  const stagedFiles = useStagedFiles();
  const clearStagedFiles = useClearStagedFiles();
  const { open: openFilePicker, input: fileInput } = useAttachmentPicker();

  useBeforeUnloadWarning(useIsUploadingAttachment());

  const hasStaged = stagedFiles.length > 0;
  const canSend = hasStaged || text.trim().length > 0;

  function send() {
    if (!canSend) return;
    if (hasStaged) {
      // Owns its own pending entry, error and rollback. Clearing right away
      // is safe: the files were read before this line runs.
      sendAttachmentMessage(room, stagedFiles, text);
      clearStagedFiles();
    } else {
      sendMessage(text.trim(), room);
    }
    setText('');
  }

  return (
    <form
      className={cn('compose well', hasStaged && 'staged')}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      {fileInput}
      <StagedFiles />
      <textarea
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // While composing Japanese, Enter confirms the conversion.
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={hasStaged ? 'Add a caption' : 'Say something'}
        aria-label={hasStaged ? 'Caption' : 'Message'}
        autoComplete="off"
      />
      <button
        type="button"
        className="add"
        onClick={openFilePicker}
        aria-label="Attach files"
      >
        <Plus className="size-5" />
      </button>
      {canSend && (
        <button type="submit" className="send red" aria-label="Send">
          <ArrowUp className="size-5" />
        </button>
      )}
    </form>
  );
}
