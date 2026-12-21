'use client';

import { toast } from 'sonner';
import { EmptyNote, Person } from '@/components/person';
import { Button } from '@/components/ui/button';
import type { PendingFriendship } from '@/lib/types';
import {
  useAcceptFriendRequest,
  useIsAcceptingFrom,
  useIsRejectingFrom,
  usePendingRequests,
  useRejectFriendRequest,
} from '@/store/selectors';

export function PendingRequests() {
  const { sent, received, status, error } = usePendingRequests();

  if (sent.length === 0 && received.length === 0) {
    return status === 'loading' ? (
      <EmptyNote busy>Loading requests</EmptyNote>
    ) : (
      <EmptyNote>
        {status === 'error'
          ? (error ?? 'Your requests could not be loaded.')
          : 'No requests waiting.'}
      </EmptyNote>
    );
  }

  return (
    <div className="pane pocket quiet-scroll">
      {received.length > 0 && (
        <ul className="rows">
          {received.map((request) => (
            <li key={request.id}>
              <ReceivedRow request={request} />
            </li>
          ))}
        </ul>
      )}

      {sent.length > 0 && (
        <>
          <h3>Sent by you</h3>
          <ul className="rows">
            {sent.map(({ id, addressee }) => (
              <li key={id}>
                <Person
                  name={addressee.full_name || addressee.username}
                  detail={`@${addressee.username}`}
                  url={addressee.avatar_url}
                >
                  <small className="text-muted-foreground">Waiting</small>
                </Person>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// Its own component so each row reads its own busy flag from the store
// without re-rendering every other row.
function ReceivedRow({ request }: { request: PendingFriendship }) {
  const { requester } = request;
  const name = requester.full_name || requester.username;
  const accept = useAcceptFriendRequest();
  const reject = useRejectFriendRequest();
  const isAccepting = useIsAcceptingFrom(requester.id);
  const isRejecting = useIsRejectingFrom(requester.id);
  const isBusy = isAccepting || isRejecting;

  async function handleAccept() {
    try {
      await accept(requester.id);
      toast.success(`You and ${name} can chat now`);
    } catch {
      toast.error(`${name}'s request was not accepted. Try again.`);
    }
  }

  async function handleReject() {
    try {
      await reject(requester.id);
      toast.success(`Declined ${name}'s request`);
    } catch {
      toast.error(`${name}'s request was not declined. Try again.`);
    }
  }

  return (
    <Person
      name={name}
      detail={`@${requester.username}`}
      url={requester.avatar_url}
    >
      <Button
        variant="ghost"
        size="sm"
        className="on-hover"
        disabled={isBusy}
        onClick={handleReject}
      >
        Decline
      </Button>
      <Button size="sm" disabled={isBusy} onClick={handleAccept}>
        Accept
      </Button>
    </Person>
  );
}
