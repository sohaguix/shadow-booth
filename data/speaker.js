// The speaker programme: articulation and public speaking tracks, talks, and the 30-day plan.
// Drills use the same notation as content.js. To add a unit, write it here and put its id in a level.

export const WARMUPS = [
  { id: 'wu-hum', skill: 'Warm-up', title: 'Breathe and hum', sounds: true,
    cue: 'Breathe in low, so your belly moves and your shoulders don’t. Hum on the way out until your lips buzz, then open into the vowel.',
    lines: ['mmm | mmm | mmm ||', 'mmm-ah | mmm-oh | mmm-ee ||', 'mmm-*one* | mmm-*two* | mmm-*three*'] },
  { id: 'wu-tongue', skill: 'Warm-up', title: 'Wake up your tongue', sounds: true,
    cue: 'Stretch your tongue out, up and to each side first. Then tap the lines lightly and evenly. Stay loose rather than loud.',
    lines: ['la la la | lo lo lo | lee lee lee ||', 'ta da na la | ta da na la ||', 'tee dee nee lee | too doo noo loo'] },
  { id: 'wu-siren', skill: 'Warm-up', title: 'Slide your voice', sounds: true,
    cue: 'Slide from your lowest comfortable note to your highest and back, like a slow siren. It loosens the range you need for lively speech.',
    lines: ['oooo ↗ | oooo ↘ ||', 'weee ↗ | weee ↘ ||', 'hey ↗ | hey ↘ | hey ↗↘'] },
];

