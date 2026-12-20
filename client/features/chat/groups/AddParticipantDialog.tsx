'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { SearchUser } from '@/lib/types';
import {
  useInviteToGroup,
  useIsInvitingToGroup,
  useSearchUsersForGroup,
} from '@/store/selectors';
import { PeopleSearch } from './PeopleSearch';

interface AddParticipantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: string;
  existingMemberIds: Set<string>;
}

export function AddParticipantDialog({
  open,
  onOpenChange,
  roomId,
  existingMemberIds,
}: AddParticipantDialogProps) {
  const searchUsers = useSearchUsersForGroup();

  // The search is shared with creating a group; clear it on close so the
  // next one starts fresh.
  function handleOpenChange(next: boolean) {
    if (!next) searchUsers('');
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent layout="list">
        <DialogHeader>
          <DialogTitle>Add people</DialogTitle>
        </DialogHeader>
        <div className="split">
          <section className="metal">
            <PeopleSearch
              exclude={existingMemberIds}
              action={(user) => <InviteButton user={user} roomId={roomId} />}
            />
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InviteButton({ user, roomId }: { user: SearchUser; roomId: string }) {
  const invite = useInviteToGroup();
  const isBusy = useIsInvitingToGroup(roomId, user.id);
  // They only become a member once they accept, so remember it here.
  const [isInvited, setIsInvited] = useState(false);

  async function handleInvite() {
    try {
      await invite(roomId, user.id);
      setIsInvited(true);
    } catch (err) {
      toast.error('The invite was not sent', {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  return isInvited ? (
    <small className="text-muted-foreground">Invited</small>
  ) : (
    <Button
      variant="outline"
      size="sm"
      disabled={isBusy}
      onClick={handleInvite}
    >
      Invite
    </Button>
  );
}
