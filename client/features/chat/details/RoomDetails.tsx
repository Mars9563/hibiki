'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Face } from '@/components/face';
import { EmptyNote, Person } from '@/components/person';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { roomDetail, roomName, roomPicture } from '@/lib/rooms';
import type { ChatRoom, GroupChatRoom, GroupMember } from '@/lib/types';
import {
  useIsPromotingMember,
  usePromoteGroupMember,
} from '@/store/selectors';
import { AddParticipantDialog } from '../groups/AddParticipantDialog';
import { EditGroupDialog } from '../groups/EditGroupDialog';

// With fewer members than this, reading the list is quicker than searching.
const SEARCH_FROM = 9;

export function RoomDetails({ room }: { room: ChatRoom }) {
  const name = roomName(room);
  const about =
    room.roomType === 'group' ? room.description : room.otherUser.status;

  return (
    <aside className="info quiet-scroll" aria-label="Details">
      <Face name={name} url={roomPicture(room)} size="6rem" className="set" />
      <h2 className="mt-5 text-xl leading-tight font-bold wrap-anywhere">
        {name}
      </h2>
      {room.roomType === 'direct' && (
        <p className="text-sm text-muted-foreground">{roomDetail(room)}</p>
      )}
      {about && <p className="mt-3 wrap-anywhere">{about}</p>}
      {room.roomType === 'group' && <Members room={room} />}
    </aside>
  );
}

function Members({ room }: { room: GroupChatRoom }) {
  const { roomId, members, currentUserId } = room;
  const isAdmin = room.currentUserRole === 'admin';

  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);

  const nameOf = (m: GroupMember) => m.fullName || m.username;
  const wanted = query.trim().toLowerCase();
  const shown = members
    .filter(
      (m) =>
        nameOf(m).toLowerCase().includes(wanted) ||
        m.username.toLowerCase().includes(wanted)
    )
    // Admins first, then by name.
    .sort((a, b) =>
      a.role !== b.role
        ? a.role === 'admin'
          ? -1
          : 1
        : nameOf(a).localeCompare(nameOf(b))
    );

  return (
    <>
      {isAdmin && (
        <div className="mt-5 flex flex-wrap gap-4">
          <Button variant="outline" onClick={() => setAdding(true)}>
            Add people
          </Button>
          <Button variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
        </div>
      )}

      <h3 className="mt-7 text-sm font-medium text-muted-foreground">
        {roomDetail(room)}
      </h3>
      {members.length >= SEARCH_FROM && (
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a member"
          aria-label="Find a member"
          autoComplete="off"
          className="mt-2 mb-1"
        />
      )}
      {shown.length === 0 && <EmptyNote>No one by that name.</EmptyNote>}
      <ul className="rows">
        {shown.map((member) => (
          <li key={member.id}>
            <MemberRow
              member={member}
              name={nameOf(member)}
              isYou={member.id === currentUserId}
              roomId={roomId}
              canPromote={isAdmin && member.role !== 'admin'}
            />
          </li>
        ))}
      </ul>

      <AddParticipantDialog
        open={adding}
        onOpenChange={setAdding}
        roomId={roomId}
        existingMemberIds={new Set(members.map((m) => m.id))}
      />
      <EditGroupDialog open={editing} onOpenChange={setEditing} room={room} />
    </>
  );
}

function MemberRow({
  member,
  name,
  isYou,
  roomId,
  canPromote,
}: {
  member: GroupMember;
  name: string;
  isYou: boolean;
  roomId: string;
  canPromote: boolean;
}) {
  const promote = usePromoteGroupMember();
  const isPromoting = useIsPromotingMember(roomId, member.id);

  async function handlePromote() {
    try {
      await promote(roomId, member.id);
      toast.success(`${name} is now an admin`);
    } catch (err) {
      toast.error(`${name} was not made an admin`, {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <Person
      name={name}
      label={isYou ? 'You' : undefined}
      detail={`@${member.username}`}
      url={member.avatarUrl}
    >
      {member.role === 'admin' ? (
        <small className="text-muted-foreground">Admin</small>
      ) : canPromote ? (
        <Button
          variant="ghost"
          size="sm"
          className="on-hover"
          disabled={isPromoting}
          onClick={handlePromote}
        >
          Make admin
        </Button>
      ) : null}
    </Person>
  );
}
