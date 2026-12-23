// Seed content for Shadow Booth.
// Videos: Vinh Giang's public channel feed (latest uploads about voice and conversation, 9–19 Oct 2026).
// serve.py refreshes this list from the live feed each time the booth starts.
window.SB_CHANNEL = { name: 'Vinh Giang', id: 'UC9K9Wnz6t4cLnCdTzAVrXqQ', handle: '@askvinh' };

window.SB_VIDEOS = [
  { videoId: '5HRoQpGk1ck', title: 'Why people judge you by your voice', date: '2026-10-16' },
  { videoId: '2XJWEsAdcp4', title: 'Is it possible to change your voice?', date: '2026-10-13' },
  { videoId: '9nl_jdkG220', title: "Here's how to discover your voice", date: '2026-10-14' },
  { videoId: '2rvzp6nbsGk', title: 'The key to being engaging with your voice', date: '2026-10-10' },
  { videoId: 'bnvHeSgcgV4', title: "You're not stuck with your accent", date: '2026-10-11' },
  { videoId: 'dB-MHNhzXDo', title: 'How to interject into a conversation', date: '2026-10-17' },
  { videoId: 'sYm7fo_XxeM', title: "When someone is mid-rambling, here's how to interrupt them politely", date: '2026-10-12' },
  { videoId: '8NgvDNiyCk0', title: 'The secret to deepen ANY conversation', date: '2026-10-15' },
  { videoId: 'IIlSHATmDqA', title: 'How to be a conversational detective', date: '2026-10-09' },
  { videoId: '6JFOQrSrPy4', title: 'The Guide To Talk To Anyone (Regardless of Their Seniority)', date: '2026-10-09' },
  { videoId: 'N97XYE0s7iY', title: 'How I Prepare For Big Podcasts!', date: '2026-10-19' },
];

// Script notation: *word* = stress, | = short pause, || = long pause,
// ↗ / ↘ = pitch rises / falls, [text] = a direction that is not spoken.
window.SB_DRILLS = [
  {
    id: 'melody-really', skill: 'Melody', title: 'Three ways to say "really"',
    cue: 'Same word, three meanings. The melody carries the meaning, so make each one sound completely different.',
    lines: ['Really. ↘ [bored] ||', 'Really? ↗ [surprised] ||', 'Really… ↗↘ [you don\'t believe it]'],
  },
  {
    id: 'melody-list', skill: 'Melody', title: 'Climb the list',
    cue: 'Lift your pitch on each item, then land low on the last one so people hear that the list is finished.',
    lines: ['I checked the *numbers*, ↗ |', 'I checked the *design*, ↗ |', 'and then I checked it *again*. ↘'],
  },
  {
    id: 'melody-story', skill: 'Melody', title: 'Story voice',
    cue: 'Build curiosity. Rise through the setup, then drop low and slow for the twist.',
    lines: ['So there I was, ↗ |', 'standing in front of *two hundred* people, ↗ ||', 'and my slides would *not* load. ↘'],
  },
  {
    id: 'pause-power', skill: 'Pause', title: 'The power pause',
    cue: 'Hold each long pause for a full two seconds. It will feel too long to you. To the listener it sounds confident.',
    lines: ['Here is the thing. ||', 'Most people don\'t need *more* words. ||', 'They need *fewer* words, | said *slowly*.'],
  },
  {
    id: 'pause-filler', skill: 'Pause', title: 'Pause instead of "um"',
    cue: 'When you feel an "um" coming, close your mouth and pause. Silence sounds like thinking. Filler sounds like panic.',
    lines: ['That is a *good* question. ||', 'I would say | it depends on *one* thing: ||', '*time*. ↘'],
  },
  {
    id: 'pause-intro', skill: 'Pause', title: 'Introduce yourself',
    cue: 'Pause after your name and after the problem you solve. Those are the two things people should remember.',
    lines: ['Hi, I\'m Maya. ||', 'I\'m a product designer. |', 'I help SaaS teams turn *messy* workflows ||', 'into screens people *actually* enjoy using. ↘'],
  },
  {
    id: 'pace-contrast', skill: 'Pace', title: 'Fast, then slow',
    cue: 'Rush the list, then slow right down for the last two lines. The contrast is what keeps people listening.',
    lines: ['We tried new tools, new people, new processes, |', 'new *everything*. ||', 'Then we *stopped*. |', 'And *listened*. ↘'],
  },
  {
    id: 'pace-numbers', skill: 'Pace', title: 'Give numbers room',
    cue: 'Numbers need more time than the words around them. Slow down and lift each one a little.',
    lines: ['We grew from *twelve* customers |', 'to *twelve hundred* |', 'in *one* year. ↘'],
  },
  {
    id: 'stress-move', skill: 'Stress', title: 'Move the stress',
    cue: 'Say the same sentence three times. Stress a different word each time and listen to how the meaning changes.',
    lines: ['*I* never said you were late. ||', 'I *never* said you were late. ||', 'I never said *you* were late.'],
  },
  {
    id: 'face-smile', skill: 'Face', title: 'The smile test',
    cue: 'Record this twice: once with a straight face, once with a real smile. Play both back. You can hear the smile.',
    lines: ['Good morning, everyone. |', 'It is *so* good to see you all here. ↘'],
  },
  {
    id: 'talk-interject', skill: 'Conversation', title: 'Jump in politely',
    cue: 'Quick and light on the first line, then slow and curious on the reason.',
    lines: ['Can I jump in on that for a second? ↗ |', 'Because what you just said ||', 'is *really* interesting. ↘'],
  },
  {
    id: 'talk-deeper', skill: 'Conversation', title: 'Go one level deeper',
    cue: 'Lower your voice slightly and slow down. A deeper question needs a softer, slower delivery.',
    lines: ['That sounds *intense*. ||', 'What was going through your mind | when it happened? ↘'],
  },
  {
    id: 'talk-redirect', skill: 'Conversation', title: 'Pause a rambler kindly',
    cue: 'Smile on the first line. Land the redirect with a clear downward finish so it sounds settled, not rude.',
    lines: ['I love where this is going. |', 'Let me pause you there ↘ |', 'so we can hear from Maya.'],
  },
];

