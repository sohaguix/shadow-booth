#!/usr/bin/env python3
"""Rebuild data/ from the captions on this computer (transcripts/).

Writes line timings and short word clips only. Caption text never goes into data/.
  data/videos.json        one row per video: title, speaker, length, line count, topics
  data/lines/<id>.json    [[start, end], ...] in seconds
  data/clips.json         {speaker: {word: [clip, ...]}}, at most three short clips per word
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import serve  # noqa: E402

SPEAKERS = {"rachel's english": "american", "vinh giang": "vinh"}


def dump(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, separators=(",", ":"))


def main():
    content = open(os.path.join(ROOT, "data", "content.js"), encoding="utf-8").read()
    videos = {}

    def add(vid, **kw):
        row = videos.setdefault(vid, {"id": vid, "title": "", "speaker": None, "duration": None, "date": "", "lines": 0, "topics": []})
        for k, v in kw.items():
            if v and not row[k]:
                row[k] = v
        return row

    for path in sorted(glob.glob(os.path.join(serve.TRANSCRIPTS, "*.json"))):
        if os.path.basename(path).startswith("_"):
            continue
        doc = json.load(open(path, encoding="utf-8"))
        add(doc["videoId"], title=doc.get("title"), speaker=SPEAKERS.get((doc.get("author") or "").lower()), lines=len(doc["lines"]))
        dump(os.path.join(ROOT, "data", "lines", doc["videoId"] + ".json"), [[ln["start"], ln["end"]] for ln in doc["lines"]])
    for vid, title, date in re.findall(r"videoId: '([\w-]{11})', title: (?:'|\")(.+?)(?:'|\"), date: '([\d-]+)'", content):
        add(vid, title=title.replace("\\'", "'"), speaker="vinh", date=date)
    for v in (serve.read_lessons() or {}).get("videos", []):
        add(v["videoId"], title=v["title"], speaker="vinh", duration=v.get("duration"))
    for key, hit in serve.read_searches().items():
        channel, topic = key.split("|", 1)
        for v in hit["videos"]:
            row = add(v["videoId"], title=v["title"], speaker="american" if channel == "rachel" else "vinh", duration=v.get("duration"))
            if topic not in row["topics"]:
                row["topics"].append(topic)
    path = os.path.join(ROOT, "data", "videos.json")  # keep the teachers and talks that add_video.py added
    others = [v for v in json.load(open(path, encoding="utf-8")) if v["speaker"] not in ("american", "vinh", None)] if os.path.exists(path) else []
    dump(path, [v for v in videos.values() if v["title"]] + others)

    words = set()
    for block in re.findall(r"words: \[(.*?)\]", content, re.S):
        words.update((a or b) for a, b in re.findall(r"'([^']*)'|\"([^\"]*)\"", block))
    clips = {s: {w: h for w in sorted(words) if (h := serve.find_phrase(w, limit=3, speaker=s))} for s in ("american", "vinh")}
    for by_word in clips.values():
        for hits in by_word.values():
            for h in hits:
                h.pop("author", None)
    dump(os.path.join(ROOT, "data", "clips.json"), clips)
    print(len(videos), "videos,", sum(bool(v["lines"]) for v in videos.values()), "with lines,", len(words), "words")


if __name__ == "__main__":
    main()
