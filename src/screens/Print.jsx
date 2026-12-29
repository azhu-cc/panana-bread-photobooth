import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Btn, Head, Icon, Logo, Tabs } from "../components/Ui.jsx";
import { finishStrip } from "../lib/drawStrip.js";
import { inClaude, makeSheet, saveFile, toPng } from "../lib/exportPng.js";
import { drawPage, layPage, pagePdf } from "../lib/homePage.js";
import { canPlay, createMoment } from "../lib/printMoment.js";
import { canFilm, filmPrint } from "../lib/printVideo.js";
import { pickPrint } from "../config/motion.js";
import { pickHello } from "../config/hellos.js";
import { PAPER, SIZES } from "../config/paper.js";

/* Browsers that print a web page at its real size. Safari and phones add margins and shrink it, so there people get the PDF only. */
const trueSize = !inClaude && matchMedia("(pointer: fine)").matches && !(/safari/i.test(navigator.userAgent) && !/chrom|android/i.test(navigator.userAgent));
const show = (n, unit) => (unit === "cm" ? +(n * 2.54 + 1e-9).toFixed(1) : n);

export default function Print({ s, send, go }) {
  const view = useRef(null), stage = useRef(null), film = useRef(null), big = useRef(null), panel = useRef(null), moment = useRef(null), [strip, setStrip] = useState(null), [msg, setMsg] = useState(""), [url, setUrl] = useState(null);
  const { way, size, paper } = s.out, home = way === "home", unit = PAPER[paper].unit, pick = SIZES.find((x) => x.id === size);
  const page = useMemo(() => layPage(paper, size), [paper, size]), look = home ? `${paper}-${size}` : "photo";
  /* The strips come out first. After that, "Home printer" shows its page, and so do browsers that can't draw the strips. */
  const play = canPlay(), [filming, setFilming] = useState(false), [clip, setClip] = useState(null), flat = !play || filming || (home && !s.printing);
  const how = useRef(null), reel = useRef(null), leaving = useRef(null); // how = the way the strips last came out, clip = a finished video of it
  const set = (patch) => { setMsg(""); send({ type: "set", patch: { out: { ...s.out, ...patch } } }); };

  useEffect(() => { let on = true; finishStrip(s).then((c) => on && setStrip(c)); return () => { on = false; }; }, []);
  useEffect(() => {
    if (!play) return;
    const logo = big.current, bar = document.querySelector(".top");
    moment.current = createMoment({ canvas: film.current, stage: stage.current, logo, red: logo.querySelector(".lid"), panel: panel.current, mark: bar.querySelector(".mark .logo"), bar, onOpen: () => send({ type: "set", patch: { printing: false } }) });
    const key = (e) => { if (e.key === "Escape" || e.key === "Tab") moment.current?.skip(); };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); moment.current.destroy(); moment.current = null; };
  }, []);
  useEffect(() => { if (strip) moment.current?.show(strip, (how.current = pickPrint())); }, [strip]);
  useEffect(() => () => leaving.current?.abort(), []);
  useEffect(() => { moment.current?.pause(flat); }, [flat]);
  const again = () => { window.scrollTo(0, 0); send({ type: "go", step: "print" }); setClip(null); setMsg(""); moment.current.show(null, (how.current = pickPrint())); };
  const sheet = useMemo(() => strip && makeSheet(strip), [strip]);
  useEffect(() => {
    if (!strip) return;
    if (flat && !filming) {
      const c = home ? drawPage(strip, page, 130) : sheet, v = view.current;
      v.width = c.width; v.height = c.height; v.getContext("2d").drawImage(c, 0, 0);
      v.classList.add("go");
    }
    if (inClaude || (home && !trueSize)) return;
    /* The picture the Print button sends to the printer */
    let on = true, link;
    const t = setTimeout(async () => { const b = await toPng(home ? drawPage(strip, page, 300) : sheet); if (on) setUrl((link = URL.createObjectURL(b))); }, 250);
    return () => { on = false; clearTimeout(t); setUrl(null); if (link) URL.revokeObjectURL(link); };
  }, [strip, look, flat, filming]);
  /* Tells the browser how big the paper is */
  useEffect(() => {
    if (!home || !document.adoptedStyleSheets) return;
    const rule = new CSSStyleSheet();
    rule.replaceSync(`@page { size: ${page.W}in ${page.H}in; margin: 0; }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, rule];
    return () => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== rule); };
  }, [look]);

  const save = async (make, name, what, shared = "Done. If you picked Save Image, it's in your photos.") => {
    setMsg("Saving");
    const elsewhere = "Saving isn't available in this view. Open the page in your browser and try again.";
    try { const how = await saveFile(await make(), name); setMsg(how === "shared" ? shared : `Saved ${what}. Look in your downloads.`); } catch (e) { setMsg(e.message === "no-downloads" ? elsewhere : e.code === "declined" || e.message === "declined" ? "Not saved." : e.code === "rate_limited" ? "One moment, then try again." : e.code ? elsewhere : "It didn't save. Try again."); }
  };
  /* Phones only open the share sheet right after a tap, and filming takes longer than that. So there, a second tap saves it. */
  const tapAgain = matchMedia("(pointer: coarse)").matches && !inClaude;
  const keep = (c) => save(async () => c.blob, `photobooth-video-${day}.${c.end}`, "the video", "Done. If you picked Save Video, it's in your photos.");
  const video = async () => {
    if (clip) return keep(clip);
    if (innerWidth <= 900) window.scrollTo(0, 0);
    leaving.current = new AbortController(); setMsg("Filming. Keep this page open."); setFilming(true);
    let c = null;
    try { await new Promise((r) => setTimeout(r, 60)); c = await filmPrint({ strip, how: how.current, view: reel.current, stop: leaving.current.signal }); } catch { if (!leaving.current.signal.aborted) setMsg("The video didn't work. Try again."); setFilming(false); return; }
    if (!c) return;
    setFilming(false); setClip(c);
    tapAgain ? setMsg("Your video is ready.") : keep(c);
  };
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return (
    <>
      <section className="stage stage-print" ref={stage}>
        {play && <div className="moment" hidden={flat}>
          <span ref={big} className="moment-logo"><Logo /></span>
          <canvas ref={film} role="img" aria-label="Your strip, printed twice. Drag a strip to throw it, or tap it to make it hop." />
        </div>}
        {filming ? <canvas ref={reel} className="clip" role="img" aria-label="The video being filmed" /> : flat ? <div className="chute"><canvas key={look} ref={view} width="1200" height="1800" className={"sheet-out" + (home ? " page" : "")} role="img" aria-label={home ? `Your print page: ${page.n} strips with dotted lines to cut along` : "Your print sheet: two matching strips side by side"} /></div>
          : !s.printing && <Btn kind="round" className="again" aria-label="Play it again" title="Play it again" onClick={again}><Icon n="again" /></Btn>}
      </section>
      <aside className="panel" ref={panel}>
        <Head className="huge" text={["out", "now"]} o={["c", "e"]} label="Your strip is ready" />
        <div className="body">
          <Tabs label="What to print on" value={way} onPick={(v) => set({ way: v })} options={[["photo", "4x6 photo"], ["home", "Home printer"]]} />
          {home ? <>
            <div>
              <div className="group-top"><h2>Strip size</h2><div className="chips versions" role="group" aria-label="Paper">{Object.entries(PAPER).map(([id, p]) => <button type="button" key={id} aria-pressed={paper === id} onClick={() => set({ paper: id })}>{p.name}</button>)}</div></div>
              <div className="sizes" role="group" aria-label="Strip size">{SIZES.map((x) => <button type="button" key={x.id} aria-pressed={size === x.id} onClick={() => set({ size: x.id })}><i style={{ "--n": x.w }} /><span><b>{x.name}</b> {show(x.w, unit)} × {show(x.w * 3, unit)} {unit}</span></button>)}</div>
            </div>
            <p>{pick.note}. {page.n} on a page.</p>
            <p>Print at 100%, also called Actual size, so the strips come out right. Then cut along the dotted lines.</p>
          </> : <>
            <p>Two matching strips on one 4 by 6 inch sheet. Keep one, give one away.</p>
            <p>Order it as a 4x6 photo, or print on 4x6 photo paper at 100% size. Then cut along the dashed line.</p>
          </>}
        </div>
        <div className="foot">
          <p className="msg" role="status">{msg}</p>
          <div className="pair">
            {home
              ? <Btn kind="solid" disabled={!strip || filming} onClick={() => save(() => pagePdf(strip, page), `photobooth-${show(pick.w, unit)}x${show(pick.w * 3, unit)}${unit}-${paper}-${day}.pdf`, "the page as a PDF", "Done. If you saved it to Files, print it from there.")}>Save PDF to print</Btn>
              : <Btn kind="solid" disabled={!strip || filming} onClick={() => save(() => toPng(sheet), `photobooth-4x6-${day}.png`, "the 4x6 sheet")}>Save 4x6 sheet</Btn>}
            {(home ? trueSize : !inClaude) && <Btn className="slim" disabled={!url || filming} onClick={() => window.print()}>Print</Btn>}
          </div>
          <div className="pair"><Btn disabled={!strip || filming} onClick={() => save(() => toPng(strip), `photobooth-strip-${day}.png`, "one strip")}>Save one strip</Btn>{canFilm() && <Btn disabled={!strip || filming || s.printing} onClick={video}>{filming ? "Filming" : clip && tapAgain ? "Share video" : "Save video"}</Btn>}</div>
          <div className="pair"><Btn kind="bare" onClick={() => go("decorate")}>Keep decorating</Btn><Btn kind="bare" onClick={() => { send({ type: "restart", hello: pickHello(s.hello) }); go("strip"); }}>Start over</Btn></div>
        </div>
      </aside>
      {url && createPortal(<img className="paper" src={url} alt="" style={home ? { width: page.W + "in", height: page.H + "in" } : undefined} />, document.body)}
    </>
  );
}
