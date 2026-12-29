import React, { useState } from "react";
import { Btn, Reel } from "../components/Ui.jsx";
import { StripView } from "../components/StripPicker.jsx";
import { Thumb } from "./Capture.jsx";
import { pop } from "../lib/sound.js";

const FACE = { 4: "editorial", 3: "tall", 2: "gothic", 1: "chunky" };
export default function Select({ s, send, go }) {
  const [msg, setMsg] = useState(""), n = s.picks.length, left = s.count - n;
  const tap = (id) => {
    if (s.picks.includes(id)) { setMsg(""); return send({ type: "set", patch: { picks: s.picks.filter((x) => x !== id) } }); }
    if (!left) return setMsg(`That's already ${s.count}. Tap one to put it back.`);
    pop(); setMsg(""); send({ type: "set", patch: { picks: [...s.picks, id] } });
  };
  return (
    <>
      <section className="stage">
        <div className="prints">
          {s.shots.map((shot, i) => {
            const at = s.picks.indexOf(shot.id);
            return (
              <button type="button" key={shot.id} className={"print" + (at < 0 && !left ? " off" : "")} aria-pressed={at >= 0} aria-label={`Photo ${i + 1}${at >= 0 ? `, number ${at + 1} on the strip` : ""}`} onClick={() => tap(shot.id)}>
                <Thumb shot={shot} s={s} w={520} h={390} />
                {at >= 0 && <b>{at + 1}</b>}
              </button>
            );
          })}
        </div>
      </section>
      <aside className="panel">
        <h1 tabIndex={-1} className="head" aria-label={`Pick ${s.count}`}>{left ? <><b key={left} aria-hidden="true" className={"n-" + FACE[left]}>{left}</b> <Reel text="to go" o="cd" /></> : <Reel text="good" o="ec" />}</h1>
        <div className="body">
          <p>Tap them in the order you want on the strip.</p>
          <StripView s={s} fill="picks" className="lineup" fade />
          <p className="msg" role="status">{msg}</p>
        </div>
        <div className="foot"><Btn kind="solid" disabled={left > 0} onClick={() => go("decorate")}>{left ? `${n} of ${s.count}` : "Decorate"}</Btn><Btn kind="bare" onClick={() => go("capture")}>Back to photos</Btn></div>
      </aside>
    </>
  );
}
