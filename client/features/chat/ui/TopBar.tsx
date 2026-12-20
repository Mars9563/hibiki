'use client';

import { ArrowLeft } from 'lucide-react';
import { roomDetail, roomName } from '@/lib/rooms';
import {
  useSelectedRoom,
  useSelectRoom,
  useSetSidePanelOpen,
  useSidePanelOpen,
} from '@/store/selectors';
import { Display } from '../display/Display';

export function TopBar() {
  const room = useSelectedRoom();
  const selectRoom = useSelectRoom();
  const detailsOpen = useSidePanelOpen();
  const setDetailsOpen = useSetSidePanelOpen();

  return (
    <header className="head">
      <button
        type="button"
        className="back"
        onClick={() => (detailsOpen ? setDetailsOpen(false) : selectRoom(null))}
        aria-label={detailsOpen ? 'Back to the chat' : 'Back to chats'}
      >
        <ArrowLeft className="size-5" />
      </button>

      {room ? (
        <Display
          key="chat"
          as="h1"
          name={roomName(room)}
          sub={roomDetail(room)}
          hint={detailsOpen ? 'Close details' : 'Details'}
          expanded={detailsOpen}
          onClick={() => setDetailsOpen(!detailsOpen)}
        />
      ) : (
        <Display
          key="none"
          as="h1"
          name="No chat open"
          sub="Choose one from the list"
        />
      )}
    </header>
  );
}
