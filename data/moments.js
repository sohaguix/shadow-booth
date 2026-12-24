// Real speakers, exact moments. Each row is a few seconds of a video that shows one skill, played in YouTube's own player.
//   id | video | from | to | skills it shows | title | what to watch | what to try
// Every time was checked against the picture and the words. `KIND` groups them on the screen.
const ROWS = `
# hands: Gesture dictionary
g-three | -3au6ipjckU | 2.6 | 5.2 | gestures,structure | Three things | Each thing gets its own place in the air. | Say “first, second, third” and put each one in a new spot.
g-up | -3au6ipjckU | 5.2 | 7.3 | gestures,energy | Going up | One flat hand climbs in steps, higher than the head. | Say “every month, it grew” and climb.
g-down | -3au6ipjckU | 7.3 | 9 | gestures | Going down | The same steps, downwards, at the same calm speed. | Say “and then sales dropped”.
g-open | -3au6ipjckU | 9 | 10.7 | palms,openbody,warmth | Open palms | Palms up, arms wide, nothing hidden. It invites people in. | Say “what do you think?” with your palms up.
g-firm | -3au6ipjckU | 10.7 | 12.3 | palms,sure,closing | Firm palms | Palms down, pressing slowly. It says: this is decided. | Say “that’s the plan” and press down.
g-count | -3au6ipjckU | 12.3 | 15 | gestures,structure | Counting | The hands stay at chest height, where people can see the fingers. | Count your three points on your fingers.
g-time | -3au6ipjckU | 15 | 18 | gestures,scene | Past and future | One side is then, the other side is next. | Say “five years ago” on one side and “next year” on the other.
g-mind | -3au6ipjckU | 18 | 20.2 | gestures,face,energy | Mind blown | The hands burst from the head, and the face joins in. | Say “I couldn’t believe it” with your whole face.
g-unsure | -3au6ipjckU | 33.3 | 35.3 | gestures,face | Not sure | The shoulders and palms go up together. | Say “it could go either way”.
g-happy | -3au6ipjckU | 38.3 | 40.5 | gestures,energy | A big win | Both arms go all the way up. Half a gesture looks like half a feeling. | Say “we did it!” with full arms.
g-think | 2Uii4OGXg6A | 2.4 | 5.2 | gestures,face | Thinking | A hand near the chin and the eyes away: people wait for you. | Say “let me think” and take two real seconds.
g-clear | 2Uii4OGXg6A | 8.5 | 10 | gestures | It became clear | The hand sweeps away from the eyes. | Say “suddenly I saw it”.
g-puzzled | 2Uii4OGXg6A | 10 | 11.1 | gestures,face | Confused | The hands circle each other, like a knot. | Say “nobody knew what was going on”.
g-grow | 2Uii4OGXg6A | 11.1 | 12.7 | gestures | Expanding | The hands start together and open wide. | Say “it spread across the city”.
g-small | 2Uii4OGXg6A | 12.7 | 15.3 | gestures | Something small | Finger and thumb show the size, near the face. | Say “one tiny detail”.
g-stop | 2Uii4OGXg6A | 18.8 | 19.8 | gestures,interrupt | Stop | One flat palm, held still. The stillness does the work. | Say “hold on” with one still hand.
g-idea | 2Uii4OGXg6A | 19.8 | 21.4 | gestures,energy | I have an idea | The hand goes up quickly, above the shoulder. | Say “here’s an idea”.
g-thanks | 2Uii4OGXg6A | 21.4 | 23 | gestures,warmth | Thank you | A hand on the chest and a small bow of the head. | Say “that means a lot to me”.
g-choice | 2Uii4OGXg6A | 27 | 29.8 | gestures,persuasion | A choice | One option in each hand, as if weighing them. | Say “we can wait, or we can start today”.
g-link | 2Uii4OGXg6A | 29.8 | 31.4 | gestures,meaning | A connection | The fingers hook together. | Say “these two problems are linked”.
g-home-in | 2Uii4OGXg6A | 38.7 | 41.8 | gestures,emphasis | Drive the point home | One firm movement on one word, then still. | Pick your key word and land one gesture on it.
# body: Hands, posture and movement
b-home | UZ__0sD0Og4 | 236 | 282 | home,nerves | Where hands rest, high and low | Too low looks shy, too high looks scared. The belly button is right. | Rest your hands at your belly button and say three sentences.
b-five | K0pxo-dS9Hc | 119 | 166 | movement,pause,volume | Five small moves | A step forward, a tilt of the head, a slower line, a lower body, a silence. Each one changes the room. | Say one line, step forward on the key word, and stop.
b-closed | K0pxo-dS9Hc | 227 | 254 | openbody,home | Closed, then open | A warm welcome with closed hands doesn’t feel warm. | Say your first line with your hands closed, then open.
b-useful | K0pxo-dS9Hc | 387 | 402 | gestures | Give your hands a job | Better, worse, one to five. Each gesture means something. | Tell someone about your week with three useful gestures.
b-opposite | K0pxo-dS9Hc | 425 | 469 | gestures,openbody | When hands disagree | The words are happy and the hands are not. You believe the hands. | Try it once. It’s hard, and that’s the lesson.
b-hidden | cef35Fk7YD8 | 118 | 163 | openbody,palms | Hidden hands | Hands behind the back make people uneasy, until they come out again. | Keep your hands where people can see them for a whole call.
b-match | cef35Fk7YD8 | 257 | 289 | gestures,data | Big words, small hands | “Huge” with tiny hands gets a laugh. Then the gesture fits, and it works. | Say “a really big idea” both ways.
b-rest | 53HTS-gxD9w | 19 | 44 | home | Where hands rest | By the side feels strange but looks calm. At the navel looks calm too. | Stand like this and speak for 30 seconds.
b-high | 53HTS-gxD9w | 45 | 57 | home,openbody | A few inches change everything | Hands too high lift the shoulders. Lower hands relax the whole body. | Try both in a mirror and feel your shoulders.
b-trex | 53HTS-gxD9w | 81 | 101 | gestures,openbody | Tight arms | Elbows glued to the body look like protection. | Say one line with tight arms, then one with free elbows.
b-reach | 53HTS-gxD9w | 101 | 122 | gestures,openbody | Reach out | The elbows leave the body, so the gesture goes towards people. | Imagine a small ball under each arm.
b-box | 53HTS-gxD9w | 186 | 212 | gestures,movement | In, then out | A gesture can start in front of the chest, but it doesn’t live there. | Bring a gesture in for “me” and out for “you”.
b-steeple | PtBIFXgsr2I | 4 | 32 | home,palms | The finger triangle | Used all the time, this one can look like scheming. | Film a minute and count how often you do it.
b-touch | T5jDc-bMz40 | 0 | 35 | home,eyes | Hands on the face | Touching hair, face or rings calms you, but people read it as nerves. | Film a minute and count the touches.
b-palms | WS7cTpF3204 | 0 | 28.5 | palms,warmth,smalltalk | Palms up in conversation | Palms up and open make people want to answer. | Ask a question with both palms up.
b-verbs | _RQEbSjLLfA | 26 | 60 | gestures,scene | Act out the verbs | Push, pull, walk: the hands do what the words say. | Tell a story and act out three verbs.
b-monotone | _KMQejFln2U | 0 | 17.5 | gestures,melody | A flat body makes a flat voice | The same line five times. As the body wakes up, so does the voice. | Say one line at level 1, then at level 5.
b-voicehands | 0UVPmZvlaWc | 0 | 46 | gestures,melody,fillers | Free hands, better speech | One gesture repeated is like one note repeated. | Tell a story sitting on your hands, then free them.
b-before-after | KtXNcuDICw8 | 0 | 26 | face,gestures,openbody | Without, then with | The same words twice. Watch the hands, the face and the space used. | Record one line both ways and compare.
b-scale | 93USKA1FG0I | 0 | 24 | openbody,eyes,face | Four dials | Posture, eyes, hands and face go up one at a time. | Turn up one dial per day this week.
b-tall | vb8WJgRAKUU | 571 | 600 | stance,openbody,sure | How confident looks | Feet under the shoulders, head high, elbows free, and using the space. | Stand like this for your next call.
b-shoulders | UZ__0sD0Og4 | 287 | 312 | gestures,openbody | Wider than your shoulders | The same words, small and then wide. Wide looks like you mean it. | Say “we’re an open team” with wide arms.
b-confident | J3BFof2monw | 0 | 41 | openbody,shy,nerves | Act it, then feel it | The body changes first and the feeling follows. | Speak for one minute as your most confident self.
b-shape | Yh9B6mHqvug | 118 | 150 | gestures,scene | Show the distance | One arm far away and one hand on the heart: two ideas in one gesture. | Show how far you live from your parents.
b-size | -3ywrgCA-1I | 112 | 139 | gestures,data | Show the size | Cupped hands turn “small” into something you can see. | Describe your phone with your hands only.
b-back | K0pxo-dS9Hc | 258 | 296 | stance,movement,opening | Back away or stand still | The same welcome, walking backwards and then standing still with open arms. | Say “good evening, everyone” without moving your feet.
b-locked | K0pxo-dS9Hc | 328 | 372 | home,gestures | Hands that got stuck | Pockets, prayer, fig leaf, horse rider. Find the one you do. | Name your own habit, then let your hands hang.
b-areas | cef35Fk7YD8 | 218 | 232 | gestures,structure,movement | A big idea in three parts | One wide gesture for the idea, then one place for each part. | Say “it comes down to three things” like this.
b-nerves | Yh9B6mHqvug | 69 | 92 | home,nerves,stance | What nerves look like | Shifting weight, touching glasses, wringing hands, tugging at clothes. | Film one minute and look for these four.
b-nothing | 8S0FDjFBj8o | 44 | 104 | gestures,pause,face | It’s all delivery | He has nothing to say, and you can’t stop watching. Look at what he does instead. | Read a shopping list as if it were a great talk.
# eyes: Eyes and face
e-three | J16YsLVQYoE | 0 | 45 | eyes | Scan, stare or connect | Three kinds of eye contact. Only the last one feels right. | Hold for seven to ten seconds, look away for one, come back.
e-trust | vggO14Bkjeg | 0 | 20 | eyes,sure | What avoiding looks like | Eyes down or darting read as doubt, even when you’re sure. | Finish your last three words on somebody’s eyes.
e-listen | nwEj3oyrTnQ | 0 | 47 | listen,face,eyes | Listen with your face | The hands rest. The eyes and the eyebrows answer. | Listen for a minute and react without a word.
e-group | 8OGDhlUvSK4 | 180 | 215 | eyes,movement | Eyes in a group | Three to five seconds each, all round the room. | In your next meeting, finish each sentence on a new person.
e-seated | 1bdKVv5iyEQ | 0 | 73 | camera,openbody,home | Strong while sitting | Lean in a little, feet flat, hands on the table. | Try it in your next video call.
e-four | K0pxo-dS9Hc | 752 | 812 | face,eyes,pause | Four signals in five seconds | Eyes up, a breath in, a real smile, a small laugh. All before a word is said. | Breathe in, smile with your eyes, and only then speak.
# voice: Voice
v-breathe | hIFCxzdSGfU | 247 | 285 | breath,nerves | Belly breathing | The belly and ribs move. The shoulders stay down. | Do the three breaths together with Vinh.
v-hiss | so9l8homNCE | 123 | 170 | breath,stamina | The hiss | Ten seconds of even air. Even air makes an even voice. | Hiss for ten seconds, three times.
v-yawn | BEuwA7Cbbuc | 224 | 262 | resonance | Speak from a yawn | The start of a yawn opens the back of the mouth, and the sound gets rounder. | Start to yawn, then say “hello, everyone”.
v-loud | ISo4_285iMg | 0 | 88 | projection,shy | From a three to a six | Hear the same person get louder, step by step. | Say one line at 3, 5 and 7 out of 10.
v-quiet | vb8WJgRAKUU | 372 | 393 | volume,projection | What a low volume says | The same words at three out of ten sound unsure. | Record one line at 3 and at 6, then compare.
v-shift | y99g1n9ULe0 | 0 | 52 | projection,volume | Change without shocking people | Small steps, so people get used to your new voice. | Go one point louder for a week.
v-piano | du60zB9JvLE | 0 | 36 | melody,tone | Eighty-eight keys | Most of us play five notes. New ones only feel fake at first. | Say “good morning” on a low, a middle and a high note.
v-mono | vb8WJgRAKUU | 425 | 446 | melody,energy | How monotone sounds | One note, no life. You notice it straight away. | Copy the flat line, then say it with life.
v-levels | jliZE_XsHow | 0 | 32 | melody,volume,energy | Five levels of delivery | One sentence, five times, with more life each time. | Copy level 3, then level 5.
v-listen | XOXM-0UEq4w | 0 | 29 | melody,pause,tone | One line, many ways | Only the delivery changes, and so does what you feel. | Say your own first line in three ways.
v-warm | lRmeuno-kvc | 41 | 90 | tone,volume | Loud without anger | More volume needs more melody, or it sounds cross. | Say “are you ready?” loudly and warmly.
v-tone | OxtJpNjHOa4 | 0 | 47 | tone | What or how? | The same notes can be played well or badly. So can words. | Read a dull sentence as if it were good news.
v-uptalk | HEfMwri22SM | 0 | 41 | endings,sure | Uptalk | A famous speech with rising ends. It loses all its force. | Say “my name is …” and let it fall.
v-warmup | kppXsU9hCkI | 0 | 45 | stamina,resonance | Five vocal exercises | Loose lips, steady air. | Do them with the video before your next call.
v-place | eIho2S0ZahI | 289.5 | 304 | resonance | Nose, throat, chest | The voice moves down the body, and it gets more weight each time. | Put a hand on your chest and say your name until it buzzes.
v-pitch | eIho2S0ZahI | 402 | 416 | melody,tone,questions | The same question, two notes | Only the pitch changes, and so does the meaning. | Ask “where did you leave my keys?” both ways.
v-volume | eIho2S0ZahI | 416 | 429 | volume | Loud, then very quiet | You lean in when he gets quiet. | Say your key line more quietly than the rest.
v-six | eIho2S0ZahI | 472 | 536 | stamina,lips,tongue | Six warm-ups before a talk | Arms, lips, tongue, and the siren. The whole room does it. | Do all six with him before your next call.
# sound: Clear sounds
a-jaw | -RG52gGJ9V0 | 0 | 39 | jaw,vowels | Drop your jaw | The mouth opens much more than feels normal. | Say “I’m dropping my jaw more” with a finger on your chin.
a-over | a1baZz4EUv4 | 0 | 60 | lips,jaw,aloud | Overdo it | A tongue twister, slowly, with a huge mouth. | Read for one minute like this every day.
a-pencil | PA6-fU_gMtI | 0 | 52 | lips,tongue,aloud | The pencil trick | The lips have to work harder, so they’re awake afterwards. | Read two lines with a pencil, then two without.
a-tongue | IFlAxjA4_nA | 59 | 124 | tongue | Wake up your tongue | Pointed, relaxed, pointed, and the face stays calm. | Do it ten times in front of a mirror.
a-mumble | vb8WJgRAKUU | 393 | 421 | jaw,speedclear,finals | What mumbling does | Hear how fast confidence drops when the mouth stops moving. | Say one line mumbled, then clear.
a-fast | TV3NQ49vwtQ | 0 | 32 | speedclear,pace | Fast and still clear | The mouth moves more, not less, at speed. | Say your line slowly with a big mouth, then faster.
a-accent | bOELybHE1X8 | 0 | 59 | speedclear,finals | Accent or articulation? | The accent stays the same. Only the clarity changes. | Keep your accent and finish every word.
a-s | J2NDsQgbL-Y | 18 | 52 | clusters | Words that start with S | “Study”, not “e-study”. | Hold the s, then go: ssss-tudy.
a-comf | XWNySmK01fg | 13 | 64 | longwords,stress | Comfortable | Three beats, not four: COMF-ter-ble. | Say it three times slowly, then in a sentence.
a-choc | 8tGA5DunLlw | 0 | 15 | longwords | Chocolate | Two beats: CHOK-lit. | Say “hot chocolate, please”.
a-essay | OD64BrMa4Yc | 0 | 45 | aloud,plain | Written or spoken? | Written sentences sound stiff out loud. | Read a line, look up, and say it in your own words.
a-darkl | O_Yyc85PGwk | 0 | 39 | tongue,finals | The L at the end | The back of the tongue does the work, not the tip. | Say “able, people, feel”.
# accent: American sounds
p-ahaa | EVyiOpMLkH8 | 0 | 42 | vowels | AH and AA | Look at the corners of the lips: relaxed, then wide. | Say “hot, hat, hot, hat”.
p-ship | DuK3A3pBQlc | 122 | 184 | vowels | Ship and sheep | For “sheep”, the lips pull wide and the tongue lifts. | Repeat each pair after Rachel.
p-schwa | 2BmkUa4Mv60 | 31 | 72 | schwa | The laziest vowel | Lips, cheeks and tongue do almost nothing. | Say “sofa” and let the end go soft.
p-bird | Ehn6XixUBKs | 39 | 112 | r,vowels | The R in “bird” | The corners of the lips come in, and the tongue pulls back. | Hold the sound for three seconds: bird.
p-party | RTDsGiHPaEg | 0 | 40 | tflap,r | The T in “party” | It’s a quick tap, close to a D. | Say “party, dirty, forty”.
p-water | 0SqoJip29rw | 78 | 142 | tflap,r | Water | The tongue bounces once and the air never stops. | Say “a bottle of water”.
p-th | nlKNo1TGALA | 163 | 229 | th | TH, close up and slow | Just the tip of the tongue comes through the teeth, and it stays relaxed. | Say “throw, birthday, brother” in a mirror.
p-th2 | nlKNo1TGALA | 28 | 72 | th | Two kinds of TH | One is only air. The other one buzzes. The tongue does the same thing. | Put a hand on your throat and say “think, this”.
p-vw | _C_uw2PaA2w | 0 | 58 | lips | V or W | V: teeth on the lip. W: round lips and no teeth. | Say “very well” slowly.
p-beat | CCpGa_rT2V8 | 0 | 40 | stress | Two kinds of beat | da-DUM or DA-dum. The strong beat is longer. | Tap the beat of your own name.
p-name | oWP9Riq-ZBg | 97 | 142 | stress,emphasis | Your name in a sentence | Your name is longer, louder and higher than the words around it. | Say “my name is …” with the weight on your name.
p-link | m46kt5zJKjc | 0 | 28 | linking | Kicked it | The end of one word starts the next one. | Say “picked it up” as one word.
p-the | qWW5_etSSHI | 0 | 33 | linking | Opened the door | The D doesn’t pop. It slides into “the”. | Say “opened the, closed the, moved the”.
p-rhythm | CVg_YWRVVBs | 0 | 85 | music,stress | The rhythm game | Strong beats are steady, and weak ones squeeze in between. | Clap along with Rachel.
p-serious | p8DJFNjZiIM | 130 | 175 | music,melody | Are you serious? | Up sounds worried. Down sounds like a judgement. | Say it both ways and feel the difference.
p-fastus | kBqxaMiBUUA | 0 | 58 | music,linking | Fast British speech | Small words shrink until you can hardly hear them. | Listen three times before you read the captions.
# delivery: Pauses, pace and emphasis
d-same | K0pxo-dS9Hc | 590 | 641 | pause,groups | One line, with and without pauses | The words are the same. The second one means something. | Say your best line in one breath, then with two silences.
d-paces | K0pxo-dS9Hc | 503 | 547 | pace,energy | Too fast to care | Important words said fast sound unimportant. Silly words said slowly sound important. | Read one paragraph fast, then slow.
d-uh | K0pxo-dS9Hc | 686 | 728 | fillers,pause | “Uh” or silence | The same line with “uh” in it. The power is gone. | Say your last sentence and count to two in silence.
d-toolbox | eIho2S0ZahI | 381 | 402 | pace,pause | Fast, slow, silent | Three speeds in ten seconds, and the last one is no sound at all. | Say one sentence fast, one slowly, then stop for two seconds.
d-pause | 45ajSk2Nunk | 20 | 49 | pause,sure | Hear the silence | The pause comes before the key line, and you lean in. | Put two silent seconds before your best line.
d-nod | fd9s7a-8GfU | 24 | 56 | pause,closing | Pause and nod | A short nod during the silence, and people nod back. | Finish a key idea, wait two seconds and nod.
d-answer | 2UOZrF6koII | 0 | 50 | pause,questions,fillers | Wait before you answer | A quick answer sounds nervous. A pause sounds like thought. | Take one breath before every answer today.
d-um | 45ajSk2Nunk | 98 | 129 | fillers | How “um” sounds from outside | A real student, full of “uh”. Notice what you stop hearing. | Speak for a minute and breathe instead of “um”.
d-period | hUY8DiQgUUg | 113 | 145 | fillers,groups | Say “period” | It sounds silly, and it teaches you to stop at the end of a thought. | Say five sentences and say “period” after each.
d-scale | 2rvzp6nbsGk | 0 | 40 | pace,energy | Fast, then slow | The change of speed catches you, more than the speed itself. | Rush one sentence, then slow right down for the next.
d-attention | oOtUemNfZ3k | 0 | 63 | pace,volume | Clear, but not boring | Too fast loses people. Too slow does too. | Record one line at three speeds.
d-slow | BURvMrq3hmA | 0 | 88 | pace,energy | When slow is too slow | Listen for the moment when it comes alive. | Go two points faster than feels normal.
d-stress | 5w3VW41eDBs | 426 | 475 | emphasis,music | One sentence, many meanings | Move the weight to another word and the meaning changes. | Say “I didn’t say she stole his money” four ways.
d-fuel | PBLQgvu7xlo | 0 | 15 | energy,opening | Use your energy at the start | A rocket burns most of its fuel at take-off. | Give your first ten seconds a bit extra.
d-rehearse | WrFQC8j7SNk | 0 | 63 | energy,aloud | Know it, then feel it | You can only play with words you already know. | Learn your first three lines by heart.
# message: Say it clearly
m-one | pJGt3i6OwZU | 34 | 60 | point | “The one thing is …” | Three words that force you to choose. | Finish the sentence “the one thing is …”.
m-more | 6mQeLT4bwT0 | 0 | 78 | point,plain | More words, less value | The extra words hide the good ones. | Cut your answer in half and say it again.
m-para | CA1Y1z2BIiY | 0 | 73 | structure,thinkfast | A shape for work answers | Listen for each step as it goes by. | Use the shape on a question from this week.
m-321 | Rud-ojwadqE | 28 | 77 | structure,thinkfast,blank | 3, 2, 1 | Three steps, two types, one thing. | Try it on “how do you make good coffee?”.
m-start | 45ajSk2Nunk | 861 | 887 | opening,movement,nerves | Before the first word | Walk to your place, stop, look, smile, then speak. | Practise only the silence before your first line.
m-first | GF3UCIsP9as | 0 | 66 | opening,face | First impressions | People see you, then hear you, and only then follow the words. | Record your first ten seconds and watch them without sound.
m-end | tiAtW0OHdE4 | 0 | 94 | closing | End it properly | “I guess we’re out of time” is a weak ending. | Plan the last sentence of your next meeting.
m-levels | RwrQMyJf_II | 0 | 47 | questions,fillers | Five levels of an answer | The same answer gets shorter, calmer and clearer. | Answer one question twice: messy, then clean.
m-clarify | _dxGTPeOK68 | 0 | 60 | questions,thinkfast | A question you didn’t expect | Pause, ask back, then answer. | Practise saying “do you mean … or …?”.
m-up | npLIqF8t2Lo | 0 | 79 | persuasion,sure | Talking to senior people | Calm and useful, neither small nor pushy. | Prepare one sentence your boss would repeat.
m-slides | i5mYphUoOCs | 196 | 252 | data | Slides that help | Few words on the slide, and your eyes on the people. | Delete half the words on one slide.
# story: Stories
s-coaster | lYVViwnJShk | 0 | 31 | tension,melody | The rollercoaster | Big ups and downs, shown by hand and voice. | Tell a story and mark one high and one low.
s-find | VypBNHp-IDQ | 0 | 28 | find,short | Stories in your phone | One ordinary photo is enough. | Open your photos and tell the story of the fifth one.
s-moves | hDp9hVDL49Y | 0 | 60 | scene,voices | Storytelling that moves people | Watch what the speaker’s face does before the words arrive. | Tell the first ten seconds of a story, and show the place.
s-change | oAProCQjisc | 0 | 53 | meaning | Change what a story means | The facts stay. What they mean is up to you. | Retell a failure as the start of something.
s-act | TsgAYPVgUpc | 0 | 41 | voices,listen,interrupt | Playing the people | A small change of voice, face and place for each person. | Tell a talk between two people and play both.
# people: With people
c-small | m1yh5AeZ4XM | 0 | 89 | smalltalk | Why small talk matters | It’s the warm-up, not the match. | Start one short chat today.
c-thread | Yo1VfYyAtC4 | 0 | 86 | smalltalk,ask | Pull a thread | One answer holds three or four new topics. | Ask about the most interesting word you hear.
c-notice | 8NgvDNiyCk0 | 0 | 54 | ask,warmth | Go one level deeper | Notice when a face lights up, and say so. | Say “you lit up when you said that”.
c-detective | IIlSHATmDqA | 0 | 63 | listen,ask | Be a detective | The body often answers before the words do. | Name one thing you notice, kindly.
c-fast | SNjtVhboPy0 | 0 | 50 | smalltalk,warmth | Connect quickly | Listen for the tone: playful, never pushy. | Prepare one better question than “what do you do?”.
c-join | WELl9bGxrsY | 0 | 33 | join | Joining a group | The same line twice: shy, then easy. | Say “do you mind if I join you?” five times.
c-leave | lQR1XJ8B-Ug | 0 | 33 | join | Leaving politely | Set the end before you begin. | Say “I’ve got ten minutes, and I’d love to hear …”.
c-ramble | sYm7fo_XxeM | 37 | 65 | interrupt,listen | Stop a long talker | Wait for the breath, then step in with interest. | Practise “I’m so glad you said that. Can you …?”.
c-jumpin | dB-MHNhzXDo | 7 | 54 | interrupt,shy | Getting a word in | A sound and a lean, together. | Practise the “oh!” and the lean.
c-hold | _nZUL4bzlZE | 15 | 60 | interrupt,sure | Keep your turn | Ask for the time before you start. | Say “can I have two minutes to finish the idea?”.
c-private | RqDJ_51Mryo | 0 | 63 | hardtalks | Feedback in private | Look at the face of the person who is told off in public. | Move one hard talk into a quiet room.
c-praise | iH0PKQW1Its | 14 | 60 | warmth,ask | A compliment that lands | It ends with a question, so nobody can brush it off. | Praise one detail, then ask how they did it.
c-meet | R-WYkrc6fHg | 0 | 37 | dailyus,smalltalk | First day at work | Short lines, a high start and lots of melody. | Play one part, then the other.
c-down | x92KijxW2iQ | 0 | 60 | dailyus | Everyday American | Listen for the small words that nearly disappear. | Repeat one line until it feels lazy.
# nerve: Nerve
n-shake | X-MctLO2bXg | 0 | 33 | nerves,breath | When your voice shakes | The body shakes first, so move the body. | Do twenty star jumps before you speak.
n-minute | 9i7ucSWgZtk | 0 | 60 | nerves,breath | The minute before | One slow breath changes the whole start. | Practise this minute, not only your talk.
n-them | L5YYWiKKgb4 | 0 | 32 | nerves,shy | It’s about them | Nerves shrink when you think about the people who need this. | Finish: “they need this because …”.
n-stuck | PuaZVQiVrdU | 0 | 68 | blank,fillers | When words get stuck | See what changes when the pressure goes. | Stop, breathe out, and say the last line again.
n-sorry | esuGJQJZYkw | 0 | 53 | sure | Don’t say sorry for small slips | Nobody noticed until the apology. | Make a slip on purpose and just carry on.
n-spot | cSMHPzca8nA | 0 | 57 | thinkfast,structure,blank | Quick answers | A shape gives your brain one path instead of seventeen. | Pick any object and talk about it for 30 seconds.
n-impromptu | V3FD65zbjn8 | 0 | 67 | thinkfast,questions | Why we go blank | Often the question wasn’t clear. | Repeat the question in your own words first.
n-shy | hRV8c9prezk | 49 | 73 | shy | Shy is a habit | You practised one habit. You can practise another. | Choose one small brave thing for today.
n-introvert | LuMpVKDiMss | 0 | 36 | shy,energy | Quiet people on stage | Quiet isn’t weak. Watch the calm. | Speak first once this week.
n-old | vb8WJgRAKUU | 192 | 236 | camera,shy | Sixteen years earlier | Even great speakers started stiff in front of a camera. | Keep your first film. You’ll want it later.
`;
export const KINDS = [];
export const MOMENTS_REAL = ROWS.trim().split('\n').flatMap(l => {
  if (l.startsWith('#')) { const [id, name] = l.slice(2).split(': '); KINDS.push({ id, name }); return []; }
  const [id, video, from, to, skills, name, watch, tryit] = l.split(' | ');
  return [{ id, video, from: +from, to: +to, skills: skills.split(','), name, watch, tryit, kind: KINDS.at(-1).id }];
});
// Portrait videos, which get a taller frame.
export const TALL = new Set('-3au6ipjckU 2Uii4OGXg6A PtBIFXgsr2I T5jDc-bMz40 WS7cTpF3204 _RQEbSjLLfA _KMQejFln2U 0UVPmZvlaWc KtXNcuDICw8 93USKA1FG0I J3BFof2monw J16YsLVQYoE vggO14Bkjeg nwEj3oyrTnQ ISo4_285iMg y99g1n9ULe0 du60zB9JvLE jliZE_XsHow XOXM-0UEq4w OxtJpNjHOa4 kppXsU9hCkI -RG52gGJ9V0 a1baZz4EUv4 PA6-fU_gMtI bOELybHE1X8 8tGA5DunLlw OD64BrMa4Yc O_Yyc85PGwk EVyiOpMLkH8 CCpGa_rT2V8 m46kt5zJKjc qWW5_etSSHI CVg_YWRVVBs kBqxaMiBUUA fd9s7a-8GfU 2UOZrF6koII 2rvzp6nbsGk oOtUemNfZ3k PBLQgvu7xlo WrFQC8j7SNk pJGt3i6OwZU 6mQeLT4bwT0 CA1Y1z2BIiY Rud-ojwadqE GF3UCIsP9as tiAtW0OHdE4 RwrQMyJf_II _dxGTPeOK68 lYVViwnJShk VypBNHp-IDQ oAProCQjisc TsgAYPVgUpc m1yh5AeZ4XM Yo1VfYyAtC4 8NgvDNiyCk0 IIlSHATmDqA SNjtVhboPy0 WELl9bGxrsY lQR1XJ8B-Ug sYm7fo_XxeM dB-MHNhzXDo RqDJ_51Mryo R-WYkrc6fHg x92KijxW2iQ X-MctLO2bXg L5YYWiKKgb4 esuGJQJZYkw cSMHPzca8nA V3FD65zbjn8 hRV8c9prezk LuMpVKDiMss'.split(' '));
// Which moments go with a lesson, a talk or a voice moment. Anything not listed gets the moments of its skill.
export const FOR = Object.fromEntries(`
stance: b-tall b-back b-nerves
hands: b-rest b-high b-home b-locked
gestures: b-useful g-count g-up b-match
palms: b-palms g-open
leaks: b-nerves b-touch
camera: e-seated n-old
gs-home: b-home b-rest b-locked
gs-box: b-shoulders b-reach b-box
gs-number: b-areas g-count g-three
gs-size: b-match g-small g-grow g-up b-size
gs-place: g-time g-choice
gs-palm: b-hidden g-open g-firm b-palms
gs-tics: b-locked b-touch b-steeple
gs-match: b-opposite b-match b-before-after
gs-seat: e-seated
gs-enter: b-back m-start
gs-walk: b-five b-areas
gs-face: e-four e-listen g-mind
gs-eyes: e-three e-group
eyes: e-three e-trust
move: b-five b-back
smile: e-four
body-truth: b-closed b-opposite
breathe-low: v-breathe v-hiss
vt-breath: v-breathe v-hiss
vt-shake: n-shake
sn-ship: p-ship
sn-cat: p-ahaa
sn-cup: p-ahaa
sn-glide: a-jaw
sn-r: p-bird p-water
sn-er: p-bird p-water
sn-th: p-th p-th2
sn-th-words: p-th2 p-th
sn-vw: p-vw
sn-l: a-darkl
sn-silent: a-choc a-comf
iv-video: e-seated e-four
cm-setup: e-seated n-old
cm-lens: e-seated e-trust
four-parts: b-nothing b-before-after
practice: d-rehearse
invisible: n-sorry
pairs: p-vw p-ship
signpost: b-areas g-count
introduce: p-name c-meet
notes: d-rehearse
meetings: m-end
feedback: c-private
keep-going: b-confident n-old
vt-start: v-piano v-levels
vt-record: d-attention
ca-twist: a-over a-fast
ca-mask: a-jaw a-over
us-steps: p-rhythm p-beat
us-relaxed: c-down p-fastus
cf-review: d-um
os-sides: g-choice m-321
pw-question: b-palms d-answer
pw-contrast: g-time g-choice
pw-no: g-stop
wm-calm: d-pause d-nod
wm-humour: s-act
oc-wedding: s-moves s-find
oc-thanks: g-thanks
oc-birthday: g-happy
oc-tribute: d-pause
oc-host: d-fuel m-start
oc-update: m-one
ev-idioms: c-down
ev-soft: c-down
iv-about: p-name m-first
iv-strength: g-home-in
iv-why: m-one
iv-gap: n-sorry
iv-money: d-answer
iv-ask: m-clarify
pt-decision: m-up
pt-answer: m-para g-count
pt-pitch: m-first m-one
pt-handover: g-open
pt-chart: g-up g-down b-size
pt-qa: m-levels d-answer
mt-open: m-start
mt-close: m-end d-nod
intro: p-name c-meet
routine: g-three g-count
place: g-grow b-shape
job: m-one m-more
teach: b-verbs g-count
recommend: g-happy g-home-in
opinion: g-home-in m-one
mistake: s-change s-coaster
annoys: b-monotone v-levels
changed: s-coaster s-act
oneidea: m-one
home: m-more m-one
city: b-shape g-grow
simple: b-size m-more
three: b-areas g-count
question: d-pause b-palms
number: b-size
scene: s-moves s-act
ending: d-nod m-end
pitch: m-first d-fuel
weakness: n-sorry
price: d-answer
unknown: m-clarify d-answer
disagree: g-open c-hold
sceptic: b-palms
chart: g-up g-down b-useful
toast: g-happy s-find
persuade: g-choice g-home-in
full: b-five b-tall d-nod
quick: m-321 n-spot
hello: c-meet
story: s-find
goodnews: g-happy
badnews: d-pause
no: g-stop
ask: g-open
thanks: g-thanks
persuade-line: g-home-in
calm: v-breathe
surprise: g-mind
question-line: b-palms
goodbye: d-nod
`.trim().split('\n').map(l => { const [k, v] = l.split(': '); return [k, v.split(' ')]; }));