// Model audio for the seeded drills, voiced by "Charlie", a stock Australian voice from the ElevenLabs library.
// It is an original teacher voice, not a copy of Vinh's.
window.SB_DRILL_VOICE = 'Charlie (ElevenLabs)';
(() => {
  const voiced = ['melody-really', 'melody-story'];
  for (const d of window.SB_DRILLS) if (voiced.includes(d.id)) d.audio = `audio/drills/${d.id}.mp3`;
})();

// The American accent path for the Accent tab: five levels from basic to advanced.
// Same notation as the drills. `words` are found in native speakers' videos so you can hear each one;
// `search` finds lessons on the same sound from Rachel's English (a native American accent coach).
window.SB_PATH = {
  accent: 'American',
  routine: [
    ['3 min', 'Warm up your lips and jaw.'],
    ['7 min', 'Today’s unit: read the tip, hear the words from a native speaker, record the lines.'],
    ['10 min', 'Shadow one line from an American lesson: echo it 3 times at 0.75×, then shadow it 3 times at 1×.'],
    ['5 min', 'Review your takes and score yourself. Note one thing to fix tomorrow.'],
  ],
  weekly: 'Every Sunday, record “Your 30-second introduction” and compare it with your first take.',
  levels: [
    { n: 1, name: 'Foundations', weeks: 'Weeks 1–2', goal: 'A relaxed, open mouth and the sounds that change everything: the American R, the schwa, TH and V/W.', doneWhen: 'You say the R in car, her and world, and TH never turns into T or D.', units: ['art-warmup', 'abc-letters', 'am-schwa', 'am-r', 'snd-th', 'snd-vw'] },
    { n: 2, name: 'American vowels', weeks: 'Weeks 3–5', goal: 'The vowels that make an accent sound American: cat, hot, cup, bird, ship and sheep, and the gliding vowels.', doneWhen: 'Can’t, hot and bird sound American, and ship and sheep sound different.', units: ['am-ae', 'am-ah', 'am-uh', 'am-er', 'am-ee-ih', 'am-diph'] },
    { n: 3, name: 'American consonants', weeks: 'Weeks 6–8', goal: 'The flap T, the stopped T, the dark L and clean word endings.', doneWhen: 'Water, button and people sound natural, and you never drop a final sound.', units: ['am-flap', 'am-stopt', 'am-nt', 'am-darkl', 'snd-zj', 'snd-ssh', 'snd-sstart', 'snd-ed', 'art-endings'] },
    { n: 4, name: 'Connected speech', weeks: 'Weeks 9–11', goal: 'Speak in phrases, not single words: linking, reductions, contractions, stress and rhythm.', doneWhen: 'You can shadow a 10-second line at 1× and keep up.', units: ['am-linking', 'am-reduce', 'am-contract', 'snd-stress', 'am-rhythm', 'art-twisters'] },
    { n: 5, name: 'Intonation and fluency', weeks: 'Week 12 onward', goal: 'Natural melody and long, fluent speech: intonation, contrast, thought groups and your own introduction.', doneWhen: 'A recording of your introduction sounds natural to you next to an American speaker.', units: ['am-into', 'am-contrast', 'am-thought', 'abc-spell', 'am-intro'] },
  ],
};

