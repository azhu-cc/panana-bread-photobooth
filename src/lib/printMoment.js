/*
  THE PRINT MOMENT
  Two strips come out with real weight, then the controls slide in.

  Each strip is a stiff card: gravity, bounce, spin and friction are worked out
  at its four corners. It also bends and shines like photo paper. People can
  grab a strip and throw it, or tap one to make it hop.

  It shows the finished strip from drawStrip(), so what lands is what prints.
  One unit = the height of a strip. y points up from the ledge.
  Which way they come out is picked in src/config/motion.js.

  film = true makes a version with no page around it, for printVideo.js.
*/
import { LOGO } from "../config/brand.js";
import { calm } from "./spring.js";
import { paper } from "./sound.js";
import { fontCss } from "./type.js";

const G = 9.2, HW = 1 / 6, HH = 0.5, SPIN = (4 * HW * HW + 4 * HH * HH) / 12, BENDS = 48, TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, mix = (a, b, t) => a + (b - a) * t;
const turned = ([x, y], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const newCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });

/* Very old browsers can't draw it. They get the plain sheet instead. */
let able;
export const canPlay = () => (able ??= (() => { try { const g = document.createElement("canvas").getContext("webgl"); g?.getExtension("WEBGL_lose_context")?.loseContext(); return !!g; } catch { return false; } })());

/* THE BACK OF THE STRIP. It only shows while a strip turns over in the air. Drawn 600 wide, like the front. */
function drawBack(g) {
  g.fillStyle = "#f8f7f3"; g.fillRect(0, 0, 600, 1800);
  g.save(); const k = 460 / LOGO.w; g.translate(70, 640); g.scale(k, k); g.fillStyle = "#000"; g.fill(new Path2D(LOGO.ink), "evenodd"); g.fillStyle = "#c4001a"; g.fill(new Path2D(LOGO.red)); g.restore();
  g.fillStyle = "#000"; g.textAlign = "center"; g.font = fontCss("editorial", 56); g.fillText("this is an easter egg", 300, 880);
  /* a fried egg */
  g.translate(300, 1045); g.lineWidth = 9; g.lineJoin = "round"; g.strokeStyle = "#000"; g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(-58, -84); g.bezierCurveTo(-8, -122, 66, -108, 92, -64); g.bezierCurveTo(112, -30, 146, -22, 142, 22); g.bezierCurveTo(138, 68, 88, 60, 58, 82); g.bezierCurveTo(22, 108, -28, 104, -56, 78); g.bezierCurveTo(-80, 56, -134, 66, -140, 18); g.bezierCurveTo(-146, -30, -92, -58, -58, -84); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(4, -8, 45, 0, 7); g.fillStyle = "#f7b51c"; g.fill(); g.stroke();
  g.beginPath(); g.arc(4, -8, 27, 3.5, 4.5); g.strokeStyle = "#fff"; g.lineCap = "round"; g.stroke();
}

