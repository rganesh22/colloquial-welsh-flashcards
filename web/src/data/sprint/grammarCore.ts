/**
 * The grammar you need before the trip, most useful first. Each topic is one
 * table or a few notes, plus quiz questions. Forms match the rest of the
 * sprint: spoken, northern-leaning, close to what's heard in Y Wladfa.
 */

export interface Cell {
  cy: string
  en: string
  /** Other forms you'll hear; also accepted when typing. */
  also?: string[]
}

export interface GrammarColumn {
  head: string
  cells: Cell[]
}

export interface GrammarTable {
  /** Row labels, one per cell. */
  rows: string[]
  columns: GrammarColumn[]
  /** Rows you must be able to say yourself; the rest you mostly need to recognise. */
  core: number[]
}

export interface GrammarQuestion {
  q: string
  answer: string
  wrong: string[]
  why: string
}

export interface GrammarTopic {
  id: string
  title: string
  /** Why it matters in a conversation. */
  need: string
  table?: GrammarTable
  notes: string[]
  examples: { cy: string; en: string }[]
  questions: GrammarQuestion[]
}

const PEOPLE = ['I', 'you (friend)', 'he / she', 'we', 'you (polite, plural)', 'they']
/** I and polite you: the two you say most in an interview. */
const I_AND_YOU = [0, 4]

