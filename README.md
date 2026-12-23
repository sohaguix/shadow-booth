# Shadow Booth

Learn to speak clearly and present well, in a browser. A 67-lesson course explains the why and the how, and a 30-day plan gives
you a few short tasks a day: read a lesson, warm up, train your articulation, then give a short talk. Record each one, see how it
came across, and unlock the next day.

**Open it: https://sohaguix.github.io/shadow-booth/**

Chrome works best. There is nothing to install and no account.

## What's inside

- **Today**: the day's tasks, your streak and your rank. Finish the tasks to unlock the next day.
- **Plan**: 30 days in six weeks, from clear sounds to a three-minute talk. Each week ends with a challenge talk.
  Choose a focus (complete speaker, articulation, American accent or public speaking) and 10, 20 or 30 minutes a day.
- **Learn**: “Become a better public speaker”, 67 lessons in 10 modules: nerves, breath and voice, articulation, pronunciation,
  pauses and pace, melody, body language, message and stories, openings and slides, and handling the room or a video call. Each has
  a picture or an example, a question and a recorded practice. There is a one-page checklist to print. Research claims link to their source.
- **Skills**: three tracks. American accent (32 units), articulation (12) and public speaking (29), plus 29 talks and a quick talk
  on a random topic.
- **Library**: 147 lessons from Rachel's English and Vinh Giang, played from YouTube. Add any other link, your own sound files or your own scripts.
- **Progress**: scores over time, milestones, words to work on, and your first introduction next to your latest.

## Feedback

Each take gets a score from 0 to 100, worked out in your browser.

- **Drills and lines**: words understood, melody range, pauses, pace, and a melody match when there is a model recording.
- **Talks**: words a minute, filler words, real pauses, melody range and length. You can film yourself too.

A unit is solid after three full takes that score 75 or more.

## Your data

Recordings, films, scores and settings stay in your browser. Nothing is uploaded by the booth.

**Word check** is optional and off until you turn it on. It uses the browser's speech recognition, and in Chrome that sends
the sound to Google while you record.

Clearing the site's data deletes your practice. Use **Settings > Export** to keep a copy or move it to another device.
Films of your talks and files you added aren't in the export.

## Known limits

- Word check shows whether your words were understood. It doesn't grade single sounds, and it often leaves out "um" and "uh".
- Pages can't read YouTube's audio, so there is no melody match on YouTube lines.
- The hosted site has line timings but no caption text. Turn on CC in the player to read along.
- There are no accounts, so practice doesn't sync between devices by itself.

## Run it on your computer

`python3 serve.py` (Python 3.9 or later) opens http://127.0.0.1:5178. With [yt-dlp](https://github.com/yt-dlp/yt-dlp) installed it also
fetches caption words for the videos, lists new uploads and finds any word across the prepared videos. Captions are kept in
`transcripts/` on your computer and never committed. Set `SHADOW_BOOTH_PREFETCH=0` to stop it preparing captions in the background.

## Change it

Plain JavaScript modules with no build step. Serve the folder with any static server.

| To change | Edit |
| --- | --- |
| Articulation and speaking units, talks, the 30 days | `data/speaker.js` |
| Course lessons and the lesson for each day | `data/course/` (the fields are explained in `index.js`) |
| Pictures in lessons | `js/figures.js` |
| Accent units and delivery drills | `data/content.js` |
| Videos and line timings | `data/videos.json`, `data/lines/` |
| How takes are scored | `js/scoring.js` |
| Tasks, unlocking, ranks and milestones | `js/program.js` |
| A screen | one file in `js/views/`, listed in `js/main.js` |

Script notation: `*word*` stress, `|` short pause, `||` long pause, `↗ ↘` pitch, `[text]` a direction that isn't spoken.

## Credits

Not affiliated with or endorsed by Rachel's English, Vinh Giang or YouTube. Their videos play from YouTube and belong to them.
No audio here is generated in their voices. The two model recordings are read by "Charlie", a stock ElevenLabs voice.

The code is under the MIT License. The license doesn't cover the videos, their titles or the short caption snippets in `data/clips.json`.