/* canvas and logo sit in the stage. mark = the small logo in the top bar, where the big one ends up. onOpen = the controls are in. */
export function createMoment({ canvas, stage, logo, red, panel, mark, bar, onOpen, film }) {
  const paint = painter(canvas), mouse = { x: 0, y: 0, in: false };
  let W = 0, h = 0, dpr = 1, L = {}, strips = [], kind = "drop", clock = 0, art = null, ready = false;
  let open = 0, openV = 0, openTo = 0, told = false, ledge = 0, ledgeV = 0, blink = 0, last = 0, quiet = 0, raf = 0, paused = false, press = null;

  /* ---- where things sit, in screen pixels. e = how far the controls are in, 0 to 1 ---- */
  function place(e) {
    if (film) { const big = 440, top = 100, slot = top + (big * LOGO.h) / LOGO.w + 24, floor = 796; return { right: W, foot: h, slot, floor, cx: W / 2, H: (floor - slot) * 0.9, logo: [W / 2 - big / 2, top, big, 1] }; } // 9:16, clear of the buttons and captions apps put at the top and bottom
    const { wide, top, side, low, home } = L, right = wide ? W - side * e : W, big = Math.min(W * (wide ? 0.62 : 0.88), wide ? 520 : 460, h * 0.6), bigTop = wide ? 30 : 22, bigFoot = bigTop + (big * LOGO.h) / LOGO.w;
    const foot = wide ? h : mix(h, top + low, e), slot = mix(bigFoot + (wide ? 26 : 20), top + (wide ? 20 : 12), e), floor = foot - (wide ? 46 : 30);
    return { right, foot, slot, floor, cx: right / 2, H: Math.max(40, Math.min((floor - slot) * 0.8, right * 1.09)), logo: home ? [mix(right / 2 - big / 2, home.x, e), mix(bigTop, home.y, e), mix(big, home.w, e), 1] : [right / 2 - big / 2, bigTop - 40 * e, big, 1 - e * 1.7] };
  }
  function lay() {
    const e = clamp(open, 0, 1); Object.assign(L, place(e)); L.up = (L.floor - L.slot) / L.H; if (film) return;
    const [x, y, w, o] = L.logo;
    logo.style.cssText = `width:${w}px;transform:translate(${x}px,${y}px);opacity:${told ? 0 : clamp(o, 0, 1)}`;
    panel.style.transform = L.wide && e < 1 ? `translateX(${(1 - e) * 100}%)` : "";
    stage.style.height = L.wide ? "" : L.foot - L.top + "px";
  }
  function size() {
    if (film) { W = film.w / 2; h = film.h / 2; dpr = 2; canvas.width = film.w; canvas.height = film.h; return lay(); }
    if (paused) return;
    W = document.documentElement.clientWidth; dpr = Math.min(2, devicePixelRatio || 1);
    const wide = W > 900, top = bar.offsetHeight, m = mark?.getBoundingClientRect(), box = bar.getBoundingClientRect();
    h = wide ? Math.max(innerHeight, top + 560) : innerHeight;
    L = { wide, top, side: wide ? panel.offsetWidth : 0, low: Math.min(500, h * 0.62), home: wide && m?.width ? { x: m.left - box.left, y: m.top - box.top, w: m.width } : null };
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(h * dpr); canvas.style.cssText = `width:${W}px;height:${h}px`;
    lay(); bake(); wake();
  }

  /* the strip at the size it is shown, and its plain back */
  function bake() {
    if (!art) return;
    const w = clamp(Math.round((Math.max(place(0).H, place(1).H) * dpr) / 3), 60, art.width), a = newCanvas(w, w * 3), b = newCanvas(w, w * 3);
    let from = art; // halved in steps, so fine lines stay clean
    while (from.width > w * 2) { const s = newCanvas(from.width / 2, from.height / 2); s.getContext("2d").drawImage(from, 0, 0, s.width, s.height); from = s; }
    const x = a.getContext("2d"), z = b.getContext("2d");
    x.imageSmoothingQuality = "high"; x.drawImage(from, 0, 0, w, w * 3);
    z.scale(w / 600, w / 600); drawBack(z);
    paint.pictures(a, b); ready = true;
  }

  const card = (i) => ({ i, side: i ? 1 : -1, x: i ? 0.2 : -0.2, y: 9, a: 0, vx: 0, vy: 0, va: 0, restX: i ? 0.2 : -0.206, restA: i ? -0.115 : 0.135, lean: 0, vl: 0, yaw: 0, vyaw: 0, turn: 0, c: 0.1, vc: 0, m: 0, vm: 0, dev: 0, mode: "wait", gate: null, touch: -9, hits: 0, held: null });
  function show(strip, how) {
    if (strip) { art = strip; bake(); }
    kind = how; strips = [card(0), card(1)]; clock = 0; open = openV = openTo = 0; told = false; ledge = ledgeV = blink = 0; press = null;
    if (calm() && !film) { // less motion: just there
      strips.forEach((b) => { const a = b.restA * 0.75; Object.assign(b, { x: b.restX, a, y: HH * Math.cos(a) + HW * Math.sin(Math.abs(a)), dev: 1, mode: "free", touch: 0, hits: 1 }); });
      open = openTo = 1; lay(); arrived();
    } else if (how === "toast") strips.forEach((b) => { b.y = -HH - 0.02; });
    lay(); wake();
  }
  const arrived = () => { if (told) return; told = true; onOpen(); };

  /* ---- what happens before gravity takes over ---- */
  function cue(b) {
    if (kind === "drop") {
      const t = clock - 0.35 - b.i * 0.62; if (t < 0) return;
      if (b.mode === "wait") { b.mode = "feed"; b.gate = "slot"; b.step = -1; }
      const n = Math.floor(t / 0.16); if (n > b.step && n < 3) { b.step = n; paper("feed"); }
      b.y = L.up - [0, 1, 2].reduce((s, k) => s + 0.09 * soft((t - k * 0.16) / 0.1), 0) + HH;
      if (t > 0.56) { b.mode = "free"; b.vy = -1.4; blink = 1; paper("whoosh"); }
    } else {
      const t = clock - 0.25; if (b.mode === "wait") { b.mode = "feed"; b.gate = "floor"; }
      if (t < 0) return;
      if (!b.i && !b.said) { b.said = true; paper("click"); ledgeV -= 0.5; }
      b.y = -HH + 0.07 * soft(t / 0.16) - 0.035 * soft((t - 0.42) / 0.14) + (t > 0.16 && t < 0.42 ? Math.sin(t * 150) * 0.0016 : 0);
      if (t > 0.56 + b.i * 0.09) { b.mode = "free"; b.vy = Math.sqrt(2 * G * (b.i ? 1.52 : 1.38)); b.vm += 2; ledgeV += 0.9; blink = 1; if (!b.i) paper("pop"); }
    }
  }

  const corners = [[-HW, -HH], [HW, -HH], [-HW, HH], [HW, HH]];
  function step(b, dt) {
    if (b.mode !== "free") { cue(b); if (b.mode !== "free") return bend(b, dt); }
    b.vy -= G * dt;
    if (b.held) { // a spring from the finger to the spot that was grabbed, so the strip swings from there
      const p = turned(b.held.p, b.a), vx = b.vx - b.va * p[1], vy = b.vy + b.va * p[0], fx = clamp((b.held.x - b.x - p[0]) * 420 - vx * 26, -160, 160), fy = clamp((b.held.y - b.y - p[1]) * 420 - vy * 26, -160, 160);
      b.vx += fx * dt; b.vy += fy * dt; b.va += ((p[0] * fy - p[1] * fx) / SPIN) * dt * 0.55; b.va *= 1 - 3.2 * dt; b.vc -= vy * 5.4 * dt; b.vl += vx * dt * 2;
    }
    b.va = clamp(b.va, -14, 14); b.vx *= 1 - 0.25 * dt; b.va *= 1 - 0.5 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    if (b.gate === "slot") { b.a = b.va = 0; b.x = 0.2 * b.side; if (b.y + HH < L.up) { b.gate = null; b.va = -0.42 * b.side; } }
    if (b.gate === "floor") { b.a = b.va = 0; if (b.y - HH > 0.01) { b.gate = null; b.va = b.i ? -0.34 : 0.38; b.turn = -TAU * b.side; b.vc += 1.6; } }
    let hit = 0;
    if (!b.gate) for (const c of corners) {
      const r = turned(c, b.a), deep = b.y + r[1]; if (deep >= 0) continue;
      const vx = b.vx - b.va * r[1], vy = b.vy + b.va * r[0];
      if (vy < 0) {
        const j = (-(1 + clamp((-vy - 0.6) * 0.26, 0, 0.38)) * vy) / (1 + (r[0] * r[0]) / SPIN), f = clamp(-vx / (1 + (r[1] * r[1]) / SPIN), -0.45 * j, 0.45 * j);
        b.vx += f; b.vy += j; b.va += (r[0] * j - r[1] * f) / SPIN; hit = Math.max(hit, -vy);
      }
      b.y -= deep * 0.5; b.touch = clock;
    }
    const wall = L.right / 2 / L.H - 0.1; if (Math.abs(b.x) > wall && !b.held) { b.x = Math.sign(b.x) * wall; b.vx *= -0.5; b.va += b.vx; }
    if (hit > 0.7) land(b, hit);
    /* leaning on the wall behind: a standing strip settles into its place, and a thrown one turns upright on the way down */
    if (!b.held && !b.gate && (b.hits || clock - b.touch < 0.12)) {
      const off = b.restA + Math.round((b.a - b.restA) / TAU) * TAU - b.a;
      if (clock - b.touch < 0.12) { b.va += (clamp(off, -0.4, 0.4) * 360 - b.va * 17) * dt; b.vx += ((b.restX - b.x) * 60 - b.vx * 9) * dt; } else b.va += (off * 62 - b.va * 7.5) * dt;
    }
    bend(b, dt);
  }
  function land(b, v) {
    paper("slap", clamp(v / 4.2, 0.12, 1.1)); b.hits++;
    b.vc += v * 0.85; b.vm += v * 1.5; b.vl += v * 0.22; ledgeV -= v * 0.12;
    strips.forEach((o) => { if (o !== b && !o.held && o.hits) { o.vc += v * 0.3; o.vm += v * 0.5; if (v > 2) o.va -= 0.35 * o.side; } });
    if (kind === "toast" && b.i && b.hits === 1) paper("ding");
  }
  /* paper: a slow bend (c), a quick shiver (m), a tilt towards you (lean) and a turn (yaw). dev = how far the picture has come up. */
  function bend(b, dt) {
    const near = mouse.in && !b.held && b.hits && open > 0.6 ? 1 : 0, mx = (mouse.x - (L.cx + b.x * L.H)) / L.H, my = (L.floor - b.y * L.H - mouse.y) / L.H, pull = near * clamp(1.15 - Math.hypot(mx, my), 0, 1), air = b.gate || clock - b.touch < 0.1 ? 0 : clamp(-b.vy * 0.035, -0.16, 0.16), spin = Math.abs(b.turn - b.yaw) > 0.9;
    b.vc += ((0.09 + air - b.c) * 270 - b.vc * 4.4) * dt; b.c += b.vc * dt;
    b.vm += (-b.m * 1500 - b.vm * 13) * dt; b.m += b.vm * dt;
    b.vl += ((clamp(my, -0.6, 0.6) * 0.42 * pull - b.lean) * 90 - b.vl * 8) * dt; b.lean += b.vl * dt;
    b.vyaw += ((b.turn + clamp(mx, -0.5, 0.5) * 1.05 * pull - b.yaw) * (spin ? 34 : 80) - b.vyaw * (spin ? 8.6 : 9)) * dt; b.yaw += b.vyaw * dt;
    if (b.hits) b.dev = Math.min(1, b.dev + dt / 1.5);
  }
  function tick(dt) {
    const n = Math.max(1, Math.round(dt * 480)), d = dt / n;
    for (let i = 0; i < n; i++) {
      clock += d; for (const b of strips) step(b, d);
      ledgeV += (-ledge * 700 - ledgeV * 16) * d; ledge += ledgeV * d;
      if (!film && !openTo && strips.length && strips.every((b) => b.hits) && clock - Math.max(...strips.map((b) => (b.first ??= clock))) > 0.95) openTo = 1;
      openV += ((openTo - open) * 62 - openV * 14.5) * d; open += openV * d;
    }
    blink = Math.max(0, blink - dt * 4.2); if (openTo && open > 0.985) arrived(); lay();
  }

  /* ---- drawing ---- */
  const lid = () => 1 - 0.93 * Math.sin(Math.min(1, blink) * Math.PI); // the shutter in the logo blinks
  const Y = new Float32Array(BENDS + 1), Z = new Float32Array(BENDS + 1), T = new Float32Array(BENDS + 1), mesh = new Float32Array((BENDS + 1) * 12);
  function draw() {
    if (!film) red.style.transform = `scale(1,${lid()})`;
    const lw = Math.min(L.H * 1.02, L.right), x = L.cx - lw / 2, ly = L.floor - ledge * L.H * 0.5;
    paint.begin(W, h, dpr); paint.bar(x, ly, lw, 4); if (kind === "drop") paint.bar(x, L.slot - 4, lw, 4);
    if (ready) for (const b of strips) if (b.mode !== "wait") { b.gate === "slot" ? paint.clip(L.slot, h) : paint.clip(0, ly); strip(b, ly); }
  }
  /* bends the card along its length, turns it, and hands the shape to the painter */
  function strip(b, ly) {
    const H = L.H, N = BENDS, cy = Math.cos(b.yaw), sy = Math.sin(b.yaw), ca = Math.cos(b.a), sa = Math.sin(b.a), F = 3.1, ox = L.cx + b.x * H, oy = ly - b.y * H;
    let mz = 0, n = 0;
    for (let i = 0; i <= N; i++) { const s = i / N; T[i] = b.lean + b.c * (2 * s - 1) * 1.5 + b.m * Math.sin(TAU * s); if (i) { const t = (T[i] + T[i - 1]) / 2; Y[i] = Y[i - 1] + Math.cos(t) / N; Z[i] = Z[i - 1] - Math.sin(t) / N; mz += Z[i]; } }
    mz /= N + 1; const my = Y[N] / 2;
    for (let i = 0; i <= N; i++) for (const u of [-0.5, 0.5]) {
      const X = u * HW * 2, z = Z[i] - mz, w = (F + X * sy - z * cy) / F, x = (X * cy + z * sy) / w, y = (Y[i] - my) / w, px = ox + (x * ca - y * sa) * H, py = oy - (x * sa + y * ca) * H;
      mesh.set([((px / W) * 2 - 1) * w, (1 - (py / h) * 2) * w, w, u + 0.5, i / N, T[i]], n); n += 6;
    }
    const far = 0.016 + (b.gate ? 0.1 : clamp(b.y - HH, 0, 0.7)) * 0.07 + (b.held ? 0.035 : 0);
    paint.shadow(ox + far * H * 0.8, oy + far * H * 1.1, H * HW * Math.max(0.05, Math.abs(cy)), H * HH * 0.995, -b.a, H * (0.012 + far * 0.42), 0.34 / (1 + far * 9));
    paint.card(mesh, sy, cy, soft(b.dev));
  }

  /* ---- fingers and mice ---- */
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const unit = ([x, y]) => [(x - L.cx) / L.H, (L.floor - y) / L.H];
  const under = (p) => { const [x, y] = unit(p); return [...strips].reverse().find((b) => { if (b.mode !== "free" || b.gate) return false; const q = turned([x - b.x, y - b.y], -b.a); return Math.abs(q[0]) < HW + 0.02 && Math.abs(q[1]) < HH + 0.02; }); };
  const skip = () => { if (strips.length) { openTo = 1; wake(); } };
  function hop(b) { b.vy = 3.1; b.va = -0.5 * b.side; b.turn -= TAU * b.side; b.vm += 2; b.touch = -9; paper("whoosh"); }
  function down(e) {
    const p = spot(e), b = under(p); if (e.button) return; if (!b) return skip(); if (calm()) return;
    const [x, y] = unit(p); b.held = { x, y, p: turned([x - b.x, y - b.y], -b.a) }; strips = [...strips.filter((o) => o !== b), b];
    press = { b, at: performance.now(), x: p[0], y: p[1], far: 0 }; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add("grab"); wake(); e.preventDefault();
  }
  function move(e) {
    const p = spot(e); mouse.x = p[0]; mouse.y = p[1]; mouse.in = e.pointerType === "mouse" || !!press;
    if (press) { const [x, y] = unit(p); press.b.held.x = x; press.b.held.y = Math.max(0.05, y); press.far = Math.max(press.far, Math.hypot(p[0] - press.x, p[1] - press.y)); } else canvas.classList.toggle("can", !!under(p));
    wake();
  }
  function up(e) {
    if (!press) return;
    const { b, at, far } = press; b.held = null; press = null; canvas.classList.remove("grab"); if (e.pointerType !== "mouse") mouse.in = false;
    if (performance.now() - at < 260 && far < 8) hop(b);
    b.vx = clamp(b.vx, -6, 6); b.vy = clamp(b.vy, -8, 6.5); wake();
  }
  const leave = () => { if (!press) { mouse.in = false; wake(); } }, still = (e) => { if (under(spot(e.touches[0]))) e.preventDefault(); }; // a finger on a strip moves the strip, not the page

  /* ---- time ---- */
  function wake() { quiet = 0; if (!raf && !paused && !film) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; const dt = Math.min(0.034, (now - last) / 1000); last = now; if (dt > 0) tick(dt); draw();
    const rest = !strips.length || (told && strips.every((b) => b.hits && !b.held && b.dev >= 1 && Math.abs(b.vy) + Math.abs(b.va) + Math.abs(b.vx) + Math.abs(b.vc) + Math.abs(b.vm) + Math.abs(b.vl) + Math.abs(b.vyaw) < 0.09) && Math.abs(openTo - open) < 0.001);
    quiet = rest ? quiet + dt : 0;
    if (quiet < 0.5) raf = requestAnimationFrame(frame); // sleeps when nothing moves
  }

  if (film) { size(); return { show, tick, draw, get logo() { return L.logo; }, get lid() { return lid(); }, get done() { return strips.length > 0 && strips.every((b) => b.dev >= 1); }, destroy: () => paint.stop() }; }

  const listen = [[canvas, "pointerdown", down], [canvas, "pointermove", move], [canvas, "pointerleave", leave], [window, "pointerup", up], [window, "pointercancel", up], [window, "resize", size], [panel, "focusin", (e) => e.target.matches("button") && skip()], [canvas, "touchstart", still, { passive: false }], [canvas, "webglcontextlost", (e) => e.preventDefault()], [canvas, "webglcontextrestored", () => { paint.start(); bake(); wake(); }]];
  listen.forEach(([el, ...a]) => el.addEventListener(...a));
  size();
  return {
    show, skip,
    /* while the home printer page is showing */
    pause(on) { if (on === paused) return; paused = on; cancelAnimationFrame(raf); raf = 0; if (on) { stage.style.height = ""; logo.style.opacity = 0; } else size(); },
    destroy() { cancelAnimationFrame(raf); paused = true; listen.forEach(([el, ...a]) => el.removeEventListener(...a)); stage.style.height = panel.style.transform = ""; paint.stop(); },
  };
}

