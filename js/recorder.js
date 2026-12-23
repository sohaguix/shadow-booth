// Microphone capture with a live level and pitch trace. Takes stop by themselves when the speaker goes quiet.
import { cancelled, clamp } from './util.js';
import { yin } from './analysis.js';
import { settings } from './state.js';

let ctx = null;
const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
export async function openMic() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('Recording needs a secure page. Open the https address, or run the booth on this computer.');
  const base = { echoCancellation: true, noiseSuppression: true, autoGainControl: false };
  const ask = id => navigator.mediaDevices.getUserMedia({ audio: id ? { ...base, deviceId: { exact: id } } : base });
  try {
    return await ask(settings.mic);
  } catch (e) {
    if (e.name === 'OverconstrainedError' && settings.mic) return ask(''); // the saved microphone is unplugged
    if (e.name === 'NotAllowedError') throw new Error('The microphone is blocked. Allow it from the icon in the address bar, then record again.');
    if (e.name === 'NotFoundError') throw new Error('No microphone found. Connect one, then record again.');
    throw e;
  }
}
export function record(stream, { maxSec, silenceStop = 0, minSpoke = 0.5, onFrame = () => {} }) {
  const ac = audio();
  ac.resume();
  const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
  an.fftSize = 2048;
  src.connect(an);
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
  const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const buf = new Float32Array(an.fftSize), k = Math.max(1, Math.round(ac.sampleRate / 16000)), dsr = ac.sampleRate / k;
  const dec = new Float32Array(Math.floor(buf.length / k)), scratch = new Float32Array(Math.floor(dsr / 70) + 3), W = dec.length - scratch.length;
  const rec = { stopped: false, discard: false, trace: [] }, t0 = performance.now();
  let raf = 0, last = t0, noise = null, spoke = 0, silent = 0;
  rec.done = new Promise((res, rej) => {
    mr.onstop = () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      stream.getTracks().forEach(t => t.stop());
      if (rec.discard) rej(cancelled()); else res(new Blob(chunks, { type: mr.mimeType || type || 'audio/webm' }));
    };
  });
  rec.done.catch(() => {});
  rec.stop = () => { if (rec.stopped) return; rec.stopped = true; if (mr.state !== 'inactive') mr.stop(); };
  function frame(now) {
    if (rec.stopped) return;
    const dt = (now - last) / 1000, t = (now - t0) / 1000;
    last = now;
    an.getFloatTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    const db = 10 * Math.log10(s / buf.length + 1e-12);
    noise = noise == null || db < noise ? db : noise + dt * 0.5;
    const speaking = db > Math.min(-30, Math.max(-52, noise + 12));
    let hz = 0;
    if (speaking) {
      for (let i = 0; i < dec.length; i++) { let a = 0; for (let j = 0; j < k; j++) a += buf[i * k + j]; dec[i] = a / k; }
      hz = yin(dec, 0, W, dsr, scratch);
      if (hz < 70 || hz > 450) hz = 0;
    }
    if (speaking) { spoke += dt; silent = 0; } else silent += dt;
    rec.trace.push({ t, hz });
    onFrame({ t, db, trace: rec.trace, level: clamp((db + 60) / 54, 0, 1), progress: clamp(t / maxSec, 0, 1) });
    if ((silenceStop && spoke > minSpoke && silent > silenceStop) || t > maxSec) { rec.stop(); return; }
    raf = requestAnimationFrame(frame);
  }
  mr.start(250);
  raf = requestAnimationFrame(frame);
  return rec;
}
// A silent level check for Settings: nothing is recorded.
export async function testMic(onLevel) {
  const stream = await openMic(), ac = audio();
  await ac.resume();
  const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(), buf = new Float32Array(2048);
  an.fftSize = 2048;
  src.connect(an);
  let raf = 0;
  (function loop() {
    an.getFloatTimeDomainData(buf);
    onLevel(clamp((10 * Math.log10(buf.reduce((s, v) => s + v * v, 0) / buf.length + 1e-12) + 60) / 54, 0, 1));
    raf = requestAnimationFrame(loop);
  })();
  return () => { cancelAnimationFrame(raf); src.disconnect(); stream.getTracks().forEach(t => t.stop()); };
}
