// Real speakers to study. Their videos stay on YouTube: the booth only stores titles, lengths and line timings.
//
// To add a teacher, add an entry here, then run scripts/add_video.py for each of their videos.
//   group    voice (speaking skills) or english (pronunciation and fluency)
//   learn    what to copy from them    how   how to use their videos
export const TEACHERS = {
  vinh: { name: 'Vinh Giang', short: 'Vinh', group: 'voice', accent: 'Australian', handle: '@askvinh', cover: '', about: 'Teaches voice, storytelling and body language, and demonstrates every point as he makes it.', learn: ['Big changes in volume and speed', 'Hands that draw the idea', 'Long, calm pauses'], how: 'Copy his energy and timing. For American vowels, copy an American speaker.' },
  lyon: { name: 'Alexander Lyon', short: 'Alexander Lyon', group: 'voice', accent: 'American', handle: '@Alexanderlyon', cover: 'U1O3UFeCEeU', about: 'Short, practical lessons on presentations, meetings and difficult conversations at work.', learn: ['One clear point per video', 'Numbered lists you can follow', 'A steady, friendly pace'], how: 'Watch how he opens. The first two sentences tell you what you’ll get.' },
  abrahams: { name: 'Matt Abrahams', short: 'Matt Abrahams', group: 'voice', accent: 'American', handle: '@ThinkFastTalkSmart', cover: 'HAnw168huqA', about: 'Teaches at Stanford’s business school and hosts Think Fast Talk Smart, about speaking without preparation.', learn: ['Simple structures for unplanned answers', 'Questions that bring the audience in', 'Calming your nerves'], how: 'Pause after a question he asks, answer it aloud, then listen to his answer.' },
  charisma: { name: 'Charisma on Command', short: 'Charisma on Command', group: 'voice', accent: 'American', handle: '@CharismaonCommand', cover: 'k8GvTgWtR7o', about: 'Breaks down clips of well-known people to show why they hold attention.', learn: ['First impressions', 'Warmth and humour', 'Telling a story in a conversation'], how: 'Watch the clip once before the explanation, and guess what they’ll point out.' },
  toastmasters: { name: 'Toastmasters International', short: 'Toastmasters', group: 'voice', accent: 'Many accents', handle: '@Toastmasters', cover: '7Tev43VNRIc', about: 'Speech club with members around the world. It films its world championship, with winning speeches of about seven minutes.', learn: ['A complete speech in seven minutes', 'Using the whole stage', 'Endings that return to the opening'], how: 'Watch a winning speech twice: once for the story, once with the sound off.' },
  american: { name: 'Rachel’s English', short: 'Rachel', group: 'english', accent: 'American', handle: '@rachelsenglish', cover: '', about: 'Explains American sounds, stress and linking slowly, with close-ups of the mouth.', learn: ['Mouth position for each sound', 'Stress and reductions', 'Linking words together'], how: 'Stay on one line until your melody matches, then move on.' },
  hadar: { name: 'Hadar Shemesh', short: 'Hadar', group: 'english', accent: 'American', handle: '@hadar.shemesh', cover: '5w3VW41eDBs', about: 'Learned English as a second language and teaches the American accent from that side.', learn: ['Intonation that shows feeling', 'Rhythm drills', 'Confidence in a second language'], how: 'Do her drills at the same time as she does, then record one line alone.' },
  soundsam: { name: 'Sounds American', short: 'Sounds American', group: 'english', accent: 'American', handle: '@SoundsAmerican', cover: '9b-UIkuwOdU', about: 'One short video for each American sound, with diagrams of the tongue and lips.', learn: ['Where the tongue goes', 'Sounds that are easy to mix up', 'Practice words for every sound'], how: 'Watch before a pronunciation unit, with a mirror next to you.' },
  jennifer: { name: 'English with Jennifer', short: 'Jennifer', group: 'english', accent: 'American', handle: '@Englishwithjennifer', cover: 'VPh87GoS63c', about: 'A classroom teacher who explains stress, intonation and fast speech in small steps.', learn: ['Rising and falling tones', 'Linking in fast speech', 'Phrases for real situations'], how: 'Repeat each example twice: once with her, once after her.' },
  emma: { name: 'mmmEnglish', short: 'Emma', group: 'english', accent: 'Australian', handle: '@mmmEnglish_Emma', cover: 'iDN4dJTNwbU', about: 'Emma records longer texts for you to shadow, and leaves space for you to speak.', learn: ['Shadowing whole paragraphs', 'Fluent small talk', 'Tongue twisters'], how: 'Speak half a second behind her. Don’t stop when you miss a word.' },
  bbc: { name: 'BBC Learning English', short: 'BBC', group: 'english', accent: 'British', handle: '@bbclearningenglish', cover: 'mV_CEIroJs8', about: 'Very short films on British pronunciation and English at work.', learn: ['Linking and dropped sounds', 'Understanding fast speech', 'Interview and pitch phrases'], how: 'Good for a two-minute warm-up. The accent is British.' },
};

