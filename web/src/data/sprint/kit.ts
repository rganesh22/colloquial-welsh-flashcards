/**
 * The video kit: what to say on camera, how to approach someone, what to ask,
 * how to react and how to rescue yourself. Everything is hand-written in the
 * same colloquial style as the rest of the sprint, and uses only words the
 * sprint teaches (scripts/sprint/12-kit-check.mjs checks that).
 *
 * Your own name, home town and job live in "Your story" (data/trip/story.ts).
 */
import type { Dialogue } from '../trip/dialogues'

export interface KitLine {
  cy: string
  en: string
}

export interface KitBeat {
  id: string
  cy: string
  en: string
  tip?: string
  lines: KitLine[]
}

export interface KitAsk {
  question: KitLine
  /** What they might say back: practise understanding these. */
  answers: KitLine[]
}

export const KIT_BEATS: KitBeat[] = [
  {
    id: 'camera',
    cy: 'I’r camera',
    en: 'To the camera first',
    tip: 'Say it to the camera before you meet anyone. It warms you up and it’s your opening shot.',
    lines: [
      { cy: 'Shwmae, pawb! Alex dw i.', en: 'Hi, everyone! I’m Alex.' },
      { cy: 'Dw i ym Mhatagonia heddiw.', en: 'I’m in Patagonia today.' },
      { cy: 'Dw i’n dysgu Cymraeg, a heddiw dw i’n mynd i siarad efo pobl yma.', en: 'I’m learning Welsh, and today I’m going to speak with people here.' },
      { cy: 'Dw i’n nerfus, ond dan ni’n mynd!', en: 'I’m nervous, but here we go!' },
    ],
  },
  {
    id: 'approach',
    cy: 'Mynd at rywun',
    en: 'Walking up to someone',
    tip: 'Smile, say hello first, ask permission before you film. Almost everyone says yes to a polite learner.',
    lines: [
      { cy: 'Esgusodwch fi! Dach chi’n siarad Cymraeg?', en: 'Excuse me! Do you speak Welsh?' },
      { cy: 'Shwmae! Alex dw i. Dw i’n dysgu Cymraeg.', en: 'Hi! I’m Alex. I’m learning Welsh.' },
      { cy: 'Dw i’n gwneud fideo. Ga i ofyn cwestiwn i chi?', en: 'I’m making a video. May I ask you a question?' },
      { cy: 'Ydy hi’n iawn os dw i’n ffilmio?', en: 'Is it OK if I film?' },
      { cy: 'Diolch! Be ydy eich enw chi?', en: 'Thanks! What’s your name?' },
    ],
  },
  {
    id: 'about-you',
    cy: 'Amdanoch chi',
    en: 'Say a little about you',
    tip: 'Your own version (name, home town, why Welsh) is in “Your story”. Fill that in and learn it: the first two minutes are always the same.',
    lines: [
      { cy: 'Dw i’n dod o India, a dw i’n dysgu Cymraeg ers deufis.', en: 'I come from India, and I’ve been learning Welsh for two months.' },
      { cy: 'Dw i eisiau siarad efo pobl go iawn.', en: 'I want to speak with real people.' },
    ],
  },
  {
    id: 'close',
    cy: 'Diolch a hwyl',
    en: 'Thank them and say goodbye',
    lines: [
      { cy: 'Diolch yn fawr iawn am eich amser!', en: 'Thank you very much for your time!' },
      { cy: 'Mae wedi bod yn hyfryd cwrdd â chi.', en: 'It’s been lovely to meet you.' },
      { cy: 'Hwyl fawr! Wela i chi eto!', en: 'Goodbye! See you again!' },
    ],
  },
  {
    id: 'outro',
    cy: 'I’r camera eto',
    en: 'Back to the camera',
    lines: [
      { cy: 'Dyna fe! Dw i wedi siarad Cymraeg efo pobl go iawn ym Mhatagonia!', en: 'There we go! I’ve spoken Welsh with real people in Patagonia!' },
      { cy: 'Diolch am wylio!', en: 'Thanks for watching!' },
    ],
  },
]

