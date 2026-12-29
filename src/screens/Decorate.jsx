import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Btn, Head, Icon, Tabs } from "../components/Ui.jsx";
import FilterTray from "../components/FilterTray.jsx";
import StripPicker from "../components/StripPicker.jsx";
import { pickHello } from "../config/hellos.js";
import { DOODLES, LINES, stickerSrc } from "../config/stickers.js";
import { asset, drawPhotos, drawStrip, drawItem, FONTS, loadFonts, getFrame, itemSize, loadArt, loadImage, makeCanvas, settle, shotLook, slotShots, wordsOf, STRIP_W, STRIP_H } from "../lib/drawStrip.js";
import { measureCtx, place, shown as wordShown, wordAt } from "../lib/words.js";
import { mix } from "../lib/type.js";
import { pop } from "../lib/sound.js";
import { peelable } from "../lib/peel.js";
import { calm, flipOver } from "../lib/spring.js";

const COLORS = [["White", "#FFFFFF"], ["Black", "#000000"], ["Red", "#C4001A"], ["Pink", "#F2B8C0"], ["Butter", "#F3E2A0"], ["Blue", "#A9C4DC"], ["Silver", "#B5B5B2"]];
const PENS = [["Thin", 5], ["Medium", 11], ["Thick", 24]];
const TOOLS = [["strip", "Strip"], ["photos", "Filter"], ["stickers", "Stickers"], ["text", "Text"], ["pen", "Pen"]];
const ALL = -1;
let next = 1;
const uid = () => "i" + Date.now().toString(36) + next++;
const edgeFor = (c) => (c === "#000000" ? "#FFFFFF" : "#000000");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function Decorate({ s, send, go }) {
  const [tool, setTool] = useState(s.items.length ? "stickers" : "strip"), [sel, setSel] = useState(null), [big, setBig] = useState(false), [width, setWidth] = useState(260), [slot, setSlot] = useState(ALL), [added, setAdded] = useState(false);
  const [writing, setWriting] = useState("strip"), [edit, setEdit] = useState(null), [, fontsIn] = useState(0); // edit = the word being changed right on the strip
  const [pen, setPen] = useState({ color: "#FFFFFF", size: 5 }), [dye, setDye] = useState("#FFFFFF"), [ink, setInk] = useState({ text: "", font: "clean", mix: 3, color: "#FFFFFF", edge: false });
  const canvas = useRef(null), stage = useRef(null), photos = useRef(null), act = useRef(null), fingers = useRef(new Map()), items = useRef(s.items), typing = useRef(null), before = useRef(null), air = useRef(null), flying = useRef(0), latest = useRef(null), photosAt = useRef(0), design = useRef(s.frame);
  items.current = s.items;
  const frame = getFrame(s.frame, s.count), inSlots = useMemo(() => slotShots(s.shots, s.picks, frame), [s.shots, s.picks, frame]);
  const item = settle(s.items, frame).find((i) => i.id === sel), k = width / STRIP_W;

  const words = wordsOf(s), onStrip = words.filter((w) => w.text.trim() || w.first), word = words.find((w) => w.id === edit);
  useEffect(() => { loadFonts().then(() => fontsIn(1)); }, []);
  /* One undo step per word, however many letters were typed. */
  const startWord = () => { before.current = s.words; };
  const setWord = (id, text) => send({ type: "words", words: { ...s.words, [id]: text }, quiet: true });
  const endWord = () => { if (before.current && before.current !== s.words) send({ type: "words", words: s.words, from: before.current }); before.current = null; };
  const resetWord = (id) => { const { [id]: _, ...rest } = s.words; send({ type: "words", words: rest, quiet: true }); };

  const paint = useCallback((extra) => {
    if (!canvas.current || !photos.current) return;
    const g = canvas.current.getContext("2d"), a = air.current, off = a && settle(items.current, frame).find((i) => i.id === a.id);
    if (off) { // one thing is being moved: draw the rest once, then only that one, so dragging stays smooth
      const rest = items.current.filter((i) => i.id !== a.id), key = [s.frame, s.count, s.words, s.logo, s.tint, photosAt.current, ...rest];
      if (!a.under || key.length !== a.key.length || key.some((v, i) => v !== a.key[i])) { a.under = a.under || makeCanvas(STRIP_W, STRIP_H); a.key = key; drawStrip(a.under.getContext("2d"), photos.current, { ...s, items: rest }); }
      g.clearRect(0, 0, STRIP_W, STRIP_H); g.drawImage(a.under, 0, 0);
      g.save(); g.translate(off.x, off.y); g.scale(a.k, a.k);
      if (a.high > 0.01) { g.shadowColor = `rgba(0,0,0,${0.3 * a.high})`; g.shadowBlur = 18 * a.high; g.shadowOffsetY = 9 * a.high; }
      g.drawImage(a.pic, -a.pic.width / 2, -a.pic.height / 2); return g.restore();
    }
    drawStrip(g, photos.current, { ...s, items: items.current });
    if (extra) drawItem(g, extra);
  }, [s]);
  latest.current = paint;

  /*
    ---- moving things on the strip ----
    They stay flat, whole, and at their real size, so what you see while dragging is what you get.
    A soft shadow says it is off the paper. The peel only happens on the sheet in the panel (peel.js).
  */
  const lift = (it, start = {}) => {
    if (calm() || it.type === "stroke" || it.on != null) return;
    const { w, h } = itemSize(it), D = Math.ceil((Math.hypot(w, h) * it.s) / 2) * 2 + 24, pic = makeCanvas(D, D), g = pic.getContext("2d");
    g.translate(D / 2, D / 2); drawItem(g, { ...it, x: 0, y: 0 });
    air.current = { id: it.id, pic, k: 1, vk: 0, high: 0, wait: 0, ...start };
    fly();
  };
  const fly = () => {
    if (flying.current) return;
    let last = performance.now();
    const go = (now) => { const dt = Math.min(0.03, (now - last) / 1000); last = now; flying.current = drift(dt) ? requestAnimationFrame(go) : 0; };
    flying.current = requestAnimationFrame(go);
  };
  const drift = (dt) => {
    const a = air.current; if (!a || !canvas.current) return false;
    const it = items.current.find((i) => i.id === a.id);
    if (!it) { if (a.wait++ < 6) return true; air.current = null; latest.current(); return false; } // just added, or just removed
    const up = a.held ? 1 : 0, n = 4, d = dt / n;
    for (let i = 0; i < n; i++) { a.vk += ((1 - a.k) * 420 - a.vk * 34) * d; a.k += a.vk * d; }
    a.high += (up - a.high) * Math.min(1, dt * 16);
    const still = Math.abs(up - a.high) + Math.abs(a.k - 1) < 0.01 && Math.abs(a.vk) < 0.05;
    if (still && !a.held) air.current = null; else if (still) a.high = up;
    canvas.current.parentElement.classList.toggle("airborne", !!up); latest.current();
    return !still;
  };
  useEffect(() => () => cancelAnimationFrame(flying.current), []);
  useLayoutEffect(() => { if (design.current !== s.frame) { flipOver(canvas.current, loadArt(s.frame, s.count).then(() => new Promise((r) => setTimeout(r, 40)))); design.current = s.frame; } }, [s.frame]);
  useEffect(() => {
    const t = requestAnimationFrame(() => { photos.current = photos.current || makeCanvas(STRIP_W, STRIP_H); drawPhotos(photos.current.getContext("2d"), s); photosAt.current++; paint(); });
    return () => cancelAnimationFrame(t);
  }, [s.shots, s.picks, s.frame, s.count, s.filter, s.dials, s.extras, s.tint]);
  useEffect(() => {
    let on = true;
    paint();
    Promise.all([loadFonts(), loadArt(s.frame, s.count), ...s.items.filter((i) => i.src).map((i) => loadImage(i.src).done)]).then(() => on && paint());
    return () => { on = false; };
  }, [s.items, s.words, s.logo, paint]);
  useEffect(() => { const ro = new ResizeObserver(() => canvas.current && setWidth(canvas.current.clientWidth)); ro.observe(canvas.current); return () => ro.disconnect(); }, []);

  /* Moving or resizing a sticker that fits a photo lets go of the photo. */
  const loose = (i, patch) => (i.on != null && ["x", "y", "s", "r"].some((n) => n in patch) ? { ...settle([i], frame)[0], on: null } : i);
  const change = (id, patch, o = {}) => send({ type: "items", items: items.current.map((i) => (i.id === id ? { ...loose(i, patch), ...patch } : i)), ...o });
  const add = (it) => { send({ type: "items", items: [...items.current, it] }); setSel(it.id); pop(); if (it.type === "sticker") lift(it, { k: 1.14, high: 1 }); }; // pressed on
  const middle = () => { // the part of the strip you can see. On phones the bottom bar covers some of it.
    const c = canvas.current.getBoundingClientRect(), b = stage.current.getBoundingClientRect(), bar = innerWidth <= 900 ? document.querySelector(".foot").getBoundingClientRect().top : innerHeight;
    const top = Math.max(c.top, b.top, 0), bottom = Math.min(c.bottom, b.bottom, bar);
    if (bottom - top < 180) { window.scrollTo({ top: 0, behavior: "smooth" }); return STRIP_H * 0.45; } // scrolled past the strip: go back up to it
    return clamp(((top + bottom) / 2 - c.top) / (c.height / STRIP_H), 120, STRIP_H - 120);
  };
  const spot = () => { // new things land beside the last one, not on it
    const [dx, dy] = [[0, 0], [130, 190], [-130, -190], [-120, 210], [120, -210], [0, 330], [0, -330]][items.current.filter((i) => i.type !== "stroke").length % 7];
    return { x: 300 + dx, y: clamp(middle() + dy, 110, STRIP_H - 110) };
  };
  /* The next photo without this sticker: from the top, or the nearest one if only part of the strip is in view. */
  const nextPhoto = (src) => {
    const m = middle(), free = frame.slots.map((_, i) => i).filter((i) => !items.current.some((x) => x.src === src && x.on === i)), far = (i) => Math.abs(frame.slots[i].y + frame.slots[i].h / 2 - m);
    return Math.abs(m - STRIP_H / 2) < 60 ? free[0] : free.sort((a, b) => far(a) - far(b))[0];
  };
  const addSticker = async (st, color) => {
    const src = stickerSrc(st), im = await loadImage(src).done;
    if (!im) return;
    if (st.fit) {
      const on = nextPhoto(src);
      if (on === undefined) return setSel(items.current.filter((x) => x.src === src && x.on != null).pop().id); // every photo has one
      return add({ id: uid(), type: "sticker", src, name: st.name, color, fit: true, on, s: 1, r: 0 });
    }
    add({ id: uid(), type: "sticker", src, name: st.name, color, w: st.size, h: (st.size * im.naturalHeight) / im.naturalWidth, ...spot(), s: 1, r: 0 });
  };
  const addText = () => add({ id: uid(), type: "text", text: ink.text.trim() || "hello", font: ink.font, mix: ink.mix, color: ink.color, edge: ink.edge ? edgeFor(ink.color) : null, size: 72, ...spot(), x: 300, s: 1, r: 0 });
  const drop = (id) => { send({ type: "items", items: items.current.filter((i) => i.id !== id) }); setSel(null); };
  const dupe = () => { const on = item.fit ? nextPhoto(item.src) : undefined; add(on === undefined ? { ...item, id: uid(), on: null, x: item.x + 36, y: item.y + 36 } : { ...item, id: uid(), on, s: 1, r: 0 }); };
  const front = () => send({ type: "items", items: [...items.current.filter((i) => i.id !== sel), item] });

  /* ---- pointer work, in strip pixels ---- */
  const at = (e) => { const b = canvas.current.getBoundingClientRect(), z = STRIP_W / b.width; return [(e.clientX - b.left) * z, (e.clientY - b.top) * z]; };
  const hit = ([x, y]) => {
    const list = settle(items.current, frame).reverse().filter((it) => it.type !== "stroke");
    const over = (it, rim) => {
      const { w, h } = itemSize(it), dx = x - it.x, dy = y - it.y, c = Math.cos(-it.r), q = Math.sin(-it.r), pad = 8 / it.s, a = Math.abs((dx * c - dy * q) / it.s), b = Math.abs((dx * q + dy * c) / it.s);
      return a < w / 2 + pad && b < h / 2 + pad && !(rim && it.fit && (a < w * 0.36 || b < h * 0.34));
    };
    return list.find((it) => over(it, true)) || list.find((it) => over(it)); // a photo frame gives way to stickers inside it
  };
  const down = (e) => {
    if (e.button) return;
    const p = at(e);
    fingers.current.set(e.pointerId, p);
    canvas.current.setPointerCapture(e.pointerId);
    if (tool === "pen") { act.current = { kind: "pen", it: { id: uid(), type: "stroke", color: pen.color, size: pen.size, pts: [p] } }; return paint(act.current.it); }
    if (tool === "photos") {
      const i = frame.slots.findIndex((q) => p[0] > q.x && p[0] < q.x + q.w && p[1] > q.y && p[1] < q.y + q.h);
      if (i < 0) return;
      setSlot(i);
      act.current = { kind: "pan", p, shot: inSlots[i], slot: frame.slots[i], crop: { ...inSlots[i].crop } };
      return;
    }
    if (fingers.current.size === 2 && item) {
      air.current = null;
      const [a, b] = [...fingers.current.values()];
      act.current = { kind: "pinch", id: sel, from: act.current?.from || items.current, it: item, d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
      return;
    }
    const h = hit(p);
    setSel(h?.id || null);
    if (h) { if (h.type === "text") { setTool("text"); setWriting("add"); setInk({ text: h.text, font: h.font, mix: h.mix || 3, color: h.color, edge: !!h.edge }); } act.current = { kind: "move", id: h.id, p, it: h, from: items.current }; canvas.current.style.cursor = "grabbing"; }
  };
  /* A plain tap on the strip's own words opens them for editing. */
  const tapped = (e) => {
    if (tool === "pen" || act.current?.moved) return;
    const p = at(e), w = !hit(p) && wordAt(onStrip, p, tool === "text");
    if (w) { setSel(null); setEdit(w.id); }
  };
  const move = (e) => {
    const a = act.current;
    if (!a && e.pointerType === "mouse" && tool !== "pen") { const p = at(e), over = hit(p); canvas.current.style.cursor = over ? (tool === "photos" ? "" : "grab") : wordAt(onStrip, p, tool === "text") ? "text" : ""; }
    if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, at(e));
    if (!a) return;
    const p = at(e);
    if (a.kind === "pen") {
      for (const ev of e.nativeEvent.getCoalescedEvents?.() || [e]) { const q = at(ev), l = a.it.pts[a.it.pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 2.5) a.it.pts.push(q); }
      return paint(a.it);
    }
    if (a.kind === "pan") {
      const { w, h } = a.slot, src = a.shot.src, sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height, f = Math.min(sw / w, sh / h) / (a.crop.zoom || 1), rx = sw - w * f, ry = sh - h * f;
      return send({ type: "shot", id: a.shot.id, patch: { crop: { ...a.crop, x: rx > 1 ? clamp(a.crop.x - ((p[0] - a.p[0]) * f) / rx, 0, 1) : a.crop.x, y: ry > 1 ? clamp(a.crop.y - ((p[1] - a.p[1]) * f) / ry, 0, 1) : a.crop.y } } });
    }
    if (a.kind === "move" && !a.moved) lift(a.it, { held: true });
    a.moved = true;
    if (a.kind === "move") change(a.id, { x: clamp(a.it.x + p[0] - a.p[0], 0, STRIP_W), y: clamp(a.it.y + p[1] - a.p[1], 0, STRIP_H) }, { quiet: true });
    if (a.kind === "spin") { let r = a.it.r + Math.atan2(p[1] - a.it.y, p[0] - a.it.x) - a.a; const q = Math.round(r / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(r - q) < 0.05) r = q; change(a.id, { s: clamp((a.it.s * Math.hypot(p[0] - a.it.x, p[1] - a.it.y)) / a.d, 0.2, 6), r }, { quiet: true }); }
    if (a.kind === "pinch" && fingers.current.size === 2) { const [m, n] = [...fingers.current.values()]; change(a.id, { s: clamp((a.it.s * Math.hypot(m[0] - n[0], m[1] - n[1])) / a.d, 0.2, 6), r: a.it.r + Math.atan2(n[1] - m[1], n[0] - m[0]) - a.a }, { quiet: true }); }
  };
  const up = (e) => {
    fingers.current.delete(e.pointerId);
    const a = act.current; act.current = null; if (air.current?.held) { air.current.held = false; fly(); }
    if (!a) return;
    if (a.kind === "move") canvas.current.style.cursor = e.pointerType === "mouse" ? "grab" : "";
    if (a.kind === "pen") return send({ type: "items", items: [...items.current, a.it] });
    if (!a.moved) return;
    const snap = (i) => { // dropped on a photo, a photo frame fits itself to it again
      if (a.kind !== "move" || i.id !== a.id || !i.fit || i.s !== 1 || i.r) return i;
      const on = frame.slots.findIndex((q) => i.x > q.x && i.x < q.x + q.w && i.y > q.y && i.y < q.y + q.h);
      return on < 0 ? i : { ...i, on };
    };
    send({ type: "items", items: items.current.map(snap), from: a.from });
  };
  const spin = (e) => { e.stopPropagation(); air.current = null; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); act.current = { kind: "spin", id: sel, it: item, from: items.current, d: Math.hypot(p[0] - item.x, p[1] - item.y), a: Math.atan2(p[1] - item.y, p[0] - item.x) }; };

  useEffect(() => {
    const key = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return send({ type: e.shiftKey ? "redo" : "undo" }); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); return send({ type: "redo" }); }
      if (!item) return;
      const d = e.shiftKey ? 20 : 5, m = { ArrowLeft: { x: item.x - d }, ArrowRight: { x: item.x + d }, ArrowUp: { y: item.y - d }, ArrowDown: { y: item.y + d }, "+": { s: item.s * 1.08 }, "=": { s: item.s * 1.08 }, "-": { s: item.s / 1.08 }, "[": { r: item.r - 0.08 }, "]": { r: item.r + 0.08 } }[e.key];
      if (m) { e.preventDefault(); change(sel, m); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); drop(sel); } else if (e.key === "Escape") setSel(null);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const setText = (patch) => {
    const n = { ...ink, ...patch };
    setInk(n);
    if (item?.type === "text") change(sel, { text: n.text || " ", font: n.font, mix: n.mix, color: n.color, edge: n.edge ? edgeFor(n.color) : null }, { quiet: "text" in patch });
  };
  const one = slot === ALL ? ALL : Math.min(slot, inSlots.length - 1), shot = one === ALL ? null : inSlots[one], look = shot && shotLook(shot, s), shown = shot || inSlots[0];
  const source = useCallback(() => shown && { el: shown.src, crop: shown.crop }, [shown]);
  /* Going from 3 to 4 needs one more photo. Say which one joined. */
  const joined = s.count === 4 && added && s.picks[3] ? s.shots.findIndex((x) => x.id === s.picks[3]) + 1 : 0;
  const pick = (id) => { setTool(id); setEdit(null); if (id !== "stickers" && id !== "text") setSel(null); };
  const size = item && itemSize(item);

  const dyeIt = (color) => { setDye(color); if (item?.type === "sticker" && item.color) change(sel, { color }); };
  return (
    <>
      <section className={"stage deco" + (big ? " big" : "")} ref={stage} onPointerDown={(e) => e.target === e.currentTarget && setSel(null)}>
        <div className="tools">
          <Btn kind="round" disabled={!s.past.length} aria-label="Undo" title="Undo" onClick={() => { setSel(null); send({ type: "undo" }); }}><Icon n="undo" /></Btn>
          <Btn kind="round" disabled={!s.future.length} aria-label="Redo" title="Redo" onClick={() => { setSel(null); send({ type: "redo" }); }}><Icon n="redo" /></Btn>
          <Btn kind="round" aria-pressed={big} aria-label="Look closer" title="Look closer" onClick={() => setBig(!big)}><Icon n="zoom" /></Btn>
          {item && <span className="tools-item">
            {item.type === "sticker" && <Btn kind="round" aria-label="Flip" title="Flip" onClick={() => change(sel, { flip: !item.flip })}><Icon n="mirror" /></Btn>}
            <Btn kind="round" aria-label="Copy" title="Copy" onClick={dupe}><Icon n="copy" /></Btn>
            <Btn kind="round" aria-label="Bring to front" title="Bring to front" onClick={front}><Icon n="front" /></Btn>
            <Btn kind="round" aria-label="Remove" title="Remove" onClick={() => drop(sel)}><Icon n="trash" /></Btn>
          </span>}
        </div>
        <div className={"sheet tool-" + tool}>
          <canvas className="strip" ref={canvas} width={STRIP_W} height={STRIP_H} aria-label="Your strip. Tap a sticker to move it, or tap the strip's words to change them." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { canvas.current.style.cursor = ""; }} onClick={tapped} />
          {tool === "text" && writing === "strip" && onStrip.map((w, i) => <WordBox key={i} w={w} k={k} on={w.id === edit} />)}
          {word && <WordEdit key={edit} w={word} k={k} changed={edit in s.words} onStart={startWord} onText={(t) => setWord(edit, t)} onReset={() => resetWord(edit)} onDone={() => { endWord(); setEdit(null); }} />}
          {tool === "photos" && shot && <i className="slot-on" style={{ left: frame.slots[one].x * k, top: frame.slots[one].y * k, width: frame.slots[one].w * k, height: frame.slots[one].h * k }} />}
          {item && size && <div className="picked" style={{ left: item.x * k, top: item.y * k, width: Math.max(40, size.w * item.s * k + 10), height: Math.max(40, size.h * item.s * k + 10), transform: `translate(-50%,-50%) rotate(${item.r}rad)` }}>
            <button type="button" className="handle" aria-label="Drag to resize and turn" onPointerDown={spin} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          </div>}
        </div>
      </section>
      <aside className="panel">
        <Head text="doodle" o="ce" label="Decorate your strip" />
        <div className="body">
          <Tabs label="Tools" value={tool} onPick={pick} options={TOOLS} />
          {tool === "stickers" && <>
            <Swatches value={item?.type === "sticker" && item.color ? item.color : dye} onPick={dyeIt} />
            <div className="stickers lines" style={{ "--dye": dye }}>{LINES.map((st) => <OnSheet key={st.id} st={st} dyed onPick={() => addSticker(st, dye)} />)}</div>
            <div className="stickers">{DOODLES.map((st) => <OnSheet key={st.id} st={st} onPick={() => addSticker(st)} />)}</div>
          </>}
          {tool === "text" && <Tabs label="Which words" value={writing} onPick={(id) => { setWriting(id); setEdit(null); if (id === "strip") setSel(null); }} options={[["strip", "On the strip"], ["add", "Add your own"]]} />}
          {tool === "text" && writing === "strip" && <>
            <div className="fields">{rowsOf(words).map((row) => <div key={row[0].id} className={"line" + (row.length > 1 ? " two" : "")}>{row.map((w) => (
              <label key={w.id}><span className={row.length > 1 && w.id.endsWith("-price") ? "sr" : ""}>{w.label}</span>
                <span className="entry"><input type="text" maxLength="60" value={w.text} placeholder={w.first || w.hint} onFocus={startWord} onBlur={endWord} onChange={(e) => setWord(w.id, e.target.value)} />
                  {w.today && !w.text && <button type="button" onClick={() => send({ type: "words", words: { ...s.words, [w.id]: w.today } })}>Today</button>}{w.shuffle && <button type="button" onClick={() => { pop(); send({ type: "hello", text: pickHello(w.text) }); }}>Shuffle</button>}</span>
              </label>))}</div>)}</div>
            <div className="chips"><button type="button" aria-pressed={s.logo} onClick={() => send({ type: "set", patch: { logo: !s.logo } })}>Logo</button></div>
            {words.some((w) => w.id in s.words && w.text !== w.first) && <Btn onClick={() => { const rest = { ...s.words }; words.forEach((w) => delete rest[w.id]); send({ type: "words", words: rest }); }}>{frame.type === "receipt" ? "Put back the original words" : "Clear the words"}</Btn>}
          </>}
          {tool === "text" && writing === "add" && <>
            <label className="field"><span>{item?.type === "text" ? "Change your words" : "Your words"}</span>
              <textarea id="words" rows="2" maxLength="120" placeholder="hello" value={ink.text} style={{ fontFamily: FONTS.find((f) => f.id === ink.font).css, fontStyle: FONTS.find((f) => f.id === ink.font).style }} onFocus={() => (typing.current = items.current)} onBlur={() => { if (typing.current && typing.current !== items.current && item?.type === "text") send({ type: "items", items: items.current, from: typing.current }); typing.current = null; }} onChange={(e) => setText({ text: e.target.value })} /></label>
            <div className="fonts" role="group" aria-label="Font">{FONTS.map((f) => <button type="button" key={f.id} className={"n-" + f.id} aria-pressed={ink.font === f.id} onClick={() => setText({ font: f.id, mix: f.id === "mix" && ink.font === "mix" ? ink.mix + 1 : ink.mix })}>{f.id === "mix" ? mix("Mix", ink.mix).map((r, i) => <b key={i} className={"n-" + r.face}>{r.t}</b>) : f.name}</button>)}</div>
            {ink.font === "mix" && <p className="note">Press Mix again to shuffle the letters.</p>}
            <Swatches value={ink.color} onPick={(color) => setText({ color })} />
            <div className="chips"><button type="button" aria-pressed={ink.edge} onClick={() => setText({ edge: !ink.edge })}>Outline</button></div>
            {item?.type === "text" ? <Btn onClick={() => { setSel(null); setInk({ ...ink, text: "" }); }}>Write another</Btn> : <Btn onClick={addText}>Add to strip</Btn>}
          </>}
          {tool === "pen" && <>
            <Swatches value={pen.color} onPick={(color) => setPen({ ...pen, color })} />
            <div className="nibs" role="group" aria-label="Pen size">{PENS.map(([t, n]) => <button type="button" key={n} aria-pressed={pen.size === n} aria-label={t} title={t} onClick={() => setPen({ ...pen, size: n })}><i style={{ height: n / 1.6 }} /></button>)}</div>
            <p className="note">Draw right on the strip.</p>
          </>}
          {tool === "strip" && <StripPicker s={s} fill="all" send={(a) => { if (a.type === "count") setAdded(a.n === 4); send(a); }} note={joined ? `Photo ${joined} joined as number 4. To use another, go to Pick 4.` : s.shots.length < s.count ? "You took 3 photos, so one shows twice." : words.some((w) => w.text.trim()) ? "Tap any words on the strip to change them." : null} />}
          {tool === "photos" && <>
            <Tabs label="Which photo" value={one} onPick={setSlot} options={[[ALL, "All"], ...inSlots.map((_, i) => [i, `${i + 1}`])]} />
            {shot && <>
              <label className="dial"><span>Zoom</span><input type="range" min="1" max="3" step="0.02" value={shot.crop.zoom} onChange={(e) => send({ type: "shot", id: shot.id, patch: { crop: { ...shot.crop, zoom: +e.target.value } } })} /></label>
              <p className="note">Drag the photo on the strip to move it.</p>
            </>}
            {shot
              ? <FilterTray source={source} live={false} redraw={shot.id} value={look.filter} dial={look.dial} extras={s.extras} onPick={(id) => send({ type: "shot", id: shot.id, patch: { filter: id, dial: undefined } })} onDial={(v) => send({ type: "shot", id: shot.id, patch: { filter: look.filter, dial: v } })} />
              : <FilterTray source={source} live={false} redraw={shown?.id} value={s.filter} dial={s.dials[s.filter]} extras={s.extras} onPick={(id) => send({ type: "filter", id })} onDial={(v) => send({ type: "dial", id: s.filter, value: v })} onExtra={(id, on) => send({ type: "extra", id, on })} note={inSlots.some((x) => x?.filter) ? "Photos you changed one by one keep their own filter." : null} />}
            {shot?.filter && <Btn onClick={() => send({ type: "shot", id: shot.id, patch: { filter: undefined, dial: undefined } })}>Match the other photos</Btn>}
          </>}
        </div>
        <div className="foot"><Btn kind="solid" onClick={() => { setSel(null); go("print"); }}>Print it</Btn><Btn kind="bare" onClick={() => go("select")}>Back to picks</Btn></div>
      </aside>
    </>
  );
}
/* One sticker on the sheet. A corner lifts under a mouse, and picking it peels it off. */
function OnSheet({ st, dyed, onPick }) {
  const button = useRef(null), peel = useRef(null), src = stickerSrc(st), mask = dyed && `url(${asset(src)})`;
  useEffect(() => { peel.current = peelable(button.current, src); return () => peel.current.stop(); }, [src]);
  const over = (on) => (e) => e.pointerType === "mouse" && peel.current.over(on);
  return <button type="button" ref={button} title={st.name} aria-label={`Add ${st.name}`} onPointerEnter={over(true)} onPointerLeave={over(false)} onClick={() => { peel.current.off(); onPick(); }}>{dyed ? <i style={{ maskImage: mask, WebkitMaskImage: mask }} /> : <img src={asset(src)} alt="" loading="lazy" />}</button>;
}
const Swatches = ({ value, onPick }) => <div className="swatches" role="group" aria-label="Color">{COLORS.map(([n, c]) => <button type="button" key={c} aria-label={n} title={n} aria-pressed={value === c} style={{ "--c": c }} onClick={() => onPick(c)} />)}</div>;

