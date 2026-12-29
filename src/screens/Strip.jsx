import React from "react";
import { Btn, Head } from "../components/Ui.jsx";
import StripPicker, { StripView } from "../components/StripPicker.jsx";

/* First stop: pick a strip, then go fill it. */
export default function Strip({ s, send, go }) {
  return (
    <>
      <section className="stage"><StripView s={s} flip label={`Your strip, with room for ${s.count} photos`} /></section>
      <aside className="panel">
        <Head text="choose" o="dc" label="Choose a strip" />
        <div className="body"><StripPicker s={s} send={send} fill="shots" /></div>
        <div className="foot"><Btn kind="solid" onClick={() => go("capture")}>{s.shots.length ? "Back to photos" : "Take photos"}</Btn></div>
      </aside>
    </>
  );
}