export const KIT_ASKS: KitAsk[] = [
  {
    question: { cy: 'Dach chi’n siarad Cymraeg bob dydd?', en: 'Do you speak Welsh every day?' },
    answers: [
      { cy: 'Ydw, bob dydd, adre efo fy nheulu.', en: 'Yes, every day, at home with my family.' },
      { cy: 'Nac ydw, dim ond weithiau.', en: 'No, only sometimes.' },
    ],
  },
  {
    question: { cy: 'Sut dysgoch chi Gymraeg?', en: 'How did you learn Welsh?' },
    answers: [
      { cy: 'Dysgais i hi adre, efo fy nain.', en: 'I learned it at home, with my gran.' },
      { cy: 'Dysgais i hi yn yr ysgol.', en: 'I learned it at school.' },
    ],
  },
  {
    question: { cy: 'Oes llawer o bobl yn siarad Cymraeg yma?', en: 'Are there many people who speak Welsh here?' },
    answers: [
      { cy: 'Oes, mae llawer o bobl yn siarad Cymraeg.', en: 'Yes, lots of people speak Welsh.' },
      { cy: 'Mae’r bobl ifanc yn siarad Sbaeneg.', en: 'The young people speak Spanish.' },
    ],
  },
  {
    question: { cy: 'Be ydy eich hoff le yn y Wladfa?', en: 'What’s your favourite place in Y Wladfa?' },
    answers: [
      { cy: 'Dw i’n hoffi Gaiman.', en: 'I like Gaiman.' },
      { cy: 'Dw i’n hoffi’r mynyddoedd.', en: 'I like the mountains.' },
    ],
  },
  {
    question: { cy: 'Pryd daeth eich teulu yma?', en: 'When did your family come here?' },
    answers: [
      { cy: 'Daeth fy nain a fy nhaid yma ers talwm.', en: 'My gran and grandad came here a long time ago.' },
      { cy: 'Dw i ddim yn gwybod.', en: 'I don’t know.' },
    ],
  },
  {
    question: { cy: 'Be dach chi’n hoffi am y Wladfa?', en: 'What do you like about Y Wladfa?' },
    answers: [
      { cy: 'Dw i’n hoffi’r bobl a’r bwyd.', en: 'I like the people and the food.' },
      { cy: 'Mae’n braf yma.', en: 'It’s lovely here.' },
    ],
  },
  {
    question: { cy: 'Dach chi’n mynd i’r capel?', en: 'Do you go to the chapel?' },
    answers: [
      { cy: 'Ydw, bob dydd Sul.', en: 'Yes, every Sunday.' },
      { cy: 'Nac ydw, dim ond weithiau.', en: 'No, only sometimes.' },
    ],
  },
  {
    question: { cy: 'Be ydy eich hoff fwyd?', en: 'What’s your favourite food?' },
    answers: [
      { cy: 'Teisen ddu, wrth gwrs!', en: 'Black cake, of course!' },
      { cy: 'Dw i’n hoffi paned a theisen.', en: 'I like a cuppa and cake.' },
    ],
  },
  {
    question: { cy: 'Pa mor hir dach chi’n byw yma?', en: 'How long have you lived here?' },
    answers: [
      { cy: 'Dw i’n byw yma ers deg mlynedd.', en: 'I’ve lived here for ten years.' },
      { cy: 'Dw i’n byw yma ers erioed.', en: 'I’ve always lived here.' },
    ],
  },
  {
    question: { cy: 'Oes gynnoch chi gyngor i fi?', en: 'Do you have any advice for me?' },
    answers: [
      { cy: 'Siaradwch bob dydd!', en: 'Speak every day!' },
      { cy: 'Peidiwch â phoeni. Mae pawb yn dysgu.', en: 'Don’t worry. Everyone is learning.' },
    ],
  },
  {
    question: { cy: 'Dach chi’n siarad Cymraeg efo’ch plant?', en: 'Do you speak Welsh with your children?' },
    answers: [
      { cy: 'Ydw, a Sbaeneg hefyd.', en: 'Yes, and Spanish too.' },
      { cy: 'Dw i’n siarad Cymraeg efo fy mhlant.', en: 'I speak Welsh with my children.' },
    ],
  },
  {
    question: { cy: 'Ydy’r Gymraeg yn bwysig i chi?', en: 'Is Welsh important to you?' },
    answers: [
      { cy: 'Ydy, yn bwysig iawn.', en: 'Yes, very important.' },
      { cy: 'Ydy, mae’n rhan o fy nheulu.', en: 'Yes, it’s part of my family.' },
    ],
  },
]

