export function LoadingScreen() {
  return (
    <div className="flex h-dvh w-full items-center justify-center">
      <p role="status" className="animate-pulse text-muted-foreground">
        Loading your chats
      </p>
    </div>
  );
}
