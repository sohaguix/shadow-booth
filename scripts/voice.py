"""Speaks every demo and voice line, checks each word, and measures the result.

Runs on a Mac with Apple silicon. Needs ffmpeg, node, and a folder outside this repo with a Python environment that has
mlx-audio, mlx-whisper and pyworld, plus these models in <folder>/m: Base (Qwen3-TTS 1.7B, Apache 2.0) and whisper (small.en).
  <folder>/env/bin/python scripts/voice.py <folder> [all | <person> | <id> …]   speaks what is missing or named; "build" first puts kept takes together again
  node scripts/measure.mjs                                                  measures what people hear

Each person in data/cast.js has one voice. It was designed from the words in their `voice` field with Qwen3-TTS VoiceDesign, so
no recording of a real person was used. A short sample of it, <folder>/ref/<id>.wav, keeps the voice the same everywhere.
"""
import difflib, json, os, pickle, re, subprocess, sys, time
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAMPLE = "When I was young, I thought confidence meant being loud. It doesn't."
RATE, BATCH = 24000, 16
CALM = 4.4  # syllables a second inside a phrase: clear, and slow enough to copy
# Talks where the stressed word is the lesson get more tries, and the one with the clearest stress wins.
STRESS = {"sk-emphasis": 6, "sk-stress": 4, "l-us-focus": 4, "sk-monotone": 3, "l-vt-tone": 3}
FLAT = {("sk-monotone", 0)}  # rows that must stay on one note
NUM = dict(zip("0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 30 40 50 60 70 80 90 100".split(), "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred".split()))


def norm(w):
    w = re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))
    return (say(int(w)) if w.isdigit() and len(w) < 7 else w).replace("'", "")