// Talks worth studying. `study` says what to look for.
const T = (id, who, title, topic, ...study) => ({ id, who, title, topic, study });
export const GREAT_TALKS = [
  T('8S0FDjFBj8o', 'Will Stephen', 'How to sound smart in your TEDx talk', 'Delivery', 'The talk has no content at all, on purpose. Everything you enjoy is delivery.', 'List the tricks he names, then find them in any other talk here.'),
  T('eIho2S0ZahI', 'Julian Treasure', 'How to speak so that people want to listen', 'Voice', 'He shows each part of the voice toolbox while he names it. Copy him line by line.', 'Do the warm-up at the end with him, standing.'),
  T('UF8uR6Z6KLc', 'Steve Jobs', 'Stanford commencement address, 2005', 'Structure', 'He says how many stories there will be, and that’s the whole structure.', 'He reads it from paper. Notice how plain the words are.'),
  T('KxDwieKpawg', 'Andrew Stanton', 'The clues to a great story', 'Story', 'He opens with a joke that is also an example of the lesson.', 'Write down what he says every story must make you do.'),
  T('hVimVzgtD6w', 'Hans Rosling', 'The best stats you’ve ever seen', 'Slides', 'He talks about moving data like a sports commentator. Listen to his speed change.', 'He walks into the picture and points. Nobody has to search the slide.'),
  T('arj7oStGLkU', 'Tim Urban', 'Inside the mind of a master procrastinator', 'Story', 'He gives an idea a face, and then the talk is about a character.', 'Notice the moment it stops being funny, and how he slows down for it.'),
  T('D9Ihs241zeg', 'Chimamanda Ngozi Adichie', 'The danger of a single story', 'Story', 'She builds one idea from several small stories. Count them.', 'Listen for the title phrase, and how often it comes back.'),
  T('qp0HIF3SfI4', 'Simon Sinek', 'How great leaders inspire action', 'Structure', 'One drawing on a flip chart carries the whole talk.', 'Listen for the sentence he repeats. Repetition is why you remember it.'),
  T('c2tOp7OxyQ8', 'Bryan Stevenson', 'We need to talk about an injustice', 'Story', 'No slides. Watch how long he stays with his grandmother’s story before the argument.', 'He gets quieter, not louder, for the serious parts.'),
  T('iCvmsMzlF7o', 'Brené Brown', 'The power of vulnerability', 'Connection', 'She jokes about herself first, so the audience trusts her with the serious part.', 'It sounds like a conversation. Note the words she’d use with a friend.'),
  T('iG9CE55wbtY', 'Ken Robinson', 'Do schools kill creativity?', 'Connection', 'He stands almost still and uses no slides. The timing does the work.', 'Count the seconds he waits after a joke.'),
  T('c0KYU2j0TM4', 'Susan Cain', 'The power of introverts', 'Connection', 'A quiet speaker who never tries to be a loud one.', 'She brings a suitcase on stage. Notice when she returns to it.'),
  T('UyyjU8fzEYU', 'Jill Bolte Taylor', 'My stroke of insight', 'Delivery', 'She relives the morning with her whole body and different voices.', 'Notice the prop, and how the room reacts to it.'),
  T('rrkrvAUbU9Y', 'Dan Pink', 'The puzzle of motivation', 'Structure', 'He opens with a confession, then argues like a lawyer.', 'List his evidence. Each piece gets one simple sentence at the end.'),
  T('fLJsdqxnZb0', 'Shawn Achor', 'The happy secret to better work', 'Delivery', 'Very fast, and still easy to follow. Find out where he pauses.', 'The opening story about his sister sets up the whole argument.'),
  T('H14bBuluwB8', 'Angela Lee Duckworth', 'Grit: the power of passion and perseverance', 'Structure', 'A complete talk in six minutes: a job, a question, an answer, a request.', 'She says what she doesn’t know. Notice how that builds trust.'),
  T('-vZXgApsPCQ', 'Jia Jiang', 'What I learned from 100 days of rejection', 'Story', 'He plays the small, scared version of himself, and we’re on his side.', 'He shows the video of the moment instead of describing it.'),
  T('fxbCHn6gE3U', 'Adam Grant', 'The surprising habits of original thinkers', 'Structure', 'He starts with his own bad decision.', 'Each point has one story and one line to remember.'),
  T('RcGyVTAoXEU', 'Kelly McGonigal', 'How to make stress your friend', 'Connection', 'She starts with a confession and asks for hands in the air.', 'Useful before you speak: she suggests a new way to read a racing heart.'),
  T('8jPQjjsBbIc', 'Daniel Levitin', 'How to stay calm when you know you’ll be stressed', 'Structure', 'He starts in the middle of a cold night. No introduction.', 'One personal story leads to one practical method.'),
  T('R1vskiVDwl4', 'Celeste Headlee', '10 ways to have a better conversation', 'Connection', 'Ten points in under twelve minutes. Notice how she keeps you counting.', 'Choose one of the ten and use it today.'),
  T('cef35Fk7YD8', 'Vanessa Van Edwards', 'You are contagious', 'Body language', 'She tests ideas on the audience as she goes.', 'Watch her hands with the sound off.'),
  T('Ks-_Mh1QhMc', 'Amy Cuddy', 'Your body language may shape who you are', 'Body language', 'The personal story near the end is the strongest part. Notice how she lets the feeling show.', 'Later studies didn’t confirm the hormone effect she describes, so study the delivery, not that claim.'),
  T('K0pxo-dS9Hc', 'David JP Phillips', 'The 110 techniques of communication and public speaking', 'Delivery', 'He demonstrates each technique as he names it. Pause and copy a few.', 'Pick two for your next talk. Not ten.'),
  T('Iwpi1Lm6dFo', 'David JP Phillips', 'How to avoid death by PowerPoint', 'Slides', 'He tests your memory during the talk to prove his point.', 'Use his rules on one slide you already have.'),
  T('Nj-hdQMa3uA', 'David JP Phillips', 'The magical science of storytelling', 'Story', 'He makes you feel something first and explains it afterwards.', 'Retell one of his stories in thirty seconds.'),
  T('1nYFpuc2Umk', 'Nancy Duarte', 'The structure of the greatest communicators', 'Structure', 'She draws the shape of famous speeches: how things are, then how they could be.', 'Look for that shape in your own next talk.'),
  T('-FOCpMAww28', 'Chris Anderson', 'TED’s secret to great public speaking', 'Structure', 'One idea, built in the listener’s mind step by step.', 'Say the one idea of your next talk in a sentence.'),
  T('y66YKWz_sf0', 'Melissa Marshall', 'Talk nerdy to me', 'Slides', 'Four minutes on explaining science without special words.', 'Write down what she says about bullet points, then check your own slides.'),
  T('Unzc731iCUY', 'Patrick Winston', 'How to speak', 'Structure', 'An hour at MIT on how to give a lecture. Start with the first ten minutes.', 'He begins with a promise: what you’ll know by the end.'),
];
export const TALK_TOPICS = ['Structure', 'Story', 'Delivery', 'Connection', 'Body language', 'Slides', 'Voice'];

// Three ways to study any talk.
export const WATCH = [
  ['Sound off', 'Watch two minutes with no sound. Where do the hands rest, and when do they move?'],
  ['Picture off', 'Listen to two minutes without looking. Count the pauses longer than a second.'],
  ['One line', 'Choose one line you like. Shadow it until your melody follows theirs.'],
];
