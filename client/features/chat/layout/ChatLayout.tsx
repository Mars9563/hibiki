'use client';

import { useSelectedRoom, useSidePanelOpen } from '@/store/selectors';
import { cn } from '@/lib/utils';
import { RoomDetails } from '../details/RoomDetails';
import { RoomsList } from '../rooms/RoomsList';
import { YouMenu } from '../sidebar/YouMenu';
import { ChatArea } from '../ui/ChatArea';
import { ViewportHeightSync } from './ViewportHeightSync';

// The plates are the metal between the grooves. They are separate from the
// content so that content can come and go without moving the surface.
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

      <i className="plate metal p-mark" />
      <i className="plate metal p-head" />
      <i className="plate metal p-list" />
      <i className="plate metal p-log" />
      <i className="plate metal p-me" />
      <i className="plate metal p-write" />
      {detailsOpen && <i className="plate metal p-info" />}

      <div className="mark" aria-hidden="true">
        Hibiki
      </div>
      <RoomsList />
      <YouMenu />
      <ChatArea />
      {detailsOpen && <RoomDetails key={room.roomId} room={room} />}
    </main>
  );
}
