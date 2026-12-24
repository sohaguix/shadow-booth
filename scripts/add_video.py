#!/usr/bin/env python3
"""Add YouTube videos by a teacher in data/speakers.js, or a talk in GREAT_TALKS.

  python3 scripts/add_video.py <speaker> <link or id> [more …] [--topics "flap t,linking"]

<speaker> is a key of TEACHERS, or "talks". Stores the title, length and line timings. Caption text is never written to data/.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
VIDEOS = os.path.join(ROOT, "data", "videos.json")
EMOJI = re.compile("[\U0001F000-\U0001FAFF\U0001F1E6-\U0001F1FF\u2600-\u27BF\u200d\ufe0f\u2640-\u2642]+")


def clean(title):
    title = EMOJI.sub(" ", title)
    title = re.sub(r"\s*[-–|]\s*(American English Pronunciation|English with Jennifer|English Pronunciation with Jennifer(ESL)?|TED|TEDx\w*)\s*$", "", title)
    return re.sub(r"\s+", " ", title).strip(" |-–")


def write(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, separators=(",", ":"))


def put(rows, vid, speaker, title, duration=None, date="", topics=(), lines=None):
    """Adds or updates one row. `lines` is a list with start and end; only those numbers are kept."""
    row = next((r for r in rows if r["id"] == vid), None)
    if not row:
        row = {"id": vid, "title": "", "speaker": speaker, "duration": None, "date": "", "lines": 0, "topics": []}
        rows.append(row)
    row.update(title=clean(title), speaker=speaker, duration=duration or row["duration"], date=date or row["date"])
    row["topics"] = sorted({*row["topics"], *topics})
    if lines:
        row["lines"] = len(lines)
        write(os.path.join(ROOT, "data", "lines", vid + ".json"), [[ln["start"], ln["end"]] for ln in lines])
    return row


def main(args):
    import serve
    topics = []
    if "--topics" in args:
        i = args.index("--topics")
        topics = [t.strip() for t in args[i + 1].split(",") if t.strip()]
        args = args[:i] + args[i + 2:]
    if len(args) < 2:
        sys.exit(__doc__)
    rows = json.load(open(VIDEOS, encoding="utf-8"))
    for link in args[1:]:
        m = re.search(r"(?:v=|youtu\.be/|/shorts/|^)([\w-]{11})(?:[?&]|$)", link)
        if not m:
            print("Not a YouTube link:", link)
            continue
        vid = m[1]
        ask = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(f"https://www.youtube.com/watch?v={vid}", safe="")
        title = json.load(urllib.request.urlopen(ask, timeout=20))["title"]
        try:
            lines = serve.video_lines(vid)["lines"]
        except Exception as e:  # no captions, or YouTube is busy: the video still works, without lines
            lines = None
            print("  no line timings:", type(e).__name__)
        row = put(rows, vid, args[0], title, lines and round(lines[-1]["end"]), topics=topics, lines=lines)
        print(row["title"], "|", row["lines"], "lines")
    write(VIDEOS, rows)


if __name__ == "__main__":
    main(sys.argv[1:])