def say(n):  # 25 -> twentyfive, 55000 -> fiftyfivethousand
    if n >= 1000: return say(n // 1000) + "thousand" + (say(n % 1000) if n % 1000 else "")
    if n >= 100: return (say(n // 100) if n >= 200 else "one") + "hundred" + (say(n % 100) if n % 100 else "")
    return NUM[str(n)] if str(n) in NUM else NUM[str(n // 10 * 10)] + NUM[str(n % 10)]


def words(text):
    return [w for w in text.replace("*", "").split() if re.search(r"[a-z0-9]", w, re.I)]


def spoken(text):  # what the voice reads: no stars, and always an ending
    t = re.sub(r"\s+", " ", text.replace("*", "")).strip()
    return t if re.search(r"[.!?…]$", re.sub(r"[”’\"')]+$", "", t)) else t.rstrip(",;:–— ") + ("," if t[-1:] in ",;:" else ".")


def trim(x):  # cut silence, keep a breath of room
    e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same")); on = np.flatnonzero(e > max(0.006, e.max() * 0.035))
    if not len(on): return x[:0]
    a, b = max(0, on[0] - 700), min(len(x), on[-1] + 1900); y = x[a:b].copy()
    y[:120] *= np.linspace(0, 1, 120); y[-1100:] *= np.linspace(1, 0, 1100)
    return y


def syllables(text):
    n = 0
    for w in words(text):
        w = norm(w); n += max(1, len(re.findall(r"[aeiouy]+", w)) - (w.endswith("e") and not w.endswith(("le", "ee")) and len(w) > 3) - (w.endswith("ed") and w[-3:-2] not in "td"))
    return n


def calm(x, text):  # a phrase that rushes is stretched towards CALM syllables a second; the pitch stays the same
    rate = syllables(text) / max(0.2, len(x) / RATE - 0.1); by = min(1, max(0.8, (CALM / rate) ** 0.85))
    if by > 0.97: return x, 1
    out = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", f"atempo={by:.3f}", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    y = np.frombuffer(out, np.float32); return y, len(y) / len(x)


def flatten(x):
    import pyworld
    f, t = pyworld.harvest(x.astype(np.float64), RATE); sp = pyworld.cheaptrick(x.astype(np.float64), f, t, RATE); ap = pyworld.d4c(x.astype(np.float64), f, t, RATE)
    return pyworld.synthesize(np.where(f > 0, np.median(f[f > 0]), 0), sp, ap, RATE).astype(np.float32)


class Booth:
    def __init__(self, work):
        import mlx_whisper
        from mlx_audio.tts.utils import load_model
        import mlx.core as mx
        mx.set_cache_limit(1 << 30)
        self.work, self.w, self.m = work, mlx_whisper, load_model(os.path.join(work, "m/Base"))

    def speak(self, who, texts, seed):
        import mlx.core as mx
        mx.random.seed(seed)
        got = {}
        for r in self.m.batch_generate([spoken(t) for t in texts], ref_audio=os.path.join(self.work, "ref", who + ".wav"), ref_text=SAMPLE, lang_code="english", temperature=0.75, max_tokens=int(26 + 7.5 * max(len(words(t)) for t in texts))):
            got.setdefault(r.sequence_idx, []).append(np.array(r.audio, dtype=np.float32).reshape(-1))
        return [trim(np.concatenate(got[i])) if i in got else np.zeros(0, np.float32) for i in range(len(texts))]

    def hear(self, takes):  # word times for several takes at once: they are joined, with a second of silence between
        gap, at, parts, n = np.zeros(RATE, np.float32), [], [], 0
        for x in takes: at.append(n / RATE); parts += [x, gap]; n += len(x) + RATE
        y = np.concatenate(parts); y = np.interp(np.arange(0, len(y), RATE / 16000), np.arange(len(y)), y).astype(np.float32)
        y *= 0.7 / max(0.05, np.abs(y).max())
        r = self.w.transcribe(y, path_or_hf_repo=os.path.join(self.work, "m/whisper"), word_timestamps=True, condition_on_previous_text=False, language="en")
        out = [[] for _ in takes]
        for s in r["segments"]:
            for w in s["words"]:
                mid = (w["start"] + w["end"]) / 2; i = max(k for k, a in enumerate(at) if mid >= a - 0.15 or k == 0)
                for part in re.split(r"[-–—\s]+", w["word"].strip()):
                    if norm(part): out[i].append((norm(part), w["start"] - at[i], w["end"] - at[i]))
        return out


def fit(text, heard, dur):  # word times for the script's own words, and the share that was heard
    want = [norm(w) for w in words(text)]; got = [h[0] for h in heard]; times = [None] * len(want); hit = 0
    for a, b, n in difflib.SequenceMatcher(None, want, got, autojunk=False).get_matching_blocks():
        for k in range(n): times[a + k] = heard[b + k][1:]; hit += len(want[a + k])
    near = difflib.SequenceMatcher(None, "".join(want), "".join(got), autojunk=False).ratio() if want else 1
    i = 0
    while i < len(want):  # words written another way get a share of the space between their neighbours
        if times[i]: i += 1; continue
        j = i
        while j < len(want) and not times[j]: j += 1
        a, b = times[i - 1][1] if i else 0.03, times[j][0] if j < len(want) else dur - 0.08
        size = [len(w) + 1 for w in want[i:j]]; t, step = a, max(0.05 * (j - i), b - a) / sum(size)
        for k in range(i, j): times[k] = (t, t + size[k - i] * step); t += size[k - i] * step
        i = j
    return near, [(round(max(0, min(a, dur)), 2), round(max(0, min(max(b, a + 0.05), dur)), 2)) for a, b in times]


def stress(text, x, times):  # how far the marked words stand out in loudness and length
    on, hot = False, []
    for w in [w for w in text.split() if re.search(r"[a-z0-9]", w, re.I)]:
        n = w.count("*"); hot.append(on or n > 0); on = (not on) if n == 1 else on
    size = lambda i: np.sqrt(np.mean(x[int(times[i][0] * RATE):int(times[i][1] * RATE) + 1] ** 2)) * (0.6 + (times[i][1] - times[i][0]) / (0.05 * (2 + len(norm(words(text)[i])))) * 0.4)
    a = [size(i) for i, h in enumerate(hot) if h]; b = [size(i) for i, h in enumerate(hot) if not h]
    return float(np.mean(a) / (np.mean(b) + 1e-4)) if a and b else 1.0


def record(booth, who, jobs, log):
    """Speaks every row of every job for one person, in batches of rows of about the same length. Returns the best take of each row."""
    rows = {(j["id"], i): r["text"] for j in jobs for i, r in enumerate(j["rows"]) if words(r["text"])}; best = {k: (-1, None, None) for k in rows}
    for turn in range(6):
        want = lambda k: STRESS.get(k[0], 1)
        todo = [k for k in rows if turn < want(k) or (turn < 4 and best[k][0] < 0.93)]
        todo.sort(key=lambda k: len(rows[k])); start = time.time(); n = 0
        for at in range(0, len(todo), BATCH):
            part = todo[at:at + BATCH]; takes = booth.speak(who, [rows[k] for k in part], 7 + turn * 31 + at); heard = booth.hear(takes)
            for k, x, h in zip(part, takes, heard):
                dur = len(x) / RATE; n += dur
                if dur < 0.12 or dur > 1.6 + len(words(rows[k])) * 0.95: continue
                near, t = fit(rows[k], h, dur); score = near + (min(3, stress(rows[k], x, t)) * 0.02 if want(k) > 1 and near > 0.9 else 0)
                if score > best[k][0]: best[k] = (score, x, t)
        if todo: log(f"  {who}, try {turn + 1}: {len(todo)} rows, {n:.0f} s of speech in {time.time() - start:.0f} s")
    return best


def build(job, best):
    id, rows = job["id"], job["rows"]; say = [i for i, r in enumerate(rows) if words(r["text"])]; mine = {i: best[(id, i)] for i in say}
    if any(mine[i][1] is None for i in say): return None, [(i, rows[i]["text"], 0) for i in say if mine[i][1] is None]
    level = float(np.median([np.sqrt(np.mean(mine[i][1] ** 2)) for i in say])); out, at, w, t = [np.zeros(int(0.25 * RATE), np.float32)], [], [], 0.25
    for i, r in enumerate(rows):
        x, ts = mine[i][1:] if i in mine else (np.zeros(0, np.float32), [])
        if len(x):
            if (id, i) in FLAT: x = flatten(x)
            x, by = calm(x, r["text"]); ts = [(a * by, b * by) for a, b in ts]
            own = np.sqrt(np.mean(x ** 2)) + 1e-6; x = x * (0.085 / level) * (level / own) ** 0.5 * (job.get("gain") or {}).get(str(i), 1)  # evens rows out by half, so soft ones stay softer
        at.append([round(t, 2), round(t + len(x) / RATE, 2)]); w.append([[round(t + a, 2), round(t + b, 2)] for a, b in ts])
        g = np.zeros(int(r["gap"] * RATE), np.float32); out += [x, g]; t += (len(x) + len(g)) / RATE
    y = np.concatenate(out); y = np.tanh(y * 1.05) if np.abs(y).max() > 0.9 else y
    path = os.path.join(ROOT, job["file"]); os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "56k", path], input=y.astype(np.float32).tobytes(), check=True)
    return {"dur": round(len(y) / RATE, 2), "at": at, "w": w}, [(i, rows[i]["text"], round(mine[i][0], 2)) for i in say if mine[i][0] < 0.88]


def main(work, picks):
    rebuild = picks[0] == "build"; picks = picks[1:] or ["all"] if rebuild else picks  # puts the kept takes together again, without speaking
    code = "import('%s/scripts/jobs.mjs').then(m => console.log(JSON.stringify(m.jobs())))" % ROOT
    jobs = json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)
    done = os.path.join(work, "done.json"); state = json.load(open(done)) if os.path.exists(done) else {}
    todo = [j for j in jobs if j["id"] in picks or (picks[0] in ("all", j["who"]) and (rebuild or state.get(j["id"], {}).get("key") != j["key"]))]
    log = lambda *a: print(*a, flush=True); log(len(todo), "recordings to make"); booth = None if rebuild else Booth(work)
    for who in dict.fromkeys(j["who"] for j in todo):
        mine = [j for j in todo if j["who"] == who]; kept = os.path.join(work, "raw", who + ".pkl"); old = pickle.load(open(kept, "rb")) if os.path.exists(kept) else {}
        if rebuild: best = old; mine = [j for j in mine if all((j["id"], i) in best for i, r in enumerate(j["rows"]) if words(r["text"]))]
        else:
            best = record(booth, who, mine, log); os.makedirs(os.path.dirname(kept), exist_ok=True); pickle.dump({**old, **best}, open(kept, "wb"))
        for j in mine:
            out, odd = build(j, best)
            if out: state[j["id"]] = {"key": j["key"], "kind": j["kind"], **out}
            if odd: log("  check", j["id"], odd)
        json.dump(state, open(done, "w")); log(f"{who}: {len(mine)} done")


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]), sys.argv[2:] or ["all"])
