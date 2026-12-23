#!/usr/bin/env python3
"""Shadow Booth local server.

Serves the booth on http://127.0.0.1:5178 (the microphone only works on localhost or https)
and adds endpoints the page can't reach on its own because of CORS:
  /api/feed      latest uploads from Vinh Giang's public YouTube feed, as JSON
  /api/oembed    the title of a pasted YouTube video
  /api/lines     a video's English captions, split into timed lines to shadow
  /api/ready     which videos already have lines, and how many
  /api/find      moments in Vinh's videos where he says a word or phrase (?q=think, repeatable)
  /api/lessons   Vinh's own videos on articulation, pronunciation and warm-ups, from a channel search
  /api/search    a channel's lessons on one topic (?channel=rachel&q=flap t), cached for a week

Captions come from yt-dlp (tools/yt-dlp, or one on PATH). Only the captions are fetched, never the video.
data/ holds starter data (line timings, short word clips, a video index) so the booth works before any are fetched.
Each video's lines are cached in transcripts/<id>.json. In the background the server also prepares
lines for the channel's latest uploads, one video every 30 seconds so YouTube doesn't throttle you.
Set SHADOW_BOOTH_PREFETCH=0 to turn that off.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse
import urllib.request
import webbrowser
import xml.etree.ElementTree as ET
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
TRANSCRIPTS = os.path.join(ROOT, "transcripts")
PORT = int(os.environ.get("SHADOW_BOOTH_PORT", "5178"))
PREFETCH = os.environ.get("SHADOW_BOOTH_PREFETCH", "1") != "0"
CHANNEL_ID = "UC9K9Wnz6t4cLnCdTzAVrXqQ"
CHANNEL_HANDLE = "@askvinh"
# Model speakers. Vinh is the delivery model (Australian); Rachel's English is the native American accent model.
CHANNELS = {
    "vinh": {"name": "Vinh Giang", "handle": "@askvinh", "id": CHANNEL_ID, "accent": "australian"},
    "rachel": {"name": "Rachel's English", "handle": "@rachelsenglish", "id": "UCvn_XCl_mgQmt3sD753zdJA", "accent": "american"},
}
SEARCH_FILE = os.path.join(TRANSCRIPTS, "_search.json")
LESSONS_FILE = os.path.join(TRANSCRIPTS, "_lessons.json")
DATA = os.path.join(ROOT, "data")
LESSON_QUERIES = ["articulation", "pronunciation", "tongue twister", "vocal warm up"]
LESSON_TOPIC = re.compile(r"articulat|pronounc|enunciat|tongue|warm.?up|accent|diction|mumbl|vowel|consonant|clear|clarity|vocal exercise", re.I)
VIDEO_ID = re.compile(r"^[\w-]{11}$")
NS = {
    "a": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}


def read_data(name, default):
    """Starter data that ships with the booth: line timings without caption text, short word clips, a video index."""
    try:
        with open(os.path.join(DATA, name), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


STARTER_VIDEOS = {v["id"]: v for v in read_data("videos.json", [])}
STARTER_CLIPS = read_data("clips.json", {})


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 ShadowBooth"})
    with urllib.request.urlopen(req, timeout=8) as res:
        return res.read()


def channel_feed(channel_id):
    root = ET.fromstring(fetch(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"))
    videos = []
    for entry in root.findall("a:entry", NS):
        videos.append({
            "videoId": entry.find("yt:videoId", NS).text,
            "title": entry.find("a:title", NS).text,
            "date": entry.find("a:published", NS).text[:10],
        })
    return videos


# ---------------------------------------------------------------- captions → lines

class CaptionError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


_locks = {}
_locks_guard = threading.Lock()
_no_captions = {}  # video id -> time we last found none; auto-captions can appear hours after upload


def lock_for(video_id):
    with _locks_guard:
        return _locks.setdefault(video_id, threading.Lock())


def ytdlp_path():
    local = os.path.join(ROOT, "tools", "yt-dlp")
    if os.access(local, os.X_OK):
        return local
    return shutil.which("yt-dlp")


def run_ytdlp(video_id, flags, langs, out_dir):
    exe = ytdlp_path()
    if not exe:
        raise CaptionError("missing_tool", "yt-dlp is missing. Install it (brew install yt-dlp) and restart the booth.")
    cmd = [exe, "--skip-download", *flags, "--sub-langs", langs, "--sub-format", "json3",
           "--no-warnings", "--no-progress", "-o", os.path.join(out_dir, "%(id)s.%(ext)s"),
           f"https://www.youtube.com/watch?v={video_id}"]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    except subprocess.TimeoutExpired:
        return None, "timed out"
    files = sorted(f for f in os.listdir(out_dir) if f.endswith(".json3"))
    return (os.path.join(out_dir, files[0]) if files else None), (proc.stderr or "")[-600:]


def caption_words(path, auto):
    """(ms, word) pairs. Auto-captions carry a time per word; manual captions are spread evenly across each cue."""
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    words = []
    for ev in data.get("events", []):
        segs = ev.get("segs") or []
        start = ev.get("tStartMs", 0)
        if auto:
            for seg in segs:
                text = seg.get("utf8", "").strip()
                if text:
                    words.append((start + seg.get("tOffsetMs", 0), text))
        else:
            toks = " ".join(seg.get("utf8", "") for seg in segs).split()
            dur = ev.get("dDurationMs") or 350 * len(toks)
            for k, tok in enumerate(toks):
                words.append((start + int(dur * k / max(1, len(toks))), tok))
    return [(t, w) for t, w in words if not (w.startswith("[") and w.endswith("]")) and w not in (">>", "&gt;&gt;")]


def build_lines(words):
    """Split words into lines at sentence ends and real pauses, keeping each line short enough to repeat."""
    raw, cur = [], []
    for i, (t, w) in enumerate(words):
        cur.append((t, w))
        nxt = words[i + 1][0] if i + 1 < len(words) else None
        gap = nxt - t if nxt is not None else 10 ** 6
        dur = t - cur[0][0]
        sentence_end = w[-1] in ".?!"
        soft_break = w[-1] in ",;:"
        if nxt is None or (sentence_end and dur >= 900) or gap >= 1300 or (dur >= 6000 and (soft_break or gap >= 600)) or dur >= 9000:
            last_t, last_w = cur[-1]
            tail = max(380, 70 * len(last_w))
            stop = last_t + tail if nxt is None else min(nxt - 40, last_t + tail)
            raw.append({"start": max(0, cur[0][0] - 120), "end": stop + 140, "text": " ".join(x for _, x in cur)})
            cur = []
    lines, carry = [], None
    for k, ln in enumerate(raw):
        if carry:
            ln = {"start": carry["start"], "end": ln["end"], "text": f'{carry["text"]} {ln["text"]}'}
            carry = None
        short = ln["end"] - ln["start"] < 1300 or len(ln["text"].split()) < 3
        if short and k < len(raw) - 1:
            carry = ln
            continue
        lines.append(ln)
    if carry:
        if lines:
            lines[-1]["end"] = carry["end"]
            lines[-1]["text"] += " " + carry["text"]
        else:
            lines.append(carry)
    return [{"start": round(l["start"] / 1000, 2), "end": round(l["end"] / 1000, 2), "text": l["text"]} for l in lines]


def cache_path(video_id):
    return os.path.join(TRANSCRIPTS, f"{video_id}.json")


def read_cache(video_id):
    try:
        with open(cache_path(video_id), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def oembed(video_id):
    try:
        target = urllib.parse.quote(f"https://www.youtube.com/watch?v={video_id}", safe="")
        data = json.loads(fetch(f"https://www.youtube.com/oembed?format=json&url={target}"))
        return data.get("title"), data.get("author_name")
    except Exception:
        return None, None


def video_lines(video_id, need_words=False):
    cached = read_cache(video_id)
    if cached and (cached.get("words") or not need_words):
        return cached
    with lock_for(video_id):
        cached = read_cache(video_id)
        if cached and (cached.get("words") or not need_words):
            return cached
        if time.time() - _no_captions.get(video_id, 0) < 1800:
            raise CaptionError("no_captions", "This video has no English captions yet.")
        # Manual English captions first, then YouTube's original auto-captions, then its English auto track.
        attempts = [(["--write-subs"], "en,en-US,en-GB,en-AU", False),
                    (["--write-auto-subs"], "en-orig", True),
                    (["--write-auto-subs"], "en", True)]
        for flags, langs, auto in attempts:
            with tempfile.TemporaryDirectory() as tmp:
                path, err = run_ytdlp(video_id, flags, langs, tmp)
                if path:
                    words = caption_words(path, auto)
                    if words:
                        title, author = oembed(video_id)
                        data = {"v": 2, "videoId": video_id, "title": title, "author": author,
                                "source": "auto" if auto else "manual", "lines": build_lines(words),
                                "words": [[t, w] for t, w in words], "fetchedAt": int(time.time())}
                        os.makedirs(TRANSCRIPTS, exist_ok=True)
                        with open(cache_path(video_id), "w", encoding="utf-8") as f:
                            json.dump(data, f, ensure_ascii=False)
                        return data
            if "429" in err or "Too Many Requests" in err:
                raise CaptionError("rate_limited", "YouTube is limiting caption requests right now.")
            if "Video unavailable" in err or "Private video" in err:
                raise CaptionError("unavailable", "This video is private or unavailable.")
        _no_captions[video_id] = time.time()
        raise CaptionError("no_captions", "This video has no English captions yet.")


_fetching = set()
_cooldown = {}  # video id -> time a background caption fetch last failed


def fetch_words_later(video_id):
    """Fetch the captions in the background while the page shows the starter timings."""
    with _locks_guard:
        if video_id in _fetching:
            return
        _fetching.add(video_id)

    def run():
        try:
            video_lines(video_id)
        except CaptionError as exc:
            _cooldown[video_id] = time.time()
            log(f"No words for {video_id}: {exc}")
        finally:
            with _locks_guard:
                _fetching.discard(video_id)
    threading.Thread(target=run, daemon=True).start()


def seed_lines(video_id):
    spans = read_data(f"lines/{video_id}.json", None)
    if not spans:
        return None
    can_fetch = bool(ytdlp_path()) and time.time() - _cooldown.get(video_id, 0) >= 1800
    return {"videoId": video_id, "title": STARTER_VIDEOS.get(video_id, {}).get("title"), "source": "auto",
            "timingsOnly": True, "pending": can_fetch,
            "lines": [{"start": a, "end": b, "text": ""} for a, b in spans]}


def ready_index():
    counts = {k: v["lines"] for k, v in STARTER_VIDEOS.items() if v["lines"]}
    titles = {}
    for doc in load_docs(all_docs=True):
        counts[doc["videoId"]] = doc["lines"]
        titles[doc["videoId"]] = {"title": doc.get("title"), "author": doc.get("author")}
    return {"videos": counts, "titles": titles}


# ---------------------------------------------------------------- word finder

_index = {"sig": None, "docs": []}
_index_lock = threading.Lock()


def norm(word):
    return re.sub(r"^[^\w']+|[^\w']+$", "", word.lower().replace("’", "'"))


def load_docs(all_docs=False):
    with _index_lock:
        names = sorted(f for f in os.listdir(TRANSCRIPTS) if f.endswith(".json") and not f.startswith("_")) if os.path.isdir(TRANSCRIPTS) else []
        sig = tuple((n, os.path.getmtime(os.path.join(TRANSCRIPTS, n))) for n in names)
        if sig != _index["sig"]:
            docs = []
            for n in names:
                data = read_cache(n[:-5])
                if not data:
                    continue
                words = data.get("words") or []
                docs.append({"videoId": data["videoId"], "title": data.get("title"), "author": data.get("author"),
                             "lines": len(data.get("lines", [])), "words": words, "norm": [norm(w) for _, w in words]})
            _index.update(sig=sig, docs=docs)
        return _index["docs"] if all_docs else [d for d in _index["docs"] if d["words"]]


def speaker_of(doc):
    author = (doc.get("author") or "").lower()
    for key, ch in CHANNELS.items():
        if author == ch["name"].lower():
            return key, ch["accent"]
    return None, None


def find_phrase(query, limit=10, speaker="any"):
    """Each hit is the phrase with two words of context either side, so it is long enough to shadow.
    speaker: "any", a channel key ("vinh", "rachel") or an accent ("american")."""
    q = [n for n in (norm(w) for w in query.split()) if n]
    if not q:
        return []
    per_video = []
    for doc in load_docs():
        key, accent = speaker_of(doc)
        if speaker != "any" and speaker not in (key, accent):
            continue
        words, normed, hits = doc["words"], doc["norm"], []
        for i in range(len(normed) - len(q) + 1):
            if normed[i:i + len(q)] != q or (hits and words[max(0, i - 2)][0] / 1000 < hits[-1]["end"]):
                continue
            a, b = max(0, i - 2), min(len(words) - 1, i + len(q) + 1)
            start = max(0, words[a][0] - 120)
            end = (words[b + 1][0] - 40 if b + 1 < len(words) else words[b][0] + 500) + 140
            end = min(end, words[b][0] + 900)
            text = " ".join(f"*{w}*" if i <= k < i + len(q) else w for k, (_, w) in enumerate(words[a:b + 1], start=a))
            hits.append({"videoId": doc["videoId"], "title": doc.get("title"), "author": doc.get("author"),
                         "start": round(start / 1000, 2), "end": round(end / 1000, 2), "text": text})
        if hits:
            per_video.append(hits)
    out, k = [], 0
    while len(out) < limit and any(k < len(h) for h in per_video):
        for hits in per_video:
            if k < len(hits) and len(out) < limit:
                out.append(hits[k])
        k += 1
    return out


# ---------------------------------------------------------------- Vinh's lessons on sounds

_lessons = {"running": False}


def search_channel(query, limit=8, handle=CHANNEL_HANDLE):
    exe = ytdlp_path()
    if not exe:
        return []
    url = f"https://www.youtube.com/{handle}/search?query={urllib.parse.quote(query)}"
    try:
        proc = subprocess.run([exe, "--flat-playlist", "--playlist-end", str(limit), "--no-warnings",
                               "--print", "%(id)s\t%(title)s\t%(duration)s", url],
                              capture_output=True, text=True, timeout=300)
    except subprocess.TimeoutExpired:
        return []
    out = []
    for row in proc.stdout.splitlines():
        parts = row.split("\t")
        if len(parts) == 3 and VIDEO_ID.match(parts[0]):
            dur = parts[2]
            out.append({"videoId": parts[0], "title": parts[1], "duration": int(float(dur)) if re.match(r"^[\d.]+$", dur) else None})
    return out


def read_lessons():
    try:
        with open(LESSONS_FILE, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def refresh_lessons():
    if _lessons["running"]:
        return read_lessons()
    _lessons["running"] = True
    try:
        found, seen = [], set()
        for query in LESSON_QUERIES:
            for v in search_channel(query):
                if v["videoId"] in seen or not LESSON_TOPIC.search(v["title"]):
                    continue
                seen.add(v["videoId"])
                found.append({**v, "topic": query})
        data = read_lessons()
        if found or not data:
            data = {"fetchedAt": int(time.time()), "videos": found}
            os.makedirs(TRANSCRIPTS, exist_ok=True)
            with open(LESSONS_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
            log(f"Found {len(found)} of Vinh's lessons on articulation and pronunciation.")
        return data
    finally:
        _lessons["running"] = False


def lessons_fresh():
    data = read_lessons()
    return data if data and time.time() - data.get("fetchedAt", 0) < 7 * 86400 else None


_search_lock = threading.Lock()


def read_searches():
    try:
        with open(SEARCH_FILE, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def topic_search(channel_key, query, limit=4):
    """A channel's lessons on one topic, cached for a week. The first search takes about a minute."""
    ch = CHANNELS[channel_key]
    key = f"{channel_key}|{query.lower().strip()}"
    cached = read_searches().get(key)
    if cached and time.time() - cached["fetchedAt"] < 7 * 86400:
        return cached["videos"]
    with lock_for("search:" + key):
        cached = read_searches().get(key)
        if cached and time.time() - cached["fetchedAt"] < 7 * 86400:
            return cached["videos"]
        videos = search_channel(query, limit=limit, handle=ch["handle"])
        if not videos and cached:
            return cached["videos"]
        with _search_lock:
            data = read_searches()
            data[key] = {"fetchedAt": int(time.time()), "videos": videos}
            os.makedirs(TRANSCRIPTS, exist_ok=True)
            with open(SEARCH_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
        return videos


def path_searches():
    """The `search` topics of the accent path units, read from data/content.js so there is one list."""
    try:
        with open(os.path.join(ROOT, "data", "content.js"), encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return []
    start = text.find("export const UNITS")
    seen, out = set(), []
    for q in re.findall(r"search: '([^']+)'", text[start:] if start >= 0 else ""):
        if q not in seen:
            seen.add(q)
            out.append(q)
    return out


def prep_video(v):
    """Make sure one video has lines and word timings. Returns True when it had to ask YouTube."""
    cached = read_cache(v["videoId"])
    if cached and cached.get("words"):
        return False
    for _ in range(2):
        try:
            data = video_lines(v["videoId"], need_words=True)
            log(f"Ready: {v.get('title') or data.get('title')} ({len(data['lines'])} lines)")
            return True
        except CaptionError as exc:
            if exc.code == "rate_limited":
                log("YouTube is throttling caption requests. Waiting 10 minutes.")
                time.sleep(600)
                continue
            log(f"Skipped: {v.get('title') or v['videoId']} ({exc})")
            return True
    return True


def prefetch_channel():
    exe = ytdlp_path()
    if exe and exe.startswith(ROOT):
        # The standalone build can update itself; YouTube changes often break older versions.
        try:
            subprocess.run([exe, "-U"], capture_output=True, timeout=120)
        except Exception:
            pass
    log("Preparing lessons in the background, American accent topics first. This takes a while; practise meanwhile.")
    for query in path_searches():
        found = topic_search("rachel", query)
        if found and prep_video(found[0]):
            time.sleep(30)
    lessons = lessons_fresh() or refresh_lessons() or {"videos": []}
    queue = list(lessons["videos"])
    for ch in CHANNELS.values():
        try:
            queue += channel_feed(ch["id"])
        except Exception as exc:
            log(f"Couldn't read the {ch['name']} feed: {exc}")
    for v in queue:
        if prep_video(v):
            time.sleep(30)
    log("Background line prep finished.")


# ---------------------------------------------------------------- http

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)
        if any(part.startswith(".") for part in urllib.parse.unquote(url.path).split("/")):
            self.send_error(404)  # .git and other hidden files
            return
        if url.path == "/api/feed":
            try:
                ch = query.get("channel", ["vinh"])[0]
                self.send_json(200, {"videos": channel_feed(CHANNELS[ch]["id"] if ch in CHANNELS else CHANNEL_ID)})
            except Exception as exc:
                self.send_json(502, {"error": str(exc)})
            return
        if url.path == "/api/oembed":
            video_id = query.get("id", [""])[0]
            try:
                target = urllib.parse.quote(f"https://www.youtube.com/watch?v={video_id}", safe="")
                data = json.loads(fetch(f"https://www.youtube.com/oembed?format=json&url={target}"))
                self.send_json(200, {"title": data.get("title"), "author": data.get("author_name")})
            except Exception as exc:
                self.send_json(502, {"error": str(exc)})
            return
        if url.path == "/api/lines":
            video_id = query.get("id", [""])[0]
            if not VIDEO_ID.match(video_id):
                self.send_json(400, {"error": "bad_id", "message": "That isn't a YouTube video id."})
                return
            seeded = None if read_cache(video_id) else seed_lines(video_id)
            if seeded:
                if seeded["pending"]:
                    fetch_words_later(video_id)
                self.send_json(200, seeded)
                return
            try:
                self.send_json(200, video_lines(video_id))
            except CaptionError as exc:
                status = {"rate_limited": 503, "missing_tool": 500}.get(exc.code, 404)
                self.send_json(status, {"error": exc.code, "message": str(exc)})
            return
        if url.path == "/api/ready":
            self.send_json(200, ready_index())
            return
        if url.path == "/api/find":
            queries = [q for q in query.get("q", []) if q.strip()][:40]
            limit = int(query.get("limit", ["10"])[0])
            speaker = query.get("speaker", ["any"])[0]
            self.send_json(200, {"results": {q: find_phrase(q, limit=limit, speaker=speaker)
                                             or STARTER_CLIPS.get(speaker, {}).get(q, [])[:limit] for q in queries}})
            return
        if url.path == "/api/search":
            channel = query.get("channel", ["rachel"])[0]
            topic = query.get("q", [""])[0].strip()
            if channel not in CHANNELS or not topic:
                self.send_json(400, {"error": "bad_request"})
                return
            self.send_json(200, {"channel": CHANNELS[channel]["name"], "videos": topic_search(channel, topic)})
            return
        if url.path == "/api/lessons":
            data = lessons_fresh()
            if not data and not _lessons["running"]:
                threading.Thread(target=refresh_lessons, daemon=True).start()
            data = data or read_lessons() or {"videos": []}
            self.send_json(200, {**data, "pending": _lessons["running"]})
            return
        super().do_GET()

    def end_headers(self):
        if not self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


def main():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}/"
    log(f"Shadow Booth is running at {url}")
    log("Keep this window open while you practise. Press Ctrl+C to stop.")
    if "--no-open" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    if PREFETCH:
        threading.Thread(target=prefetch_channel, daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
