// The drawn speakers who give the demos. They are made up. Voices are stock voices from Kokoro-82M (Apache 2.0),
// chosen because they end statements on a falling tone. None of them copies a real teacher.
//   back: the colour behind them    on: text on that colour
//   hair: long, short, fade, bun, curls, bob or scarf    wear: crew, shirt, blazer or hoodie
export const CAST = {
  maya: { name: 'Maya', job: 'Product designer', style: 'Warm and steady', voice: 'af_sarah', accent: 'American', back: '#F2B83D', hair: 'long', wear: 'crew', skin: '#C98F68', shade: '#B27A55', tint: '#2B211E', top: '#0F6E6A', edge: '#0A5450' },
  daniel: { name: 'Daniel', job: 'Runs a support team', style: 'Calm and exact', voice: 'am_eric', accent: 'American', back: '#E8785A', hair: 'short', wear: 'blazer', skin: '#EBB995', shade: '#D39D78', tint: '#6A4329', top: '#22344F', edge: '#152338', inner: '#F6F2EA' },
  priya: { name: 'Priya', job: 'Data analyst', style: 'Bright and clear', voice: 'af_kore', accent: 'American', back: '#F1C4CC', hair: 'bun', wear: 'shirt', skin: '#A86F47', shade: '#8F5B38', tint: '#1C1413', top: '#B72F49', edge: '#8E2137', glasses: 1 },
  kofi: { name: 'Kofi', job: 'Engineering manager', style: 'Low and unhurried', voice: 'am_onyx', accent: 'American', back: '#2F7A63', on: '#FFFFFF', hair: 'fade', wear: 'crew', skin: '#7A4B30', shade: '#643B24', tint: '#17100E', top: '#F0C04A', edge: '#CF9C26', beard: 1 },
  amina: { name: 'Amina', job: 'Journalist', style: 'Quiet, with long pauses', voice: 'af_aoede', accent: 'American', back: '#9CC4E4', hair: 'scarf', wear: 'crew', skin: '#C08A61', shade: '#A9754F', tint: '#F3E7D3', fold: '#DCC9A9', top: '#2C4A86', edge: '#1E3566' },
  leo: { name: 'Leo', job: 'Teacher', style: 'Quick and friendly', voice: 'am_fenrir', accent: 'American', back: '#BFD06B', hair: 'curls', wear: 'hoodie', skin: '#D9A27A', shade: '#C08A62', tint: '#3A2418', top: '#D2562B', edge: '#A9411D' },
  grace: { name: 'Grace', job: 'Makes videos', style: 'Crisp and playful', voice: 'bf_isabella', accent: 'British', back: '#CDBBEA', hair: 'bob', wear: 'blazer', skin: '#F0C6A8', shade: '#DBAA8A', tint: '#B9B4B0', top: '#4A3A79', edge: '#34285A', inner: '#F6F2EA', glasses: 1 },
};
const TALKS = { daniel: 'opinion price weakness pitch sceptic', kofi: 'persuade oneidea disagree unknown', priya: 'chart simple number city', amina: 'changed scene ending toast', leo: 'annoys recommend', grace: 'question home' };
const LESSONS = { iv: 'daniel', pt: 'priya', mt: 'kofi', st: 'amina', cv: 'leo', cm: 'grace', us: 'maya' };
const byTalk = Object.fromEntries(Object.entries(TALKS).flatMap(([who, ids]) => ids.split(' ').map(id => [id, who])));
export const castOf = id => byTalk[id] || LESSONS[/^l-(iv|pt|mt|st|cv|cm|us)-/.exec(id)?.[1]] || 'maya';
