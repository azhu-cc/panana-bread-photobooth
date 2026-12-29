import React, { useCallback, useEffect, useRef, useState } from "react";
import { Btn, Head, Icon, Tabs, Title } from "../components/Ui.jsx";
import FilterTray from "../components/FilterTray.jsx";
import { renderFilter, cropRect } from "../lib/filterEngine.js";
import { getFilter, FILTERS } from "../config/filters.js";
import { FRUIT, POSES } from "../config/poses.js";
import { StripView } from "../components/StripPicker.jsx";
import { asset, getFrame, makeCanvas } from "../lib/drawStrip.js";
import { inClaude } from "../lib/exportPng.js";
import { tick, shutter, pop } from "../lib/sound.js";
import { spring } from "../lib/spring.js";

const TOTAL = 8;
let nextSeed = 1;
export const newShot = (src, crop, name) => ({ id: "s" + nextSeed, seed: nextSeed++, src, name, at: Date.now(), crop: crop || { x: 0.5, y: 0.5, zoom: 1 } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* Opens a photo file and draws it, no bigger than 1800 px. Falls back to an <img>, which opens more types in some browsers, such as HEIC in Safari. */
async function openPhoto(f) {
  const url = URL.createObjectURL(f);
  try {
    let b;
    try { b = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch { b = new Image(); b.src = url; await b.decode(); }
    const w = b.naturalWidth || b.width, h = b.naturalHeight || b.height, k = Math.min(1, 1800 / Math.max(w, h)), c = makeCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext("2d");
    g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close?.();
    return c;
  } finally { URL.revokeObjectURL(url); }
}

export default function Capture({ s, send, go }) {
  const [mode, setMode] = useState("camera"), [cam, setCam] = useState("off"), [msg, setMsg] = useState("");
  const [count, setCount] = useState(null), [flash, setFlash] = useState(0), [running, setRunning] = useState(false), [redo, setRedo] = useState(null), [facing, setFacing] = useState("user"), [many, setMany] = useState(false), [drag, setDrag] = useState(false), [burst, setBurst] = useState(true);
  const button = useRef(null), video = useRef(null), stream = useRef(null), view = useRef(null), demo = useRef(null), run = useRef(0), latest = useRef(s), file = useRef(null), ask = useRef(0);
  latest.current = s;
  const mirror = facing === "user";

  /* ask counts every start and stop, so a camera that is allowed late, after the person left, is switched straight off. */
  const stopCam = useCallback(() => { ask.current++; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; }, []);
  useEffect(() => { const im = new Image(); im.src = asset("/samples/4.jpg"); im.decode().then(() => (demo.current = im), () => {}); return () => { run.current++; stopCam(); }; }, []);

  const startCam = async (face = facing) => {
    setMsg("");
    if (!navigator.mediaDevices?.getUserMedia) { setCam("off"); setMode("upload"); return setMsg("This browser can't reach a camera here. Upload photos instead."); }
    setCam("asking");
    stopCam();
    const me = ask.current;
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 960 } } });
      if (me !== ask.current) return st.getTracks().forEach((t) => t.stop());
      stream.current = st;
      st.getVideoTracks()[0].onended = () => { if (stream.current !== st) return; stop(); stopCam(); setCam("off"); setMsg("The camera stopped. Turn it on again, or upload photos."); };
      video.current.srcObject = st;
      await video.current.play();
      if (me !== ask.current) return;
      setCam("on");
      navigator.mediaDevices.enumerateDevices().then((d) => setMany(d.filter((x) => x.kind === "videoinput").length > 1), () => {});
    } catch (e) {
      if (me !== ask.current) return;
      stopCam(); setCam("off"); setMode("upload");
      setMsg(e.name === "NotFoundError" ? "No camera found. Plug one in, or upload photos." : e.name === "NotReadableError" ? "Another app is using the camera. Close it, or upload photos." : inClaude ? "The camera isn't available in this view. If you just allowed it, press Camera and try again. Or upload photos." : "The camera is blocked. Allow it in your browser's site settings, or upload photos.");
    }
  };

  /* every photo taken squashes the button and gives the picture a little bounce */
  useEffect(() => {
    if (!flash) return;
    spring(button.current, (p) => ({ transform: `scale(${0.7 + 0.3 * p})` }), { stiff: 460, damp: 11 });
    spring(view.current, (p) => ({ transform: `scale(${1.07 - 0.07 * p}) rotate(${(1 - p) * 0.9}deg)` }), { stiff: 210, damp: 14, secs: 0.8 });
  }, [flash]);

  /* the big live view */
  useEffect(() => {
    let raf, n = 0;
    const meter = {};
    const draw = () => {
      const c = view.current, st = latest.current;
      if (c) {
        const w = Math.min(960, Math.round(c.clientWidth * Math.min(1.5, window.devicePixelRatio || 1))), h = Math.round(w * 0.75);
        if (w > 10 && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
        const on = stream.current && video.current.readyState >= 2, last = st.shots[st.shots.length - 1], el = on ? video.current : last ? last.src : demo.current;
        if (el && w > 10 && (on || n % 12 === 0)) {
          renderFilter(c.getContext("2d"), el, 0, 0, c.width, c.height, { filter: st.filter, dial: st.dials[st.filter], extras: st.extras, crop: on ? undefined : last?.crop, mirror: on && mirror, seed: on ? 1 + (n >> 2) % 9 : last?.seed ?? 2, leakSeed: on ? 1 + st.shots.length : last?.seed ?? 1, meter: on ? meter : undefined });
        }
      }
      n++; raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mirror]);

  const snap = (at) => {
    const v = video.current, [x, y, w, h] = cropRect(v.videoWidth, v.videoHeight, 4, 3), W = Math.min(1280, Math.round(w)), c = makeCanvas(W, Math.round(W * 0.75)), g = c.getContext("2d");
    if (mirror) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(v, x, y, w, h, 0, 0, c.width, c.height);
    const shot = newShot(c, null, POSES[(at ?? latest.current.shots.length) % POSES.length]);
    send({ type: "shots", fn: (l) => (at != null && l[at] ? l.map((o, i) => (i === at ? shot : o)) : [...l, shot].slice(0, TOTAL)) });
  };
  const shoot = async (many8, at) => {
    const me = ++run.current;
    setRunning(true);
    let left = many8 ? TOTAL - latest.current.shots.length : 1;
    while (left-- > 0) {
      for (let c = 3; c > 0; c--) { setCount(c); tick(c === 1); await wait(820); if (run.current !== me) return; }
      setCount(null); setFlash((f) => f + 1); shutter();
      await wait(60);
      if (run.current !== me || !stream.current) return;
      snap(at);
      await wait(left > 0 ? 1100 : 350);
      if (run.current !== me) return;
    }
    setRunning(false); setRedo(null);
  };
  const stop = () => { run.current++; setRunning(false); setCount(null); setRedo(null); };

  const addFiles = async (files) => {
    const total = files.length, room = TOTAL - s.shots.length, list = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)).slice(0, room);
    if (!list.length) return setMsg(room ? "Those aren't photos. Pick JPG or PNG files." : "The tray is full. Remove a photo to add another.");
    let bad = 0; const good = [];
    for (const f of list) {
      try {
        const c = await openPhoto(f);
        good.push(newShot(c, { x: 0.5, y: c.height > c.width ? 0.2 : 0.5, zoom: 1 }, `Photo ${s.shots.length + good.length + 1}`)); // faces sit high in tall photos
      } catch { bad++; }
    }
    if (good.length) { pop(); send({ type: "shots", fn: (l) => [...l, ...good].slice(0, TOTAL) }); }
    setMsg(bad ? `${bad} ${bad === 1 ? "photo" : "photos"} couldn't open. Try JPG or PNG.` : total > room ? `The tray holds ${TOTAL}, so I kept ${room === 1 ? "just the first one" : `the first ${room}`}.` : "");
  };
  const useFruit = async () => {
    const good = await Promise.all(Array.from({ length: TOTAL }, async (_, i) => { const im = new Image(); im.src = asset(`/samples/${i + 1}.jpg`); await im.decode(); return newShot(im, null, FRUIT[i]); }));
    pop(); send({ type: "shots", fn: () => good });
  };

  const turn = (d) => { const i = FILTERS.findIndex((f) => f.id === s.filter); send({ type: "filter", id: FILTERS[(i + d + FILTERS.length) % FILTERS.length].id }); };
  const swipe = useRef(null);
  useEffect(() => {
    const key = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1);
      else if (e.key === " " && e.target.tagName !== "BUTTON" && cam === "on" && !running && s.shots.length < TOTAL) { e.preventDefault(); shoot(false); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const n = s.shots.length, full = n >= TOTAL, live = cam === "on" && mode === "camera";
  const source = useCallback(() => {
    if (stream.current && video.current?.readyState >= 2) return { el: video.current, mirror };
    const last = latest.current.shots.at(-1);
    return last ? { el: last.src, crop: last.crop } : demo.current ? { el: demo.current } : null;
  }, [mirror]);

  /* Some strips crop the sides. Show how much, so nobody poses in the part that gets cut. */
  const cut = (1 - Math.min(1, Math.min(...getFrame(s.frame, s.count).slots.map((q) => q.w / q.h)) / (4 / 3))) / 2, need = s.count;
  const press = () => (running ? stop() : shoot(burst));
  return (
    <>
      <section className="stage cap">
        <StripView s={s} className="side" scale={0.5} label={`Your strip, ${Math.min(n, need)} of ${need} filled`} />
        <div className={"view" + (drag ? " drop" : "")}
          onPointerDown={(e) => (swipe.current = e.clientX)} onPointerUp={(e) => { const d = e.clientX - (swipe.current ?? e.clientX); swipe.current = null; if (Math.abs(d) > 50) turn(d < 0 ? 1 : -1); }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}>
          <canvas ref={view} width="800" height="600" aria-label={live ? "Live camera with your filter" : n ? "Your newest photo with the filter" : "The filter on a sample photo"} />
          <video ref={video} playsInline muted className="sr" />
          <span key={s.filter} className="fname" role="img" aria-label={getFilter(s.filter).name}><Title text={getFilter(s.filter).name.toLowerCase()} o="edcg" /></span>
          {live && !full && cut > 0.02 && <><i className="cut" style={{ width: cut * 100 + "%" }} /><i className="cut right" style={{ width: cut * 100 + "%" }} /></>}
          {live && !full && !count && <span className="pose" key={"p" + n}>{POSES[(redo ?? n) % POSES.length]}</span>}
          {count && <b className={"count n-" + ["", "chunky", "tall", "editorial"][count]} key={count}>{count}</b>}
          {flash > 0 && <i className="flash" key={"f" + flash} />}
          {mode === "camera" && !live && !full && <div className="cover"><Btn kind="solid big" disabled={cam === "asking"} onClick={() => startCam()}>{cam === "asking" ? "Waiting for permission" : "Turn on camera"}</Btn></div>}
          {mode === "upload" && !full && <div className="cover"><Btn kind="solid big" onClick={() => file.current.click()}>Choose photos</Btn></div>}
          {live && many && !running && <Btn kind="round" className="flip" aria-label="Flip camera" title="Flip camera" onClick={() => { const f = facing === "user" ? "environment" : "user"; setFacing(f); startCam(f); }}><Icon n="flip" /></Btn>}
        </div>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <div className="deck">
          <Tabs label="Where photos come from" value={mode} disabled={running} options={[["camera", "Camera"], ["upload", "Upload"]]} onPick={(id) => { setMode(id); setMsg(""); if (id === "upload") { stopCam(); setCam("off"); } }} />
          <button type="button" className={"shutter" + (running ? " running" : "")} disabled={!live || (full && !running)} aria-label={running ? "Stop" : burst ? `Take ${TOTAL - n} photos` : "Take one photo"} onClick={press}><i ref={button} /></button>
          <Tabs label="How many at a time" value={burst ? "all" : "one"} disabled={running || !live} options={[["all", "All 8"], ["one", "One"]]} onPick={(id) => setBurst(id === "all")} />
        </div>
        <ol className="film" aria-label="Your photos">
          {Array.from({ length: TOTAL }, (_, i) => s.shots[i] ? (
            <li key={s.shots[i].id} className="got"><Thumb shot={s.shots[i]} s={s} />
              {live && <button type="button" className="redo" disabled={running} onClick={() => { setRedo(i); shoot(false, i); }}>Redo</button>}
              <button type="button" className="gone" disabled={running} aria-label={`Remove photo ${i + 1}`} onClick={() => send({ type: "shots", fn: (l) => l.filter((x) => x.id !== s.shots[i].id) })}>×</button>
            </li>) : <li key={i}><span>{i + 1}</span></li>)}
        </ol>
        <p className="msg" role="status">{msg || (full && !running ? "That's all eight." : live && !n && !running && cut > 0.02 ? "Stay inside the lines. This strip crops the sides." : !n && !live ? "Photos stay on your device." : "")}{!n && !live && <>{" "}<Btn kind="bare" onClick={useFruit}>No camera? Try it with fruit</Btn></>}</p>
      </section>
      <aside className="panel">
        <Head text="look" o="de" label="Take your photos" />
        <div className="body">
          <FilterTray source={source} live={live} redraw={(s.shots.at(-1)?.id || "") + cam} value={s.filter} dial={s.dials[s.filter]} extras={s.extras} onPick={(id) => send({ type: "filter", id })} onDial={(v) => send({ type: "dial", id: s.filter, value: v })} onExtra={(id, on) => send({ type: "extra", id, on })} />
        </div>
        <div className="foot"><Btn kind="solid" disabled={n < need || running} onClick={() => go("select")}>{n && n < need ? `${n} of ${need}` : need === 3 ? "Pick three" : "Pick four"}</Btn><Btn kind="bare" disabled={running} onClick={() => go("strip")}>Change strip</Btn></div>
      </aside>
    </>
  );
}

/* A small picture of a shot with the current filter on it */
export function Thumb({ shot, s, w = 240, h = 180 }) {
  const ref = useRef(null), filter = shot.filter || s.filter, dial = shot.dial ?? s.dials[filter];
  useEffect(() => {
    const t = setTimeout(() => ref.current && renderFilter(ref.current.getContext("2d"), shot.src, 0, 0, w, h, { filter, dial, extras: s.extras, crop: shot.crop, seed: shot.seed, leakSeed: shot.seed }), 20);
    return () => clearTimeout(t);
  }, [shot, filter, dial, s.extras]);
  return <canvas ref={ref} width={w} height={h} />;
}
