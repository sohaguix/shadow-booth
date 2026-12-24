// The courses. The first one, on public speaking, is also what the 30-day plan teaches. The others are in work.js and life.js.
// A course is { id, name, title, goal, who, pose, modules }: `who` sets the colour (data/cast.js), and a module is { name, goal, lessons }.
//
// To add a lesson, copy one in any of these files. Its fields:
//   id, title    the id is used in links and saved progress, so don't change it later
//   key          the one line to remember. It also appears on the printable checklist
//   why, how     paragraphs, then steps
//   fig          [type, ...data, caption]. The types are in js/figures.js
//   hear         ['pause' | 'pace' | 'ends', script]. Read by the browser's own voice, two ways
//   swap         [[what people often do, what to do instead], …]
//   quiz         [question, [options], index of the right one, why]
//   do           the practice: { drill: unit id }, { talk: talk id } or say(…) for an exercise of its own,
//                which also needs a demo named "l-" plus the lesson's id in data/demos/
//   vids, src    YouTube ids from data/videos.json, and keys of SOURCES
import a from './a.js';
import b from './b.js';
import { interviews, pitches, meetings } from './work.js';
import { stories, conversation, camera, american } from './life.js';
import { gestures, voice } from './body.js';
import { clear, sounds } from './sounds.js';
import { confidence, onspot, persuasion } from './mind.js';
import { warmth, occasions, everyday } from './people.js';

const core = { id: 'speaking', name: 'Public speaking', title: 'Become a better public speaker', goal: 'Voice, pauses, structure, body language and nerves, from the first breath to the last question.', who: 'maya', pose: 'open', modules: [...a, ...b] };
// The groups on the Courses page, in order. The first course stands on its own.
export const COURSE_GROUPS = [
  ['voice', 'Voice and body', 'How you sound and how you look while you speak.'],
  ['english', 'Clear, natural English', 'Sounds, endings and the music of American speech.'],
  ['message', 'Message and nerve', 'What to say, and how to stay steady while you say it.'],
  ['people', 'With people', 'Conversations, occasions and everyday life.'],
  ['work', 'At work', 'Interviews, meetings, pitches and the camera.'],
];
const in_ = (group, list) => list.map(([c, pose]) => ({ ...c, group, pose: pose || c.pose }));
export const COURSES = [{ ...core, group: 'core' }, ...in_('voice', [[gestures], [voice]]), ...in_('english', [[clear], [sounds], [american, 'one']]), ...in_('message', [[confidence], [onspot], [stories, 'heart'], [persuasion]]),
  ...in_('people', [[conversation, 'compare'], [warmth], [occasions], [everyday]]), ...in_('work', [[interviews, 'offer'], [pitches, 'up'], [meetings, 'left'], [camera, 'wave']])];

// The lesson for each day of the 30-day plan. It matches that day's drill or talk.
export const DAY_LESSONS = [
  'practice', 'why-pause', 'endings', 'fillers', 'thought-groups',
  'monotone', 'one-word', 'smile', 'change-pace', 'story',
  'point', 'prep', 'three', 'plain', 'signpost',
  'opening', 'numbers', 'stance', 'ending', 'ask',
  'nerves', 'falling', 'dont-know', 'questions', 'eyes',
  'slides', 'hands', 'contrast', 'before', 'keep-going',
];

export const SOURCES = {
  pause: ['MacGregor, Corley and Donaldson (2010), silent pauses and memory', 'https://research-portal.st-andrews.ac.uk/en/publications/listening-to-the-sound-of-silence-disfluent-silent-pauses-in-spee/'],
  transparency: ['Savitsky and Gilovich (2003), summarised in “Illusion of transparency”', 'https://en.wikipedia.org/wiki/Illusion_of_transparency'],
  mehrabian: ['Mehrabian’s own note on the limits of his numbers, quoted by Temple Law', 'https://law.temple.edu/aer/?p=3022'],
  gesture: ['Hostetter (2011), When do gestures communicate? A meta-analysis', 'https://doi.org/10.1037/a0022128'],
  excited: ['Brooks (2014), Get excited', 'https://pubmed.ncbi.nlm.nih.gov/24364682/'],
  excited2: ['The 2025 repeat study', 'https://reference-global.com/download/article/10.58734/plc-2025-0011.pdf'],
  accent: ['Munro and Derwing, Foreign accent, comprehensibility and intelligibility, redux', 'https://benjamins.com/catalog/jslp.20038.mun'],
  nidcd: ['US National Institutes of Health, Taking care of your voice', 'https://www.nidcd.nih.gov/health/taking-care-your-voice'],
  hoarse: ['US National Institutes of Health, Hoarseness', 'https://www.nidcd.nih.gov/health/hoarseness'],
  applause: ['Bull (2016), a review of applause in political speeches, including Heritage and Greatbatch (1986)', 'https://jspp.psychopen.eu/index.php/jspp/article/download/4951/4951.html?inline=1'],
  redundancy: ['Mayer, Heiser and Lonn (2001), When presenting more material results in less understanding', 'https://doi.org/10.1037/0022-0663.93.1.187'],
  gaze: ['Binetti and others (2016), preferred length of eye contact', 'https://www.bps.org.uk/research-digest/psychologists-have-identified-length-eye-contact-people-find-most-comfortable'],
  rate: ['VirtualSpeech, average speaking rates', 'https://virtualspeech.com/?p=644'],
};
