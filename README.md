# Shadow Booth

Learn to speak clearly and present well, in a browser. Eighteen courses with 225 lessons explain the why and the how, 158 short
moments of real speakers show you what good looks like, and your own recordings show you your gaps. A 30-day plan gives you a few short tasks a day.

**Open it: https://sohaguix.github.io/shadow-booth/**

Chrome works best. There is nothing to install and no account.

## What's inside

- **Today**: the day's tasks, your streak and your rank. Finish the tasks to unlock the next day.
- **Plan**: 30 days in six weeks, from clear sounds to a three-minute talk. Each week ends with a challenge talk.
  Choose a focus (complete speaker, articulation, American accent or public speaking) and 10, 20 or 30 minutes a day.
- **Courses**: 18 in five groups: voice and body, clear natural English, message and nerve, with people, and at work. Each lesson has the reason, the steps, a question, a real speaker doing it and a recorded practice.
  Every course has a one-page checklist to print. Research claims link to their source.
- **Skills**: a library of 66 speaking skills in nine areas, such as the pause, resonance, linking or eye contact. Each has real people who show it, an
  example to hear, signs that you have it, three steps to take, and every lesson, drill, voice line and video that trains it.
- **Watch and copy**: 158 moments from videos by Vinh Giang, Rachel's English, Matt Abrahams, David JP Phillips, Vanessa Van Edwards and others,
  a few seconds to a minute each: a gesture dictionary, posture, eyes, voice, sounds, pauses and more. Loop one, slow it down, and turn on
  your camera as a mirror to do it side by side. The mirror isn't recorded.
- **Voices**: 14 computer voices, each with 12 short lines for real moments, such as good news, a friendly no or a good last line. Words light
  up as they are said, with the melody and the pauses drawn below. Then record yours and compare.
- **Speakers**: 12 teachers with what to copy from each and how to study them, and 30 great talks with what to look for.
- **Watch, practise, see your gaps**: every talk and exercise opens with a real speaker and an example to hear, with the pauses and
  stress marked. Then you record or film your own, or pick a film you already have. The booth finds your biggest gaps, marks the
  moments under your film, says why each one matters and what to do next, and compares you with the demo, the target and your last take.
  - Voice: pauses, flow, drawn-out sounds, fillers, pace, melody, line endings, length, mouth opening.
  - Body: eye contact, gestures, hands in view, face touching, crossed arms, swaying, expression.
  - All of it runs in your browser. Films are never uploaded.
- **Practise**: American accent (32 units), articulation (12), public speaking (29), 29 talks and a quick talk on a random topic.
- **Library**: 675 videos played from YouTube, nine fill-in templates that turn into a script you can practise, 50 phrases for difficult
  moments, your own scripts and your own sound files. Add any other YouTube link.
- **Progress**: scores over time, milestones, words to work on, and your first introduction next to your latest.

## Feedback

Each take gets a score from 0 to 100, worked out in your browser.

- **Drills and lines**: words understood, melody range, pauses, pace, and a melody match when there is a model recording.
- **Talks**: every measure listed above. The score is half the average and half your three weakest measures, so a real gap always shows.
  Targets are coaching rules of thumb. Body language is only scored when you film yourself.

A unit is solid after three full takes that score 75 or more.

## Your data

Recordings, films, scores and settings stay in your browser. Nothing is uploaded by the booth.

Video pictures and videos load from YouTube, so YouTube can see that you opened them.

**Word check** is optional and off until you turn it on. It uses the browser's speech recognition, and in Chrome that sends
the sound to Google while you record.

The example voices are files on this site. The mirror shows your camera on your own screen and stores nothing.

Clearing the site's data deletes your practice. Use **Settings > Export** to keep a copy or move it to another device.
Films of your talks and files you added aren't in the export.

## Known limits

- Body tracking estimates where you look and what your hands do from a flat picture. Poor light, glasses with glare or a cropped
  frame make it less sure. "Drawn-out sounds" are guesses, so listen before you trust them.
- Word check shows whether your words were understood. It doesn't grade single sounds, and it often leaves out "um" and "uh".
- Pages can't read YouTube's audio, so there is no melody match on YouTube lines.
- More than half of the videos are already split into lines. For the others, mark the start and end of a line yourself.
- The hosted site has line timings but no caption text. Turn on CC in the player to read along.
- The real speakers play from YouTube, so they need a connection. The lessons, voices and feedback work without one.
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
| Courses, lessons and the lesson for each day | `data/course/` (the fields are explained in `index.js`) |
| Teachers, great talks and what to look for | `data/speakers.js`, then `scripts/add_video.py` to add their videos |
| Moments of real speakers, and where they appear | `data/moments.js` |
| Photos on cards and covers | `data/pictures.js` |
| Example voices and who reads which demo | `data/cast.js` |
| The skill library | `data/skills.js` |
| The voice library | `data/voices.js` |
| Templates, phrases and quick-talk topics | `data/templates.js`, `data/phrases.js` |
| Demo talks | `data/demos/`, then `scripts/voice.py` to speak them and `scripts/measure.mjs` to measure them |
| What counts as a gap, why, and how to fix it | `js/coach.js` |
| Pictures in lessons | `js/figures.js` |
| Accent units and delivery drills | `data/content.js` |
| Videos and line timings | `data/videos.json`, `data/lines/` |
| How takes are scored | `js/scoring.js` |
| Tasks, unlocking, ranks and milestones | `js/program.js` |
| A screen | one file in `js/views/`, listed in `js/main.js` |

Script notation: `*word*` stress, `|` short pause, `||` long pause, `↗ ↘` pitch, `[text]` a direction that isn't spoken.

## Credits

Not affiliated with or endorsed by YouTube, TED or any teacher or speaker listed here. Their videos play from YouTube and belong to them.
No audio here is generated in their voices. The two model recordings are read by "Charlie", a stock ElevenLabs voice.
The 14 example voices and their stories are made up. The voices were designed from written descriptions with
[Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0), so no one's voice was copied.
The typeface is [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) (SIL Open Font License).
Body tracking uses [MediaPipe](https://ai.google.dev/edge/mediapipe) (Apache 2.0) in `vendor/`, with its usage logging switched off.

The code is under the MIT License. The license doesn't cover the videos, their titles or the short caption snippets in `data/clips.json`.
