// Body tracking: finds the face, shoulders and hands in a film, a few times a second.
// The models are served with this site and run in the browser, so no picture ever leaves the device.
import { clamp } from './util.js';

const V = 'vendor/mediapipe-1.5.0/';
let ready = null, clock = 0;
export function loadBody() {
  ready ||= (async () => {
    const { PoseLandmarker, FaceLandmarker } = await import('../vendor/mediapipe-1.5.0/vision_bundle.mjs');
    const files = { wasmLoaderPath: V + 'vision_wasm_internal.js', wasmBinaryPath: V + 'vision_wasm_internal.wasm' };
    const base = name => ({ modelAssetPath: V + name, delegate: 'CPU' });
    const pose = await PoseLandmarker.createFromOptions(files, { baseOptions: base('pose_landmarker_lite.task'), runningMode: 'VIDEO', numPoses: 1 });
    const face = await FaceLandmarker.createFromOptions(files, { baseOptions: base('face_landmarker.task'), runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    return { pose, face };
  })().catch(e => { ready = null; throw e; });
  return ready;
}

// ---------------------------------------------------------------- one frame
// Distances are in frame heights, so a wide and a tall film measure the same. Angles are in degrees.
const DEG = 180 / Math.PI, r3 = v => Math.round(v * 1000) / 1000;
const POINTS = { nose: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, li: 19, ri: 20, lh: 23, rh: 24, la: 27, ra: 28 };
export function look({ pose, face }, video) {
  const w = video.videoWidth, h = video.videoHeight;
  if (!w || video.readyState < 2) return null;
  const now = clock = Math.max(clock + 1, Math.round(performance.now())), a = w / h; // the trackers need a clock that only goes up
  const p = pose.detectForVideo(video, now).landmarks[0], f = face.detectForVideo(video, now), s = {};
  if (p) for (const [k, i] of Object.entries(POINTS)) { const q = p[i], v = q.x < -0.02 || q.x > 1.02 || q.y < -0.02 || q.y > 1.02 ? 0 : q.visibility; s[k] = [r3(q.x * a), r3(q.y), r3(v)]; }
  const m = f.facialTransformationMatrixes?.[0]?.data, pts = f.faceLandmarks?.[0];
  if (m && pts) {
    const b = Object.fromEntries(f.faceBlendshapes[0].categories.map(c => [c.categoryName, c.score]));
    // Forward direction of the head, then the eyes inside it.
    s.yaw = r3(Math.atan2(m[8], m[10]) * DEG);
    s.pitch = r3(Math.asin(clamp(-m[9], -1, 1)) * DEG);
    s.ex = r3((b.eyeLookOutLeft - b.eyeLookInLeft + b.eyeLookInRight - b.eyeLookOutRight) / 2);
    s.ey = r3((b.eyeLookDownLeft + b.eyeLookDownRight - b.eyeLookUpLeft - b.eyeLookUpRight) / 2);
    s.blink = r3((b.eyeBlinkLeft + b.eyeBlinkRight) / 2);
    s.smile = r3((b.mouthSmileLeft + b.mouthSmileRight) / 2);
    s.brow = r3(Math.max(b.browInnerUp, (b.browOuterUpLeft + b.browOuterUpRight) / 2));
    const d = (i, j) => Math.hypot((pts[i].x - pts[j].x) * a, pts[i].y - pts[j].y);
    s.fh = r3(d(10, 152));
    s.mouth = r3(d(13, 14) / d(10, 152)); // gap between the lips, as a share of face height
    s.fx = r3(pts[1].x * a); s.fy = r3(pts[1].y);
  }
  return s.nose || s.fh ? s : {};
}

// ---------------------------------------------------------------- while filming
// Looks at the live picture up to six times a second, and less often on slower devices.
export function follow(video, since, onSample) {
  const track = [];
  let stopped = false, timer = 0;
  loadBody().then(models => {
    const tick = () => {
      if (stopped) return;
      const t0 = performance.now(), t = (t0 - since()) / 1000;
      let s = null;
      try { s = look(models, video); } catch { /* a dropped frame */ }
      if (s) { s.t = r3(t); track.push(s); onSample?.(s); }
      timer = setTimeout(tick, Math.max(165, (performance.now() - t0) * 3) - (performance.now() - t0));
    };
    tick();
  }).catch(() => onSample?.(null));
  return { track, stop() { stopped = true; clearTimeout(timer); return track; } };
}
// ---------------------------------------------------------------- a finished film
// Plays the film quickly, without sound, and looks at it as it goes.
export async function studyFilm(blob, onProgress = () => {}, signal) {
  const models = await loadBody(), v = document.createElement('video'), url = URL.createObjectURL(blob), track = [];
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: url });
  try {
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error('This browser can’t read that film. Try an MP4.')); });
    const total = await filmLength(v);
    v.playbackRate = 2;
    await v.play();
    let last = -1;
    while (!v.ended && !signal?.aborted) {
      if (v.currentTime - last >= 0.15) {
        last = v.currentTime;
        const s = look(models, v);
        if (s) { s.t = r3(last); track.push(s); }
        onProgress(clamp(last / total, 0, 1));
      }
      await new Promise(r => setTimeout(r, 15));
    }
    return track;
  } finally { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
// Films straight from the recorder don't say how long they are until you jump to the end.
export async function filmLength(v) {
  if (isFinite(v.duration)) return v.duration;
  await new Promise(res => { v.addEventListener('durationchange', function done() { if (isFinite(v.duration)) { v.removeEventListener('durationchange', done); res(); } }); v.currentTime = 1e101; setTimeout(res, 3000); });
  const d = isFinite(v.duration) ? v.duration : v.currentTime;
  await new Promise(res => { v.addEventListener('seeked', res, { once: true }); v.currentTime = 0; setTimeout(res, 1500); });
  return d || 1;
}
