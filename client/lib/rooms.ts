import type { ChatRoom } from './types';

// A direct chat is named after the other person, a group has its own name.
export function roomName(room: ChatRoom): string {
  return room.roomType === 'group'
    ? room.name
    : room.otherUser.fullName || room.otherUser.username;
}

export function roomPicture(room: ChatRoom): string | null {
  return room.roomType === 'group' ? room.avatarUrl : room.otherUser.avatarUrl;
}

export function roomDetail(room: ChatRoom): string {
  if (room.roomType === 'direct') return `@${room.otherUser.username}`;
  const count = room.members.length;
  return `${count} ${count === 1 ? 'member' : 'members'}`;
}
