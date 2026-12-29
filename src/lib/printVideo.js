/*
  SAVE VIDEO
  Films the print moment as an upright 1080 x 1920 clip, the shape Reels,
  TikTok and Stories use. It plays in real time while it records. At the end
  the strips stand still for a few seconds, so the clip loops and trims nicely,
  and the top and bottom stay clear for each app's own buttons and captions.

  Browsers pick the file type: MP4 in Safari and Chrome, WebM in Firefox.
*/
import { LOGO } from "../config/brand.js";
import { canPlay, createMoment } from "./printMoment.js";
import { soundTrack } from "./sound.js";

export const FILM = { w: 1080, h: 1920 };
const STILL = 3; // seconds of rest at the end
const TYPES = ["video/mp4;codecs=avc1.64002A,mp4a.40.2", "video/mp4;codecs=avc1.4D402A,mp4a.40.2", "video/mp4;codecs=avc1.42E02A,mp4a.40.2", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
const type = () => (typeof MediaRecorder === "undefined" ? null : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));
export const canFilm = () => canPlay() && !!HTMLCanvasElement.prototype.captureStream && !!type();

/* view = the canvas on the page it plays in. stop = an AbortSignal, for when the person leaves. */
export async function filmPrint({ strip, how, view, stop }) {
  view.width = FILM.w; view.height = FILM.h;
  const g = view.getContext("2d"), glass = document.createElement("canvas"), show = createMoment({ canvas: glass, film: FILM }), wall = Object.assign(document.createElement("canvas"), { width: FILM.w, height: FILM.h }), red = new Path2D(LOGO.red);
  show.show(strip, how);
  const [x, y, w] = show.logo, k = (w * 2) / LOGO.w, bg = wall.getContext("2d"); // the background and the black of the logo never change, so draw them once
  bg.fillStyle = "#ebebe9"; bg.fillRect(0, 0, FILM.w, FILM.h); bg.setTransform(k, 0, 0, k, x * 2, y * 2); bg.fillStyle = "#000"; bg.fill(new Path2D(LOGO.ink), "evenodd");
  const frame = () => {
    show.draw(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(wall, 0, 0);
    g.setTransform(k, 0, 0, k, x * 2, y * 2); g.translate(0, 386.2); g.scale(1, show.lid); g.translate(0, -386.2); g.fillStyle = "#c4001a"; g.fill(red);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(glass, 0, 0);
  };
  frame();
  const sound = soundTrack(), stream = view.captureStream(60), mimeType = type(), parts = [];
  if (sound) stream.addTrack(sound.track);
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14e6, audioBitsPerSecond: 192e3 }), ended = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = (e) => no(e.error || new Error("record")); });
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const hidden = () => { if (rec.state !== "inactive") document.hidden ? rec.pause() : rec.resume(); }; // another tab in front stops the picture, so stop the tape too
  document.addEventListener("visibilitychange", hidden);
  try {
    rec.start();
    await new Promise((ok) => {
      let last = performance.now(), still = 0;
      const go = (now) => {
        const dt = Math.min(0.12, (now - last) / 1000); last = now; // a slow computer drops pictures, but never plays in slow motion
        if (dt > 0) { show.tick(dt); if (show.done) still += dt; }
        frame();
        still >= STILL || stop?.aborted ? ok() : requestAnimationFrame(go);
      };
      requestAnimationFrame(go);
    });
    rec.stop(); await ended;
  } finally { document.removeEventListener("visibilitychange", hidden); stream.getTracks().forEach((t) => t.stop()); sound?.stop(); show.destroy(); }
  if (stop?.aborted) return null;
  const mp4 = mimeType.includes("mp4");
  return { blob: new Blob(parts, { type: mp4 ? "video/mp4" : "video/webm" }), end: mp4 ? "mp4" : "webm" };
}
