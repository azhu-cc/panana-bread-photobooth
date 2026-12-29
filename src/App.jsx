import React, { useCallback, useEffect, useReducer, useRef, useState } from "react";
import Landing from "./screens/Landing.jsx";
import Capture from "./screens/Capture.jsx";
import Select from "./screens/Select.jsx";
import Strip from "./screens/Strip.jsx";
import Decorate from "./screens/Decorate.jsx";
import Print from "./screens/Print.jsx";
import { Btn, Icon, Logo } from "./components/Ui.jsx";
import { FRAMES, familyOf } from "./config/frames.js";
import { pickHello } from "./config/hellos.js";
import { usualPaper } from "./config/paper.js";
import { canPlay } from "./lib/printMoment.js";
import { calm } from "./lib/spring.js";
import { loadFonts } from "./lib/drawStrip.js";
import { inClaude } from "./lib/exportPng.js";
import { warmFilters, filtersReady } from "./lib/filterEngine.js";
import { swish, startMusic, stopMusic, setMuted } from "./lib/sound.js";

const STEPS = [["strip", "Strip"], ["capture", "Photos"], ["select", "Pick"], ["decorate", "Decorate"], ["print", "Print"]];
const fresh = { step: "landing", shots: [], picks: [], spare: null, frame: FRAMES[0].id, count: 4, filter: "bw-film", ownFilter: false, dials: {}, extras: {}, tint: { one: null, two: null }, versions: {}, logo: true, words: {}, out: { way: "photo", size: "standard", paper: "letter" }, items: [], past: [], future: [] };
const has = (id, n) => FRAMES.find((f) => f.id === id)?.strips[n];
const firstFilter = (id) => FRAMES.find((f) => f.id === id)?.filter || fresh.filter;

/* What undo brings back */
const snap = (s) => ({ items: s.items, words: s.words, hello: s.hello });
const remember = (s, was) => ({ past: [...s.past, was].slice(-80), future: [] });

