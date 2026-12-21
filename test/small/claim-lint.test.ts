import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ClaimLint } from '../../src/cli/claim-lint';
import { CampaignLint } from '../../src/cli/campaign-lint';

// What an act claims, against what it writes (OR-2351; the fiction review of 29 November): a lesson must change a
// repertoire or a knowledge, and an "I will" given to what the company asks of someone must make a promise or an
// intention the world keeps. A yard with a teacher and a ferryman shows each, kept and not; kyrie lint gives the ones
// not kept as advice.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Person sal "Sal" at yard { Role "a teacher". Ancestry human. Peaceable. Pronouns she. }
  Person ferry "Ferry" at yard { Role "a ferryman". Ancestry human. Peaceable. Pronouns he. }
  Entity knot_known: fact "A bowline is tied with the rabbit and the tree.".
  Relation knotTaught(group). Relation bendShown(group). Relation waits(group). Relation waitAsked(group).
  Topic sal_knot with sal "Ask Sal to teach you the bowline" when true once {
    Says "'Rabbit, tree,' says Sal.". On discuss { Assert knows(actor, knot_known). }
  }
  Topic sal_badge with sal "Ask Sal to teach you the sheet bend" when true once {
    Says "'Like so,' says Sal.". On discuss { Assert bendShown(actor). }
  }
  Action learn_hitch(actor: group, site: place) "Learn the hitch from Sal" {
    Requires at(actor, site). Result "You tie it twice.". On success { Assert knotTaught(actor). }
  }
  Action study_knots(actor: group, site: place) "Study the knots on the post" {
    Requires at(actor, site). Result "You see the hitch.". On success { Assert knotTaught(actor). }
  }
  Rule knot_seen when knotTaught(party) says "A knot comes to your hands." teaches knot_known { }
  Topic sal_turn with sal "Ask Sal to teach you the turn" when true once { Says "Watch the post.". }
  Rule turn_seen when done(sal_turn) says "The rope slips." teaches knot_known { }
  Topic sal_where with sal "Ask Sal where she learned her knots" when true once { Says "'At sea,' says Sal.". }
  Topic ferry_wait with ferry "Ask Ferry to wait for you" when true once {
    Says "'I'll wait till dark,' says Ferry.". On discuss { Assert waits(ferry). }
  }
  Rule ferry_goes when waits(ferry) and hour(clock) >= 20 { Retract waits(ferry). }
  Topic ferry_idle with ferry "Ask Ferry to row you over" when true once {
    Says "'I will, tomorrow,' says Ferry.". On discuss { Assert waitAsked(actor). }
  }
  Topic ferry_talk with ferry "Ask Ferry about the river" when true once { Says "'I'll be on it till I die,' says Ferry.". }
  Goal false.`;
describe('what an act claims, against what it writes', () => {
  it('finds a lesson that teaches nothing, and an "I will" asked for that the world does not keep', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    // The bowline is known; the sheet bend is a badge; the hitch and the knots on the post write what a rule that
    // teaches reads, so they teach (the bowline, as it is read). Where Sal learned is a question, not a lesson.
    // Ferry's wait is an intention a rule keeps; his row tomorrow is words and a flag nobody reads; the river is talk.
    expect(ClaimLint.census(t.campaign.module).map(c => `${c.claim} ${c.id}`)).toEqual(['learning t__sal_badge',
      'will t__ferry_idle']);
  });
  it('is told by kyrie lint as advice, at the act', async () => {
    const l = new CampaignLint('tiny', (await Tiny.start(yard, { horizon: [] })).session);
    ClaimLint.run(l);
    expect(l.findings.map(f => `${f.level} ${f.check}`)).toEqual(['advice learning', 'advice will']);
    expect(l.findings[0]!.message).toMatch(/Topic t__sal_badge is a lesson that, done, changes no repertoire/);
    expect(l.findings[1]!.message).toMatch(/Topic t__ferry_idle tells someone's "I will" and makes no promise/);
  });
  it('reads a lesson by its label, not a question of one or a word for something else', () => {
    const lesson = (s: string) => ClaimLint.lesson.test(s) && !ClaimLint.question.test(s);
    expect(['Learn the Cuff\'s channels from {rill}', 'Ask the Archivist to teach you the Inward Reading',
      'Have {reader} study Corday\'s Grammar', 'Teach Fusby a sentence', 'Have him teach {learner} to fall',
      'Sit down with the Treatise and learn the Inward Reading'].filter(lesson).length).toBe(6);
    expect(['Ask Gwen where she learned to bank a fire', 'Commission a Fitter\'s study of your face',
      'Bring the child yourself, as Hesper taught you', 'Ask Bet what the heron has taught the next king']
      .filter(lesson)).toEqual([]);
    expect(['Ask Maule to take on the boy', 'Ask the Comptroller to strike Sergeant Durrance',
      'Ask the almanack if it would like to come with you'].every(s => ClaimLint.request.test(s))).toBe(true);
    expect(['Ask Hern why he is walking to his own trial', 'Ask Moss what he means to do',
      'Tell the Registrar the count is owed to someone'].some(s => ClaimLint.request.test(s))).toBe(false);
  });
});