export const KIT_REACTIONS: KitLine[] = [
  { cy: 'Go iawn?', en: 'Really?' },
  { cy: 'Diddorol!', en: 'Interesting!' },
  { cy: 'Hyfryd!', en: 'Lovely!' },
  { cy: 'Anhygoel!', en: 'Amazing!' },
  { cy: 'Da iawn!', en: 'Well done! / Great!' },
  { cy: 'O, dw i’n gweld.', en: 'Oh, I see.' },
  { cy: 'Dw i’n cytuno.', en: 'I agree.' },
  { cy: 'Dw i’n hoffi hynny!', en: 'I like that!' },
  { cy: 'Diolch, dw i’n gwerthfawrogi’r cynnig.', en: 'Thanks, I appreciate the offer.' },
  { cy: 'Pam?', en: 'Why?' },
  { cy: 'A chi?', en: 'And you?' },
  { cy: 'Allwch chi ddweud mwy wrtha i?', en: 'Can you tell me more?' },
  { cy: 'Wel…', en: 'Well… (a filler while you think)' },
  { cy: 'Ym…', en: 'Um… (a filler while you think)' },
  { cy: 'Felly…', en: 'So… (a filler while you think)' },
]

export const KIT_RESCUE: KitLine[] = [
  { cy: 'Sori, eto?', en: 'Sorry, again?' },
  { cy: 'Allwch chi siarad yn arafach, os gwelwch yn dda?', en: 'Can you speak slower, please?' },
  { cy: 'Allwch chi ddweud hynny eto?', en: 'Can you say that again?' },
  { cy: 'Dw i ddim yn deall.', en: 'I don’t understand.' },
  { cy: 'Dw i’n meddwl ’mod i’n deall.', en: 'I think I understand.' },
  { cy: 'Be mae hynny’n golygu?', en: 'What does that mean?' },
  { cy: 'Be ydy hwnna yn Gymraeg?', en: 'What’s that in Welsh?' },
  { cy: 'Sut dach chi’n deud “cheese” yn Gymraeg?', en: 'How do you say “cheese” in Welsh?' },
  { cy: 'Dw i’n dysgu, felly siaradwch yn araf.', en: 'I’m learning, so speak slowly.' },
  { cy: 'Dw i ddim yn gwybod y gair.', en: 'I don’t know the word.' },
  { cy: 'Un funud, os gwelwch yn dda.', en: 'One minute, please.' },
  { cy: 'Gaf i ddweud o yn Saesneg?', en: 'May I say it in English?' },
]

