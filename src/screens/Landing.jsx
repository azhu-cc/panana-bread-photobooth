import React from "react";
import { Btn, Logo } from "../components/Ui.jsx";
import { asset } from "../lib/drawStrip.js";

/* A booth, seen from outside: linen curtain, the stool below it, and the logo set like a cover. */
export default function Landing({ curtain, onEnter }) {
  return (
    <div className={"booth " + curtain} role={curtain === "open" ? undefined : "main"} aria-hidden={curtain === "open" || undefined}>
      <div className="booth-floor">
        <svg className="stool" viewBox="0 0 200 220" aria-hidden="true"><rect x="93" y="0" width="14" height="196" /><ellipse cx="100" cy="200" rx="74" ry="13" /></svg>
      </div>
      <i className="drape left" style={{ backgroundImage: `url(${asset("/art/curtain-1.webp")})` }} />
      <i className="drape right" style={{ backgroundImage: `url(${asset("/art/curtain-2.webp")})` }} />
      <div className="hello">
        <h1 aria-label="Panana Bread photobooth"><Logo watch /></h1>
        <Btn kind="solid big" disabled={curtain !== "closed"} onClick={onEnter}>{curtain === "waiting" ? "Opening" : "Step inside"}</Btn>
      </div>
    </div>
  );
}
