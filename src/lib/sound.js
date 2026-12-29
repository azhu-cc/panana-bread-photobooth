import { MUSIC_FILE, MUSIC_VOLUME, EFFECTS_VOLUME } from "../config/sound.js";

let ac, out, vol, muted = false; // sounds go to out, then through vol, which is what the mute button turns down
const ctx = () => {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ac = new A();
    out = ac.createGain(); vol = ac.createGain();
    out.gain.value = EFFECTS_VOLUME; out.connect(vol).connect(ac.destination);
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  vol.gain.value = muted ? 0 : 1;
  return ac;
};
export const setMuted = (m) => { muted = m; if (vol) vol.gain.value = m ? 0 : 1; };
/* The sound effects as a track for a video. It has them even when the booth is muted. */
export function soundTrack() { if (!ctx() || !ac.createMediaStreamDestination) return null; const d = ac.createMediaStreamDestination(); out.connect(d); return { track: d.stream.getAudioTracks()[0], stop: () => out.disconnect(d) }; }

function hiss(t, len, from, to, vol, q = 0.8) {
  const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b;
  const f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = "bandpass"; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(f).connect(g).connect(out); n.start(t);
}
function ping(freq, t, len, vol, to = out) {
  for (const [m, v] of [[1, 1], [3.01, 0.22], [5.4, 0.07]]) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = freq * m;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len / Math.sqrt(m));
    o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.05);
  }
}
export const tick = (last) => { if (ctx()) ping(last ? 880 : 587, ac.currentTime, 0.35, 0.22); };
export const shutter = () => { if (ctx()) { const t = ac.currentTime; hiss(t, 0.05, 3200, 1400, 0.7, 1.2); hiss(t + 0.075, 0.07, 1900, 700, 0.55, 1.1); } };
export const swish = () => { if (ctx()) { const t = ac.currentTime; hiss(t, 0.7, 420, 2300, 0.16, 0.6); hiss(t + 0.12, 0.6, 900, 3600, 0.08, 0.7); } };
export const pop = () => { if (ctx()) ping(1175, ac.currentTime, 0.16, 0.1); };

/* The machine and the paper, for the print moment. v = how hard it lands. */
function thump(from, to, t, len, vol, type = "sine") {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
const PAPER = {
  feed: (t) => { hiss(t, 0.05, 2600, 1500, 0.34, 1.6); thump(150, 95, t, 0.05, 0.16, "square"); },
  whoosh: (t) => hiss(t, 0.34, 600, 2800, 0.2, 0.7),
  slap: (t, v) => { hiss(t, 0.07, 1700, 420, 0.75 * v, 0.7); thump(150, 58, t, 0.11, 0.5 * v); },
  click: (t) => { hiss(t, 0.03, 3400, 2200, 0.5, 2); thump(320, 170, t, 0.04, 0.2, "square"); },
  pop: (t) => { hiss(t, 0.04, 2400, 900, 0.7, 1); thump(210, 90, t, 0.09, 0.5); hiss(t + 0.02, 0.4, 500, 2600, 0.2, 0.7); },
  ding: (t) => ping(1568, t, 1.1, 0.2),
};
export const paper = (name, v = 1) => { if (ctx()) PAPER[name](ac.currentTime + 0.001, v); };

/* Music box: a slow waltz that never repeats exactly */
let timer, bus, tag;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19], BASS = [0, 9, 5, 7];
export function startMusic() {
  if (MUSIC_FILE) {
    tag = tag || Object.assign(new Audio(import.meta.env.BASE_URL + MUSIC_FILE.replace(/^\//, "")), { loop: true, volume: MUSIC_VOLUME });
    tag.play().catch(() => {});
    return;
  }
  if (!ctx() || timer) return;
  bus = ac.createGain(); bus.gain.value = MUSIC_VOLUME * 0.5; bus.connect(ac.destination);
  let beat = 0, note = 4, next = ac.currentTime + 0.1;
  const hz = (n) => 523.25 * Math.pow(2, n / 12);
  timer = setInterval(() => {
    while (next < ac.currentTime + 0.4) {
      const bar = Math.floor(beat / 3), b = beat % 3;
      if (b === 0) ping(hz(BASS[bar % 4] - 24), next, 1.8, 0.3, bus);
      else ping(hz(BASS[bar % 4] - 12 + (b === 1 ? 4 : 7) - (BASS[bar % 4] === 9 && b === 1 ? 1 : 0)), next, 0.9, 0.1, bus);
      if (b === 0 || Math.random() < 0.55) {
        note = Math.max(0, Math.min(SCALE.length - 1, note + Math.round((Math.random() - 0.5) * 4)));
        ping(hz(SCALE[note]), next, 1.6, 0.24, bus);
      }
      beat++; next += 0.42;
    }
  }, 120);
}
export function stopMusic() {
  tag?.pause();
  clearInterval(timer); timer = null;
  if (bus) { const b = bus; bus = null; b.gain.setTargetAtTime(0, ac.currentTime, 0.15); setTimeout(() => b.disconnect(), 900); }
}