function reducer(s, a) {
  switch (a.type) {
    case "go": return { ...s, step: a.step, printing: a.step === "print" && canPlay() && !calm() }; // printing = the strips are coming out, and the controls wait
    case "set": return { ...s, ...a.patch };
    /* A frame can suggest a filter. It only sticks until the person picks their own. */
    case "frame": return { ...s, frame: a.id, versions: { ...s.versions, [familyOf(a.id)]: a.id }, filter: s.ownFilter ? s.filter : firstFilter(a.id) };
    case "count": { // 3 or 4 photos. The fourth pick waits in "spare" in case they switch back.
      const frame = has(s.frame, a.n) ? s.frame : FRAMES.find((f) => f.strips[a.n]).id, full = s.picks.length >= s.count, more = s.shots.map((x) => x.id).filter((id) => !s.picks.includes(id));
      const next = { ...s, frame, count: a.n };
      if (a.n < s.count) return { ...next, picks: s.picks.slice(0, a.n), spare: s.picks[a.n] || s.spare };
      if (a.n > s.count && full && more.length) return { ...next, picks: [...s.picks, more.includes(s.spare) ? s.spare : more[0]], spare: null };
      return next;
    }
    case "shots": { const shots = a.fn(s.shots); return { ...s, shots, picks: s.picks.filter((id) => shots.some((x) => x.id === id)) }; }
    case "shot": return { ...s, shots: s.shots.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case "filter": return { ...s, filter: a.id, ownFilter: true };
    case "dial": return { ...s, dials: { ...s.dials, [a.id]: a.value } };
    case "extra": return { ...s, extras: { ...s.extras, [a.id]: a.on } };
    case "tint": return { ...s, tint: { ...s.tint, [a.kind]: a.value } }; // "one" for plain strips, "two" for patterns
    /* items and words share one undo list. quiet = part of a drag or a word being typed, so it isn't its own step */
    case "items": return { ...s, items: a.items, ...(a.quiet ? {} : remember(s, { ...snap(s), items: a.from || s.items })) };
    case "words": return { ...s, words: a.words, ...(a.quiet ? {} : remember(s, { ...snap(s), words: a.from || s.words })) };
    case "hello": { const { name, ...words } = s.words; return { ...s, hello: a.text, words, ...remember(s, snap(s)) }; } // a new top line, in place of anything typed there
    case "undo": return s.past.length ? { ...s, ...s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [snap(s), ...s.future] } : s;
    case "redo": return s.future.length ? { ...s, ...s.future[0], future: s.future.slice(1), past: [...s.past, snap(s)] } : s;
    case "restart": return { ...fresh, step: "strip", frame: s.frame, count: s.count, filter: s.filter, ownFilter: s.ownFilter, dials: s.dials, tint: s.tint, versions: s.versions, logo: s.logo, words: s.words, out: s.out, hello: a.hello || s.hello };
    default: return s;
  }
}
const SCREENS = { capture: Capture, select: Select, strip: Strip, decorate: Decorate, print: Print };

export default function App() {
  const [s, send] = useReducer(reducer, fresh, (f) => ({ ...f, hello: pickHello(), out: { ...f.out, paper: usualPaper() } }));
  const [curtain, setCurtain] = useState("closed"); // closed, waiting, open, gone
  const [music, setMusic] = useState(false), [quiet, setQuiet] = useState(false);
  const main = useRef(null);

  useEffect(() => { loadFonts(); const t = setTimeout(warmFilters, 300); return () => clearTimeout(t); }, []);

  const go = useCallback((step, from) => {
    if (!inClaude && from !== "back") history[from === "door" ? "replaceState" : "pushState"]({ step }, "");
    send({ type: "go", step });
    window.scrollTo(0, 0);
    requestAnimationFrame(() => main.current?.querySelector("h1")?.focus({ preventScroll: true }));
  }, []);
  /* The curtain stays shut until the filters are ready, so nobody sees a freeze. */
  const enter = async () => {
    if (curtain !== "closed") return;
    setCurtain("waiting");
    await Promise.all([filtersReady(), new Promise((r) => setTimeout(r, 350))]);
    go("strip", "door");
    setTimeout(() => { setCurtain("open"); swish(); setTimeout(() => setCurtain("gone"), 1700); }, 120);
  };

  const i = STEPS.findIndex((x) => x[0] === s.step);
  /* How far you can jump. Three photos on a four-photo strip is fine: one repeats. */
  const full = s.picks.length >= Math.min(s.count, Math.max(3, s.shots.length)), reach = full ? 4 : s.shots.length < s.count ? 1 : 2;
  const Screen = SCREENS[s.step];
  /* The browser's Back button goes back one step, as far as the photos allow. */
  const far = useRef(0); far.current = reach;
  useEffect(() => {
    const back = (e) => { const n = STEPS.findIndex((x) => x[0] === e.state?.step); if (n >= 0) go(STEPS[Math.min(n, far.current)][0], "back"); };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [go]);
  /* Photos live only in this tab, so ask before a refresh throws them away. */
  const risky = !inClaude && s.shots.length > 0 && s.step !== "print";
  useEffect(() => {
    if (!risky) return;
    const hold = (e) => { e.preventDefault(); e.returnValue = ""; };
    addEventListener("beforeunload", hold);
    return () => removeEventListener("beforeunload", hold);
  }, [risky]);
  return (
    <div className={"app on-" + s.step + (s.printing ? " printing" : "")}>
      {Screen && (
        <>
          <header className="top">
            <span className="mark" role="img" aria-label="Panana Bread photobooth"><Logo watch /></span>
            <nav aria-label="Steps">
              <ol>
                {STEPS.map(([id, name], n) => <li key={id}><button type="button" disabled={n > reach || n === i} aria-current={n === i ? "step" : undefined} onClick={() => go(id)}>{id === "select" ? `${name} ${s.count}` : name}</button></li>)}
              </ol>
            </nav>
            <div className="noise">
              <Btn kind="round" aria-pressed={music} aria-label={music ? "Stop music" : "Play music"} title={music ? "Stop music" : "Play music"} onClick={() => { music ? stopMusic() : startMusic(); setMusic(!music); }}><Icon n="music" /></Btn>
              <Btn kind="round" aria-label={quiet ? "Turn sounds on" : "Turn sounds off"} title={quiet ? "Turn sounds on" : "Turn sounds off"} onClick={() => { setMuted(!quiet); setQuiet(!quiet); }}><Icon n={quiet ? "mute" : "sound"} /></Btn>
            </div>
          </header>
          <main ref={main} key={s.step} className={"screen screen-" + s.step}><Screen s={s} send={send} go={go} /></main>
        </>
      )}
      {curtain !== "gone" && <Landing curtain={curtain} onEnter={enter} />}
    </div>
  );
}