/* THE PAINTER. Draws bent, glossy paper and soft shadows on the graphics card. */
function painter(canvas) {
  const CARD = [`attribute vec3 p; attribute vec3 q; varying vec3 v; void main(){ gl_Position = vec4(p.xy, 0., p.z); v = q; }`, `precision mediump float; varying vec3 v; uniform sampler2D F, B; uniform vec3 k;
    void main(){
      bool face = k.y >= 0.; vec4 c = face ? texture2D(F, vec2(v.x, 1. - v.y)) : texture2D(B, vec2(1. - v.x, 1. - v.y));
      if (face) { float d = smoothstep(0., 1., k.z * 1.7 - v.y * .7), g = dot(c.rgb, vec3(.3, .59, .11)); c.rgb = mix(mix(vec3(g), vec3(.93, .925, .905) * c.a, .34), c.rgb, d); }
      float t = v.z, s = face ? 1. : -1.; vec3 n = normalize(vec3(k.x * cos(t) * s, sin(t) * s, abs(k.y) * cos(t)));
      float lit = dot(n, normalize(vec3(-.32, .5, 1.))) / .86; c.rgb *= clamp(mix(1., lit, face ? .55 : .34), .6, 1.05);
      vec3 hl = normalize(vec3(-.34 + (v.x - .5) * .3, .3 + (v.y - .5) * .62, 1.)); c.rgb += (face ? .36 : .1) * pow(max(dot(n, hl), 0.), 190.) * c.a;
      gl_FragColor = c;
    }`];
  const SHADOW = [`precision highp float; attribute vec2 p; uniform vec4 at; uniform vec4 sz; uniform vec2 S; varying vec2 v; void main(){ v = p * (sz.xy + sz.z * 3.2); vec2 r = vec2(v.x * at.z - v.y * at.w, v.x * at.w + v.y * at.z) + at.xy; gl_Position = vec4(r.x / S.x * 2. - 1., 1. - r.y / S.y * 2., 0., 1.); }`, `#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 v; uniform vec4 sz;
    float e(float x){ return 1. / (1. + exp(-clamp(x / sz.z * 1.7, -30., 30.))); }
    void main(){ gl_FragColor = vec4(0., 0., 0., (e(v.x + sz.x) - e(v.x - sz.x)) * (e(v.y + sz.y) - e(v.y - sz.y)) * sz.w); }`];
  const gl = canvas.getContext("webgl", { antialias: true, preserveDrawingBuffer: true });
  let card, shade, buf, quad, front, back, W, h, dpr;
  const make = (pair, names) => {
    const p = gl.createProgram();
    pair.forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src.replace(/^\s+#/gm, "#")); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.error("The print moment could not draw:", gl.getProgramInfoLog(p));
    return { p, ...Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
  };
  const picture = (t, im) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  const feed = (p, n, size, stride, off) => { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); };
  const me = {
    start() {
      card = make(CARD, ["F", "B", "k"]); shade = make(SHADOW, ["at", "sz", "S"]); buf = gl.createBuffer(); quad = gl.createBuffer(); front = gl.createTexture(); back = gl.createTexture();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.SCISSOR_TEST); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    },
    pictures(a, b) { gl.activeTexture(gl.TEXTURE0); picture(front, a); picture(back, b); },
    begin(w, hh, d) { W = w; h = hh; dpr = d; gl.viewport(0, 0, canvas.width, canvas.height); me.clip(0, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    clip(top, foot) { gl.scissor(0, Math.round((h - foot) * dpr), Math.round(W * dpr), Math.max(0, Math.round((foot - top) * dpr))); },
    bar(x, y, w, t) { gl.scissor(Math.round(x * dpr), Math.round((h - y - t) * dpr), Math.round(w * dpr), Math.round(t * dpr)); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    shadow(x, y, hw, hh, a, blur, dark) { gl.useProgram(shade.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); feed(shade.p, "p", 2, 8, 0); gl.uniform4f(shade.at, x, y, Math.cos(a), Math.sin(a)); gl.uniform4f(shade.sz, hw, hh, blur, dark); gl.uniform2f(shade.S, W, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
    card(mesh, sy, cy, dev) {
      gl.useProgram(card.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW); feed(card.p, "p", 3, 24, 0); feed(card.p, "q", 3, 24, 12);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, back); gl.uniform1i(card.B, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, front); gl.uniform1i(card.F, 0); gl.uniform3f(card.k, sy, cy, dev); gl.drawArrays(gl.TRIANGLE_STRIP, 0, mesh.length / 6);
    },
    stop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
  me.start();
  return me;
}
