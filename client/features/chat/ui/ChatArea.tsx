'use client';

import { useSelectedRoom } from '@/store/selectors';
import { ChatInput } from './ChatInput';
import { MessageArea } from './MessageArea';
import { TopBar } from './TopBar';

export function ChatArea() {
  const room = useSelectedRoom();

  return (
    <>
      <TopBar />
      {room && <MessageArea key={room.roomId} room={room} />}
      {room && <ChatInput room={room} />}
    </>
  );
}
