// ============================================================
// features/chat/display/signal.ts
// What the display at the top shows. The store reports what happens to a
// message and the display turns it into a pulse, so every movement means
// something:
//   orange, leaving slowly        a message is on its way
//   green, running off the right  it was sent
//   red, falling back             it was not sent
//   green, coming in              a message was received
// This lives outside React and the store because it changes on every
// animation frame.
// ============================================================
export type Colour = readonly [number, number, number];

export const COLOURS = {
  way: [245, 166, 84],
  ok: [98, 214, 150],
  bad: [240, 98, 86],
  calm: [176, 204, 232],
} as const satisfies Record<string, Colour>;

type Pulse = {
  x: number; // 0 = left end, 1 = right end
  speed: number;
  strength: number;
  goal: number; // strength it is heading for; 0 = fading out
  colour: Colour;
  target: Colour;
  mode: 'way' | 'out' | 'in' | 'back';
};

export type Note = { text: string; colour: Colour; stays: boolean };

let pulses: Pulse[] = [];
const sending = new Map<string, { pulse: Pulse; since: number }>();

// A fast connection confirms a message before the orange pulse could be
// seen, so the display keeps it for at least this long.
const MIN_SENDING = 500;

let level = 0;
let levelGoal = 0;

const wakeListeners = new Set<() => void>();
const noteListeners = new Set<(note: Note) => void>();

const wake = () => wakeListeners.forEach((fn) => fn());
const say = (text: string, colour: Colour, stays = false) => {
  if (text) noteListeners.forEach((fn) => fn({ text, colour, stays }));
};

function add(pulse: Partial<Pulse>): Pulse {
  const full: Pulse = {
    x: 0,
    speed: 0,
    strength: 0,
    goal: 1,
    colour: COLOURS.way,
    target: COLOURS.way,
    mode: 'way',
    ...pulse,
  };
  pulses.push(full);
  wake();
  return full;
}

function settle(
  id: string,
  mode: 'out' | 'back',
  colour: Colour,
  text: string
) {
  const entry = sending.get(id);
  sending.delete(id);
  const finish = () => {
    if (entry) {
      entry.pulse.mode = mode;
      entry.pulse.target = colour;
    }
    say(text, colour);
    wake();
  };
  const seen = entry ? performance.now() - entry.since : MIN_SENDING;
  if (seen >= MIN_SENDING) finish();
  else setTimeout(finish, MIN_SENDING - seen);
}

const incoming = { x: 1.12, speed: 1.05, mode: 'in' } as const;

// The words are what the display says; pass '' to move only the wave.
export const signal = {
  sending(id: string, text = 'Sending') {
    sending.set(id, { pulse: add({}), since: performance.now() });
    say(text, COLOURS.way, true);
  },

  sent(id: string, text = 'Sent') {
    settle(id, 'out', COLOURS.ok, text);
  },

  failed(id: string, text = 'Not sent') {
    settle(id, 'back', COLOURS.bad, text);
  },

  received(text: string) {
    add({ ...incoming, colour: COLOURS.ok, target: COLOURS.ok });
    say(text, COLOURS.ok);
  },

  hello() {
    add({ ...incoming, colour: COLOURS.calm, target: COLOURS.calm });
  },

  /** A short ripple, for a key pressed on the sign-in pages. */
  tap() {
    level = Math.min(0.5, level + 0.28);
    wake();
  },

  /** How loud the recording that is playing is right now, 0 to 1. */
  audio(value: number) {
    levelGoal = value * 0.95;
    wake();
  },
};

export function onWake(fn: () => void) {
  wakeListeners.add(fn);
  return () => void wakeListeners.delete(fn);
}

export function onNote(fn: (note: Note) => void) {
  noteListeners.add(fn);
  return () => void noteListeners.delete(fn);
}

const mix = (a: Colour, b: Colour, k: number): Colour => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Moves everything forward by `dt` seconds. Returns false once it is at rest. */
export function step(dt: number): boolean {
  for (const p of pulses) {
    p.colour = mix(p.colour, p.target, Math.min(1, dt * 9));
    p.strength += (p.goal - p.strength) * Math.min(1, dt * 7);
    if (p.mode === 'way') {
      p.x += (0.5 - p.x) * 1.5 * dt;
    } else if (p.mode === 'out') {
      p.speed = Math.min(1.5, p.speed + 2.6 * dt);
      p.x += p.speed * dt;
    } else if (p.mode === 'in') {
      p.speed = Math.max(0.35, p.speed - 0.75 * dt);
      p.x -= p.speed * dt;
      if (p.x < 0.12) p.goal = 0;
    } else {
      p.x -= 0.42 * dt;
      if (p.x < 0.16) p.goal = 0;
    }
  }
  pulses = pulses.filter(
    (p) => p.x < 1.25 && (p.goal > 0 || p.strength > 0.02)
  );

  level += (levelGoal - level) * Math.min(1, dt * 13);
  if (levelGoal === 0 && level < 0.004) level = 0;

  return pulses.length > 0 || level > 0 || levelGoal > 0;
}

const DOT = 8;

/** Draws the dots. `start` is where the text ends; the wave fades in after it. */
export function paint(canvas: HTMLCanvasElement, start: number, now: number) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  const w = Math.round(width * ratio);
  const h = Math.round(height * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const rows = Math.max(1, Math.floor((height - 18) / DOT / 2));
  const seconds = now / 1000;

  for (let i = 0; i < Math.floor(width / DOT); i++) {
    const x = i * DOT + DOT / 2;
    const clear = Math.max(0, Math.min(1, (x - start) / 70));
    if (clear === 0) continue;
    const at = (x - start) / (width - start);

    let amp = 0;
    let nearest = 0;
    let colour: Colour = COLOURS.calm;
    for (const p of pulses) {
      const near = Math.exp(-(((at - p.x) / 0.075) ** 2));
      const beat = p.mode === 'way' ? 0.82 + 0.18 * Math.sin(seconds * 7) : 1;
      amp += p.strength * near * beat * (0.62 + 0.38 * Math.sin(i * 1.3));
      if (near * p.strength > nearest) {
        nearest = near * p.strength;
        colour = p.colour;
      }
    }
    amp +=
      level *
      (0.2 +
        0.75 *
          Math.abs(
            Math.sin(i * 0.7 + seconds * 7) * Math.cos(i * 0.23 - seconds * 4)
          ));
    amp = Math.min(1, amp) * clear;

    const tint = mix(COLOURS.calm, colour, Math.min(1, nearest * 5));
    for (let j = -rows; j <= rows; j++) {
      const reach = Math.abs(j) / rows;
      const on = reach <= amp;
      ctx.fillStyle = on
        ? `rgb(${tint.map(Math.round).join(' ')})`
        : 'rgb(127 166 200)';
      ctx.globalAlpha = (on ? 0.95 - 0.3 * reach : 0.1) * clear;
      ctx.beginPath();
      ctx.arc(x, height / 2 + j * DOT, on ? 2.3 : 1.5, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
