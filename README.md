# Shadow Booth

A speaking practice booth for clearer speech and an American accent. Pick one line from a video, loop it,
repeat it, record yourself, and compare. It runs on your own computer, and your recordings stay there.

## Start it

You need Python 3.9 or later and Chrome.

1. Download or clone this repo.
2. Optional, for the caption words and for lines from new videos: install [yt-dlp](https://github.com/yt-dlp/yt-dlp)
   (`brew install yt-dlp` on a Mac).
3. Run `python3 serve.py`. On a Mac you can also double-click **Start Shadow Booth.command**.

It opens http://127.0.0.1:5178. Keep the Terminal window open while you practise, and press Ctrl+C to stop.
The microphone only works on this local address or over https.

## What's inside

- **Accent**: an American accent path in five levels and 32 units, about 12 weeks at 25 minutes a day.
  Each unit has a tip, lines to record, short clips of the sound in real speech, and lessons on it.
- **Videos**: lessons from Rachel's English (American accent) and Vinh Giang (delivery), split into lines.
  Paste any other YouTube link to add it.
- **Drills**: 13 short scripts for melody, pauses, pace, stress, face and conversation. Two have a model recording,
  read by "Charlie", a stock ElevenLabs voice. You can add your own scripts.
- **Files**: add an MP3, M4A, WAV or MP4 to compare its pitch line with yours and get a melody match.

## A round

- **Echo**: the speaker says the line, then you repeat it. The take stops when you go quiet.
- **Shadow**: you speak along. Wear headphones.
- **Review**: melody range, pauses, pace or length, volume range, coach notes and a self-check.

Shortcuts: Space plays the line, R starts or finishes a round, L toggles the loop, N / P next or previous line, Esc cancels.

## Captions

This repo doesn't include video transcripts. `seed/` has line timings for 85 videos, plus clips of a few words each
for the accent units. With yt-dlp installed, the booth fetches English captions for the videos (never the video itself)
and keeps them in `transcripts/` on your computer. Without it, lines still work by number, and you can turn on
captions in the YouTube player. Fetching a video's captions can take a couple of minutes.

The booth also prepares captions in the background, one video at a time. Set `SHADOW_BOOTH_PREFETCH=0` to turn that off.
To add another speaker, add their channel to `CHANNELS` in `serve.py`.

## Known limits

- It doesn't check pronunciation. It compares melody, pauses, pace and volume, so you judge each sound by ear.
- A unit counts as solid after three takes, whatever their quality.
- YouTube clips show only your pitch line, because pages can't read YouTube's audio.
- Takes are saved in one browser on one computer. Clearing the site data for 127.0.0.1 deletes them.
  Use **Download take** to keep one.

## Credits

Not affiliated with or endorsed by Rachel's English, Vinh Giang or YouTube. Their videos play from YouTube and belong
to them. No audio here is generated in their voices.

The code is under the MIT License. The license doesn't cover the videos, their titles or the caption snippets in `seed/`.
