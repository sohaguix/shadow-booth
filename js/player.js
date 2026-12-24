// One player for YouTube, local files and voiced drills. The YouTube frame lives in the page once and is reused.
import { $, esc, cancelled } from './util.js';
import { samplesOf } from './analysis.js';

const el = $('#file-player'), takeAudio = $('#take-audio');
export const Player = {
  kind: null, yt: null, readyP: null, video: null, ok: true, key: null, el,
  get media() { return this.kind === 'file' || this.kind === 'drill'; },
  time() { return this.kind === 'yt' ? (this.ok && this.yt?.getCurrentTime?.()) || 0 : this.media ? el.currentTime || 0 : 0; },
  duration() { return this.kind === 'yt' ? (this.ok && this.yt?.getDuration?.()) || 0 : this.media && isFinite(el.duration) ? el.duration : 0; },
  seek(t) { if (this.kind === 'yt') this.yt?.seekTo?.(t, true); else if (this.media) el.currentTime = t; },
  async play() {
    if (this.kind === 'yt') { if (!this.ok || !this.yt?.playVideo) throw new Error('This video can’t play here. Open it on YouTube instead.'); this.yt.playVideo(); }
    else if (this.media) await el.play();
  },
  pause() { if (this.kind === 'yt') this.yt?.pauseVideo?.(); else if (this.media) el.pause(); },
  rate(r) { if (this.kind === 'yt') this.yt?.setPlaybackRate?.(r); else if (this.media) { el.preservesPitch = true; el.playbackRate = r; } },
};
let api = null;
export function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  api ||= new Promise((res, rej) => {
    window.onYouTubeIframeAPIReady = res;
    const s = Object.assign(document.createElement('script'), { src: 'https://www.youtube.com/iframe_api', async: true });
    const fail = () => { api = null; rej(new Error('offline')); };
    s.onerror = fail;
    document.head.append(s);
    setTimeout(fail, 15000);
  });
  return api;
}
function message(html) { const m = $('#player-msg'); m.hidden = !html; m.innerHTML = html || ''; }
function onError(code) {
  Player.ok = false;
  const link = `<a href="https://www.youtube.com/watch?v=${esc(Player.video)}" target="_blank" rel="noopener">Open it on YouTube</a>`;
  message(code === 100 ? '<strong>This video is private or was removed.</strong><span>Pick another one.</span>'
    : [101, 150, 153].includes(code) ? `<strong>This video can’t play inside other sites.</strong><span>${link}</span>`
    : `<strong>YouTube couldn’t play this video.</strong><span>${link}</span>`);
}
let show = 0;
export let onTitle = { fn: null }; // set by the studio, for links added without a title
export async function showYouTube(id, start = 0) {
  const my = ++show;
  el.pause();
  Player.kind = 'yt';
  Player.ok = true;
  $('#player').hidden = false;
  $('#yt-host').hidden = false;
  $('#player').classList.remove('audio');
  el.hidden = $('#audio-name').hidden = true;
  message('');
  try { await loadApi(); } catch {
    if (my !== show) return false;
    Player.ok = false;
    message('<strong>YouTube didn’t load.</strong><span>Check your connection. Drills and your own files still work.</span>');
    return false;
  }
  if (my !== show) return false;
  if (!Player.readyP) {
    Player.video = id;
    Player.readyP = new Promise(res => {
      Player.yt = new window.YT.Player('yt-player', {
        width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, rel: 0, start: Math.floor(start), origin: location.origin },
        events: {
          onReady: () => { document.querySelector('#yt-host iframe')?.setAttribute('title', 'YouTube player'); res(); },
          onError: e => onError(e.data),
          onStateChange: e => { if (e.data === 1) { Player.ok = true; message(''); } const d = Player.yt.getVideoData?.(); if (d?.title) onTitle.fn?.(d.video_id, d.title, d.author); },
        },
      });
    });
    await Player.readyP;
    if (my !== show) return false;
  }
  await Player.readyP;
  if (my !== show) return false;
  if (Player.video !== id) { Player.video = id; Player.yt.cueVideoById({ videoId: id, startSeconds: start }); }
  return true;
}
function setSrc(key, blob) {
  if (Player.key === key) return;
  if (el.src) URL.revokeObjectURL(el.src);
  el.src = URL.createObjectURL(blob);
  Player.key = key;
}
export function showFile(file) {
  ++show;
  Player.pause();
  Player.kind = 'file';
  const audio = !String(file.type).startsWith('video');
  $('#player').hidden = false;
  $('#yt-host').hidden = true;
  message('');
  setSrc(file.id, file.blob);
  el.hidden = audio;
  $('#player').classList.toggle('audio', audio);
  $('#audio-name').hidden = !audio;
  $('#audio-name').textContent = file.name;
}
const blobs = new Map(), samples = new Map();
const memo = (map, key, make) => { if (!map.has(key)) map.set(key, make().catch(e => { map.delete(key); throw e; })); return map.get(key); };
const drillBlob = d => memo(blobs, d.audio, () => fetch(d.audio).then(r => { if (!r.ok) throw new Error('missing'); return r.blob(); }));
export const drillSamples = d => memo(samples, d.audio, () => drillBlob(d).then(samplesOf));
export const fileSamples = f => memo(samples, f.id, () => samplesOf(f.blob));
export async function showDrillAudio(d) {
  const my = ++show;
  Player.pause();
  Player.kind = 'drill';
  $('#player').hidden = true;
  const blob = await drillBlob(d);
  if (my === show) setSrc('drill:' + d.id, blob);
}
export function hidePlayer() { ++show; Player.pause(); Player.kind = null; $('#player').hidden = true; }

