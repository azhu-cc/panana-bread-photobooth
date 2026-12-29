/*
  The filter tray. Every tile runs its filter on the person's own photo.
  source() returns the video, or one of the shots.
*/
import React, { useEffect, useRef } from "react";
import { FILTERS, FILTER_GROUPS, EXTRAS, getFilter } from "../config/filters.js";
import { renderFilter } from "../lib/filterEngine.js";

const TW = 200, TH = 150;
export default function FilterTray({ source, live, value, dial, extras, onPick, onDial, onExtra, note, redraw }) {
  const tiles = useRef({}), keep = useRef({ source, live });
  keep.current = { source, live };
  useEffect(() => {
    let raf, i = 0, stop = false;
    const meter = {};
    const step = () => {
      if (stop) return;
      const src = keep.current.source?.(), isLive = keep.current.live;
      for (let k = 0; k < (isLive ? 1 : 3) && src; k++) {
        const f = FILTERS[i % FILTERS.length], c = tiles.current[f.id];
        if (c && c.offsetParent !== null) renderFilter(c.getContext("2d"), src.el, 0, 0, TW, TH, { filter: f.id, crop: src.crop, mirror: src.mirror, seed: 3, leakSeed: 5, meter: isLive ? meter : undefined });
        i++;
      }
      if (!src || isLive || i < FILTERS.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { stop = true; cancelAnimationFrame(raf); };
  }, [live, redraw]);

  const f = getFilter(value);
  return (
    <div className="tray">
      {FILTER_GROUPS.map((group) => (
        <div key={group} role="group" aria-label={group + " filters"}>
          <h2>{group}</h2>
          <div className="tiles">
            {FILTERS.filter((x) => x.group === group).map((x) => (
              <button type="button" key={x.id} className="tile" aria-pressed={x.id === value} onClick={() => onPick(x.id)}>
                <canvas ref={(c) => (tiles.current[x.id] = c)} width={TW} height={TH} />
                <span>{x.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="tune">
        <label className={"dial" + (f.dial ? "" : " off")}>
          <span>{f.dial ? f.dial.label : "Filter slider"}</span>
          <input type="range" min="0" max="1" step="0.01" disabled={!f.dial} value={f.dial ? dial ?? f.dial.start : 0} onChange={(e) => onDial(+e.target.value)} />
        </label>
        {f.tip && <p className="note">{f.tip}</p>}
        {onExtra && (
          <div className="chips" role="group" aria-label="Extras">
            {EXTRAS.map((x) => <button type="button" key={x.id} aria-pressed={!!extras[x.id]} onClick={() => onExtra(x.id, !extras[x.id])}>{x.name}</button>)}
          </div>
        )}
      </div>
      {note && <p className="note">{note}</p>}
    </div>
  );
}
