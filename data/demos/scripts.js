// The demo talks. One line per phrase:  gesture | words | silence after, in seconds | what to notice (optional)
// *word* is the word to stress. A gesture can end with @l, @r or @d for where the speaker looks, and >l, >r or >c to walk.
// The speakers and everything they talk about are made up. data/cast.js says who gives each talk. After a change, run the voice again: see README.
import COURSES from './scripts-courses.js';

export const SCRIPTS = {
  ...COURSES,
  intro: `home | Hi, I’m *Maya*. | .7 | Name first, then a pause, so people can catch it.
small | I help small shops stop losing *sales* at the checkout. | .8 | One problem in plain words. No job title yet.
open | Most of them don’t need more *visitors*. | .4 |
one | They need *one* less step. | 1 | A short line after a longer one stands out.
offer | Last month, one shop cut its checkout from five pages to *two*. | .7 | One real detail does more than three claims.
open | So if you know a shop with a slow checkout, | .3 |
heart | I’d love to *meet* them. | .6 | She ends on what she wants, with a falling tone.`,
  routine: `home | My morning has *three* parts. | .7 | She tells you how many, so you can follow.
one | First, *water*. | .4 |
offer | I drink a full glass before I touch my *phone*. | .7 | One step, one breath, one pause.
two | Then I *walk*. | .4 |
right | Ten minutes around the block, with no music. | .7 | Her hand shows the path as she says it.
three | After that, I write down *one* job. | .4 |
small | Just the one that matters most. | .9 |
home | By nine, the day already feels like *mine*. | .6 | The last word is as clear as the first.`,
  place: `home | There’s a small *lake* behind my grandmother’s house. | .8 | Say where you are first, then stop. Let them build it.
big | In front of you, the water is wide and completely *flat*. | .7 | Big idea, wide hands.
left@l | On the left, there’s an old wooden boat, half full of *leaves*. | .7 | She looks where the thing is, so you look too.
up | Above you, one bird keeps calling. | .9 | A pause where the sound would be.
small | And it smells of rain and warm *wood*. | .8 |
heart | Every time I go there, my shoulders drop. | .5 |
home | It’s the only place where I never check the *time*. | .6 | One small detail tells you how it feels.`,
  job: `home | You know when you *want* something in a shop, | .3 |
open | but there’s a really long *queue*? | .8 | She starts with something a child already knows.
down | Some people put it back and go *home*. | .8 |
offer | My job is to make the queue *shorter*. | .9 | The whole job in one short line.
right | But the shop is on your phone, | .3 |
small | so the queue is made of *buttons*. | .7 | The comparison does the explaining.
one | I take buttons *away*. | .7 |
heart | And the best part is, nobody ever *notices*. | .6 |`,
  teach: `home | You can remember anyone’s name in *three* steps. | .8 | She promises something useful, and says how long it takes.
one | Step one. *Hear* it. | .5 |
offer | Most of us don’t forget the name. We never *listened* to it. | .8 | Two short sentences. The second one is the surprise.
two | Step two. *Say* it. | .4 |
open | “Nice to meet you, *Daniel*.” | .7 | She acts the line instead of describing it.
three | Step three. *Picture* it. | .4 |
up | Put Daniel next to another Daniel you know. | .8 |
home | Hear it, say it, picture it. | .6 | She repeats all three, so you leave with them.
offer | Try it with the next person you *meet*. | .6 |`,
  recommend: `home | If you only cook one thing this month, make *shakshuka*. | .8 | The answer comes first.
small | It’s eggs, cooked slowly in tomato and *pepper*. | .7 |
heart | The best moment is when you break the first egg with your *bread*, | .3 |
open | and it all runs *together*. | 1 | He slows down on the best moment.
offer | It’s perfect if you have one pan and *no* patience. | .7 |
one | So buy a tin of tomatoes *today*. | .5 | One small action, not a list.
home | You’ll thank me on *Sunday*. | .6 |`,
  opinion: `home | Meetings should be *twenty-five* minutes long. | .9 | The point is the first sentence. Then he stops.
small | Not thirty. *Twenty-five*. | .7 | “Not this, but that” makes the point sharp.
open | Because the last five minutes are when people breathe, | .3 |
offer | write things down, and get to the *next* one. | .7 |
right | My team tried it in March. | .4 |
one | We stopped arriving *late*, because we’d stopped leaving late. | .9 | One example is enough.
home | Twenty-five minutes. *Try* it this week. | .6 | He ends where he began.`,
  mistake: `home | It’s my *second* week in a new job. | .7 | Time and place in one line.
open | I write a message about my manager’s *terrible* jokes, | .3 |
offer | and I send it to my *manager*. | 1.3 | The pause is where the laugh goes. Don’t fill it.
down@d | I stared at the screen. | .6 |
up | Three dots appeared. | .9 | Short lines build the tension.
small | He wrote, “Which *one* was the worst?” | 1 |
open | We worked together for six *years*. | .7 |
home | Now I read every name *twice*. And I still tell him his jokes are bad. | .6 | The lesson is one line, not a lecture.`,
  annoys: `home | Every night, I look for my *keys*. | .7 | A small, true scene that everyone knows.
left@l | They’re not on the table. | .3 |
right@r | They’re not by the *door*. | .7 | His eyes and hands search with him.
open | It happens because my keys have no *home*. | .8 |
one | So here’s the fix. *One* hook, next to the light switch. | .7 |
offer | I touch the light, I touch the *hook*. | .7 | The rhythm makes it easy to remember.
small | It costs two pounds, and it saves me ten minutes a *day*. | .8 |
home | Give the thing you lose a *home*. | .6 |`,
  changed: `home | It was raining, and I’d missed the last *bus*. | .8 | She starts inside the story.
open | I was cold, I was *angry*, and I was going to be late. | .7 |
right@r | Then a woman stopped her car and said, “Where are you *going*?” | .8 | She turns her head to become the other person.
down | I said, “It’s far. Don’t *worry* about it.” | .7 |
small | And she said, “I didn’t ask if it was *far*.” | 1.4 | The turning point. Slow, then silence.
heart | That was nine years ago. I still don’t know her *name*. | .8 |
offer | But since that night, when someone needs help, | .3 |
home | I don’t ask if it’s *far*. | .7 | The last line brings back the best line.`,
  oneidea: `home | Being *busy* is not the same as being *useful*. | 1 | One idea, one line, then silence.
open | We miss it because busy *feels* good. | .5 |
right | You answer, you click, you move, and the day is *full*. | .8 | A list of three gives it rhythm.
one | Last year I wrote down what I finished each day. | .5 |
small | Most days, it was *nothing*. | 1 | He lowers his voice, so you lean in.
offer | So now I ask one question at noon. What have I *finished*? | .8 |
home | Because being busy is not the same as being *useful*. | .7 | Same words as the start. Now they mean more.`,
  home: `home | People should work from home *two* days a week. | .8 | A clear side, in one sentence.
two | Two. Not zero, and not *five*. | .7 |
small | At home, I can think for three hours *without* a break. | .6 | The reason.
open | In the office, I can solve in *one* minute what takes ten messages. | .8 |
offer | Our team tried it last spring. We wrote at *home*, and we decided *together*. | .8 | The example shows the idea at work.
heart | Nobody wanted to go *back*. | .6 |
home | Two days at home. Three days *together*. | .6 | She repeats the point in fewer words.`,
  city: `home | Give me one *weekend*, and you’ll want to move to my city. | .8 | A promise makes people want the reasons.
one | Reason one. The *river*. | .4 |
big | You can walk beside it for an hour and never cross a *road*. | .7 | Show the size with both hands.
two | Reason two. The *bread*. | .4 |
small | There’s a bakery on my street that sells out by *eight*. | .7 |
three | Reason three. The *people*. | .4 |
right | Ask for directions, and they’ll *walk* you there. | .9 | The strongest reason goes last.
open | So come in *May*. | .4 |
heart | I’ll save you some *bread*. | .6 | A warm last line that ties back to reason two.`,
  simple: `home | An API is like a *waiter*. | .9 | Start with what it’s like, not with what it is.
right | You don’t walk into the kitchen. You tell the waiter what you *want*. | .6 |
left | The waiter goes to the kitchen, and comes back with your *food*. | .8 | Her hand travels there and back with the idea.
offer | When a weather app shows you *rain*, | .3 |
small | it asked a waiter for that. | .8 |
open | It matters because nobody has to build a new *kitchen* for every app. | .7 |
home | You just need a good *waiter*. | .6 | The picture comes back as the last line.`,
  three: `home | When did you last *finish* a book? | 1.4 | A real question needs a real silence.
open | I read *more* now than I did at school. Three small changes did it. | .7 |
one | One. I read *paper*, because paper has no messages. | .7 | Point, then reason, in one breath.
two | Two. I read ten *pages*, not one hour. | .5 |
small | Ten pages is small enough to *start*. | .8 |
three | Three. I give up on *bad* books. | .5 |
offer | A bad book doesn’t slow you down. It *stops* you. | .9 |
home | So, when did you last finish a book? | .5 |
heart | *Start* one tonight. | .7 | She closes the circle she opened.`,
  question: `home | What would you do with *ten* extra minutes a day? | 2 | Two full seconds. People answer in their heads.
small | I started to *walk* with mine. | .7 |
right | Around the block. No phone, no *plan*. | .7 |
open | And that’s where all my good ideas come *from*. | .8 |
one | To start, pick a door you already use *every* day. | .5 | One step that’s too small to refuse.
offer | When you close it, keep *walking*. | .8 |
home | Ten minutes. *Tomorrow*. | .6 |`,
  number: `home | *Forty-one*. | 1.6 | The number alone. Silence makes people want to know.
open | That’s how many times I picked up my *phone* yesterday. | .8 | Now she says what it means.
small | I only got *six* messages. | 1 | The second number makes the first one worse.
down@d | The other thirty-five times, I was just *checking*. | .7 |
offer | So I moved my phone to the *hall*. | .5 |
right | If I want it, I have to stand up and *get* it. | .8 |
home | Yesterday it was forty-one. Today, it’s *nine*. | .7 | The same measure again, so you feel the change.`,
  scene: `up | The lights go *out*. | .8 | She starts in the middle. No introduction.
open | There are sixty people in the room, and I’m on slide *three*. | .9 |
home | I’d practised for two weeks, and my whole talk was on that *screen*. | .7 | Then she goes back and explains.
down | I had *nothing*. | 1.2 |
right@r | So I walked to the window, where there was some light, | .4 |
offer | and I said, “Let me tell you what the slides would have *said*.” | .9 |
small | It took four minutes instead of *twenty*. | .7 |
heart | And it’s the only talk people still *mention*. | .8 | The result, and she lets it land.
home | You’re not there to show slides. *You’re* the talk. | .7 |`,
  ending: `home | My father kept a broken *radio* for thirty years. | .9 | An object is a strong hook.
open | We asked him to throw it away. We bought him a *new* one. | .7 |
down | It stayed in the *box*. | .8 |
small | When he retired, he opened the old radio on the kitchen table, | .4 |
right | and every evening, he fixed one *part*. | .8 |
up | It took him four *months*. | .7 |
offer | And one Sunday, at breakfast, it *sang*. | 1.3 | She slows right down before the last line.
home | He told me, “It wasn’t broken. It was *waiting*.” | .9 | The last line was written first. Everything leads to it.`,
  pitch: `home | Every week, our team loses a *day* to the same twelve questions. | .8 | The problem first, in time that people can feel.
small | “Where’s the *file*? Who approves *this*?” | .7 |
one | I want to build one page that answers all *twelve*. | .8 | The idea in one sentence.
offer | I tested it with the design team in *June*. | .5 |
down | Their questions dropped by *half* in two weeks. | .9 | Proof. A small test beats a big promise.
two | It needs one person, for *two* weeks. | .7 | He says the cost before anyone asks.
open | So I’m asking for *Priya*, starting on Monday. | .8 | A clear ask. Then silence. Don’t talk past it.
home | Can we *do* that? | .8 |`,
  weakness: `home | I used to say *yes* too quickly. | .9 | A real weakness, not a strength in disguise.
down | Last year I took on three projects in one week, and one of them was *late*. | .8 | He says what it cost.
open | That was on *me*. | .8 |
one | So now I do *one* thing. | .4 |
small | Before I say yes, I open my calendar and find the *hours*. | .7 | What changed, in one clear habit.
offer | If they’re not there, I say *when* I can do it. | .7 |
home | I haven’t missed a date *since*. | .6 | He finishes on the result, not the problem.`,
  price: `home | You’re right to look at the *price*. | .7 | He agrees first. Nobody wants a fight.
open | If you only need the pages, they can do that for *less*. | .7 |
one | What you get from us is *one* thing. | .4 |
offer | We test every page with your *customers* before you pay for the build. | .8 | One difference, said clearly.
small | The last client who skipped that built it *twice*. | 1 | What cheap can cost, without attacking anyone.
right | So let’s do this. I’ll test one page this *week*. | .6 |
home | If it teaches you nothing, you owe me *nothing*. | .7 | A next step that’s easy to accept.`,
  unknown: `home | I don’t have that number *with* me. | .8 | Say it plainly and early. No excuses.
offer | What I *do* know is that sign-ups rose in all three cities. | .7 | Then something solid.
one | I’ll send you the exact figure by *four* o’clock today. | .8 | A time makes it a promise.
open | And whatever that number is, | .3 |
small | the thing to decide *today* is the same. | .7 | The bridge back to his point.
home | Do we open in the *fourth* city? | .8 |`,
  disagree: `home | We both want this launch to go *well*. | .8 | What you share comes first.
small | I’m worried about the *date*. | .8 | “I’m worried”, not “you’re wrong”.
down | In our last two launches, we skipped the test week, | .4 |
two | and both times we spent a *month* on repairs. | .8 | Evidence, not opinion.
open | So here’s another *option*. | .4 |
one | We launch to one *city* on your date, | .5 |
offer | and to everyone two weeks *later*. | .8 | Bring a way forward, not only a no.
home | You keep the date, and we keep the *customers*. | .7 |`,
  sceptic: `home | You think this is a lot of money for a *form*. | .8 | He says their view fairly, before his own.
open | If it were only a form, I’d *agree*. | .8 |
offer | Here’s what we don’t see from this room. | .5 |
right@r | Last week I watched a man fill it in on his phone, on a *bus*. | .6 |
small | He got to page four. Then the bus went into a *tunnel*. | 1.1 | One person is easier to care about than a percentage.
down | He lost *everything*. And he didn’t come back. | .9 |
one | So don’t give me the whole *budget*. | .4 |
home | Give me two weeks, and let me save that one *page*. | .7 | A small step is easy to say yes to.`,
  chart: `home | Picture a line that’s *flat* for eight months. | .7 | She draws it in the air, so nobody needs the slide.
right | It just runs along the *bottom*. | .6 |
up | Then in September, it goes *up*, like a step. | .9 | Her hand rises on the word “up”.
one | That *step* is the only thing I want you to notice. | .8 | One thing, not ten.
offer | September is when we started to answer messages on the *same day*. | .7 |
small | We didn’t change the price, and we didn’t change the *product*. | .8 |
open | So next month, we’ll do it at *weekends* too. | .7 |
home | I think there’s a second *step*. | .6 |`,
  toast: `home | Ten years ago, *Anna* sat next to me on my first day. | .7 | Start with how you met.
small | I had no idea what I was doing, and she *knew* it. | .7 |
right@r | At four o’clock, she slid a piece of *paper* across the desk. | .8 | One small moment, told slowly.
down | It said, “Everyone here is *guessing*.” | 1.3 | Leave room for the smile.
heart | That’s Anna. She doesn’t make you feel *small*. She makes you feel *normal*. | .9 | What the moment says about the person.
open | So please, raise your *glasses*. | .8 |
up | To Anna, who told us the *truth*. | .8 | Short, warm, and over.`,
  persuade: `home | Please stop saying *sorry* in your emails. | 1 | A small, surprising request.
small | “Sorry to bother you.” “Sorry for the *delay*.” | .7 |
open | It costs you more than you *think*. | .5 |
down | Every sorry tells people that your message is a *problem*. | .9 | The hidden cost.
offer | Try *thank you* instead. | .7 | A better way, in three words.
right | Not “sorry I’m late.” “Thank you for *waiting*.” | .8 | He lets you hear the difference.
one | I did it for one month, and people answered *faster*. | .7 |
home | Open your last email. *Change* one word. | .7 | You can do it today.`,
  full: `home | For two years, I was *afraid* to speak in meetings. | 1 | An honest hook.
open | I had ideas. I just carried them *home* with me. | .8 |
offer | If you’ve ever done that, this is for *you*. | .7 | She says why it matters to them.
one | One. Speak *early*. The first sentence is the hardest. | .7 |
two | Two. Speak *short*. One idea, then stop. | .7 |
three | Three. Speak *anyway*. Your voice may shake. Your idea won’t. | 1 | Three points with the same shape are easy to keep.
small | The first time I tried it, I said nine *words*. | .7 | A story makes it real.
right | And my manager said, “Say that *again*.” | 1.1 |
home | Someone in your next meeting needs your idea. Don’t carry it *home*. | .8 | The last line picks up the second line.`,

  'l-four-parts': `home | A good *night* starts in the afternoon. | .8 | Message: one idea, said first.
open | Most of us think about sleep when we’re already *tired*. | .7 | Voice: every last word is clear.
small | By then, the coffee from four o’clock is still *working*. | .8 |
offer | Last month I moved my last coffee to *noon*. | .6 | Body: the hands move with the words, then rest.
up | In one week, I stopped waking at *three*. | .8 | Audience: it’s about something they want.
home | So if you want a better night, change your *afternoon*. | .7 | The same idea again.`,
  'l-nerves': `breathe | | 3.2 | A slow breath in, and a longer one out.
breathe | | 3.2 | Her shoulders stay down. Her belly moves.
home | Everyone in this room has *one* thing in common. | .9 | A first line she knows by heart. No “um, hello”.
open | We all wanted to stay in *bed* this morning. | .9 | A second line that’s easy to say.
offer | In the next five minutes, I’ll show you why that’s *good* news. | .7 | Now people know what’s coming, and she has settled.`,
  'l-invisible': `home | I find it hard to ask for *help*. | .8 | She may feel shaky. You can’t see it.
small | It’s hard to talk about, because I like to look *ready*. | .8 |
down | So I wait too long, and a small problem gets *big*. | .8 |
offer | If a friend told me this, I’d say, “Ask on the *first* day.” | .7 | Calm hands make you look calm.
home | It’s only a small question on the *first* day. | .7 |`,
  'l-project': `home | In the *morning*, I cleaned the kitchen. | .7 | More breath, not more shouting.
offer | I found *three* old phones in one drawer. | .7 | Each last word reaches the back wall.
open | In the *afternoon*, I took them to be recycled. | .7 |
big | The box there was *enormous*, and completely full. | .8 | Bigger space, bigger gesture.
home | In the *evening*, I cooked, and I read, and I slept *well*. | .6 |`,
  'l-where-pause': `down | We’d lost *half* our customers in one month. | 1.2 | Pause one: after a big idea.
open | Do you know *why*? | 2 | Pause two: after a question. Two full seconds.
small | Nobody had *asked* them. | .9 |
offer | So we called fifty of them, and it came down to one word. | .6 | Pause three: just before the key word.
heart | *Trust*. | 1.2 |
home | We fixed that first. | 1.6 | Pause four: before the last line.
one | And thirty of them came *back*. | .7 |`,
  'l-pace': `home | This is how I make *lentil* soup. | .7 | An easy start sets the pace.
one | You need red lentils, one *onion*, and a lemon. | .7 | She slows down for the list.
offer | Cook the onion slowly, until it’s soft and *gold*. | .7 |
right | Add the lentils, cover them with water, and leave them for *twenty* minutes. | .8 | Small words go quickly. Key words get time.
small | Then squeeze in the *lemon*, right at the end. | .8 |
heart | It should taste warm, and a little *sharp*. | .7 |`,
  'l-hold-silence': `home | Today I woke up *early*. | 3 | Count to three. Her eyes stay with you.
offer | I made some *coffee*. | 3 | Her hands are still in the silence.
right | I walked to *work*. | 3 | No nodding, no “so”, no “um”.
open | I met an old *friend*. | 3 |
home | It was a *good* day. | 3 | Three seconds feels long to you. To them, it feels sure.`,
  'l-body-truth': `home | On Saturday, I went to a *market*. | .7 | Watch it once with no sound. Can you still follow it?
big | It was *huge*. It filled the whole square. | .7 | The hands say “huge” as well.
right@r | And there was a man selling *clocks*, | .4 |
small | tiny ones, all showing a different *time*. | .9 | Small hands for a small thing.
heart | I bought one. It’s *wrong*, and I love it. | .7 | The face and the words agree.`,
  'l-stance': `stand | My favourite place is a *beach* in the north. | .8 | Feet as wide as her hips, weight on both.
big | It’s long, and it’s nearly always *empty*. | .7 | Her arms move. Her feet don’t.
left@l | On one side there are dark green *hills*, | .5 |
right@r | and on the other, only *sea*. | .8 | She turns from the waist, not from the feet.
heart | I love it because you can hear yourself *think*. | .8 |
stand | Nothing there is in a *hurry*. | .7 | Still at the end.`,
  'l-hands': `home | This is how I make *tea*. | .7 | Home: hands resting together at the waist.
offer | First, I warm the *pot*. | .3 | One gesture for one step.
home | | .5 | And back home.
right | Then I add the leaves, and *hot* water. | .3 |
home | | .5 |
stop | Then I wait. *Four* minutes. | .3 | A flat palm for “wait”.
home | | .7 | Still hands make the next move count.
heart | And the first sip is always a little too *hot*. | .7 |`,
  'l-gestures': `three | There are *three* things I’d change about my home. | .7 | A number: show it as you say it.
big | One, the kitchen *table*. I want one this wide. | .7 | A size: both hands.
up | Two, a *shelf*, up here, above the door. | .7 | A place: point to where it would be.
right | Three, the *garden*. I’d take it all the way to the river. | .8 | A direction: let the hand travel.
home | That’s all. Three things, and I’d never *leave*. | .7 | Then bring them home.`,
  'l-palms': `wave | Good morning, everyone. *Welcome*. | .7 | An open hand and a smile.
open | Today is about one *question*. What do we stop doing? | .8 | Palms up: “I have nothing to hide.”
offer | I need your *honest* answers, even the uncomfortable ones. | .8 | She offers the idea. She doesn’t point.
home | We have thirty *minutes*. | .7 |
offer@l | So, who’d like to *start*? | 1.4 | An open palm invites. A finger accuses.`,
  'l-eyes': `home@l | I learned to swim when I was *thirty*. | .7 | One whole sentence to one person.
home@c | My teacher was eleven years *old*. | .8 | Move your eyes in the pause, not in the sentence.
home@r | She was my *niece*, and she was very strict. | .7 |
offer@l | She said, “If you’re scared, you go *slower*, not backwards.” | .8 | Then round again.
open@c | I still say that to myself at *work*. | .7 |
heart@r | *Slower*, not backwards. | .7 |`,
  'l-move': `stand>c | *Two* things make a good team. | .8 | Open in the centre, feet still.
stand>l | | 1 | Walk in silence. Don’t talk while you travel.
offer | The first is *trust*. You can say, “I got it wrong.” | .8 | Arrive, stand, then speak.
stand>r | | 1.4 | A new place for a new idea.
offer | The second is *clarity*. Everyone knows what comes next. | .8 |
stand>c | | 1 |
open | Trust, and clarity. You need *both*. | .8 | Back to the centre for the ending.`,
  'l-leaks': `home | The hardest part of my job is saying *no*. | .8 | Hands at home. Nowhere near the face.
open | It’s hard, because the ideas are usually *good*. | .7 | The nervous energy goes into a gesture.
small | There just isn’t *room* for all of them. | .8 |
offer | So I write each one down, and I say, “Not *yet*.” | .7 |
home | It’s true, and it’s *kind*. | .7 | Then she’s still again.`,
  'l-audience': `home | For a *client*, I’d say this. | .6 |
offer | We find the step where your customers give up, and we *remove* it, | .4 |
small | so more of them finish their *order*. | 1.6 | Results and money. That’s what a client cares about.
home | And for a *ten-year-old*? | .8 | A long pause lets the audience change.
open | You know when a game has a level that’s too *hard*, and you stop playing? | .8 | Same idea, their world.
heart | I find that level, and I make it *fun* again. | .7 |`,
  'l-before': `look | | 1.8 | She looks around the room and breathes, before one word.
home | *Eleven* seconds. | 1.2 | A hook, not “hello, can you hear me?”
open | That’s how long people give a new page before they *leave*. | .8 |
offer | If you sell anything online, those seconds are your *shop window*. | .8 | Why it matters to them.
one | Today I’ll show you how to win the *first* one. | .7 | Where she’s going, in one line.`,
  'l-camera': `wave | Hi, everyone. It’s good to *see* you. | .7 | She looks at the lens, not at the faces below it.
home | We’re here to choose a *name* for the new product. | .7 | The reason for the call, in one line.
small | By half past, we need *one* name and one backup. | .8 | People relax when they know the finish line.
offer | Sam, which one would you *cut* first? | 1.2 | A person’s name, then a question that’s easy to answer.`,
  'l-microphone': `mic | Good evening, and *welcome*. | .8 | The microphone stays a hand away from her mouth.
mic@l | We have five speakers tonight, and *one* very good cake. | .8 | When her head turns, the microphone turns too.
mic@r | Each talk is only ten *minutes*. | .7 |
mic@c | And at the end, you’ll meet someone who walked across *Iceland*. | .9 | She talks at her normal volume. The microphone does the rest.
mic | So sit back. Let’s *begin*. | .7 |`,
};
