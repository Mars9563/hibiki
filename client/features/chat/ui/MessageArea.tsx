'use client';

import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
import { format, isThisYear, isToday, isYesterday } from 'date-fns';
import { Face } from '@/components/face';
import { EmptyNote } from '@/components/person';
import { Button } from '@/components/ui/button';
import type { ChatRoom, MessageEntry } from '@/lib/types';
import {
  useLoadInitialMessages,
  useLoadMoreMessages,
  useMessagesForRoom,
  useRoomMessageMeta,
} from '@/store/selectors';
import { Message } from './Message';

function dayLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, isThisYear(date) ? 'd MMMM' : 'd MMMM yyyy');
}

type Group = { key: string; senderId: string; entries: MessageEntry[] };
type Day = { label: string; groups: Group[] };

// Days, and inside them the runs of messages from one person.
function groupMessages(entries: MessageEntry[]): Day[] {
  const days: Day[] = [];
  for (const entry of entries) {
    const label = dayLabel(new Date(entry.message.created_at));
    let day = days.at(-1);
    if (day?.label !== label) {
      day = { label, groups: [] };
      days.push(day);
    }
    const group = day.groups.at(-1);
    if (group?.senderId === entry.message.sender_id) {
      group.entries.push(entry);
    } else {
      day.groups.push({
        key: entry.clientTempId ?? entry.message.id,
        senderId: entry.message.sender_id,
        entries: [entry],
      });
    }
  }
  return days;
}

// How close to the bottom still counts as reading the newest messages.
const NEAR = 120;

export function MessageArea({ room }: { room: ChatRoom }) {
  const { roomId, currentUserId } = room;
  const entries = useMessagesForRoom(roomId);
  const { hasMore, isLoadingInitial, isLoadingMore, error } =
    useRoomMessageMeta(roomId);
  const loadMore = useLoadMoreMessages();
  const loadInitial = useLoadInitialMessages();

  const logRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  // Height before older messages went in above, to keep the place.
  const heightBefore = useRef<number | null>(null);

  // Follows the newest message while you are at the bottom, also when
  // pictures load and push the content down.
  useEffect(() => {
    const log = logRef.current;
    const thread = threadRef.current;
    if (!log || !thread) return;

    const follow = () => {
      if (atBottom.current) log.scrollTop = log.scrollHeight;
    };
    const onScroll = () => {
      atBottom.current =
        log.scrollHeight - log.scrollTop - log.clientHeight < NEAR;
    };
    const sizes = new ResizeObserver(follow);
    sizes.observe(thread);
    sizes.observe(log);
    log.addEventListener('scroll', onScroll, { passive: true });
    follow();

    return () => {
      sizes.disconnect();
      log.removeEventListener('scroll', onScroll);
    };
  }, []);

  const firstId = entries[0]?.message.id;
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log || heightBefore.current === null) return;
    log.scrollTop += log.scrollHeight - heightBefore.current;
    heightBefore.current = null;
  }, [firstId]);

  // Your own message always brings you back down to it.
  const last = entries.at(-1);
  const lastKey = last?.clientTempId;
  useLayoutEffect(() => {
    const log = logRef.current;
    if (!log || !lastKey) return;
    atBottom.current = true;
    log.scrollTop = log.scrollHeight;
  }, [lastKey]);

  function handleLoadMore() {
    const log = logRef.current;
    if (!log || isLoadingMore) return;
    heightBefore.current = log.scrollHeight;
    atBottom.current = false;
    loadMore(roomId);
  }

  const members = room.roomType === 'group' ? room.members : null;

  return (
    <div className="log quiet-scroll" ref={logRef} tabIndex={-1}>
      <div className="thread" ref={threadRef}>
        {entries.length === 0 &&
          (isLoadingInitial ? (
            <EmptyNote busy>Loading messages</EmptyNote>
          ) : error ? (
            <div className="flex flex-col items-center">
              <EmptyNote>{error}</EmptyNote>
              <Button variant="outline" onClick={() => loadInitial(roomId)}>
                Try again
              </Button>
            </div>
          ) : (
            <EmptyNote>Nothing here yet. Say something.</EmptyNote>
          ))}

        {hasMore && entries.length > 0 && (
          <div className="flex justify-center pb-2">
            <Button
              variant="outline"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? 'Loading' : 'Older messages'}
            </Button>
          </div>
        )}

        {groupMessages(entries).map((day) => (
          <Fragment key={day.label}>
            <div className="day">
              <i className="groove" />
              <span>{day.label}</span>
              <i className="groove" />
            </div>

            {day.groups.map((group) => {
              const isMine = group.senderId === currentUserId;
              // Only a group chat needs to say who is speaking.
              const sender = isMine
                ? undefined
                : members?.find((m) => m.id === group.senderId);
              const showsSender = !isMine && members !== null;
              const name =
                sender?.fullName || sender?.username || 'Former member';

              return (
                <div
                  key={group.key}
                  className={
                    isMine ? 'grp mine' : showsSender ? 'grp faced' : 'grp'
                  }
                >
                  {showsSender && (
                    <>
                      <span className="who">{name}</span>
                      <span className="by">
                        <Face name={name} url={sender?.avatarUrl} />
                      </span>
                    </>
                  )}
                  {group.entries.map((entry, i) => (
                    <Message
                      key={entry.clientTempId ?? entry.message.id}
                      entry={entry}
                      first={i === 0}
                    />
                  ))}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
