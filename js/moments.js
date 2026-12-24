// Real people showing one thing: a few seconds of a video, on repeat, with what to watch and what to try.
// It plays in YouTube's own player. Next to it you can turn on your camera as a mirror. Nothing from the mirror is stored.
import { MOMENTS_REAL, TALL, FOR } from '../data/moments.js';
import { SKILLS } from '../data/skills.js';
import { $, $$, esc, icon, toast } from './util.js';
import { getVideo, nameOf } from './catalog.js';
import { loadApi } from './player.js';
import { poster, mini } from './pictures.js';

const byId = new Map(MOMENTS_REAL.map(m => [m.id, m]));
export const momentById = id => byId.get(id);
export const momentsOfKind = k => MOMENTS_REAL.filter(m => m.kind === k);
// The clearest ones first: those that were chosen for this skill before any other.
export const momentsOfSkill = id => MOMENTS_REAL.filter(m => m.skills.includes(id)).sort((a, b) => (b.skills[0] === id) - (a.skills[0] === id));
export const speakerOf = m => nameOf(getVideo(m.video)) || 'YouTube';
// For a lesson, a talk or a demo ("l-" and the lesson's id, or "sk-…").
export function momentsFor(id, most = 4) {
  const key = id.replace(/^l-/, ''), s = SKILLS.find(x => x.demo === id || x.lessons.includes(key));
  return FOR[key] ? FOR[key].map(momentById) : s ? momentsOfSkill(s.id).slice(0, most) : [];
}
const secs = m => { const n = Math.round(m.to - m.from); return n < 60 ? `${Math.max(1, n)} sec` : `${Math.floor(n / 60)} min ${n % 60 ? `${n % 60} sec` : ''}`; };
export const watchUrl = m => `https://www.youtube.com/watch?v=${encodeURIComponent(m.video)}&t=${Math.floor(m.from)}s`;

const open = new Set();
export const stopMoments = () => { for (const m of [...open]) m.leave(); };
export const pauseMoments = () => { for (const m of open) m.pause(); };

