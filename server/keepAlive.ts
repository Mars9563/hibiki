// The free Supabase plan pauses a project that gets too few database queries over 7 days
// (its docs suggest a few a day). One small query an hour stays well above that, and the
// next hour is the retry when one fails.
const HOUR_MS = 60 * 60 * 1000;

type Ping = () => PromiseLike<{ error: { message: string } | null }>;

export function startKeepAlive(ping: Ping): void {
  const run = async () => {
    try {
      const { error } = await ping();
      if (error) throw error;
    } catch (error) {
      console.error(
        'Database keep-alive failed:',
        (error as { message?: string }).message ?? error
      );
    }
  };

  void run();
  setInterval(run, HOUR_MS);
}