/* Words that share a line on the receipt share a line in the panel. */
const rowsOf = (words) => words.reduce((o, w) => { const last = o[o.length - 1]; if (w.row && last?.[0].row === w.row) last.push(w); else o.push([w]); return o; }, []);
/* A dotted outline around a word you can change. Empty ones say what goes there. */
function WordBox({ w, k, on }) {
  const { box: { l, r, t, b }, size } = place(measureCtx(), w), empty = !w.text.trim();
  return <i className={"word-box" + (on ? " on" : "") + (empty ? " empty" : "")} style={{ left: l * k - 3, top: t * k - 1, width: (r - l) * k + 6, height: (b - t) * k + 2, fontSize: size * k }}>{empty && wordShown(w)}</i>;
}
/* The little box that opens on the strip itself */
function WordEdit({ w, k, changed, onStart, onText, onReset, onDone }) {
  const ref = useRef(null), start = useRef(w.text);
  useLayoutEffect(() => { onStart(); ref.current.focus(); ref.current.select(); }, []);
  const { box } = place(measureCtx(), w), wide = Math.min(STRIP_W * k - 8, 250), left = Math.max(4, Math.min(STRIP_W * k - wide - 4, ((box.l + box.r) / 2) * k - wide / 2)), top = box.t * k - 50;
  return (
    <div className="word-edit" style={{ left, width: wide, top: top > 4 ? top : box.b * k + 8 }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) onDone(); }}>
      <input type="text" ref={ref} aria-label={w.label} maxLength="60" value={w.text} placeholder={w.first || w.hint} onChange={(e) => onText(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { onText(start.current); onDone(); } else if (e.key === "Enter") ref.current.blur(); }} />
      {changed && w.first && <button type="button" aria-label="Put back the original" title="Put back the original" onClick={() => { onReset(); ref.current.focus(); }}><Icon n="undo" /></button>}
    </div>
  );
}
