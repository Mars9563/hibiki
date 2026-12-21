'use client';

import { useSelectedRoom, useSidePanelOpen } from '@/store/selectors';
import { cn } from '@/lib/utils';
import { RoomDetails } from '../details/RoomDetails';
import { RoomsList } from '../rooms/RoomsList';
import { YouMenu } from '../sidebar/YouMenu';
import { ChatArea } from '../ui/ChatArea';
import { Mark, Plates } from './Plates';
import { ViewportHeightSync } from './ViewportHeightSync';

export function ChatLayout() {
  const room = useSelectedRoom();
  const detailsOpen = useSidePanelOpen() && room !== null;

  return (
    <main
      className={cn('shell', room && 'in-room', detailsOpen && 'with-info')}
      style={{
        top: 'var(--app-offset-top, 0px)',
        height: 'var(--app-height, 100dvh)',
      }}
    >
      <ViewportHeightSync />

      <Plates />
      {detailsOpen && <i className="plate metal p-info" />}

      <Mark />
      <RoomsList />
      <YouMenu />
      <ChatArea />
      {detailsOpen && <RoomDetails key={room.roomId} room={room} />}
    </main>
  );
}
