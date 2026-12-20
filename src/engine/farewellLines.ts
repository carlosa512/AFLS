/**
 * What a player writes you when he retires, and when he is elected to the Hall of Fame, in the voice his personality
 * gives him (`farewell.ts` chooses among the lines, as `playerQuote.ts` does for his quotes). The same personalities his
 * SNN quotes speak in, so one player has one voice; the lines live here so the quotes' own banks and checks are
 * untouched. A slot is a fact and nothing else: {city} and {team} (the team he is writing to), {seasons} and {withUs}
 * ("eight seasons", his career and his years with you), {draftYear}, {titleYear}, {captainYear}, {starterYear} (his one
 * season as your starter), {starts} ("three seasons" as your starter, for more than one), {concussions} ("three
 * concussions"), {role} ("coaching linebackers") and {coachCity}. A line with a slot is left out when its fact is
 * missing. A plain string fits anyone; a pair fits only its case (`FarewellCond`) and is chosen ahead of the plain ones.
 * No line recites a stat or names an honor: the numbers sit in the card under the letter. Health comes first in every
 * voice, so each `open` bank has a line for a player retiring over concussions (`hurt`), or the plain voice's speaks.
 */
import type { PersonalityName } from './personality';

/** The moments a letter can mention, most specific first (`farewellFacts` orders a player's cases this way). */
export type FarewellCase = 'hurt' | 'coaching' | 'oneTeam' | 'title' | 'captain' | 'starter' | 'drafted';
/**
 * A case, or a plain fact that only keeps a line from printing where it would be wrong: `noTitle` (no title anywhere on his
 * record), `long` (ten seasons or more), `moved` (he played somewhere else too).
 */
export type FarewellCond = FarewellCase | 'noTitle' | 'long' | 'moved';

export type FarewellSlot = 'subject' | 'open' | 'moment' | 'close' | 'elected' | 'electedMoment' | 'electedClose';

export type FarewellEntry = string | readonly [FarewellCond, string];
export type FarewellVoiceLines = Partial<Record<FarewellSlot, readonly FarewellEntry[]>>;

/** Every slot, with a line for anyone and one for every case: the voice of an old save's retiree and of a spent bank. */
export const FAREWELL_PLAIN: Record<FarewellSlot, readonly FarewellEntry[]> = {
  subject: ["I'm retiring", 'Time to retire', ['long', '{seasons} is enough']],
  open: [
    "I wanted you to hear it from me first. I'm retiring.",
    "I've decided to retire, and I wanted to tell you myself.",
    "I'm retiring. I'm at peace with it.",
    ['hurt', "I'm retiring. I've had {concussions}, and the doctors and I agree it's time to stop."],
    ['hurt', "I'm retiring. After {concussions}, I have to put my health first."],
  ],
  moment: [
    ['coaching', "I'll be {role} in {coachCity} next season, so football isn't done with me yet."],
    ['coaching', "I'm going into coaching. I want to teach young players what this game taught me."],
    ['oneTeam', '{city} is the only team I ever played for, and I never wanted another.'],
    ['oneTeam', 'I spent my whole career in {city}, and I would do it again.'],
    ['title', 'Winning the title with you in {titleYear} is what I will remember longest.'],
    ['title', 'Nothing tops the night we won it all in {titleYear}. I still think about it.'],
    ['captain', 'Being voted a captain here in {captainYear} meant more to me than anything else I did.'],
    ['captain', 'My teammates made me a captain in {captainYear}. I tried to deserve it every day.'],
    ['starter', 'You made me your starter in {starterYear}, and that is the season I will remember.'],
    ['starter', 'I started for you for {starts}, and I never took a snap for granted.'],
    ['starter', 'Starting for you in {starterYear} was the best football I ever played.'],
    ['starter', 'I will always be grateful you gave me the job in {starterYear}.'],
    ['starter', 'You trusted me with a starting job for {starts}. I tried to earn it every week.'],
    ['starter', '{starts} as your starter is more than I ever expected when I got here.'],
    ['drafted', '{city} drafted me in {draftYear} and gave me my chance. I never forgot that.'],
    ['drafted', 'You took a chance on me in the {draftYear} draft. I hope I paid it back.'],
  ],
  close: [
    'Thank you for everything.',
    'Thank you for the chance to play for you.',
    'Please thank the trainers and the equipment staff for me.',
    ['oneTeam', 'Thank you for letting me play my whole career in {city}.'],
  ],
  elected: [
    "I got the call today. I'm in the Hall of Fame.",
    "The Hall of Fame called this morning. I'm in, and I wanted you to know.",
  ],
  electedMoment: [
    ['drafted', 'It started when {city} drafted me and gave me my first chance.'],
    ['oneTeam', 'I played my whole career in {city}, so this belongs to the {team} too.'],
    ['title', 'We won the title together in {titleYear}. That ring helped get me here.'],
    ['captain', 'Being your captain in {captainYear} is part of why I got this call.'],
    ['starter', 'You made me your starter, and this is where that led.'],
    'I played {withUs} for the {team}, and those years are a big part of this.',
    '{withUs} with the {team} helped get me here.',
  ],
  electedClose: ["I hope you'll be there when I get my jacket.", 'Thank you for your part in this.'],
};

