import { Toaster } from 'sonner';

// Below the display, so a toast never covers what it is showing.
export default function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      style={{ fontFamily: 'var(--font-chat)' }}
      offset={{ top: 'var(--toast-top, 10rem)', right: '1.5rem' }}
      mobileOffset={{ top: 'var(--toast-top, 7.4rem)' }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'slab metal flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 px-5 py-4 text-sm text-foreground',
          title: 'font-semibold',
          description: 'text-muted-foreground',
          icon: 'mt-0.5',
        },
      }}
    />
  );
}
