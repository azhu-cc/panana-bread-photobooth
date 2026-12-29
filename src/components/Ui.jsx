/* The few shared controls: buttons, icons, tabs. */
import React, { useEffect, useRef, useState } from "react";
import { FACES, runs } from "../lib/type.js";
import { LOGO } from "../config/brand.js";
import { eyes } from "../lib/eyes.js";
import { calm, spring } from "../lib/spring.js";
import { tick } from "../lib/sound.js";

/* kind: "" outline, "solid" black, "bare" text only, "round" icon */
export const Btn = ({ kind = "", className = "", ...p }) => <button type="button" className={`btn ${kind} ${className}`} {...p} />;

/* A title where every o changes typeface. o = which faces, in order: e d c g w (see type.js) */
export const Title = ({ text, o = "e", className = "" }) => (
  <span className={"title " + className} aria-hidden="true">
    {runs(text, o).map((r, i) => {
      if (r.face === "clean") return r.t;
      const f = FACES[r.face];
      return <b key={i} style={{ font: `${f.style} ${f.weight} ${r.k}em/0 ${f.css}`, margin: `0 ${r.gap / r.k}em`, top: r.dy + "em" }}>{r.t}</b>;
    })}
  </span>
);
/* A title whose o's spin through typefaces and stop, one after another, when it appears. Tap one and they stop on new ones. */
const SPINS = "edcgw";
export function Reel({ text, o = "e", ...p }) {
  const count = (text.match(/o/gi) || []).length, home = Array.from({ length: count }, (_, i) => o[i % o.length]).join(""), [now, setNow] = useState(home), box = useRef(null), timers = useRef([]);
  const spin = (ends, short) => {
    if (calm() || !count) return;
    timers.current.forEach(clearTimeout); timers.current = [];
    for (let i = 0; i < count; i++) {
      const steps = (short ? 5 : 8) + i * 2; let at = i * 70;
      for (let n = 1; n <= steps; n++) {
        at += 34 + n * n * (short ? 1.5 : 1.8); const done = n === steps;
        timers.current.push(setTimeout(() => {
          setNow((was) => was.slice(0, i) + (done ? ends[i] : SPINS[(SPINS.indexOf(was[i]) + 1) % 5]) + was.slice(i + 1));
          const el = box.current?.querySelectorAll("b")[i];
          done ? spring(el, (v) => ({ transform: `scale(${1.28 - 0.28 * v},${0.74 + 0.26 * v})` }), { stiff: 420, damp: 12, secs: 0.7 }) : el?.animate?.([{ transform: "translateY(-.13em)" }, { transform: "none" }], { duration: 80 });
          if (done && !short) tick();
        }, at));
      }
    }
  };
  useEffect(() => { spin(home, true); return () => { timers.current.forEach(clearTimeout); setNow(home); }; }, [home]);
  return <span ref={box} className="reel" onClick={() => spin([...now].map((x) => { const l = [...SPINS].filter((y) => y !== x); return l[Math.floor(Math.random() * l.length)]; }))}><Title text={text} o={now || o} {...p} /></span>;
}
/* The big word at the top of a panel. label is what screen readers say. */
export const Head = ({ text, o, label, className = "" }) => <h1 tabIndex={-1} className={"head " + className} aria-label={label || text}>{[].concat(text).map((t, i) => <Reel key={i} text={t} o={[].concat(o)[i]} />)}</h1>;

export const Tabs = ({ label, value, onPick, options, disabled }) => (
  <div className="tabs" role="group" aria-label={label}>
    {options.map(([id, name]) => <button type="button" key={id} aria-pressed={value === id} disabled={disabled} onClick={() => onPick(id)}>{name}</button>)}
  </div>
);

const I = {
  sound: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11",
  mute: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5",
  music: "M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z",
  undo: "M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H8",
  redo: "M16 5l4 4-4 4M20 9H10a5.500 5.500 0 0 0 0 11h6",
  flip: "M4 9a8.500 8.500 0 0 1 15.500-1M20 4v4.500h-4.500M20 15a8.500 8.500 0 0 1-15.500 1M4 20v-4.500h4.500",
  trash: "M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13",
  again: "M5.500 8.500A7.500 7.500 0 1 1 4.500 13M5 4.500v4.500h4.500",
  zoom: "M10.500 4.500a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15 15l5 5M10.500 8v5M8 10.500h5",
  mirror: "M12 3.500v17M9 7.500L4 17h5zM15 7.500l5 9.500h-5z",
  copy: "M8.500 8.500h11v11h-11zM15.500 8.500v-4h-11v11h4",
  front: "M4.500 12L12 16l7.500-4M4.500 16L12 20l7.500-4M12 4L4.500 8 12 12l7.500-4z",
};
export const Icon = ({ n }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>;

/* The logo. Takes the color of the text around it. watch = its o's follow the pointer. Pieces 23 and 24 of the drawing are the half-black o. */
const PIECES = LOGO.ink.match(/M[^M]+/g), HALF = PIECES.slice(23, 25).join(""), REST = PIECES.filter((_, i) => i < 23 || i > 24).join("");
export function Logo({ watch, ...p }) {
  const ref = useRef(null);
  useEffect(() => (watch ? eyes(ref.current) : undefined), [watch]);
  return <svg ref={ref} className="logo" viewBox={`0 0 ${LOGO.w} ${LOGO.h}`} aria-hidden="true" {...p}><path fillRule="evenodd" d={REST} /><path className="half" fillRule="evenodd" d={HALF} /><g className="look"><path className="logo-red lid" d={LOGO.red} /></g></svg>;
}
