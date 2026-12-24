// Photos of real speakers for covers and cards. They are the pictures YouTube shows for these videos: the browser loads them from there.
//   [video, which picture (0 the cover, 1 to 3 a moment from the video), who is in it]
const P = {
  treasure: ['eIho2S0ZahI', 0, 'Julian Treasure'], pink: ['rrkrvAUbU9Y', 0, 'Dan Pink'], vinh: ['vb8WJgRAKUU', 2, 'Vinh Giang'], vinhMic: ['npLIqF8t2Lo', 2, 'Vinh Giang'], vinhCalm: ['hIFCxzdSGfU', 2, 'Vinh Giang'], vinhTalk: ['45ajSk2Nunk', 3, 'Vinh Giang'],
  rachel: ['XWNySmK01fg', 2, 'Rachel Smith'], rachelJaw: ['IFlAxjA4_nA', 1, 'Rachel’s English'], rachelTune: ['p8DJFNjZiIM', 2, 'Rachel Smith'], hadar: ['5w3VW41eDBs', 2, 'Hadar Shemesh'],
  cuddy: ['Ks-_Mh1QhMc', 0, 'Amy Cuddy'], levitin: ['8jPQjjsBbIc', 0, 'Daniel Levitin'], adichie: ['D9Ihs241zeg', 0, 'Chimamanda Ngozi Adichie'], stevenson: ['c2tOp7OxyQ8', 0, 'Bryan Stevenson'], headlee: ['R1vskiVDwl4', 2, 'Celeste Headlee'],
  marshall: ['y66YKWz_sf0', 2, 'Melissa Marshall'], marshallStage: ['y66YKWz_sf0', 0, 'Melissa Marshall'], abrahams: ['1bdKVv5iyEQ', 0, 'Matt Abrahams'], abrahamsOpen: ['UZ__0sD0Og4', 2, 'Matt Abrahams'], phillips: ['Iwpi1Lm6dFo', 0, 'David JP Phillips'], phillipsWide: ['Iwpi1Lm6dFo', 2, 'David JP Phillips'],
  grant: ['fxbCHn6gE3U', 0, 'Adam Grant'], lyon: ['U1O3UFeCEeU', 2, 'Alexander Lyon'], lyonCam: ['8OGDhlUvSK4', 2, 'Alexander Lyon'], edwards: ['cef35Fk7YD8', 2, 'Vanessa Van Edwards'], duckworth: ['H14bBuluwB8', 0, 'Angela Lee Duckworth'],
  mcgonigal: ['RcGyVTAoXEU', 0, 'Kelly McGonigal'], smith: ['Yh9B6mHqvug', 2, 'Ramona J. Smith'], anderson: ['-FOCpMAww28', 0, 'Chris Anderson'], sinek: ['qp0HIF3SfI4', 0, 'Simon Sinek'], cain: ['c0KYU2j0TM4', 0, 'Susan Cain'], urban: ['arj7oStGLkU', 2, 'Tim Urban'],
};
const pick = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, P[v]]));
export const COURSE_PICS = pick({
  speaking: 'treasure', gestures: 'pink', voice: 'vinh', clear: 'rachelJaw', sounds: 'rachel', american: 'hadar', confidence: 'cuddy', onspot: 'levitin', stories: 'adichie', persuasion: 'stevenson', conversation: 'headlee', warmth: 'marshall',
  occasions: 'anderson', everyday: 'rachelTune', interviews: 'abrahams', pitches: 'phillips', meetings: 'grant', 'on-camera': 'lyonCam',
});
export const AREA_PICS = pick({ voice: 'vinhCalm', articulation: 'rachelJaw', pronunciation: 'rachel', delivery: 'stevenson', body: 'edwards', message: 'sinek', story: 'adichie', people: 'headlee', nerve: 'mcgonigal' });
export const KIND_PICS = pick({ hands: 'vinh', body: 'edwards', eyes: 'marshall', voice: 'vinhMic', sound: 'rachelJaw', accent: 'hadar', delivery: 'vinhTalk', message: 'sinek', story: 'urban', people: 'headlee', nerve: 'mcgonigal' });
export const TEMPLATE_PICS = ['duckworth', 'grant', 'abrahamsOpen', 'cain', 'phillipsWide', 'marshallStage', 'smith', 'lyon'].map(k => P[k]);
export const LINEUP = ['treasure', 'edwards', 'vinh', 'duckworth', 'pink', 'rachel', 'cuddy'].map(k => P[k]);
export const DAILY = ['pink', 'cuddy', 'treasure', 'mcgonigal', 'abrahams', 'duckworth', 'vinh', 'stevenson', 'edwards', 'phillips', 'marshallStage', 'grant'].map(k => P[k]);
export const QUICK_PIC = P.levitin;