window.SB_SOUNDS = [
  // Level 1
  {
    id: 'art-warmup', skill: 'Warm-up', title: 'Lip and jaw warm-up',
    cue: 'Open your jaw wider than feels normal and move your lips a lot. It’s a warm-up, so exaggerate everything.',
    lines: ['ma | me | mi | mo | mu ||', 'pa | pe | pi | po | pu ||', 'ta | te | ti | to | tu ||', 'ka | ke | ki | ko | ku'],
    words: [], search: 'warm up',
  },
  {
    id: 'abc-letters', skill: 'Alphabet', title: 'The alphabet, A to Z',
    cue: 'Say each letter name on its own, with a short pause between. In American English, R is “ar” with a strong R, and Z is “zee”.',
    lines: ['A | B | C | D | E | F | G ||', 'H | I | J | K | L | M | N | O | P ||', 'Q | R | S | T | U | V ||', 'W | X | Y | Z [zee]'],
    words: [], search: 'alphabet',
  },
  {
    id: 'am-schwa', skill: 'Foundations', title: 'The schwa, the most common sound',
    cue: 'Most unstressed vowels in American English relax into the schwa, a short “uh”. Don’t pronounce every vowel fully: let the small words and weak syllables go quick and soft.',
    lines: ['about | today | support | problem ||', 'a cup of coffee | to the store ||', '*What* do you *want* to *do* today?'],
    words: ['about', 'today', 'support', 'problem', 'person', 'second'], search: 'schwa',
  },
  {
    id: 'am-r', skill: 'Foundations', title: 'The American R',
    cue: 'Pull your tongue back and up without touching the roof of your mouth, lips a little rounded. Say the R at the end of words too: car, her, world. This is the biggest difference from British and Australian English.',
    lines: ['red | right | road | really ||', 'car | far | her | world ||', 'around | very | sorry | mirror ||', '*Ryan* *really* *wrote* a *great* *report*.'],
    words: ['really', 'right', 'world', 'word', 'work', 'first', 'learn', 'more'], search: 'american r',
  },
  {
    id: 'snd-th', skill: 'Foundations', title: 'TH, as in think and this',
    cue: 'Put the tip of your tongue lightly between your teeth and push air out. In think, three and thanks it is soft air; in this, that and they your voice buzzes. Don’t swap it for T or D.',
    lines: ['think | three | thanks | thing ||', 'this | that | they | though ||', 'tin, thin | sink, think | dare, there ||', 'I *think* these *three* things matter.'],
    words: ['think', 'three', 'things', 'thanks', 'this', 'they', 'there', 'though'], search: 'th sound',
  },
  {
    id: 'snd-vw', skill: 'Foundations', title: 'V and W',
    cue: 'V: rest your top teeth on your bottom lip and buzz. W: round your lips, no teeth at all, then open into the vowel.',
    lines: ['very | voice | video | value ||', 'we | will | word | way ||', 'vest, west | vine, wine | verse, worse ||', 'We *value* your *voice*, | very much.'],
    words: ['very', 'voice', 'video', 'value', 'we', 'will', 'word', 'way'], search: 'v and w',
  },
  // Level 2
  {
    id: 'am-ae', skill: 'Vowels', title: 'AE, as in cat',
    cue: 'Drop your jaw and spread your lips; the tongue is low and forward. Americans use this vowel in can’t, ask, last and dance, where British speakers say “ah”.',
    lines: ['cat | bad | man | happy ||', 'can’t | ask | last | dance ||', 'That *bad* *cat* *ran* *fast*.'],
    words: ["can't", 'ask', 'last', 'fast', 'that', 'have', 'actually', 'practice'], search: 'ae vowel cat',
  },
  {
    id: 'am-ah', skill: 'Vowels', title: 'AH, as in hot',
    cue: 'In American English, hot, stop and job use a relaxed, open “ah” with no lip rounding. British English rounds the lips here.',
    lines: ['hot | got | stop | job ||', 'not | lot | problem | possible ||', 'I *got* a *lot* of *jobs* to *stop*.'],
    words: ['not', 'got', 'lot', 'problem', 'job', 'stop', 'possible', 'body'], search: 'ah vowel',
  },
  {
    id: 'am-uh', skill: 'Vowels', title: 'UH, as in cup',
    cue: 'A short, relaxed sound from the middle of the mouth. Jaw slightly open, lips neutral.',
    lines: ['cup | love | but | much ||', 'come | money | one | young ||', '*Some* *money* *comes* *once* a *month*.'],
    words: ['love', 'but', 'much', 'money', 'one', 'come', 'enough', 'up'], search: 'uh vowel',
  },
  {
    id: 'am-er', skill: 'Vowels', title: 'ER, as in bird',
    cue: 'One R-coloured vowel: tongue pulled back, lips a little rounded, no separate vowel before the R.',
    lines: ['bird | work | her | first ||', 'better | water | doctor | answer ||', 'The *first* *word* *works* *better*.'],
    words: ['work', 'first', 'word', 'learn', 'person', 'her', 'better', 'turn'], search: 'er sound bird',
  },
  {
    id: 'am-ee-ih', skill: 'Vowels', title: 'EE and IH: sheep and ship',
    cue: 'EE is long, with spread lips and a tense tongue. IH is short and relaxed, closer to “eh”.',
    lines: ['sheep, ship | leave, live | feet, fit | seat, sit ||', '*Six* *big* *ships* *leave* at *three*.'],
    words: ['live', 'leave', 'feel', 'big', 'this', 'people', 'still', 'need'], search: 'ee ih ship sheep',
  },
  {
    id: 'am-diph', skill: 'Vowels', title: 'Gliding vowels: day, go, my, now, boy',
    cue: 'These vowels glide. Start on one sound and slide to the next: day is “eh-ee”, go is “uh-oo”, now is “ah-oo”.',
    lines: ['day | say | great | make ||', 'go | know | so | road ||', 'my | time | right | why ||', 'now | how | out | down ||', 'boy | voice | choice'],
    words: ['day', 'know', 'time', 'now', 'voice', 'great', 'out', 'why'], search: 'diphthongs',
  },
  // Level 3
  {
    id: 'am-flap', skill: 'Consonants', title: 'The flap T: water, better, city',
    cue: 'Between vowels, Americans turn T into a quick tap of the tongue, almost a soft D: water sounds like “wadder”. It happens across words too: get it, a lot of.',
    lines: ['water | better | city | pretty ||', 'get it | a lot of | what about ||', '*Put* it on the *bottom* of the *water* *bottle*.'],
    words: ['water', 'better', 'city', 'pretty', 'little', 'matter', 'getting', 'a lot of'], search: 'flap t',
  },
  {
    id: 'am-stopt', skill: 'Consonants', title: 'The stopped T: button, mountain, what',
    cue: 'Before N, and at the end of a thought, the T is often stopped in the throat with no puff of air: “but-n”, “moun-n”. Don’t release a hard T there.',
    lines: ['button | mountain | certain | important ||', 'what | not | that | right ||', 'It’s *not* *important* *what* I *thought*.'],
    words: ['important', 'what', 'not', 'that', 'certain', 'right', 'sentence', 'button'], search: 'stop t',
  },
  {
    id: 'am-nt', skill: 'Consonants', title: 'T after N: internet, twenty',
    cue: 'After N, Americans often drop the T in casual speech: internet sounds like “innernet”, twenty like “twenny”. Keep it in careful speech.',
    lines: ['internet | twenty | center | interview ||', 'want to | wanted | plenty ||', '*Twenty* *internet* *interviews*.'],
    words: ['internet', 'twenty', 'interview', 'center', 'wanted', 'plenty', 'want to'], search: 't after n',
  },
  {
    id: 'am-darkl', skill: 'Consonants', title: 'The dark L: feel, people, milk',
    cue: 'At the end of a word or before a consonant the L is dark: the back of the tongue lifts, like a short “uh” before the L.',
    lines: ['feel | will | ball | cool ||', 'people | little | middle | simple ||', 'milk | help | world | always ||', 'I’ll *always* *feel* *well* at *school*.'],
    words: ['feel', 'will', 'people', 'little', 'help', 'always', 'world', 'simple'], search: 'dark l',
  },
  {
    id: 'snd-zj', skill: 'Consonants', title: 'Z and J',
    cue: 'Z is a buzzing S: tongue behind your top teeth, voice on. J starts with the tongue pressed up, then releases, like D and ZH together.',
    lines: ['zero | zone | zoom | easy | busy ||', 'job | just | joke | page | large ||', 'It’s *easy* to *zoom* in on the *page*.'],
    words: ['easy', 'zero', 'busy', 'reason', 'just', 'job', 'judge', 'page'], search: 'z sound',
  },
  {
    id: 'snd-ssh', skill: 'Consonants', title: 'S and SH',
    cue: 'S: smile slightly, tongue behind your top teeth, a thin hiss. SH: push your lips forward and pull your tongue back for a wider, softer hiss.',
    lines: ['see, she | sip, ship | sort, short | mass, mesh ||', 'She sells sea shells | by the seashore.'],
    words: ['see', 'she', 'should', 'sure', 'so', 'show', 'short'], search: 's sh',
  },
  {
    id: 'snd-sstart', skill: 'Consonants', title: 'S at the start of a word',
    cue: 'Start straight on the S. Don’t add a vowel before it: say “school”, not “eschool”; “speak”, not “espeak”.',
    lines: ['school | speak | story | study ||', 'small | smile | slow | sport ||', '*Speak* slowly, | and *smile*.'],
    words: ['speak', 'story', 'small', 'slow', 'start', 'stop', 'study', 'school'], search: 'consonant clusters',
  },
  {
    id: 'snd-ed', skill: 'Consonants', title: 'The -ed ending',
    cue: 'The -ed ending has three sounds: T after voiceless sounds (worked), D after voiced sounds (played), and a new syllable, “id”, after T or D (wanted).',
    lines: ['worked | helped | asked [t] ||', 'played | designed | called [d] ||', 'wanted | needed | started [id] ||', 'I *worked* on it, | *tested* it, | and *shipped* it.'],
    words: ['worked', 'asked', 'called', 'wanted', 'needed', 'started', 'talked', 'learned'], search: 'ed ending',
  },
  {
    id: 'art-endings', skill: 'Consonants', title: 'Finish every word',
    cue: 'Clear speakers land the last sound of every word. Hold the final consonant for a beat instead of swallowing it.',
    lines: ['hot pot | big dog | black cat ||', 'kept | asked | texts | months ||', '*Don’t* drop the *last* sound.'],
    words: ['last', 'first', 'just', 'most', 'next', 'asked'], search: 'ending sounds',
  },
  // Level 4
  {
    id: 'am-linking', skill: 'Connected speech', title: 'Linking words together',
    cue: 'Americans run words together: a final consonant joins the next vowel. “Turn it off” sounds like “tur-ni-doff”. Say each phrase as one long word.',
    lines: ['turn it off | pick it up | an apple ||', 'I’m on it | check it out ||', 'Can you *pick* it *up* | and *turn* it *off*?'],
    words: ['check it out', 'pick it up', 'kind of', 'at all', 'a lot of', 'come on'], search: 'linking',
  },
  {
    id: 'am-reduce', skill: 'Connected speech', title: 'Reductions: gonna, wanna, gotta',
    cue: 'Native speakers shrink small words in fast speech. Understand all of them; use gonna and wanna in casual speech, never in formal writing.',
    lines: ['going to [gonna] ||', 'want to [wanna] ||', 'got to [gotta] | have to [hafta] ||', 'kind of [kinda] | don’t know [dunno] ||', 'I’m *gonna* *call* you | when I *get* *home*.'],
    words: ['going to', 'want to', 'got to', 'have to', 'kind of', 'gonna'], search: 'reductions gonna wanna',
  },
  {
    id: 'am-contract', skill: 'Connected speech', title: 'Contractions',
    cue: 'Contractions are normal in spoken American English. Full forms like “I am” and “do not” sound stiff unless you are stressing them.',
    lines: ['I’m | you’re | it’s | we’ll ||', 'I’d | they’ve | should’ve | wouldn’t ||', 'I *think* we’ll be *fine*, | *don’t* you?'],
    words: ["i'm", "it's", "don't", "we're", "i'll", "you're", "that's", "can't"], search: 'contractions',
  },
  {
    id: 'snd-stress', skill: 'Connected speech', title: 'Word stress',
    cue: 'English words have one strong syllable. Make it louder, longer and higher. Moving the stress can change the word.',
    lines: ['*PHO*tograph | pho*TO*graphy | photo*GRA*phic ||', 'com*MU*nicate | communi*CA*tion ||', '*PRE*sent [noun] | pre*SENT* [verb] ||', '*IN*teresting | im*POR*tant | *DIF*ficult'],
    words: ['communication', 'important', 'interesting', 'difficult', 'present', 'photograph'], search: 'word stress',
  },
  {
    id: 'am-rhythm', skill: 'Connected speech', title: 'Rhythm: strong and weak words',
    cue: 'English keeps a steady beat on the stressed words. Content words (nouns, verbs, adjectives) are strong; the small words squeeze in between them, quick and weak. All three lines take about the same time.',
    lines: ['*CATS* *CHASE* *MICE*. ||', 'the *CATS* will *CHASE* the *MICE*. ||', 'the *CATS* will have *CHASED* the *MICE*.'],
    words: ['really', 'actually', 'because', 'something', 'different', 'sentence'], search: 'rhythm',
  },
  {
    id: 'art-twisters', skill: 'Connected speech', title: 'Tongue twisters',
    cue: 'Say each one slowly and perfectly first. Speed up only while every sound stays clear.',
    lines: ['Red lorry, | yellow lorry. ||', 'Unique New York, | unique New York. ||', 'The tip of the tongue, | the teeth, | the lips. ||', 'Six slippery snails | slid slowly seaward.'],
    words: ['tongue', 'teeth', 'lips'], search: 'tongue twister',
  },
  // Level 5
  {
    id: 'am-into', skill: 'Intonation', title: 'Intonation: statements, questions, lists',
    cue: 'Statements and wh-questions fall at the end. Yes/no questions rise. In a list, each item rises and the last one falls.',
    lines: ['I work in design. ↘ ||', 'Do you work remotely? ↗ ||', 'Where do you work? ↘ ||', 'I like design, ↗ | coffee, ↗ | and long walks. ↘'],
    words: ['really', 'right', 'okay', 'actually'], search: 'intonation',
  },
  {
    id: 'am-contrast', skill: 'Intonation', title: 'Contrast stress',
    cue: 'Stress the word that corrects or contrasts. It gets higher pitch, more volume and more time.',
    lines: ['I said *Tuesday*, | not Thursday. ||', '*She* designed it, | not me. ||', 'It’s not *what* you say, | it’s *how* you say it.'],
    words: ['not', 'but', 'actually', 'instead'], search: 'emphasis stress',
  },
  {
    id: 'am-thought', skill: 'Intonation', title: 'Thought groups',
    cue: 'Break long sentences into chunks of three to six words. Pause between chunks and give each one its own small rise or fall.',
    lines: ['When I started designing, ↗ ||', 'I had no idea | how much I’d learn. ↘ ||', 'Now I spend every morning | practising my English. ↘'],
    words: ['when i', 'i had', 'every morning'], search: 'thought groups',
  },
  {
    id: 'abc-spell', skill: 'Fluency', title: 'Spell it out',
    cue: 'Spelling on a call is where unclear letters cause the most trouble. Group the letters, pause between groups, and finish with a falling tone.',
    lines: ['My name is Maya. ||', 'That’s M | A | Y | A. ||', 'The word is design: | D | E | S | I | G | N. ||', 'Could you *spell* that for me, please? ↗'],
    words: ['spell', 'name', 'letter'], search: 'spell',
  },
  {
    id: 'am-intro', skill: 'Fluency', title: 'Your 30-second introduction',
    cue: 'Use everything at once: the R, the flap T, linking, a relaxed schwa and a falling end. Record it every week and compare it with your first take.',
    lines: ['Hi, I’m Maya. ||', 'I’m a product designer. | I help SaaS teams ↗', 'turn *messy* workflows | into products people *actually* enjoy using. ||', 'Right now I’m working on my *English*, ↗ | one sound at a time. ↘ ||', 'It’s *great* to meet you.'],
    words: [], search: 'introduce yourself',
  },
];
