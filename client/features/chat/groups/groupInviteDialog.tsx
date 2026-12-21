'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { EmptyNote, Person } from '@/components/person';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { PendingGroupInviteWithRoster } from '@/lib/types';
import {
  useAcceptGroupInvite,
  useFetchGroupInvites,
  useGroupInvitesState,
  useIsAcceptingGroupInvite,
  useIsRejectingGroupInvite,
  useRejectGroupInvite,
} from '@/store/selectors';

interface GroupInvitesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GroupInvitesDialog({
  open,
  onOpenChange,
}: GroupInvitesDialogProps) {
  const { invites, status, error } = useGroupInvitesState();
  const fetchInvites = useFetchGroupInvites();

  useEffect(() => {
    if (open) fetchInvites();
  }, [open, fetchInvites]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent layout="list">
        <DialogHeader>
          <DialogTitle>Group invites</DialogTitle>
        </DialogHeader>
        <div className="split">
          <section className="metal">
            <div className="pane pocket quiet-scroll">
              {invites.length > 0 ? (
                <ul className="rows">
                  {invites.map((invite) => (
                    <li key={invite.id}>
                      <InviteRow invite={invite} />
                    </li>
                  ))}
                </ul>
              ) : status === 'loading' ? (
                <EmptyNote busy>Loading invites</EmptyNote>
              ) : (
                <EmptyNote>
                  {status === 'error'
                    ? (error ?? 'Your invites could not be loaded.')
                    : 'No invites waiting.'}
                </EmptyNote>
              )}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InviteRow({ invite }: { invite: PendingGroupInviteWithRoster }) {
  const { room, inviter } = invite;
  const accept = useAcceptGroupInvite();
  const reject = useRejectGroupInvite();
  const isAccepting = useIsAcceptingGroupInvite(invite.id);
  const isRejecting = useIsRejectingGroupInvite(invite.id);
  const isBusy = isAccepting || isRejecting;

  async function handleAccept() {
    try {
      await accept(invite.id);
    } catch {
      toast.error(`You did not join ${room.name}. Try again.`);
    }
  }

  async function handleReject() {
    try {
      await reject(invite.id);
      toast.success(`Declined ${room.name}`);
    } catch {
      toast.error(`The invite to ${room.name} was not declined. Try again.`);
    }
  }

  return (
    <details className="invite">
      <summary>
        <Person
          name={room.name}
          detail={`From ${inviter.full_name || inviter.username}`}
          url={room.avatar_url}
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
            Join
          </Button>
        </Person>
      </summary>
      {/* Who is in it already, and who else was asked */}
      <ul className="pb-3 pl-12">
        {invite.roster.map((member) => (
          <li key={member.userId}>
            <Person
              name={member.fullName || member.username}
              detail={`@${member.username}`}
              url={member.avatarUrl}
            >
              {member.status === 'pending' && (
                <small className="text-muted-foreground">Invited</small>
              )}
            </Person>
          </li>
        ))}
      </ul>
    </details>
  );
}
