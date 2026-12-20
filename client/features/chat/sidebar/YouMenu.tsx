'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { DropdownMenu } from 'radix-ui';
import { toast } from 'sonner';

import { Face } from '@/components/face';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import {
  useCurrentUser,
  useGroupInviteCount,
  usePendingRequests,
} from '@/store/selectors';
import { CreateGroupDialog } from '../groups/createGroupDialog';
import { GroupInvitesDialog } from '../groups/groupInviteDialog';
import { RequestsDialog } from '../requests/RequestsDialog';
import { ProfileDialog } from '../userpanel/ProfileDialog';

type Panel = 'requests' | 'create' | 'invites' | 'profile' | 'logout';

// Everything that isn't a chat lives behind this one button, so the list
// above it stays only chats.
export function YouMenu() {
  const user = useCurrentUser();
  const requests = usePendingRequests().received.length;
  const invites = useGroupInviteCount();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [panel, setPanel] = useState<Panel | null>(null);
  const panelProps = (name: Panel) => ({
    open: panel === name,
    onOpenChange: (open: boolean) => setPanel(open ? name : null),
  });

  const name = user?.full_name || user?.username || 'You';
  const waiting = requests + invites;

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="me"
            aria-label={
              waiting ? `${name}, you have ${waiting} invitations` : name
            }
          >
            <span className="relative">
              <Face name={name} url={user?.avatar_url} />
              {waiting > 0 && <i className="dot" />}
            </span>
            <b>{name}</b>
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="menu metal"
            side="top"
            align="start"
            sideOffset={7}
            avoidCollisions={false}
          >
            <DropdownMenu.Item onSelect={() => setPanel('requests')}>
              Friend requests {requests > 0 && <em>{requests}</em>}
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setPanel('create')}>
              New group
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setPanel('invites')}>
              Group invites {invites > 0 && <em>{invites}</em>}
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setPanel('profile')}>
              Profile
            </DropdownMenu.Item>
            <DropdownMenu.CheckboxItem
              checked={isDark}
              onCheckedChange={(dark) => setTheme(dark ? 'dark' : 'light')}
              onSelect={(e) => e.preventDefault()} // stay open to see it change
            >
              Dark <i className="switch" />
            </DropdownMenu.CheckboxItem>
            <DropdownMenu.Item onSelect={() => setPanel('logout')}>
              Log out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <RequestsDialog {...panelProps('requests')} />
      <CreateGroupDialog {...panelProps('create')} />
      <GroupInvitesDialog {...panelProps('invites')} />
      <ProfileDialog {...panelProps('profile')} />
      <LogOutDialog {...panelProps('logout')} />
    </>
  );
}

function LogOutDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function logOut() {
    setBusy(true);
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      router.replace('/login');
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error('You are still logged in', {
        description: 'Logging out failed. Check your connection and try again.',
      });
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Log out?</DialogTitle>
          <DialogDescription>
            You will need your password to come back.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={busy}>
              Stay
            </Button>
          </DialogClose>
          <Button variant="destructive" onClick={logOut} disabled={busy}>
            {busy ? 'Logging out' : 'Log out'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
