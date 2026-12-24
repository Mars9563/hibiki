// Run: npm run test:keepalive
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { startKeepAlive } from '../keepAlive.ts';

const HOUR = 60 * 60 * 1000;
const settle = () => new Promise((resolve) => setImmediate(resolve));

function setup(t, ping) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const errors = t.mock.method(console, 'error', () => {});
  const pinger = mock.fn(ping);
  startKeepAlive(pinger);
  return { pinger, errors };
}

test('queries at startup, then every hour', async (t) => {
  const { pinger, errors } = setup(t, async () => ({ error: null }));
  assert.equal(pinger.mock.callCount(), 1);
  t.mock.timers.tick(HOUR - 1);
  assert.equal(pinger.mock.callCount(), 1);
  t.mock.timers.tick(1);
  t.mock.timers.tick(HOUR);
  assert.equal(pinger.mock.callCount(), 3);
  await settle();
  assert.equal(errors.mock.callCount(), 0);
});

test('a returned error is logged and the next hour still runs', async (t) => {
  const { pinger, errors } = setup(t, async () => ({ error: { message: 'paused' } }));
  await settle();
  assert.match(errors.mock.calls[0].arguments.join(' '), /keep-alive.*paused/i);
  t.mock.timers.tick(HOUR);
  assert.equal(pinger.mock.callCount(), 2);
});

test('a thrown error never reaches the process', async (t) => {
  const { pinger, errors } = setup(t, async () => { throw new Error('no network'); });
  await settle();
  assert.match(errors.mock.calls[0].arguments.join(' '), /keep-alive.*no network/i);
  t.mock.timers.tick(HOUR);
  assert.equal(pinger.mock.callCount(), 2);
});
