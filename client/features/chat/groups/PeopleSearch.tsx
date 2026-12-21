'use client';

import { EmptyNote, Person } from '@/components/person';
import { Input } from '@/components/ui/input';
import type { SearchUser } from '@/lib/types';
import { useGroupSearchState, useSearchUsersForGroup } from '@/store/selectors';

interface PeopleSearchProps {
  /** People already chosen or already in the group. */
  exclude: Set<string>;
  action: (user: SearchUser) => React.ReactNode;
}

// Searches as you type. Shared by creating a group and adding to one.
export function PeopleSearch({ exclude, action }: PeopleSearchProps) {
  const { query, results, status, error } = useGroupSearchState();
  const searchUsers = useSearchUsersForGroup();
  const people = results.filter((user) => !exclude.has(user.id));

  return (
    <>
      <div className="pane-head">
        <Input
          value={query}
          onChange={(e) => searchUsers(e.target.value)}
          placeholder="Find people by username"
          aria-label="Username"
          autoComplete="off"
        />
      </div>
      <div className="pane pocket quiet-scroll">
        {query.trim().length < 2 ? null : status === 'loading' ? (
          <EmptyNote busy>Searching</EmptyNote>
        ) : status === 'error' ? (
          <EmptyNote>{error ?? 'The search failed. Try again.'}</EmptyNote>
        ) : people.length === 0 ? (
          <EmptyNote>No one new by that username.</EmptyNote>
        ) : (
          <ul className="rows">
            {people.map((user) => (
              <li key={user.id}>
                <Person
                  name={user.full_name || user.username}
                  detail={`@${user.username}`}
                  url={user.avatar_url}
                >
                  {action(user)}
                </Person>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
