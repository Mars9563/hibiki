'use client';

import { EmptyNote } from '@/components/person';
import { Button } from '@/components/ui/button';
import { useFetchRooms, useRoomsList, useRoomsStatus } from '@/store/selectors';
import { RoomItem } from './RoomItem';

export function RoomsList() {
  const rooms = useRoomsList();
  const { status, error } = useRoomsStatus();
  const fetchRooms = useFetchRooms();

  return (
    <nav className="list quiet-scroll" aria-label="Chats">
      {rooms.length > 0 ? (
        <div className="flex flex-col gap-[1.35rem] px-[3px] pb-3">
          {rooms.map((room) => (
            <RoomItem key={room.roomId} room={room} />
          ))}
        </div>
      ) : status === 'error' ? (
        <div className="flex flex-col items-center pt-6">
          <EmptyNote>{error ?? 'Your chats could not be loaded.'}</EmptyNote>
          <Button variant="outline" onClick={() => fetchRooms()}>
            Try again
          </Button>
        </div>
      ) : status === 'success' ? (
        <EmptyNote>
          No chats yet. Add a friend or start a group from the button below.
        </EmptyNote>
      ) : (
        <EmptyNote busy>Loading chats</EmptyNote>
      )}
    </nav>
  );
}
