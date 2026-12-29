/*
  Choosing a strip. The same picker shows before the photos (with numbers in
  the empty slots) and while decorating (with the person's own photos).
*/
import React, { useEffect, useLayoutEffect, useRef } from "react";
import { Tabs } from "./Ui.jsx";
import { PAIRS, SOLIDS } from "../config/colors.js";
import { FRAMES, GROUPS, familyOf } from "../config/frames.js";
import { drawPhotos, drawStrip, getFrame, loadArt, loadFonts, loadImage, makeCanvas, STRIP_W, STRIP_H } from "../lib/drawStrip.js";
import { pop } from "../lib/sound.js";
import { calm, flipOver } from "../lib/spring.js";

/* A strip that keeps itself up to date. fill: see slotShots() in drawStrip.js. wait = ms to hold off redraws.
   flip = turn over when the design changes. fade = blend into every other change. */
export function StripView({ s, fill = "shots", className = "strip", scale = 1, label, wait = 16, flip, fade }) {
  const ref = useRef(null), drawn = useRef(false), design = useRef(s.frame), done = useRef(null);
  useLayoutEffect(() => { if (flip && drawn.current && design.current !== s.frame) flipOver(ref.current, new Promise((r) => (done.current = r))); design.current = s.frame; }, [s.frame]);
  useEffect(() => {
    let on = true, raf = 0;
    const t = setTimeout(async () => {
      await Promise.all([loadArt(s.frame, s.count), loadFonts(), ...s.items.filter((i) => i.src).map((i) => loadImage(i.src).done)]);
      if (!on || !ref.current) return;
      const p = makeCanvas(STRIP_W, STRIP_H), c = ref.current, soft = fade && drawn.current && !calm(), next = soft ? makeCanvas(c.width, c.height) : c, g = next.getContext("2d");
      drawPhotos(p.getContext("2d"), s, fill);
      g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = "high";
      drawStrip(g, p, s, fill);
      drawn.current = true; done.current?.(); done.current = null;
      if (!soft) return;
      const was = makeCanvas(c.width, c.height), x = c.getContext("2d"), t0 = performance.now(); was.getContext("2d").drawImage(c, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
      const blend = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / 360)); x.globalAlpha = 1; x.drawImage(was, 0, 0); x.globalAlpha = k * k * (3 - 2 * k); x.drawImage(next, 0, 0); x.globalAlpha = 1; if (k < 1) raf = requestAnimationFrame(blend); };
      raf = requestAnimationFrame(blend);
    }, drawn.current ? wait : 16);
    return () => { on = false; clearTimeout(t); cancelAnimationFrame(raf); };
  }, [s.frame, s.count, s.filter, s.dials, s.extras, s.shots, s.picks, s.items, s.words, s.tint, s.logo]);
  return <canvas ref={ref} className={className} width={STRIP_W * scale} height={STRIP_H * scale} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}

/* One row of colors, for the strips that can be recolored. The rest have one look. */
function StripColors({ s, send }) {
  const frame = getFrame(s.frame, s.count), kind = frame.paint;
  if (!kind) return <p className="note own-look">{frame.name} comes in its own colors.</p>;
  const own = frame.colors, mine = s.tint[kind], list = kind === "one" ? SOLIDS.map(([n, c]) => [n, c, c]) : PAIRS, same = (a, b, v) => a === v[0] && (kind === "one" || b === v[1]);
  const dot = (name, a, b, value, on) => <button type="button" key={name} aria-label={name} title={name} aria-pressed={on} style={{ "--a": a, "--b": b }} onClick={() => { pop(); send({ type: "tint", kind, value }); }} />;
  return (
    <div className="pairs" role="group" aria-label="Strip colors">
      {dot("Its own colors", own[0], kind === "one" ? own[0] : own[1], null, !mine || same(...mine, own))}
      {list.filter(([, a, b]) => !same(a, b, own)).map(([n, a, b]) => dot(n, a, b, [a, b], !!mine && same(a, b, mine)))}
    </div>
  );
}

/* The switch for a strip that comes in two looks. It sits by its picture, and only shows once that strip is picked. */
function Versions({ s, send, group }) {
  const family = familyOf(s.frame), list = FRAMES.filter((f) => familyOf(f.id) === family && f.group === group && f.strips[s.count]).sort((a, b) => a.version?.localeCompare(b.version));
  if (list.length < 2) return null;
  return <div className="chips versions" role="group" aria-label={list[0].name + " look"}>{list.map((f) => <button type="button" key={f.id} aria-pressed={f.id === s.frame} onClick={() => { if (f.id !== s.frame) { pop(); send({ type: "frame", id: f.id }); } }}>{f.version}</button>)}</div>;
}

export default function StripPicker({ s, send, fill, note }) {
  return (
    <>
      <Tabs label="Photos on each strip" value={s.count} onPick={(n) => { if (n !== s.count) { pop(); send({ type: "count", n }); } }} options={[[4, "4 photos"], [3, "3 photos"]]} />
      {note && <p className="note" role="status">{note}</p>}
      <StripColors s={s} send={send} />
      {GROUPS.map((group) => (
        <div key={group} role="group" aria-label={group + " strips"}>
          <div className="group-top"><h2>{group}</h2><Versions s={s} send={send} group={group} /></div>
          <div className="frames">
            {FRAMES.filter((f) => !f.versionOf && (f.group || "Cute") === group && f.strips[s.count]).map((f) => FRAMES.find((x) => x.id === s.versions[f.id]) || f).map((f) => (
              <button type="button" key={familyOf(f.id)} className="frame" aria-pressed={f.id === s.frame} onClick={() => { pop(); send({ type: "frame", id: f.id }); }}>
                <StripView s={{ ...s, frame: f.id, items: NONE, filter: s.ownFilter ? s.filter : f.filter || "bw-film" }} fill={fill} className="" scale={0.35} wait={180} /><span>{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
const NONE = [];