export const ARTICULATION = [
  { id: 'ar-lips', skill: 'Mouth', title: 'Lips: P, B, M and W', cue: 'Press your lips fully together for P, B and M, then let them spring open. Round them tightly for W.',
    lines: ['*Pack* the *big* *blue* *paper* *bag*. ||', '*Many* *members* *missed* the *Monday* *meeting*. ||', '*We* *walked* *westward* in the *warm* *wind*.'], words: ['big', 'people', 'maybe', 'want'] },
  { id: 'ar-tip', skill: 'Mouth', title: 'Tongue tip: T, D, L and N', cue: 'Touch the ridge just behind your top teeth with the tip of your tongue. Quick, light taps sound cleaner than hard ones.',
    lines: ['*Ten* *tall* *tents* *stood* on the *hill*. ||', '*Dan* *landed* a *deal* in *London* last *night*. ||', '*Tell* *Nina* the *latest* *date*.'], words: ['little', 'need', 'talk', 'different'] },
  { id: 'ar-back', skill: 'Mouth', title: 'Back of the tongue: K and G', cue: 'Lift the back of your tongue, hold for an instant, then release a small puff of air on K. Don’t swallow the ending.',
    lines: ['*Keep* the *key* in the *black* *bag*. ||', '*Greg* can *quickly* *check* the *clock*. ||', 'A *good* *cook* *makes* a *great* *cake*.'], words: ['good', 'back', 'think', 'make'] },
  { id: 'ar-vowels', skill: 'Mouth', title: 'Open the vowels', cue: 'Most mumbling is a closed jaw. Drop it on every stressed vowel, enough to fit a finger between your teeth.',
    lines: ['*Father* *parked* the *car* in the *yard*. ||', 'The *cloud* *slowly* *rolled* *over* the *town*. ||', '*Say* it *loud*, *say* it *now*, *say* it *right*.'], words: ['now', 'way', 'over', 'right'] },
  { id: 'ar-ends', skill: 'Clarity', title: 'Finish every word', cue: 'Listeners lose words at the end, not the start. Land the last consonant before you begin the next word.',
    lines: ['I *asked* for the *next* *best* *seat*. ||', 'She *worked* *hard* and *helped* *most*. ||', '*Send* the *final* *draft* by *lunch*.'], words: ['next', 'first', 'just', 'asked'] },
  { id: 'ar-clusters', skill: 'Clarity', title: 'Consonant clusters', cue: 'Say every consonant in the group. Start slowly, link them into one smooth movement, then bring the speed up.',
    lines: ['*texts* | *tasks* | *months* | *strengths* ||', 'The *guests* *left* their *gifts* and *clothes*. ||', '*Three* *clients* *asked* for *strict* *limits*.'], words: ['months', 'clients', 'stress', 'strong'] },
  { id: 'ar-long', skill: 'Clarity', title: 'Long words, every syllable', cue: 'Tap a finger for each syllable. Hit the stressed one hard and keep the small ones alive.',
    lines: ['*par*ticularly | *com*fortable | *lit*erature ||', 'responsi*bil*ity | communi*ca*tion | pronunci*a*tion ||', 'An *opportunity* like this is *particularly* *valuable*.'], words: ['actually', 'especially', 'probably', 'communication'] },
  { id: 'ar-read', skill: 'Clarity', title: 'Over-articulate, then relax', cue: 'Read it once as if to someone lip-reading through a window. Then read it normally and keep half of that effort. Record the second one.',
    lines: ['Clear speech is a *kindness*. |', 'It gives people *time* to think, |', 'and it tells them | that every word was *chosen*. ↘'] },
  { id: 'ar-ladder', skill: 'Speed', title: 'The speed ladder', cue: 'Say the line slowly, then a little faster, then faster again. The moment a sound blurs, step back down one speed.',
    lines: ['The *tip* of the *tongue*, the *teeth* and the *lips*. ||', 'The *tip* of the *tongue*, the *teeth* and the *lips*. ||', 'The *tip* of the *tongue*, the *teeth* and the *lips*.'] },
  { id: 'ar-peter', skill: 'Speed', title: 'Tongue twister: Peter Piper', cue: 'Lips only: every P is a small pop. Accuracy first. Speed arrives on its own.',
    lines: ['*Peter* *Piper* *picked* a *peck* of *pickled* *peppers*. ||', 'A *peck* of *pickled* *peppers* *Peter* *Piper* *picked*.'] },
  { id: 'ar-shells', skill: 'Speed', title: 'Tongue twister: She sells seashells', cue: 'S keeps your lips wide, SH pushes them forward. Feel them travel between the two.',
    lines: ['*She* *sells* *seashells* by the *seashore*. ||', 'The *shells* she *sells* are *surely* *seashells*.'] },
  { id: 'ar-red', skill: 'Speed', title: 'Tongue twister: Red leather, yellow leather', cue: 'R pulls back, L touches the ridge, Y slides forward. Say it three times without a stumble.',
    lines: ['*Red* *leather*, *yellow* *leather*. |', '*Red* *leather*, *yellow* *leather*. ||', '*Unique* *New* *York*, you *know* you need *unique* *New* *York*.'] },
];
export const ARTICULATION_LEVELS = [
  { n: 1, name: 'Mouth', weeks: 'Weeks 1–2', goal: 'Get your lips, tongue and jaw to move enough for people to hear you.', doneWhen: 'A recording made from across the room is still easy to follow.', units: ['ar-lips', 'ar-tip', 'ar-back', 'ar-vowels'] },
  { n: 2, name: 'Clarity', weeks: 'Weeks 2–4', goal: 'Finish your words, and keep every consonant and syllable.', doneWhen: 'Word check understands your long words and word endings.', units: ['ar-ends', 'ar-clusters', 'ar-long', 'ar-read'] },
  { n: 3, name: 'Speed', weeks: 'Week 4 onward', goal: 'Stay clear when you talk faster.', doneWhen: 'You can say each twister three times at full speed.', units: ['ar-ladder', 'ar-peter', 'ar-shells', 'ar-red'] },
];