export function mountMoments(el, list, { start = 0, onPick = () => {}, onPlay = () => {}, heading = 'h2', link = true } = {}) {
  let now = list[start] || list[0], yt = null, ready = false, my = 0, tick = 0, rate = 1, repeat = true, cam = null, dead = false, held = 0;
  const same = new Set(list.map(m => m.video)).size === 1;
  el.classList.add('real');
  el.innerHTML = `<div class="real-top"><div class="real-main"><div class="real-screens"><div class="real-stage"></div></div>
      <div class="real-bar"><button type="button" class="btn" data-do="again">${icon('replay')}Again</button><div class="seg" role="group" aria-label="Speed">${[0.5, 0.75, 1].map(v => `<button type="button" data-rate="${v}" aria-pressed="${v === rate}">${v}×</button>`).join('')}</div><button type="button" class="btn" data-do="repeat" aria-pressed="true">${icon('loop')}Repeat</button><button type="button" class="btn" data-do="mirror" aria-pressed="false">${icon('camera')}Mirror</button></div></div>
    <div class="real-notes" aria-live="polite"></div></div>
    ${list.length > 1 ? `<ol class="rows cols real-list">${list.map((m, i) => `<li><button type="button" class="row" data-pick="${i}">${same || m.kind === 'hands' ? `<span class="real-play">${icon('play')}</span>` : mini(m.video)}<span><span class="t">${esc(m.name)}</span><span class="s">${esc(speakerOf(m))}, ${secs(m)}</span></span></button></li>`).join('')}</ol>` : ''}`;
  const stage = $('.real-stage', el), screens = $('.real-screens', el);
  function draw() {
    const tall = TALL.has(now.video);
    el.classList.toggle('tall', tall);
    $('.real-notes', el).innerHTML = `<p class="small muted">${esc(speakerOf(now))}</p><${heading}>${esc(now.name)}</${heading}><dl><div><dt>${icon('eye')}Watch</dt><dd>${esc(now.watch)}</dd></div><div class="you"><dt>${icon('mic')}Now you</dt><dd>${esc(now.tryit)}</dd></div></dl>${link ? `<p class="small"><a href="#/practice/yt/${encodeURIComponent(now.video)}?t=${Math.floor(now.from)}">Shadow this speaker</a></p>` : ''}`;
    $$('[data-pick]', el).forEach(b => b.setAttribute('aria-current', String(list[+b.dataset.pick] === now)));
  }
  let slow = 0, late = 0;
  const calm = () => { clearTimeout(slow); clearTimeout(late); $('.real-slow', el)?.remove(); };
  const cover = () => { calm(); yt?.destroy?.(); yt = null; ready = false; clearInterval(tick); stage.innerHTML = `${poster(now.video, TALL.has(now.video))}<button type="button" class="stage-play" data-do="play" aria-label="Play: ${esc(now.name)}">${icon('play')}</button>`; };
  const fail = text => { calm(); yt?.destroy?.(); yt = null; ready = false; clearInterval(tick); stage.innerHTML = `<div class="player-msg"><strong>${text}</strong><a href="${watchUrl(now)}" target="_blank" rel="noopener">Watch it on YouTube</a></div>`; };
  // Playing for sure: take the picture away. YouTube's own signal can come late, so the clock counts too.
  const show = () => { calm(); stage.classList.add('on'); };
  function watch() {
    clearInterval(tick);
    let was = null;
    tick = setInterval(() => {
      const t = yt?.getCurrentTime?.();
      if (ready && t != null) { if (yt.getPlayerState() === 1 || (was != null && t > was && t - was < 1)) show(); was = t; }
      if (!ready || t == null || Date.now() < held) return;
      if (t >= now.to || (t > now.to - 0.08 && yt.getPlayerState() === 0) || (yt.getPlayerState() === 0 && t > now.from)) { held = Date.now() + 700; if (repeat) { yt.seekTo(now.from, true); yt.playVideo(); } else { yt.pauseVideo(); yt.seekTo(now.from, true); } }
    }, 60);
  }
  async function play() {
    const mine = ++my;
    for (const o of open) if (o !== self) o.pause();
    onPlay();
    if (ready) { held = Date.now() + 900; if (yt.getVideoData?.().video_id === now.video) { yt.seekTo(now.from, true); yt.playVideo(); } else yt.loadVideoById({ videoId: now.video, startSeconds: now.from }); yt.setPlaybackRate(rate); return; }
    if (yt) return;
    stage.innerHTML = `${poster(now.video, TALL.has(now.video))}<span class="real-wait" role="status">Loading</span><div class="real-yt"><div></div></div>`;
    try { await loadApi(); } catch { if (mine === my && !dead) fail('YouTube didn’t load. Check your connection.'); return; }
    if (mine !== my || dead) return;
    yt = new window.YT.Player($('.real-yt > div', stage), {
      width: '100%', height: '100%', videoId: now.video, playerVars: { playsinline: 1, rel: 0, autoplay: 1, iv_load_policy: 3, start: Math.floor(now.from), origin: location.origin },
      events: {
        onReady: () => { if (dead) return; ready = true; slow = setTimeout(() => stage.classList.add('on'), 1500); // blocked from starting by itself: show YouTube's own play button
          late = setTimeout(() => $('.real-bar', el).insertAdjacentHTML('beforebegin', `<p class="real-slow">Not playing? <a href="${watchUrl(now)}" target="_blank" rel="noopener">Watch it on YouTube</a>.</p>`), 12000); stage.querySelector('iframe')?.setAttribute('title', 'YouTube player'); held = Date.now() + 900; yt.seekTo(now.from, true); yt.setPlaybackRate(rate); yt.playVideo(); watch(); },
        onStateChange: e => { if (e.data === 1) { show(); yt.setPlaybackRate(rate); } },
        onError: e => fail([101, 150, 153].includes(e.data) ? 'This video can’t play inside other sites.' : 'YouTube couldn’t play this video.'),
      },
    });
  }
  async function mirror(on) {
    const b = $('[data-do="mirror"]', el);
    if (!on) { cam?.getTracks().forEach(t => t.stop()); cam = null; $('.mirror', screens)?.remove(); screens.classList.remove('two-up'); b.setAttribute('aria-pressed', 'false'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      if (dead) { s.getTracks().forEach(t => t.stop()); return; }
      cam = s; screens.classList.add('two-up');
      screens.insertAdjacentHTML('beforeend', '<video class="mirror" muted playsinline autoplay aria-label="You, in the mirror. Nothing is recorded."></video>');
      $('.mirror', screens).srcObject = s; b.setAttribute('aria-pressed', 'true');
    } catch { toast('The mirror needs your camera. Allow it for this site, then try again.'); }
  }
  function pick(i, go) {
    if (!list[i]) return;
    const shape = TALL.has(now.video) === TALL.has(list[i].video);
    now = list[i]; draw(); onPick(now);
    if (!ready || !shape) cover();
    if (go) play();
    if (go && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' });
  }
  const click = e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.dataset.do;
    if (b.dataset.pick) pick(+b.dataset.pick, true);
    if (k === 'play' || k === 'again') play();
    if (k === 'repeat') { repeat = !repeat; b.setAttribute('aria-pressed', String(repeat)); }
    if (k === 'mirror') mirror(!cam);
    if (b.dataset.rate) { rate = +b.dataset.rate; if (ready) yt.setPlaybackRate(rate); $$('[data-rate]', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); }
  };
  el.addEventListener('click', click);
  const self = { pause() { if (ready) yt.pauseVideo(); }, play, pick, leave() { dead = true; my++; calm(); open.delete(self); el.removeEventListener('click', click); clearInterval(tick); mirror(false); try { yt?.destroy?.(); } catch { /* already gone */ } } };
  open.add(self); draw(); cover();
  return self;
}