export const FAREWELL_LINES: Record<PersonalityName, FarewellVoiceLines> = {
  'Locker-Room Lawyer': {
    subject: ['My decision', "I'm retiring, effective today"],
    open: [
      "I'm retiring, and I wanted the decision to come from me and nobody else.",
      "I've thought it through from every side. I'm retiring.",
      ['hurt', "I'm retiring. I've had {concussions}, and I read every report the doctors gave me. I agree with them."],
    ],
    moment: [
      ['starter', 'You named me the starter in {starterYear}, and I held up my end of it.'],
      ['oneTeam', 'I read every contract {city} ever put in front of me, and I signed every one of them.'],
    ],
    close: [
      'I expect the team to remember my years here as fairly as I will.',
      'Thank you for always explaining your decisions to me. Not every team does.',
    ],
    elected: ["I got the call today. I'm in the Hall of Fame, and I read the vote twice."],
  },
  'Born Leader': {
    subject: ["I'm retiring", 'Stepping away'],
    open: [
      "I'm retiring. I wanted you and my teammates to hear it from me first.",
      "I've told the locker room, and now I'm telling you. I'm retiring.",
      ['hurt', "I'm retiring. I've had {concussions}, and the doctors and I agree it's time to stop."],
    ],
    moment: [
      ['starter', 'Leading this team as a starter in {starterYear} meant everything to me.'],
      [
        'captain',
        'Please thank the trainers for me. They looked after me every time. Being voted a captain here in {captainYear} is what I am proudest of.',
      ],
      ['oneTeam', 'I wore one jersey my whole career, and I tried to make it mean something in {city}.'],
    ],
    close: [
      'Look after the young players. They are better than they know.',
      'Thank you for trusting me with this team.',
    ],
    elected: ["I got the call today. I'm in the Hall of Fame, and every teammate I had is in it with me."],
    electedClose: ['I want my old teammates there when I get my jacket.'],
  },
  'Dirty Player': {
    subject: ["I'm done", "I'm retiring"],
    open: [
      "I'm done. My body made the call before I did.",
      "I'm retiring. I played it hard every snap, and I'm not sorry for any of it.",
      ['hurt', "I'm retiring. I've had {concussions}, and even I know when to stop."],
    ],
    moment: [['starter', 'You put me on the field in {starterYear}, and I made sure people felt it.']],
    close: ['Every team we played was glad to see me go before you were.', 'Thank you for letting me play my way.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and plenty of people won't like it."],
  },
  Volatile: {
    subject: ["I'm retiring", 'This is it'],
    open: [
      "I'm retiring. I've gone back and forth for weeks, and this is it.",
      "I'm retiring. Some days I'm sure, and some days I'm not, but today I am.",
      ['hurt', "I'm retiring. I've had {concussions}, and I can't keep pretending they don't matter."],
    ],
    moment: [['starter', 'Starting for you in {starterYear} was the best year I had, even on the bad days.']],
    close: ["I know I wasn't always easy. Thank you for putting up with me.", "I'll miss it more than I can say."],
    elected: ["I got the call today, and I cried. I'm in the Hall of Fame."],
  },
  Diva: {
    subject: ["I'm retiring", 'My last snap'],
    open: [
      "I'm retiring. I wanted to go out while people still remember what I could do.",
      "I'm retiring, and I wanted you to be the first to know.",
      ['hurt', "I'm retiring. I've had {concussions}, and I want to enjoy what comes next."],
    ],
    moment: [
      ['starter', 'You gave me the starting job in {starterYear}. I knew you would.'],
      ['title', 'We won the title in {titleYear}. I made sure everybody saw it.'],
    ],
    close: ['Football was good to me, and I think I was good for football.', 'Thank you for giving me the stage.'],
    elected: ["I got the call today. I'm in the Hall of Fame, right where I always said I'd be."],
    electedClose: ['Save me a good seat at the ceremony. I have a speech ready.'],
  },
  'Consummate Pro': {
    subject: ["I'm retiring", 'Thank you'],
    open: [
      "I'm retiring. I wanted to tell you in person, so this letter comes first.",
      "I've decided to retire, and I'm at peace with it.",
      ['hurt', "I'm retiring. I've had {concussions}, and my family and the doctors agree it's the right time."],
    ],
    moment: [['starter', 'Starting for you for {starts} was the best job I ever had.']],
    close: [
      'Thank you to the coaches, the trainers and everyone who works behind the scenes.',
      'It was an honor to play for this team.',
    ],
    elected: ["I got the call today. I'm in the Hall of Fame, and I'm grateful."],
  },
  Clutch: {
    subject: ["I'm retiring", 'One last call'],
    open: [
      "I'm retiring. I always wanted the ball when it mattered, and now it's time to hand it off.",
      "I'm retiring. I'd rather leave a step early than a step late.",
      ['hurt', "I'm retiring. I've had {concussions}, and this is one call I can't get wrong."],
    ],
    moment: [
      ['starter', 'You put me out there every week in {starterYear}, and I loved the pressure.'],
      ['title', 'Winning it all with you in {titleYear} is the moment I will replay for the rest of my life.'],
    ],
    close: ['Thank you for trusting me in the big moments.', 'I loved every big game we played.'],
    elected: ["I got the call today. I'm in the Hall of Fame."],
  },
  Jittery: {
    subject: ["I'm retiring", 'Hard to write this'],
    open: [
      "I'm retiring. I've started this letter about five times.",
      "I'm retiring. I'm nervous about what comes next, but I know it's right.",
      ['hurt', "I'm retiring. I've had {concussions}, and I've been scared for a while now."],
    ],
    moment: [['starter', 'I was nervous every week I started for you in {starterYear}, and I loved it anyway.']],
    close: ['Thank you for being patient with me.', "I hope I didn't let you down too often."],
    elected: ["I got the call today, and I had to sit down. I'm in the Hall of Fame."],
  },
  Mercenary: {
    subject: ["I'm retiring", 'Done with football'],
    open: [
      "I'm retiring. It's a business decision, like all the others.",
      "I'm retiring. My body is worth more to me now than another contract.",
      ['hurt', "I'm retiring. I've had {concussions}, and no contract is worth another one."],
    ],
    moment: [['starter', "You paid me to start in {starterYear}, and I think you got your money's worth."]],
    close: ['Thank you for always paying me what I was worth.', 'It was good business for both of us.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and nobody can take that one back."],
  },
  'Ring Chaser': {
    subject: ["I'm retiring", 'My last season'],
    open: [
      "I'm retiring. I came here to win, and I gave it everything I had.",
      ['noTitle', "I'm retiring. I never got the ring, and that will stay with me."],
      ['hurt', "I'm retiring. I've had {concussions}, and not even a title is worth another one."],
    ],
    moment: [
      ['starter', 'I started for you in {starterYear} because I thought we could win it all.'],
      ['title', 'We won the title in {titleYear}. That was the whole reason I played.'],
    ],
    close: ['Go win one for me.', 'Thank you for always trying to win.'],
    elected: ["I got the call today. I'm in the Hall of Fame."],
  },
  'Company Man': {
    subject: ["I'm retiring", 'Thank you for everything'],
    open: [
      "I wanted you to hear it from me first. I'm retiring.",
      "I'm retiring. This team has been my home, and I wanted you to know before anyone else.",
      ['hurt', "I'm retiring. I've had {concussions}, and the team doctors were right to tell me to stop."],
    ],
    moment: [
      ['starter', 'Starting for this team in {starterYear} was a dream for me.'],
      ['oneTeam', "{city} drafted me in {draftYear}, and I never played anywhere else. I'm proud of that."],
      ['oneTeam', "I never played for anyone but {city}. I'm proud of that."],
    ],
    close: ['Thank you for everything.', 'If the team ever needs me, I will be there.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and I owe so much of it to this team."],
  },
  Hothead: {
    subject: ["I'm retiring", "I'm out"],
    open: [
      "I'm retiring. I'm going out on my terms.",
      "I'm out. I'm retiring, and I'm not changing my mind.",
      ['hurt', "I'm retiring. I've had {concussions}, and I'm angry about it, but I'm stopping."],
    ],
    moment: [['starter', 'I fought for that starting job in {starterYear}, and I never gave it up easy.']],
    close: ['I played angry, and I played hard. Thank you for putting up with both.', 'I left it all on the field.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and I'm still a little fired up."],
  },
  Driven: {
    subject: ["I'm retiring", 'The work is done'],
    open: [
      "I'm retiring. I can't train the way I need to anymore, and I won't play any other way.",
      "I'm retiring. The work was always the part I loved most.",
      ['hurt', "I'm retiring. I've had {concussions}, and I have to work on my health now."],
    ],
    moment: [
      ['starter', 'I started for you for {starts}, and I never stopped working for it.'],
      ['starter', 'I earned the starting job here in {starterYear}, and I worked every day to keep it.'],
    ],
    close: ['Thank you for pushing me.', 'I gave this team every hour I had.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and every early morning was worth it."],
  },
  'Fiery Competitor': {
    subject: ["I'm retiring", 'Hardest call I ever made'],
    open: [
      ['noTitle', "I'm retiring. I hate leaving without a title, but I can't play the way this team needs anymore."],
      "I'm retiring. I can't compete the way I want to anymore, so it's time.",
      ['hurt', "I'm retiring. I've had {concussions}, and that's the one fight I can't win."],
    ],
    moment: [
      ['starter', 'You made me a starter in {starterYear}, and I tried to win every snap.'],
      ['oneTeam', 'I played {seasons} in {city}, and I gave the team everything I had.'],
    ],
    close: ['I hated losing every single week. I hope that showed.', 'Beat everybody for me.'],
    elected: ["I got the call today. I'm in the Hall of Fame, and I want to win this one too."],
  },
  'Quiet Pro': {
    subject: ["I'm retiring", ['long', '{seasons} is enough']],
    open: [
      ['long', "I'm retiring. {seasons} is enough for me."],
      "I'm retiring. It's time.",
      ['hurt', "I'm retiring. I've had {concussions}, and that's enough."],
    ],
    moment: [['starter', 'I liked starting for you in {starterYear}.']],
    close: [
      ['oneTeam', 'Thank you for letting me play my whole career in {city}.'],
      'Thank you.',
      'Thanks for the chance.',
    ],
    elected: ["I got the call today. I'm in the Hall of Fame."],
    electedClose: ['Thank you.'],
  },
  Coaster: {
    subject: ["I'm retiring", 'Time to rest'],
    open: [
      "I'm retiring. I'm ready for some quiet mornings.",
      "I'm retiring. I had a good run, and I'm happy with it.",
      ['hurt', "I'm retiring. I've had {concussions}, and I'd like a long rest."],
    ],
    moment: [['starter', 'Starting in {starterYear} was a lot of work, but I enjoyed it.']],
    close: ['Thanks for everything. It was fun.', 'I had a good time here.'],
    elected: ["I got the call today. I'm in the Hall of Fame, which still surprises me."],
  },
  Easygoing: {
    subject: ["I'm retiring", ['long', '{seasons} is enough']],
    open: [
      ['moved', "I'm retiring after {seasons}. I only had {withUs} in {city}, but they were good ones."],
      [
        'starter',
        "I'm retiring after {seasons}. I started every game I could for you in {starterYear}, and that's the year I'll remember.",
      ],
      "I'm retiring. I loved just about every day of it.",
      ['hurt', "I'm retiring. I've had {concussions}, so it's time to take it easy."],
    ],
    close: ['Thanks for the chance.', 'It was a lot of fun. Thank you.'],
    elected: ["I got the call today. I'm in the Hall of Fame, if you can believe it."],
  },
  'Even-Keeled': {
    subject: ["I'm retiring", 'My decision to retire'],
    open: [
      "I'm retiring. I've thought about it calmly, and it's the right time.",
      "I'm retiring. No regrets, and no hard feelings.",
      ['hurt', "I'm retiring. I've had {concussions}, and it's the sensible choice."],
    ],
    moment: [['starter', 'Starting for you in {starterYear} was a good year for me.']],
    close: ['Thank you for the steady years.', 'I enjoyed my time here.'],
    elected: ["I got the call today. I'm in the Hall of Fame."],
  },
};