export const SPEAKING = [
  { id: 'sp-breath', skill: 'Pace', title: 'One breath, one thought', cue: 'Breathe in at each long pause. Say the whole thought on that breath and keep the last word as strong as the first.',
    lines: ['When you run out of *air*, | you run out of *power*. ||', 'So *stop*. | *Breathe*. ||', 'Then give the next thought | everything it *needs*. ↘'] },
  { id: 'sp-point', skill: 'Message', title: 'Say your point in one line', cue: 'If you can’t say it in one sentence, the audience can’t repeat it. Slow down and land low.',
    lines: ['If you remember *one* thing from today, ||', 'remember *this*. ||', '*Small* habits | beat *big* plans. ↘'] },
  { id: 'sp-prep', skill: 'Message', title: 'Point, reason, example, point', cue: 'The fastest way to sound organised: say your point, why, one example, then the point again.',
    lines: ['I think we should start *smaller*. ||', '*Because* a small launch teaches us *faster*. |', 'For *example*, | our first test took *two days* | and changed the *whole* design. ||', 'So let’s start *smaller*. ↘'] },
  { id: 'sp-three', skill: 'Message', title: 'The rule of three', cue: 'Three items feel complete. Lift the first two, and drop your voice on the third.',
    lines: ['It has to be *fast*, ↗ |', 'it has to be *simple*, ↗ ||', 'and it has to be *yours*. ↘'] },
  { id: 'sp-sign', skill: 'Message', title: 'Signpost where you’re going', cue: 'Tell people where they are. Pause after each signpost so they can file what comes next.',
    lines: ['I’ll cover *three* things. ||', '*First*, | the problem. ||', '*Next*, | what we tried. ||', 'And *finally*, | what I need from *you*. ↘'] },
  { id: 'sp-plain', skill: 'Message', title: 'Swap jargon for plain words', cue: 'Read the first line flat, like a slide. Then explain it warmly, as you would to a friend.',
    lines: ['We leverage *synergies* to optimise engagement. ||', 'In *plain* words: ||', 'we help people *finish* | what they *started*. ↘'] },
  { id: 'sp-contrast', skill: 'Message', title: 'Not this, but that', cue: 'Contrast makes a line memorable. Go lighter on the first half and heavier on the second.',
    lines: ['This is *not* about working *harder*. ||', 'It’s about working on the *right* thing. ||', 'Not *more* hours. | *Better* ones. ↘'] },
  { id: 'sp-hookq', skill: 'Openings', title: 'Open with a question', cue: 'Skip “Hello, today I’m going to talk about”. Ask, then wait two full seconds so people answer in their heads.',
    lines: ['When did you last change your *mind* | about something *important*? ↗ ||', 'For *me*, | it was last *Tuesday*. ↘'] },
  { id: 'sp-hooknum', skill: 'Openings', title: 'Open with a number', cue: 'Say the number slowly and alone. Pause. Then tell people what it means.',
    lines: ['*Ten minutes*. ||', 'That’s how long I practise | each *day*. ||', 'And it changed the way I *speak*. ↘'] },
  { id: 'sp-hookstory', skill: 'Openings', title: 'Open inside a story', cue: 'Start in the middle of the action: a place, a time, a problem. Leave the background for later.',
    lines: ['It’s *six* in the morning. |', 'My phone *rings*. ||', 'And a voice says: | “The website is *gone*.” ↘'] },
  { id: 'sp-close', skill: 'Closings', title: 'Finish on a strong line', cue: 'Never end on “so, yeah, that’s it”. Slow down, say the last line, and hold still for two seconds.',
    lines: ['You don’t need a *louder* voice. ||', 'You need a *clearer* one. ||', 'And you can start | *tonight*. ↘'] },
  { id: 'sp-ask', skill: 'Closings', title: 'Make a clear ask', cue: 'One request, one deadline. Say it as a statement, falling at the end. Then stop talking.',
    lines: ['Here’s what I *need*. ||', '*Two* designers | for *three* weeks, | starting *Monday*. ||', 'Can we agree on that *today*? ↗'] },
  { id: 'sp-think', skill: 'In the room', title: 'Buy time on a hard question', cue: 'Repeat the heart of the question, pause, then answer. Calm silence looks like thinking, not panic.',
    lines: ['You’re asking whether it’s *worth* it. ||', 'Let me think about that for a *second*. ||', 'The *short* answer | is *yes*. ↘'] },
  { id: 'sp-dontknow', skill: 'In the room', title: 'Say “I don’t know” well', cue: 'Say it plainly with a falling tone, then promise something specific.',
    lines: ['I *don’t* know. ↘ ||', 'And I’d rather *check* | than *guess*. ||', 'I’ll send you the number | by *Friday*. ↘'] },
  { id: 'sp-recover', skill: 'In the room', title: 'Recover when you lose your place', cue: 'Nobody has seen your script. Pause, go back to your main point, and carry on without saying sorry.',
    lines: ['Let me put that *another* way. ||', 'The point is *simple*: ||', 'people don’t buy *features*. | They buy *relief*. ↘'] },
  { id: 'sp-chart', skill: 'In the room', title: 'Present a chart', cue: 'Say what people are looking at, point to one thing, then say why it matters. Give each its own breath.',
    lines: ['This is sign-ups, | *week* by *week*. ||', 'Look at the *dip* in March. ||', 'That’s when we *raised* the price. | And *this* | is when we fixed it. ↘'] },
];
export const SPEAKING_LEVELS = [
  { n: 1, name: 'Voice', weeks: 'Weeks 1–2', goal: 'Sound alive: melody, stress and warmth.', doneWhen: 'Your melody range stays above 6 semitones when you aren’t thinking about it.', units: ['melody-list', 'melody-story', 'melody-really', 'stress-move', 'face-smile'] },
  { n: 2, name: 'Pause and pace', weeks: 'Weeks 1–2', goal: 'Replace filler with silence, and slow down for what matters.', doneWhen: 'You can talk for a minute with two fillers or fewer.', units: ['pause-power', 'pause-filler', 'sp-breath', 'pace-contrast', 'pace-numbers'] },
  { n: 3, name: 'A clear message', weeks: 'Week 3', goal: 'Give people one idea they can repeat.', doneWhen: 'Someone who hears your talk can tell you its point.', units: ['sp-point', 'sp-prep', 'sp-three', 'sp-sign', 'sp-plain', 'sp-contrast'] },
  { n: 4, name: 'Openings and closings', weeks: 'Week 4', goal: 'Win attention in the first line and be remembered for the last.', doneWhen: 'You never open with “today I’m going to talk about”.', units: ['pause-intro', 'sp-hookq', 'sp-hooknum', 'sp-hookstory', 'sp-close', 'sp-ask'] },
  { n: 5, name: 'In the room', weeks: 'Weeks 5–6', goal: 'Stay calm with questions, interruptions and mistakes.', doneWhen: 'A hard question makes you pause, not rush.', units: ['sp-think', 'sp-dontknow', 'sp-recover', 'sp-chart', 'talk-interject', 'talk-deeper', 'talk-redirect'] },
];