// ---------------------------------------------------------------- playing a stretch of it
let tok = 0;
export const newToken = () => ++tok;
export function stopAll() { tok++; Player.pause(); takeAudio.pause(); }
export function wait(ms, my) {
  return new Promise((res, rej) => {
    const end = performance.now() + ms, iv = setInterval(() => {
      if (my != null && my !== tok) { clearInterval(iv); rej(cancelled()); } else if (performance.now() >= end) { clearInterval(iv); res(); }
    }, 30);
  });
}
export async function playSegment(a, b, rate, my) {
  Player.rate(rate);
  Player.seek(a);
  await Player.play();
  const t0 = performance.now(), limit = ((b - a) / rate + 12) * 1000, running = () => (Player.kind === 'yt' ? Player.yt?.getPlayerState?.() === 1 : !el.paused);
  let seen = false, started = false;
  await new Promise((res, rej) => {
    const iv = setInterval(() => {
      const t = Player.time();
      if (my !== tok) { clearInterval(iv); rej(cancelled()); return; }
      if (!Player.ok) { clearInterval(iv); rej(new Error('This video can’t play here. Open it on YouTube instead.')); return; }
      started ||= running();
      if (!started && performance.now() - t0 > 9000) { clearInterval(iv); Player.pause(); rej(new Error('The video didn’t start. Press play in the player once, then try again.')); return; }
      if (started && t >= a - 0.3 && t < b) seen = true;
      if ((seen && t >= b - 0.03) || performance.now() - t0 > limit) { clearInterval(iv); Player.pause(); res(); }
    }, 25);
  });
}
export function playBlob(blob, my) {
  if (takeAudio.dataset.url) URL.revokeObjectURL(takeAudio.dataset.url);
  takeAudio.src = takeAudio.dataset.url = URL.createObjectURL(blob);
  return new Promise((res, rej) => {
    const iv = setInterval(() => { if (my !== tok) { clearInterval(iv); takeAudio.pause(); rej(cancelled()); } }, 50);
    takeAudio.onended = () => { clearInterval(iv); res(); };
    takeAudio.play().catch(e => { clearInterval(iv); rej(e); });
  });
}
