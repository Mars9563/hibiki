'use client';

import { useHasStagedFiles, useSelectedRoom } from '@/store/selectors';
import { AttachmentPreview } from './AttachmentPreview';
import { ChatInput } from './ChatInput';
import { MessageArea } from './MessageArea';
import { TopBar } from './TopBar';

export function ChatArea() {
  const room = useSelectedRoom();
  const hasStagedFiles = useHasStagedFiles();

  return (
    <>
      <TopBar />
      {/* Files waiting to be sent take the place of the conversation, with
          the message box underneath for a caption. */}
      {room &&
        (hasStagedFiles ? (
          <AttachmentPreview />
        ) : (
          <MessageArea key={room.roomId} room={room} />
        ))}
      {room && <ChatInput room={room} />}
    </>
  );
}