// secs: the length to aim for. frame: the shape of the talk, shown while you speak.
const PREP = ['Your point', 'The reason', 'One example', 'Your point again'], STORY = ['Where and when', 'What went wrong', 'The turning point', 'What you learned'];
const T = (id, title, secs, prompt, frame, tip) => ({ id, title, secs, prompt, frame, tip });
export const TALKS = [
  T('intro', 'Introduce yourself', [30, 60], 'Who are you, what do you do, and why should someone care?', ['Your name', 'The problem you solve', 'One result or detail', 'What you’re looking for'], 'Don’t rehearse the first one. It’s your “before” recording, and you’ll repeat it on day 30.'),
  T('routine', 'Your morning, in order', [30, 60], 'Walk us through your morning, one step at a time.', ['First', 'Then', 'After that', 'Finally'], 'Finish each word before you start the next. Pause between steps instead of saying “and um”.'),
  T('place', 'A place you love', [30, 60], 'Describe a place you love so clearly that we could draw it.', ['Where it is', 'What you see', 'What you hear or smell', 'How it makes you feel'], 'Choose specific nouns: “a blue wooden door” beats “a nice building”.'),
  T('job', 'Your job, for a ten-year-old', [30, 60], 'Explain what you do so a ten-year-old gets it.', ['The problem people have', 'What you do about it', 'A comparison', 'Why it’s fun'], 'Every time you reach for jargon, pause and pick a smaller word.'),
  T('teach', 'Teach us one thing', [60, 120], 'Teach something you know well, in under two minutes.', ['Why it’s useful', 'Step one', 'Step two', 'Step three', 'Try it today'], 'Slow is fine. Being understood is the whole goal this week.'),
  T('recommend', 'Sell us your favourite', [45, 75], 'Recommend a book, film, app or meal, and make us want it.', ['What it is', 'The best moment', 'Who it’s for', 'What to do next'], 'Let your voice jump on the words you love. Flat praise doesn’t sell.'),
  T('opinion', 'A small, strong opinion', [45, 75], 'Defend a small opinion you hold strongly.', PREP, 'Stress one word in each sentence. More than one, and nothing stands out.'),
  T('mistake', 'A mistake you can laugh about', [45, 75], 'Tell us about a mistake that’s funny now.', STORY, 'Slow down just before the funny part. The pause does the work.'),
  T('annoys', 'A problem you see every day', [45, 75], 'What small problem annoys you every day, and how would you fix it?', ['The scene', 'Why it happens', 'Your fix', 'What would change'], 'Go quicker through the set-up and much slower on the fix.'),
  T('changed', 'A day that changed you', [60, 120], 'Tell the story of one day that changed how you think.', STORY, 'Start inside the scene. “It’s raining and I’m late” beats “I’d like to share a story”.'),
  T('oneidea', 'One idea worth repeating', [60, 90], 'What’s one thing you wish more people understood?', ['The idea in one line', 'Why people miss it', 'An example', 'The same line again'], 'Say your one-line idea word for word twice, at the start and at the end.'),
  T('home', 'Office or home?', [60, 90], 'Should people work from home? Pick a side.', PREP, 'Give your answer in the first sentence. Reasons come after.'),
  T('city', 'Three reasons to visit', [60, 90], 'Give us three reasons to visit your city.', ['The promise', 'Reason one', 'Reason two', 'Reason three', 'The invitation'], 'Count them out loud: “first”, “second”, “third”. Save the best for last.'),
  T('simple', 'Make it simple', [60, 90], 'Explain something technical to someone who has never heard of it.', ['What it’s like', 'What it does', 'Where you’ve seen it', 'Why it matters'], 'Lead with a comparison: “It’s like a…”.'),
  T('three', 'A talk with three points', [90, 150], 'Give a short talk on a topic you care about, with three clear points.', ['Hook', 'Point one', 'Point two', 'Point three', 'Back to the hook'], 'Tell us there are three points, and announce each one.'),
  T('question', 'Start with a question', [60, 90], 'Talk about a habit worth building. Open with a question.', ['The question', 'Silence', 'Your answer', 'How to start'], 'Count “one, two” in your head after the question before you go on.'),
  T('number', 'Start with a number', [60, 90], 'Pick a number from your work or life and tell us what it means.', ['The number, alone', 'What it means', 'The story behind it', 'What to do about it'], 'Say the number, then close your mouth for two seconds.'),
  T('scene', 'Start in the middle', [60, 90], 'Tell us about a time you solved a hard problem. Start in the middle.', ['The tense moment', 'How you got there', 'What you did', 'What it taught you'], 'Use the present tense for the opening: “It’s late, and the screen goes black.”'),
  T('ending', 'Work backwards from your last line', [60, 90], 'Write your last line first. Then give the talk that earns it.', ['Hook', 'The problem', 'The change', 'Your last line'], 'After the last line, stay still and silent for two seconds before you press stop.'),
  T('pitch', 'Pitch an idea', [90, 150], 'Pitch an idea to someone who could say yes.', ['The problem', 'Your idea', 'Proof it works', 'What it costs', 'Your ask'], 'End with one clear ask, then stop. Let the silence work for you.'),
  T('weakness', 'The weakness question', [45, 90], 'You’re in an interview: “What’s your biggest weakness?”', ['A real weakness', 'What it caused', 'What you do now', 'The result'], 'Pause before you answer. Two seconds of thinking looks confident.'),
  T('price', '“Why are you so expensive?”', [45, 90], 'A client says a competitor costs half as much. Answer them.', ['Agree on what matters', 'What they get', 'What cheap costs later', 'A next step'], 'Drop your pitch at the end of each sentence. Rising sounds like an apology.'),
  T('unknown', 'A question you can’t answer', [45, 90], 'You’re asked for a number you don’t have, in front of everyone. Respond, then steer back to your point.', ['Say you don’t know', 'What you do know', 'When you’ll have it', 'Back to your point'], 'No filler and no apology. Plain and steady.'),
  T('disagree', 'Disagree with respect', [60, 90], 'Your manager wants something you think is a mistake. Say so.', ['What you both want', 'Your worry', 'The evidence', 'Another option'], 'Start with what you share. Keep your voice low and slow.'),
  T('sceptic', 'Win over a sceptic', [90, 150], 'Someone thinks your project is a waste of money. Change their mind.', ['Their view, fairly', 'What they may not know', 'One story', 'A small next step'], 'State their view better than they did. Then they’ll listen to yours.'),
  T('chart', 'Talk us through a chart', [60, 120], 'Describe a chart from your work without showing it.', ['What it shows', 'The one thing to notice', 'Why it happened', 'What we do next'], 'Give each number its own breath.'),
  T('toast', 'A toast', [45, 90], 'Raise a glass to someone who helped you.', ['How you met', 'One specific moment', 'What it says about them', 'The toast'], 'One true moment beats five compliments. Smile. We can hear it.'),
  T('persuade', 'Change a habit of ours', [90, 150], 'Persuade us to stop doing something we do every day.', ['Hook', 'The hidden cost', 'A better way', 'Proof', 'Start tomorrow'], 'Use one “not this, but that” line. Make it the line we remember.'),
  T('full', 'Your three-minute talk', [150, 210], 'Give the talk you’d want to be known for.', ['Hook', 'Why it matters', 'Point one', 'Point two', 'Point three', 'A story', 'Your last line'], 'Record it twice. Watch the first with the sound off and look at your hands and eyes.'),
];

