'use client';

import { useState } from 'react';
import { Face } from '@/components/face';
import { roomName, roomPicture } from '@/lib/rooms';
import type { ChatRoom } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  useIsRoomUnread,
  useSelectedRoom,
  useSelectRoom,
} from '@/store/selectors';

export function RoomItem({ room }: { room: ChatRoom }) {
  const selectRoom = useSelectRoom();
  const isOpen = useSelectedRoom()?.roomId === room.roomId;
  const isUnread = useIsRoomUnread(room.roomId);
  const [pressed, setPressed] = useState(false);
  const name = roomName(room);

  return (
    <button
      type="button"
      className={cn('room', isUnread && 'fresh', pressed && 'hit')}
      aria-current={isOpen || undefined}
      onClick={() => {
        setPressed(true);
        selectRoom(room.roomId);
      }}
      // The light inside outlasts the press, so it is the one to wait for.
      onAnimationEnd={(e) => {
        if (e.animationName === 'key-light') setPressed(false);
      }}
    >
      <Face name={name} url={roomPicture(room)} />
      <b>{name}</b>
      {isUnread && <span className="sr-only">New message</span>}
      <i className="lamp" />
    </button>
  );
}