/** [Welsh, English, other forms…] per person. */
const col = (head: string, cells: [string, string, ...string[]][]): GrammarColumn => ({
  head,
  cells: cells.map(([cy, en, ...also]) => (also.length ? { cy, en, also } : { cy, en })),
})

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'present',
    title: 'I am, I do (now)',
    need: 'Half of everything you say starts with one of these.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('Say it', [
          ['dw i', 'I am'],
          ['wyt ti', 'you are (friend)', 'rwyt ti'],
          ['mae o', 'he is', 'mae e'],
          ['dan ni', 'we are', 'dyn ni'],
          ['dach chi', 'you are (polite)', 'dych chi'],
          ['maen nhw', 'they are'],
        ]),
        col('Ask it', [
          ['ydw i?', 'am I?'],
          ['wyt ti?', 'are you? (friend)'],
          ['ydy o?', 'is he?', 'ydy e?'],
          ['ydan ni?', 'are we?', 'dan ni?'],
          ['dach chi?', 'are you? (polite)', 'dych chi?', 'ydach chi?'],
          ['ydyn nhw?', 'are they?'],
        ]),
        col('Not', [
          ['dw i ddim', 'I’m not'],
          ['dwyt ti ddim', 'you’re not (friend)'],
          ['dydy o ddim', 'he isn’t', 'dydy e ddim'],
          ['dan ni ddim', 'we’re not', 'dyn ni ddim'],
          ['dach chi ddim', 'you’re not (polite)', 'dych chi ddim'],
          ['dydyn nhw ddim', 'they’re not'],
        ]),
      ],
    },
    notes: [
      'Add ’n (or yn) before a verb or a describing word: dw i’n dysgu, dw i’n hapus.',
      'She is the same as he, with hi: mae hi, ydy hi?, dydy hi ddim.',
      'One form covers “I speak” and “I’m speaking”: dw i’n siarad.',
    ],
    examples: [
      { cy: 'Dw i’n dysgu Cymraeg.', en: 'I’m learning Welsh.' },
      { cy: 'Dach chi’n byw yma?', en: 'Do you live here?' },
      { cy: 'Dydy o ddim yn siarad Saesneg.', en: 'He doesn’t speak English.' },
    ],
    questions: [
      { q: 'Dw i ___ dysgu Cymraeg.', answer: '’n', wrong: ['wedi’n', 'i', 'ddim'], why: 'dw i + ’n + verb: “I’m learning Welsh”.' },
      { q: 'Which is “She doesn’t speak Spanish”?', answer: 'Dydy hi ddim yn siarad Sbaeneg.', wrong: ['Mae hi ddim yn siarad Sbaeneg.', 'Dydy hi’n siarad ddim Sbaeneg.', 'Ydy hi ddim siarad Sbaeneg.'], why: 'Mae becomes dydy … ddim when it’s negative.' },
    ],
  },
  {
    id: 'yes-no',
    title: 'Yes and no',
    need: 'Welsh has no single “yes”. You repeat the verb, so listen to the first word of the question.',
    notes: [
      'Wyt ti …? / Dach chi …? → Ydw (yes, I do) / Nac ydw (no).',
      'Ydy o …? / Ydy hi …? → Ydy / Nac ydy.',
      'Oes …? (is there, do you have) → Oes / Nac oes.',
      'Anything in the past (Wnaethoch chi …? Aethoch chi …?) → Do / Naddo.',
      'Fyddwch chi …? → Bydda / Na fydda.',
      'Allwch chi …? → Galla / Na alla.',
      'If the question starts with a name or a thing (Alex dach chi?) → Ie / Nage. In the north: Ia / Naci.',
      'Stuck? Nod and say Ydw or Ie. Everyone will understand.',
    ],
    examples: [
      { cy: 'Dach chi’n hoffi Gaiman? Ydw!', en: 'Do you like Gaiman? Yes!' },
      { cy: 'Oes gynnoch chi gar? Nac oes.', en: 'Do you have a car? No.' },
      { cy: 'Aethoch chi i’r capel? Do.', en: 'Did you go to the chapel? Yes.' },
    ],
    questions: [
      { q: 'Dach chi’n hoffi Patagonia? (yes)', answer: 'Ydw', wrong: ['Oes', 'Do', 'Ydy'], why: 'Dach chi …? is answered about yourself: Ydw.' },
      { q: 'Dach chi’n siarad Sbaeneg? (no)', answer: 'Nac ydw', wrong: ['Nac oes', 'Naddo', 'Nage'], why: 'The opposite of Ydw is Nac ydw.' },
      { q: 'Oes gynnoch chi gwestiwn? (yes)', answer: 'Oes', wrong: ['Ydw', 'Do', 'Ie'], why: 'Oes …? is answered with Oes.' },
      { q: 'Oes gynnoch chi amser? (no)', answer: 'Nac oes', wrong: ['Nac ydw', 'Naddo', 'Nage'], why: 'Oes …? is answered with Nac oes.' },
      { q: 'Wnaethoch chi ddysgu Cymraeg yn yr ysgol? (no)', answer: 'Naddo', wrong: ['Nac ydw', 'Nac oes', 'Nage'], why: 'Every past question takes Do or Naddo, whoever it’s about.' },
      { q: 'Aethoch chi i Drelew ddoe? (yes)', answer: 'Do', wrong: ['Ydw', 'Oes', 'Ie'], why: 'Past question: Do.' },
      { q: 'Alex dach chi? (yes)', answer: 'Ie', wrong: ['Ydw', 'Oes', 'Do'], why: 'The question starts with a name, not a verb, so Ie (north: Ia).' },
      { q: 'Fyddwch chi yma yfory? (yes)', answer: 'Bydda', wrong: ['Ydw', 'Do', 'Galla'], why: 'Future question, answered about yourself: Bydda.' },
      { q: 'Ydy hi’n byw yma? (yes)', answer: 'Ydy', wrong: ['Ydw', 'Oes', 'Ie'], why: 'About her, so Ydy. Ydw is only for “I”.' },
    ],
  },
  {
    id: 'questions',
    title: 'Question words',
    need: 'Catch this one word and you know what they’re asking, even if you miss the rest.',
    table: {
      rows: ['who', 'what', 'where', 'when', 'why', 'how', 'how much / many', 'how long (since when)'],
      core: [0, 1, 2, 3, 4, 5, 6, 7],
      columns: [
        col('Welsh', [
          ['pwy', 'who'],
          ['be', 'what', 'beth'],
          ['lle', 'where', 'ble'],
          ['pryd', 'when'],
          ['pam', 'why'],
          ['sut', 'how'],
          ['faint', 'how much, how many'],
          ['ers pryd', 'since when, how long'],
        ]),
      ],
    },
    notes: [
      'The verb comes straight after: Pam dach chi’n dysgu Cymraeg? Lle dach chi’n byw?',
      'Little words like o (from) go first: O le dach chi’n dod? = Where do you come from?',
      'Pryd and pan are both “when”: pryd asks, pan joins (pan o’n i’n blentyn = when I was a child).',
    ],
    examples: [
      { cy: 'Pam dach chi’n dysgu Cymraeg?', en: 'Why are you learning Welsh?' },
      { cy: 'Ers pryd dach chi’n byw yma?', en: 'How long have you lived here?' },
      { cy: 'O le dach chi’n dod?', en: 'Where do you come from?' },
    ],
    questions: [
      { q: 'They ask: “Ers pryd dach chi’n dysgu Cymraeg?” What do they want to know?', answer: 'How long you’ve been learning', wrong: ['Why you’re learning', 'Where you’re learning', 'Who teaches you'], why: 'ers pryd = since when.' },
      { q: 'They ask: “Pam dach chi yma?” What do they want to know?', answer: 'Why you’re here', wrong: ['When you arrived', 'Who you’re with', 'Where you’re staying'], why: 'pam = why.' },
      { q: '___ o’n i’n blentyn, … (When I was a child, …)', answer: 'Pan', wrong: ['Pryd', 'Pam', 'Pwy'], why: 'pan joins two parts of a sentence; pryd only asks.' },
    ],
  },
  {
    id: 'did',
    title: 'The past, the easy way: I did',
    need: 'One small table that puts any verb in the past. If you learn only one past tense, learn this.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('Say or ask', [
          ['wnes i', 'I did'],
          ['wnest ti', 'you did (friend)'],
          ['wnaeth o', 'he did', 'wnaeth e'],
          ['wnaethon ni', 'we did'],
          ['wnaethoch chi', 'you did (polite)'],
          ['wnaethon nhw', 'they did'],
        ]),
        col('Not', [
          ['wnes i ddim', 'I didn’t'],
          ['wnest ti ddim', 'you didn’t (friend)'],
          ['wnaeth o ddim', 'he didn’t', 'wnaeth e ddim'],
          ['wnaethon ni ddim', 'we didn’t'],
          ['wnaethoch chi ddim', 'you didn’t (polite)'],
          ['wnaethon nhw ddim', 'they didn’t'],
        ]),
      ],
    },
    notes: [
      'wnes i + verb = I …ed. The verb softens: dysgu → wnes i ddysgu, gweld → wnes i weld.',
      'No yn here: wnes i ddysgu, never “wnes i yn dysgu”.',
      'You’ll also hear endings on the verb itself: -ais i (I), -odd o (he), -on ni (we), -och chi (you). dysgais i = wnes i ddysgu.',
    ],
    examples: [
      { cy: 'Wnes i ddysgu Cymraeg efo llyfr.', en: 'I learned Welsh with a book.' },
      { cy: 'Be wnaethoch chi ddoe?', en: 'What did you do yesterday?' },
      { cy: 'Wnes i ddim deall.', en: 'I didn’t understand.' },
    ],
    questions: [
      { q: 'I learned = Wnes i ___', answer: 'ddysgu', wrong: ['dysgu', 'yn dysgu', 'wedi dysgu'], why: 'After wnes i the verb softens (d → dd), with no yn.' },
      { q: 'I saw = Wnes i ___', answer: 'weld', wrong: ['gweld', 'yn gweld', 'ngweld'], why: 'g disappears in the soft mutation: gweld → weld.' },
      { q: '“Dysgodd o Gymraeg yn yr ysgol.” Who learned?', answer: 'he did', wrong: ['I did', 'we did', 'you did'], why: '-odd is the he / she past ending.' },
      { q: '“Sut dysgoch chi Gymraeg?” means …', answer: 'How did you learn Welsh?', wrong: ['How do you learn Welsh?', 'How did we learn Welsh?', 'Will you learn Welsh?'], why: '-och chi is the “you” past ending.' },
    ],
  },
  {
    id: 'went',
    title: 'Went, came, got',
    need: 'The three irregular pasts you’ll hear in every story.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('went', [
          ['es i', 'I went'],
          ['est ti', 'you went (friend)'],
          ['aeth o', 'he went', 'aeth e'],
          ['aethon ni', 'we went'],
          ['aethoch chi', 'you went (polite)'],
          ['aethon nhw', 'they went'],
        ]),
        col('came', [
          ['des i', 'I came'],
          ['dest ti', 'you came (friend)'],
          ['daeth o', 'he came', 'daeth e'],
          ['daethon ni', 'we came'],
          ['daethoch chi', 'you came (polite)'],
          ['daethon nhw', 'they came'],
        ]),
        col('got, had', [
          ['ges i', 'I got'],
          ['gest ti', 'you got (friend)'],
          ['gaeth o', 'he got', 'cafodd o', 'cafodd e'],
          ['cawson ni', 'we got', 'gaethon ni'],
          ['cawsoch chi', 'you got (polite)', 'gaethoch chi'],
          ['cawson nhw', 'they got', 'gaethon nhw'],
        ]),
      ],
    },
    notes: [
      'Notice the pattern: es, des, ges. Learn one and you nearly have all three.',
      'Add ddim for the negative: es i ddim.',
    ],
    examples: [
      { cy: 'Des i yma i siarad Cymraeg.', en: 'I came here to speak Welsh.' },
      { cy: 'Es i i’r capel ddoe.', en: 'I went to the chapel yesterday.' },
      { cy: 'Pryd daethoch chi yma?', en: 'When did you come here?' },
    ],
    questions: [
      { q: 'They ask: “Pryd daethoch chi yma?” What do they want to know?', answer: 'When you came here', wrong: ['When you’re leaving', 'Why you came here', 'When they came here'], why: 'daethoch chi = you came.' },
      { q: '“Mi ges i fy ngeni yma” means …', answer: 'I was born here', wrong: ['I got lost here', 'I went home', 'I live here'], why: 'ges i fy ngeni = I was born. Locals will say this a lot.' },
    ],
  },
  {
    id: 'have',
    title: 'I have, I must',
    need: 'Welsh says “there is … with me”, and “it’s a must for me”.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('have: Mae …', [
          ['gen i', 'I have', 'gyda fi', 'da fi'],
          ['gen ti', 'you have (friend)', 'gyda ti'],
          ['gynno fo', 'he has', 'gyda fe', 'gyda fo'],
          ['gynnon ni', 'we have', 'gyda ni'],
          ['gynnoch chi', 'you have (polite)', 'gyda chi'],
          ['gynnyn nhw', 'they have', 'gyda nhw'],
        ]),
        col('must: Mae’n rhaid …', [
          ['i fi', 'I must', 'i mi'],
          ['i ti', 'you must (friend)'],
          ['iddo fo', 'he must', 'iddo fe'],
          ['i ni', 'we must'],
          ['i chi', 'you must (polite)'],
          ['iddyn nhw', 'they must'],
        ]),
      ],
    },
    notes: [
      'I have: Mae gen i … Do you have? Oes gynnoch chi …? I don’t have: Does gen i ddim …',
      'She: gynni hi, iddi hi.',
      'After both, the next word softens: Mae gen i gar (car). Mae’n rhaid i fi fynd (mynd).',
      'You’ll hear gyda fi or ’da fi for gen i. It means the same.',
    ],
    examples: [
      { cy: 'Mae gen i gwestiwn.', en: 'I have a question.' },
      { cy: 'Oes gynnoch chi amser?', en: 'Do you have time?' },
      { cy: 'Mae’n rhaid i fi fynd.', en: 'I have to go.' },
    ],
    questions: [
      { q: 'Do you have time? = ___ gynnoch chi amser?', answer: 'Oes', wrong: ['Mae', 'Ydy', 'Dach'], why: 'Questions about having start with Oes.' },
      { q: 'I don’t have a car. = ___ gen i ddim car.', answer: 'Does', wrong: ['Dydy', 'Mae', 'Oes'], why: 'Mae gen i → Does gen i ddim.' },
      { q: 'I have to go. = Mae’n rhaid i fi ___.', answer: 'fynd', wrong: ['mynd', 'yn mynd', 'i mynd'], why: 'After i fi the verb softens: mynd → fynd.' },
    ],
  },
  {
    id: 'was',
    title: 'I was, I used to',
    need: 'For telling your story, and understanding theirs.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('Say it', [
          ['o’n i', 'I was', 'ro’n i', 'roeddwn i'],
          ['oeddet ti', 'you were (friend)', 'o’t ti', 'roeddet ti'],
          ['oedd o', 'he was', 'roedd o', 'oedd e'],
          ['oedden ni', 'we were', 'o’n ni', 'roedden ni'],
          ['oeddech chi', 'you were (polite)', 'o’ch chi', 'roeddech chi'],
          ['oedden nhw', 'they were', 'o’n nhw', 'roedden nhw'],
        ]),
        col('Not', [
          ['do’n i ddim', 'I wasn’t', 'doeddwn i ddim'],
          ['doeddet ti ddim', 'you weren’t (friend)', 'do’t ti ddim'],
          ['doedd o ddim', 'he wasn’t', 'doedd e ddim'],
          ['doedden ni ddim', 'we weren’t', 'do’n ni ddim'],
          ['doeddech chi ddim', 'you weren’t (polite)', 'do’ch chi ddim'],
          ['doedden nhw ddim', 'they weren’t', 'do’n nhw ddim'],
        ]),
      ],
    },
    notes: [
      'It works like dw i: add ’n before a verb. O’n i’n byw yma = I was living here, I used to live here.',
      'Use o’n i for how things were, and wnes i or es i for something that happened once.',
      'An r- at the front (ro’n i, roedd o) changes nothing.',
    ],
    examples: [
      { cy: 'O’n i’n nerfus iawn.', en: 'I was very nervous.' },
      { cy: 'Oedd fy nain yn siarad Cymraeg.', en: 'My gran spoke Welsh.' },
      { cy: 'Do’n i ddim yn deall hynny.', en: 'I didn’t understand that.' },
    ],
    questions: [
      { q: 'I was living here when I was a child. = ___ i’n byw yma pan o’n i’n blentyn.', answer: 'O’n', wrong: ['Dw', 'Es', 'Bydda'], why: 'How things were: o’n i.' },
      { q: '“Oedd fy nhaid yn siarad Cymraeg” means …', answer: 'My grandad used to speak Welsh', wrong: ['My grandad speaks Welsh', 'My grandad will speak Welsh', 'My grandad wants to speak Welsh'], why: 'oedd … yn = was doing, used to do.' },
    ],
  },
  {
    id: 'will',
    title: 'I will',
    need: 'Plans: what you’re doing tomorrow, where you’ll be next.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('Say it', [
          ['bydda i', 'I will be'],
          ['byddi di', 'you will be (friend)'],
          ['bydd o', 'he will be', 'bydd e'],
          ['byddwn ni', 'we will be'],
          ['byddwch chi', 'you will be (polite)'],
          ['byddan nhw', 'they will be'],
        ]),
        col('Ask it', [
          ['fydda i?', 'will I be?'],
          ['fyddi di?', 'will you be? (friend)'],
          ['fydd o?', 'will he be?', 'fydd e?'],
          ['fyddwn ni?', 'will we be?'],
          ['fyddwch chi?', 'will you be? (polite)'],
          ['fyddan nhw?', 'will they be?'],
        ]),
      ],
    },
    notes: [
      'Add ’n before a verb: Bydda i’n mynd yfory = I’ll go tomorrow.',
      'Negative: f- and ddim. Fydda i ddim yma = I won’t be here.',
      'Easy way out: Dw i’n mynd yfory (I’m going tomorrow) works for plans too.',
    ],
    examples: [
      { cy: 'Bydda i yma yfory.', en: 'I’ll be here tomorrow.' },
      { cy: 'Fyddwch chi yn y capel ddydd Sul?', en: 'Will you be at the chapel on Sunday?' },
      { cy: 'Fydda i ddim yn mynd.', en: 'I won’t go.' },
    ],
    questions: [
      { q: 'I won’t be here tomorrow. = ___ i ddim yma yfory.', answer: 'Fydda', wrong: ['Bydda', 'Es', 'O’n'], why: 'b softens to f in negatives and questions.' },
      { q: 'I’ll go to Trelew tomorrow. = Bydda i ___ i Drelew yfory.', answer: '’n mynd', wrong: ['mynd', 'fynd', 'wedi mynd'], why: 'bydda i works like dw i: it needs ’n before the verb.' },
    ],
  },
  {
    id: 'can-would',
    title: 'Can, would, should',
    need: 'Polite requests, and the way to ask for help.',
    table: {
      rows: PEOPLE,
      core: I_AND_YOU,
      columns: [
        col('can', [
          ['alla i', 'I can', 'galla i', 'mi alla i'],
          ['alli di', 'you can (friend)', 'gelli di', 'elli di'],
          ['all o', 'he can', 'gall o', 'gall e'],
          ['allwn ni', 'we can', 'gallwn ni'],
          ['allwch chi', 'you can (polite)', 'gallwch chi'],
          ['allan nhw', 'they can', 'gallan nhw'],
        ]),
        col('would', [
          ['baswn i', 'I would', 'byddwn i', 'swn i'],
          ['baset ti', 'you would (friend)', 'byddet ti', 'set ti'],
          ['basai fo', 'he would', 'byddai fo', 'basa fo'],
          ['basen ni', 'we would', 'bydden ni'],
          ['basech chi', 'you would (polite)', 'byddech chi'],
          ['basen nhw', 'they would', 'bydden nhw'],
        ]),
        col('should', [
          ['dylwn i', 'I should'],
          ['dylet ti', 'you should (friend)'],
          ['dylai fo', 'he should', 'dylai fe'],
          ['dylen ni', 'we should'],
          ['dylech chi', 'you should (polite)'],
          ['dylen nhw', 'they should'],
        ]),
      ],
    },
    notes: [
      'After can and should the verb softens, with no yn: Allwch chi ddweud hynny eto? Dylwn i fynd.',
      'Would needs ’n: Baswn i’n hoffi paned = I’d like a cuppa.',
      'May I …? is Ga i …? Ga i ffilmio?',
      'Easy way out for can: Dw i’n gallu siarad = I can speak.',
    ],
    examples: [
      { cy: 'Allwch chi siarad yn arafach?', en: 'Can you speak slower?' },
      { cy: 'Baswn i’n hoffi paned.', en: 'I’d like a cuppa.' },
      { cy: 'Dylwn i fynd.', en: 'I should go.' },
    ],
    questions: [
      { q: 'Can you say that again? = Allwch chi ___ hynny eto?', answer: 'ddweud', wrong: ['dweud', 'yn dweud', 'ddim'], why: 'After allwch chi the verb softens: dweud → ddweud.' },
      { q: 'I’d like a cuppa. = Baswn i ___ paned.', answer: '’n hoffi', wrong: ['hoffi', 'wedi hoffi', 'i hoffi'], why: 'baswn i needs ’n before the verb.' },
      { q: 'May I film? = ___ ffilmio?', answer: 'Ga i', wrong: ['Dw i', 'Dylwn i', 'Baswn i'], why: 'Ga i …? asks permission.' },
    ],
  },
  {
    id: 'order',
    title: 'Building the sentence',
    need: 'Six rules that stop most beginner mistakes.',
    notes: [
      'The verb comes first: Mae Mirta’n byw yma = Mirta lives here.',
      'Saying who or what someone is: put it first, then dw i / ydy. Alex dw i. Athrawes ydy hi.',
      'Describing: mae … ’n. Mae hi’n hapus. Mae and ydy never go in the same sentence.',
      'wedi replaces yn to mean “have done”: Dw i wedi dysgu = I have learned.',
      'Describing words come after the thing: bwyd da = good food. There’s no word for “a”.',
      'Who / that is: sy’n. Pobl sy’n siarad Cymraeg = people who speak Welsh.',
    ],
    examples: [
      { cy: 'Alex dw i.', en: 'I’m Alex.' },
      { cy: 'Dw i wedi dysgu llawer o eiriau.', en: 'I’ve learned a lot of words.' },
      { cy: 'Dw i eisiau siarad efo pobl sy’n byw yma.', en: 'I want to talk to people who live here.' },
    ],
    questions: [
      { q: 'I’m Alex.', answer: 'Alex dw i.', wrong: ['Dw i’n Alex.', 'Mae Alex dw i.', 'Dw i yn Alex ydy.'], why: 'A name goes first, with no yn.' },
      { q: 'Mirta lives here.', answer: 'Mae Mirta’n byw yma.', wrong: ['Mirta’n byw yma mae.', 'Mirta byw yma.', 'Ydy Mirta’n byw yma.'], why: 'The verb comes first: Mae Mirta’n …' },
      { q: 'I have learned.', answer: 'Dw i wedi dysgu.', wrong: ['Dw i’n wedi dysgu.', 'Dw i’n dysgu.', 'Mae gen i dysgu.'], why: 'wedi takes the place of yn. Never both.' },
      { q: 'good food', answer: 'bwyd da', wrong: ['da bwyd', 'bwyd yn da', 'un bwyd da ydy'], why: 'Describing words follow the noun.' },
      { q: 'people who speak Welsh', answer: 'pobl sy’n siarad Cymraeg', wrong: ['pobl mae’n siarad Cymraeg', 'pobl pwy siarad Cymraeg', 'pobl ydy siarad Cymraeg'], why: 'sy’n = who is, who does.' },
    ],
  },
  {
    id: 'that',
    title: 'I think that …',
    need: 'Opinions. It turns two short sentences into one.',
    table: {
      rows: PEOPLE,
      core: [0, 2],
      columns: [
        col('that …', [
          ['’mod i', 'that I am', 'bod fi', 'fy mod i'],
          ['bod ti', 'that you are (friend)', 'fod ti', 'dy fod ti'],
          ['bod o', 'that he is', 'fod o', 'bod e'],
          ['bod ni', 'that we are'],
          ['bod chi', 'that you are (polite)'],
          ['bod nhw', 'that they are'],
        ]),
      ],
    },
    notes: [
      'bod replaces mae: Mae’n braf → Dw i’n meddwl bod hi’n braf. Never “bod mae”.',
      'With a name or a thing it’s just bod: Dw i’n meddwl bod Gaiman yn hyfryd.',
      'It works after meddwl (think), gwybod (know), gobeithio (hope).',
    ],
    examples: [
      { cy: 'Dw i’n meddwl ’mod i’n deall.', en: 'I think I understand.' },
      { cy: 'Dw i’n meddwl bod y bwyd yn dda.', en: 'I think the food is good.' },
      { cy: 'Dw i’n meddwl bod hi’n anodd.', en: 'I think it’s difficult.' },
    ],
    questions: [
      { q: 'I think the food is good. = Dw i’n meddwl ___ y bwyd yn dda.', answer: 'bod', wrong: ['mae', 'bod mae', 'ydy'], why: 'mae turns into bod after “I think”.' },
      { q: 'I think I understand. = Dw i’n meddwl ___ i’n deall.', answer: '’mod', wrong: ['dw', 'bod dw', 'mae'], why: '’mod i = that I am.' },
    ],
  },
  {
    id: 'who-that',
    title: 'The one who, what I said',
    need: 'Relative clauses: how people add detail to a person or thing. You’ll hear one in almost every answer.',
    table: {
      rows: ['who speak', 'who don’t speak', 'who have learned', 'who used to live', 'who came', 'who will be here'],
      core: [0, 1, 2, 3, 4],
      columns: [
        col('pobl … (people)', [
          ['sy’n siarad', 'who speak'],
          ['sy ddim yn siarad', 'who don’t speak'],
          ['sy wedi dysgu', 'who have learned'],
          ['oedd yn byw', 'who were living, used to live'],
          ['ddaeth', 'who came', 'a ddaeth'],
          ['fydd yma', 'who will be here'],
        ]),
      ],
    },
    notes: [
      'Welsh doesn’t need a word for who, which or that. The verb goes straight after the person or thing.',
      'If the person or thing is doing it now, use sy’n: pobl sy’n byw yma = people who live here.',
      'If someone else is doing it, use the normal verb: y bwyd dw i’n hoffi = the food (that) I like. Not sy.',
      'In the past the verb softens and stays singular, even for many people: y bobl ddaeth yma = the people who came here.',
      'What I said, that which I said: be ddwedais i. In writing: yr hyn ddwedais i. Dyna be ddwedais i = that’s what I said.',
      'The place where: lle. The reason why: pam. Dyna pam dw i yma = that’s why I’m here.',
      'The one who: yr un sy’n … The ones who: y rhai sy’n …',
    ],
    examples: [
      { cy: 'Dw i’n nabod pobl sy’n siarad Cymraeg.', en: 'I know people who speak Welsh.' },
      { cy: 'Dyna be ddwedais i.', en: 'That’s what I said.' },
      { cy: 'Dyna’r bwyd dw i’n hoffi.', en: 'That’s the food I like.' },
      { cy: 'Dw i’n deall be ddwedaist ti.', en: 'I understand what you said.' },
      { cy: 'Dyma’r tŷ lle dw i’n aros.', en: 'This is the house where I’m staying.' },
    ],
    questions: [
      { q: 'the food that I like = y bwyd ___ hoffi', answer: 'dw i’n', wrong: ['sy’n', 'sy i’n', 'bod i’n'], why: 'I do the liking, not the food, so use the normal dw i’n.' },
      { q: 'the woman who lives here = y ddynes ___ byw yma', answer: 'sy’n', wrong: ['mae’n', 'pwy’n', 'ydy’n'], why: 'She does the living, now, so sy’n. pwy only asks questions.' },
      { q: 'the people who came here = y bobl ___ yma', answer: 'ddaeth', wrong: ['sy’n daeth', 'ddaethon', 'pwy daeth'], why: 'In the past: soft mutation, and the verb stays singular.' },
      { q: 'That’s what I said. = Dyna ___ ddwedais i.', answer: 'be', wrong: ['bod', 'sy', 'pwy'], why: 'be = what, that which. In writing you’ll see yr hyn.' },
      { q: 'That’s why I’m here. = Dyna ___ dw i yma.', answer: 'pam', wrong: ['be', 'sy', 'pan'], why: 'dyna pam = that’s why.' },
      { q: '“y gair ddwedaist ti” means …', answer: 'the word you said', wrong: ['the word I said', 'you said a word', 'who said the word'], why: 'the word + (that) you said. Welsh leaves out “that”.' },
      { q: '“Mae’r bobl oedd yn byw yma yn siarad Cymraeg.” Which people?', answer: 'the people who used to live here', wrong: ['the people who live here now', 'the people who will live here', 'the people who don’t live here'], why: 'oedd yn byw = who were living, who used to live.' },
    ],
  },
  {
    id: 'more',
    title: 'More, so much, that much',
    need: 'For comparing places, languages and how much you’ve learned.',
    table: {
      rows: ['more', 'more than', 'a lot more', 'so much', 'that much more', 'that much', 'more and more', 'so difficult'],
      core: [0, 1, 2, 3, 4, 5, 6, 7],
      columns: [
        col('Welsh', [
          ['mwy', 'more'],
          ['mwy na', 'more than', 'mwy nag'],
          ['llawer mwy', 'a lot more'],
          ['cymaint', 'so much', 'gymaint'],
          ['cymaint mwy', 'so much more, that much more', 'gymaint mwy'],
          ['cymaint â hynny', 'that much', 'gymaint â hynny'],
          ['mwy a mwy', 'more and more'],
          ['mor anodd', 'so difficult'],
        ]),
      ],
    },
    notes: [
      'Short words take -ach: anodd → anoddach (harder), hawdd → hawddach (easier). Then na = than.',
      'Four to learn by heart: da → gwell (better), drwg → gwaeth (worse), mawr → mwy (bigger), bach → llai (smaller).',
      'The most: gorau (best), gwaetha (worst), mwya (biggest), anodda (hardest).',
      'mor = so. mor … â = as … as: mor fawr â Trelew = as big as Trelew.',
      'The more the better: Gorau po fwya!',
    ],
    examples: [
      { cy: 'Dw i’n deall mwy a mwy bob dydd.', en: 'I understand more and more every day.' },
      { cy: 'Dw i wedi dysgu cymaint yma.', en: 'I’ve learned so much here.' },
      { cy: 'Mae Cymraeg yn anoddach na Sbaeneg.', en: 'Welsh is harder than Spanish.' },
    ],
    questions: [
      { q: 'Welsh is harder than Spanish. = Mae Cymraeg yn ___ Sbaeneg.', answer: 'anoddach na', wrong: ['anodd na', 'mor anodd na', 'anodda na'], why: '-ach + na = harder than.' },
      { q: 'I’ve learned so much. = Dw i wedi dysgu ___.', answer: 'cymaint', wrong: ['mor', 'llai', 'gorau'], why: 'cymaint = so much. mor goes before a describing word: mor dda.' },
      { q: 'better', answer: 'gwell', wrong: ['mwy da', 'daach', 'gorau'], why: 'da → gwell → gorau: good, better, best.' },
      { q: '“Gorau po fwya!” means …', answer: 'The more the better!', wrong: ['The best is over!', 'Bigger than the best!', 'As good as ever!'], why: 'A set phrase. Say it when someone invites a crowd.' },
    ],
  },
  {
    id: 'my-your',
    title: 'My, your, and mutations',
    need: 'Last on purpose. If you get a mutation wrong, people still understand you. Mainly, recognise the changed word.',
    table: {
      rows: ['my', 'your (friend)', 'his', 'her', 'our', 'your (polite)', 'their'],
      core: [0, 5],
      columns: [
        col('house (tŷ)', [
          ['fy nhŷ i', 'my house'],
          ['dy dŷ di', 'your house (friend)'],
          ['ei dŷ o', 'his house', 'ei dŷ e'],
          ['ei thŷ hi', 'her house'],
          ['ein tŷ ni', 'our house'],
          ['eich tŷ chi', 'your house (polite)'],
          ['eu tŷ nhw', 'their house'],
        ]),
      ],
    },
    notes: [
      'Soft (the common one): p→b, t→d, c→g, b→f, d→dd, m→f, ll→l, rh→r, and g disappears.',
      'Soft comes after i (to), o (from), dy (your), ei (his), gen i, and wnes i + verb: i Drelew, o Gymru.',
      'Nasal comes after fy (my) and yn (in): p→mh, t→nh, c→ngh, b→m, d→n, g→ng. yn Nhrelew, yng Nghymru.',
      'Aspirate comes after ei (her) and a (and): p→ph, t→th, c→ch. te a choffi.',
      'Hear a word you don’t know? Undo the first letter: Nhrelew → Trelew, ddysgu → dysgu, weld → gweld.',
    ],
    examples: [
      { cy: 'Mae fy nheulu i’n byw yng Nghymru.', en: 'My family lives in Wales.' },
      { cy: 'Dw i’n mynd i Drelew.', en: 'I’m going to Trelew.' },
      { cy: 'Be ydy eich enw chi?', en: 'What’s your name?' },
    ],
    questions: [
      { q: 'to Trelew = i ___', answer: 'Drelew', wrong: ['Trelew', 'Nhrelew', 'Threlew'], why: 'Soft mutation after i: t → d.' },
      { q: 'in Trelew = yn ___', answer: 'Nhrelew', wrong: ['Drelew', 'Trelew', 'Threlew'], why: 'Nasal mutation after yn (in): t → nh.' },
      { q: 'You hear “ddosbarth”. Which word is it?', answer: 'dosbarth (class)', wrong: ['tost (toast)', 'gosod (put)', 'bob (every)'], why: 'dd comes from d.' },
      { q: 'You hear “weld”. Which word is it?', answer: 'gweld (see)', wrong: ['mel (honey)', 'llwyd (grey)', 'bwyd (food)'], why: 'g disappears in the soft mutation.' },
      { q: 'my family = fy ___ i', answer: 'nheulu', wrong: ['teulu', 'deulu', 'theulu'], why: 'Nasal mutation after fy: t → nh.' },
    ],
  },
]

/** Every Welsh line and form (for audio). */
export function grammarWelsh(): string[] {
  const out: string[] = []
  for (const t of GRAMMAR_TOPICS) {
    for (const c of t.table?.columns ?? []) for (const x of c.cells) out.push(x.cy)
    for (const e of t.examples) out.push(e.cy)
  }
  return out
}