const D = (title, art, speak, talk, challenge) => ({ title, art, speak, talk, challenge: !!challenge });
export const PROGRAM = [
  { name: 'Be understood', goal: 'Clear sounds at a steady pace.', days: [
    D('Your starting point', 'ar-lips', 'pause-intro', 'intro'), D('Finish your words', 'ar-ends', 'pause-power', 'routine'), D('Paint a picture', 'ar-tip', 'pace-numbers', 'place'), D('Silence beats “um”', 'ar-long', 'pause-filler', 'job'), D('Teach one thing', 'ar-clusters', 'sp-breath', 'teach', 1)] },
  { name: 'Sound alive', goal: 'Melody, stress and energy.', days: [
    D('Let your voice climb', 'ar-vowels', 'melody-list', 'recommend'), D('Pick the word that matters', 'ar-back', 'stress-move', 'opinion'), D('Story voice', 'ar-ladder', 'melody-story', 'mistake'), D('Change your speed', 'ar-shells', 'pace-contrast', 'annoys'), D('Tell a true story', 'ar-read', 'face-smile', 'changed', 1)] },
  { name: 'Make it clear', goal: 'One idea, in an order people can follow.', days: [
    D('Your point in one line', 'ar-ends', 'sp-point', 'oneidea'), D('Answer first', 'ar-peter', 'sp-prep', 'home'), D('The rule of three', 'ar-clusters', 'sp-three', 'city'), D('Plain words', 'ar-long', 'sp-plain', 'simple'), D('Three points, one talk', 'ar-red', 'sp-sign', 'three', 1)] },
  { name: 'Open and close', goal: 'Win attention early and be remembered.', days: [
    D('Open with a question', 'ar-vowels', 'sp-hookq', 'question'), D('Open with a number', 'ar-tip', 'sp-hooknum', 'number'), D('Open inside a story', 'ar-ladder', 'sp-hookstory', 'scene'), D('Earn your last line', 'ar-back', 'sp-close', 'ending'), D('Pitch it', 'ar-shells', 'sp-ask', 'pitch', 1)] },
  { name: 'Hold the room', goal: 'Questions, pushback and mistakes.', days: [
    D('Think before you answer', 'ar-read', 'sp-think', 'weakness'), D('Hold your price', 'ar-peter', 'talk-interject', 'price'), D('“I don’t know”', 'ar-clusters', 'sp-dontknow', 'unknown'), D('Disagree well', 'ar-long', 'talk-deeper', 'disagree'), D('Win over a sceptic', 'ar-red', 'sp-recover', 'sceptic', 1)] },
  { name: 'Perform', goal: 'Put it together and see how far you’ve come.', days: [
    D('Bring data to life', 'ar-ends', 'sp-chart', 'chart'), D('Speak from the heart', 'ar-lips', 'melody-really', 'toast'), D('Persuade', 'ar-ladder', 'sp-contrast', 'persuade'), D('The full talk', 'ar-red', 'sp-close', 'full', 1), D('Then and now', 'ar-read', 'pause-intro', 'intro', 1)] },
];

export const QUICK = ['What would you do with an extra hour every day?', 'What’s the best advice you’ve ever ignored?', 'Is it better to be early or to be ready?', 'What should schools teach that they don’t?', 'Which skill will matter most in ten years?', 'What’s something you changed your mind about?',
  'Describe your perfect day off.', 'What makes someone a good listener?', 'Should phones be banned at dinner?', 'What’s the most useful thing you own?', 'Tell us about a teacher you remember.', 'What’s a rule worth breaking?', 'What does success look like to you?', 'What’s harder than it looks?',
  'Which invention would you undo?', 'What did your last failure teach you?', 'Is talent overrated?', 'What’s one tradition you’d keep forever?', 'If you ran your city for a day, what would you change?', 'What’s the kindest thing a stranger did for you?', 'Why do people procrastinate?', 'What should everyone try once?', 'What’s a small thing that makes you happy?', 'Would you rather be liked or respected?'];
