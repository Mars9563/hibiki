// ============================================================
// store/slices/createUiSlice.ts
// Replaces features/chat/context/chat-ui-context.tsx entirely.
//
// IMPORTANT: selectedRoomId is the source of truth (not the full
// room object). The full room is derived via a selector from
// rooms.byId — this avoids two copies of the same room object
// drifting out of sync (the old bug class where Context held a
// stale `selectedRoom` after the room list refetched).
// ============================================================
import type { StateCreator } from 'zustand';
import type { ChatStore } from '../chatStore';

export type UiSlice = {
  selectedRoomId: string | null;
  sidePanelOpen: boolean;

  selectRoom: (roomId: string | null) => void;
  setSidePanelOpen: (command: boolean) => void;
};

export const createUiSlice: StateCreator<
  ChatStore,
  [['zustand/immer', never]],
  [],
  UiSlice
> = (set, get) => ({
  selectedRoomId: null,
  sidePanelOpen: false,

  selectRoom: (roomId) => {
    // Switching away from a room drops anything staged but unsent —
    // staged files belong to the conversation you were composing in.
    if (get().selectedRoomId !== roomId) get().clearStagedFiles();

    set((state) => {
      if (state.selectedRoomId !== roomId) state.sidePanelOpen = false;
      state.selectedRoomId = roomId;
      if (roomId) state.unreadRoomIds.delete(roomId);
    });

    if (!roomId) return;

    // Join the socket room for live messages.
    get().joinRoom(roomId);

    // Auto-fetch page 1 if it isn't loaded yet. A live message can create
    // the room's entry before its history was ever fetched, and a failed
    // fetch leaves one behind too: both have more to load and no cursor.
    const existing = get().messagesByRoom.get(roomId);
    if (!existing || (existing.hasMore && !existing.cursor)) {
      get().loadInitialMessages(roomId);
    }
  },
  setSidePanelOpen: (command: boolean) => {
    set((state) => {
      state.sidePanelOpen = command;
    });
  },
});