/** Practice conversations: you meet someone, interview them, get lost and recover. */
export const KIT_DIALOGUES: Dialogue[] = [
  {
    id: 'v1',
    titleCy: 'Stopio rhywun',
    title: 'Stopping someone for the video',
    setting: 'A street in Gaiman. You walk up to a woman with a camera in your hand.',
    lines: [
      { who: 'you', welsh: 'Esgusodwch fi! Dach chi’n siarad Cymraeg?', english: 'Excuse me! Do you speak Welsh?' },
      { who: 'Elena', welsh: 'Ydw, wrth gwrs! Shwmae!', english: 'Yes, of course! Hello!' },
      { who: 'you', welsh: 'Shwmae! Alex dw i. Dw i’n dysgu Cymraeg.', english: 'Hi! I’m Alex. I’m learning Welsh.' },
      { who: 'Elena', welsh: 'Da iawn! O ble dach chi’n dod?', english: 'Well done! Where do you come from?' },
      { who: 'you', welsh: 'Dw i’n dod o India. Dw i’n gwneud fideo.', english: 'I come from India. I’m making a video.' },
      { who: 'Elena', welsh: 'Fideo? Wel, iawn!', english: 'A video? Well, OK!' },
      { who: 'you', welsh: 'Ydy hi’n iawn os dw i’n ffilmio?', english: 'Is it OK if I film?' },
      { who: 'Elena', welsh: 'Ydy, iawn.', english: 'Yes, fine.' },
      { who: 'you', welsh: 'Diolch! Be ydy eich enw chi?', english: 'Thanks! What’s your name?' },
      { who: 'Elena', welsh: 'Elena dw i.', english: 'I’m Elena.' },
    ],
  },
  {
    id: 'v2',
    titleCy: 'Y cyfweliad',
    title: 'Your questions, her answers',
    setting: 'The same street. The camera is rolling, and you ask the questions.',
    lines: [
      { who: 'you', welsh: 'Elena, dach chi’n siarad Cymraeg bob dydd?', english: 'Elena, do you speak Welsh every day?' },
      { who: 'Elena', welsh: 'Ydw, bob dydd, adre efo fy nheulu.', english: 'Yes, every day, at home with my family.' },
      { who: 'you', welsh: 'Hyfryd! Sut dysgoch chi Gymraeg?', english: 'Lovely! How did you learn Welsh?' },
      { who: 'Elena', welsh: 'Dysgais i hi efo fy nain.', english: 'I learned it with my gran.' },
      { who: 'you', welsh: 'Go iawn? Mae hynny’n anhygoel!', english: 'Really? That’s amazing!' },
      { who: 'Elena', welsh: 'Mae llawer o bobl yma’n siarad Cymraeg.', english: 'Lots of people here speak Welsh.' },
      { who: 'you', welsh: 'Be dach chi’n hoffi am y Wladfa?', english: 'What do you like about Y Wladfa?' },
      { who: 'Elena', welsh: 'Dw i’n hoffi’r bobl a’r bwyd.', english: 'I like the people and the food.' },
      { who: 'you', welsh: 'Diolch yn fawr iawn am eich amser! Hwyl fawr!', english: 'Thank you very much for your time! Goodbye!' },
      { who: 'Elena', welsh: 'Hwyl fawr, Alex! Pob lwc!', english: 'Goodbye, Alex! Good luck!' },
    ],
  },
  {
    id: 'v3',
    titleCy: 'Dw i ddim yn deall',
    title: 'When it goes too fast',
    setting: 'Ifor talks quickly and you lose the thread. Stay calm and use your rescue phrases.',
    lines: [
      { who: 'Ifor', welsh: 'Dach chi’n hoffi’r tywydd yma? Mae hi’n oer heddiw, ond mae’r haul yn dod.', english: 'Do you like the weather here? It’s cold today, but the sun is coming out.' },
      { who: 'you', welsh: 'Sori, eto? Allwch chi siarad yn arafach, os gwelwch yn dda?', english: 'Sorry, again? Can you speak slower, please?' },
      { who: 'Ifor', welsh: 'Wrth gwrs. Dach chi’n hoffi’r tywydd?', english: 'Of course. Do you like the weather?' },
      { who: 'you', welsh: 'Ydw! Mae’n braf. A chi?', english: 'Yes! It’s lovely. And you?' },
      { who: 'Ifor', welsh: 'Dw i’n hoffi’r haul. Dach chi’n dod o bell?', english: 'I like the sun. Do you come from far away?' },
      { who: 'you', welsh: 'Be mae “pell” yn golygu?', english: 'What does “pell” mean?' },
      { who: 'Ifor', welsh: 'Pell. Dim yn agos.', english: 'Far. Not near.' },
      { who: 'you', welsh: 'O, dw i’n gweld! Ydw, dw i’n dod o bell iawn.', english: 'Oh, I see! Yes, I come from very far away.' },
    ],
  },
  {
    id: 'v4',
    titleCy: 'Dw i ddim yn gwybod y gair',
    title: 'Asking for a word',
    setting: 'In a café you want to say something but you’re missing one word.',
    lines: [
      { who: 'you', welsh: 'Sori, dw i ddim yn gwybod y gair. Sut dach chi’n deud “cheese” yn Gymraeg?', english: 'Sorry, I don’t know the word. How do you say “cheese” in Welsh?' },
      { who: 'Elena', welsh: 'Caws.', english: 'Caws.' },
      { who: 'you', welsh: 'Allwch chi ddweud hynny eto?', english: 'Can you say that again?' },
      { who: 'Elena', welsh: 'Caws. Caws a bara.', english: 'Cheese. Cheese and bread.' },
      { who: 'you', welsh: 'Dw i’n meddwl ’mod i’n deall. Caws!', english: 'I think I understand. Caws!' },
      { who: 'Elena', welsh: 'Da iawn!', english: 'Well done!' },
    ],
  },
]

/** Every Welsh line of the kit (for audio and for the word check). */
export function kitWelsh(): string[] {
  const out: string[] = []
  for (const b of KIT_BEATS) for (const l of b.lines) out.push(l.cy)
  for (const a of KIT_ASKS) {
    out.push(a.question.cy)
    for (const l of a.answers) out.push(l.cy)
  }
  for (const l of KIT_REACTIONS) out.push(l.cy)
  for (const l of KIT_RESCUE) out.push(l.cy)
  for (const d of KIT_DIALOGUES) for (const l of d.lines) out.push(l.welsh)
  return out
}
