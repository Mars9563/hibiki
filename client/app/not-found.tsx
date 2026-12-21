import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Display } from '@/features/chat/display/Display';

export default function NotFound() {
  return (
    <main className="gate">
      <header className="plate metal">
        <Display as="h1" name="No page here" sub="Check the address" />
      </header>
      <section className="plate metal enter lone">
        <div>
          <p>This address does not lead anywhere in Hibiki.</p>
          <Button asChild variant="outline">
            <Link href="/">Go to your chats</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
