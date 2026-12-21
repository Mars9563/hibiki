'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyNote, Person } from '@/components/person';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { SearchUser } from '@/lib/types';
import {
  useIsSendingRequestTo,
  useSearchUsers,
  useSearchUsersState,
  useSendFriendRequest,
} from '@/store/selectors';

export function Search() {
  const [text, setText] = useState('');
  const { query, results, status, error } = useSearchUsersState();
  const searchUsers = useSearchUsers();

  return (
    <>
      <form
        className="pane-head flex items-center gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) searchUsers(text.trim());
        }}
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Find someone by username"
          aria-label="Username"
          autoComplete="off"
        />
        {text.trim() && (
          <Button type="submit" disabled={status === 'loading'}>
            Find
          </Button>
        )}
      </form>

      <div className="pane pocket quiet-scroll">
        {status === 'loading' ? (
          <EmptyNote busy>Searching</EmptyNote>
        ) : status === 'error' ? (
          <EmptyNote>{error ?? 'The search failed. Try again.'}</EmptyNote>
        ) : results.length > 0 ? (
          <ul className="rows">
            {results.map((user) => (
              <li key={user.id}>
                <ResultRow user={user} />
              </li>
            ))}
          </ul>
        ) : (
          query.trim().length >= 2 && (
            <EmptyNote>No one new by that username.</EmptyNote>
          )
        )}
      </div>
    </>
  );
}

function ResultRow({ user }: { user: SearchUser }) {
  const sendRequest = useSendFriendRequest();
  const isSending = useIsSendingRequestTo(user.id);

  async function handleSend() {
    try {
      await sendRequest(user.id);
    } catch (err) {
      toast.error('The request was not sent', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return (
    <Person
      name={user.full_name || user.username}
      detail={`@${user.username}`}
      url={user.avatar_url}
    >
      <Button
        variant="outline"
        size="sm"
        disabled={isSending}
        onClick={handleSend}
      >
        Add friend
      </Button>
    </Person>
  );
}
