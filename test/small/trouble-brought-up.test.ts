import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { AimSaid } from '../../src/presentation/aim-said';
import { Succession } from '../../src/presentation/succession';
import { ToldLines } from '../../src/presentation/told-lines';
import { Troubled } from '../support/troubled';

// A trouble somebody of a town knows of is brought up to a company that has not asked (OR-11113; data/rules/bonds.kyr:
// bringsUp): said once, in their own words, where they are or across the green from their door; and the page has the
// row that takes it up as an aim.
describe('a trouble somebody knows of', () => {
  it('is called across the green to a company that comes in, unasked, with the row that takes it up', async () => {
    const t = await Troubled.start(Troubled.both);
    expect([Troubled.knows(t), Troubled.rows(t).some(r => r.includes('the grinding'))]).toEqual([[], false]);
    await t.perform('go(t__lane,t__green)');
    expect(Troubled.knows(t)).toEqual(['mill']);
    expect(Troubled.rows(t)).toContain('Set out to the mill about the grinding');
    // "Aiden calls you over." had stood by itself, and his words under it read as said by one who was not there.
    expect(ToldLines.paragraphs(t.leaf.exchange!.lines).map(l => l.text)).toEqual([
      'Ned calls you over from the door. ‘Nobody grinds at the mill,’ says Ned.']);
    // It is known of them (Perceptions.how), as anything told is: never as a thing the company saw for itself.
    const facts = (relation: string) => t.campaign.world.related(relation, 'party')
      .filter(r => r.args.includes('t__mill_told')).map(r => r.args);
    expect([facts('toldBy'), facts('witnessed')]).toEqual([[['party', 't__ned', 't__mill_told']], []]);
    // One at a time: a second no sooner than the next day.
    await t.play('==day 1 20:00');
    expect(Troubled.knows(t)).toEqual(['mill']);
    await t.play('==day 2 12:00');
    expect(Troubled.knows(t)).toEqual(['mill', 'hut']);
  });
  // Who called is told with what they had to say, whatever else there is to tell where the company comes: home to the
  // landing, "'Nobody is minding the market,' says Aiden", who was nowhere on the page (impatient-presser-v3-10, P112;
  // OR-13157).
  it('is never told without who called, and from where', async () => {
    const t = await Troubled.start(`Observe wide at green when true "Grass runs down to the pond. Ducks sleep on it. A post leans.".
      Person gil "Gil" at green { Role "a carter". Peaceable. }
      Rule gil_glad when at(party, green) says "'Home,' says Gil. 'I had not thought to see it. Set me down here.'" said by gil { }`);
    await t.perform('go(t__lane,t__green)');
    const unsaid = new Set(t.leaf.glanced?.unsaid), told = (t.leaf.exchange?.lines ?? []).map(l => l.text);
    expect(told.filter(x => !unsaid.has(x) && x.includes('Ned')))
      .toEqual(['Ned calls you over from the door.', '‘Nobody grinds at the mill,’ says Ned.']);
  });
  // It is what the page offers to take up in the town that told it, till the company has gone on from that page; and
  // its own errand after.
  it('is offered before the company\'s own errand in the town that told it, and after it once gone from there', async () => {
    const t = await Troubled.start(`Person gil "Gil" at hut { Role "a carter". Peaceable. }
      Initially Assert expects(gil, party).
      Objective bread when expects(gil, party) toward hut "Carry the bread to Gil.".
      Person tam "Tam" at road { Role "a carter". Peaceable. } Entity pit_told: fact "Somebody digs at the pit.".
      Topic digging with tam "Ask Tam about the digging" when true once {
        Says "'Somebody digs there of nights,' says Tam.". On discuss { Assert knows(actor, pit_told). }
      }
      Place pit "the pit" is room outdoors. Passage cut "the cut" is path between road and pit taking 5 minutes.
      Objective pit_go when knows(party, pit_told) toward pit "See who digs at the pit.".`);
    const offered = () => Troubled.rows(t).filter(r => r.startsWith('Set out'));
    expect(offered()).toEqual(['Set out to carry the bread to Gil']);
    await t.play('To the green');
    expect(offered()).toEqual(['Set out to the mill about the grinding']);
    // The road is the way to the mill, and going by it takes that up (HeldWay): let go of, it is the errand's turn.
    await t.play('To the road');
    expect(t.follow().glance.acts.map(a => a.label)).toContain('Set out to carry the bread to Gil');
    // Told of the place at its very door, that is before the errand too: at the gates of a great house, told of the
    // lights in it, a company had been led in to look for a lost sister, and never on to the lights (OR-13855).
    await t.play('Ask Tam about the digging');
    expect(offered()).toEqual(['Set out to see who digs at the pit']);
  });
  // Called to from a door about a green lamp, with a sister to find and a hurt man to bring home, a company was told
  // "An aim you hold: Go out to Randal about the green lamp" as he was brought in, and had the row to take it up in
  // every room after, down to the stair the sister was lost beyond (impatient-presser-v3-14, P88 to P158; OR-13688).
  it('is no aim held till it is taken up: not said as one, nor offered again once gone by', async () => {
    const t = await Troubled.start(`Person gil "Gil" at hut { Role "a carter". Peaceable. }
      Initially Assert expects(gil, party). Relation lit(place).
      Objective bread when expects(gil, party) toward hut "Carry the bread to Gil.".
      Objective post when not lit(green) until lit(green) toward green "Light the post on the green.".
      Action light "Light the post" at green { Requires not lit(green). Time 1. On success { Assert lit(green). } Result "It burns.". }`);
    await t.follow('post').play('To the green');
    expect([Troubled.knows(t), Troubled.rows(t).some(r => r.includes('the grinding'))]).toEqual([['mill'], false]);
    await Troubled.lit(t);
    expect([t.glance.next?.aim, t.glance.next && AimSaid.pulls(t.glance.next)])
      .toEqual(['t__bread', 'An aim you hold: Carry the bread to Gil.']);
    // And with no other aim held, it is a thing known, and where it leads.
    const alone = { ...t.screen, aims: t.screen.aims!.filter(a => a.unasked) };
    expect(Succession.of(t.campaign, alone, { feedback: { closed: 't__post' }, event: { action: '' } } as never))
      .toEqual({ kind: 'lead', text: 'Nobody grinds at the mill.', command: 'travel:t__mill', label: 'To the mill' });
    // Offered as the aim followed is met, in the town that told it; gone by there, it is not offered again.
    expect(Troubled.rows(t)).toContain('Set out to the mill about the grinding');
    const after: string[][] = [];
    for (const step of ['To the shrine', 'To the green', 'To the road']) { after.push(Troubled.rows(await t.play(step))); }
    expect(after[0]).toContain('Set out to carry the bread to Gil');
    expect(after.flat().filter(r => r.includes('the grinding'))).toEqual([]);
  });
  // Whose turn it is. The innkeeper's word of a great house had waited behind one of a room in the barley, whose way
  // nobody had measured and which passed for the nearest; and every saying had been counted, where troubles are meant.
  it('waits for one that is nearer, and for anybody who has told the company of fewer', async () => {
    const t = await Troubled.start(`${Troubled.both} Place forge "the forge" is room within ley.
      Passage forge_door "the forge door" is path between green and forge taking 1 minutes.
      Person ivo "Ivo" at forge { Role "a smith". Peaceable. Pronouns he. }
      Place pit "the pit" is room outdoors. Passage cut "the cut" is path between road and pit taking 5 minutes.
      Entity pit_told: fact "Somebody digs at the pit.". Initially Assert leadsTo(pit_told, pit).
      Entity saying: fact "It will rain.". Initially Assert toldBy(party, ivo, saying).
      Initially Assert bringsUp(ivo, pit_told).
      Initially Set wayOff(mill_told) to 1. Initially Set wayOff(pit_told) to 2.
      Rule pit_said when bringingUp(?who, pit_told) says "'Somebody digs at the pit,' says {?who}." teaches pit_told { Assert toldBy(party, ?who, pit_told). Retract bringingUp(?who, pit_told). }`);
    const told = () => ['mill', 'hut', 'pit'].filter(x =>
      t.campaign.world.related('toldBy', 'party').some(r => r.args[2] === `t__${x}_told`));
    await t.play('To the green');
    expect(told()).toEqual(['hut']);
    await t.play('==day 2 12:00');
    expect(told()).toEqual(['hut', 'pit']);
    await t.play('==day 3 12:00');
    expect(told()).toEqual(['mill', 'hut', 'pit']);
  });
  it('is heard of whoever it comes in on, though another has called to it that day, and of each once a day', async () => {
    const t = await Troubled.start(`${Troubled.both} Place forge "the forge" is room within ley.
      Passage forge_door "the forge door" is path between green and forge taking 1 minutes.
      Person ivo "Ivo" at forge { Role "a smith". Peaceable. Pronouns he. }
      Place pit "the pit" is room outdoors. Passage cut "the cut" is path between road and pit taking 5 minutes.
      Entity pit_told: fact "Somebody digs at the pit.". Initially Assert leadsTo(pit_told, pit).
      Initially Assert bringsUp(ivo, pit_told).
      Rule pit_said when bringingUp(?who, pit_told) says "'Somebody digs at the pit,' says {?who}." teaches pit_told { Assert toldBy(party, ?who, pit_told). Retract bringingUp(?who, pit_told). }`);
    await t.play('To the green', 'To the shrine');
    expect(Troubled.knows(t)).toEqual(['mill']);
    await t.play('To the green', 'To the forge');
    expect(t.journey.latest).toContain('Ivo calls you over.');
    await t.play('Wait a while');
    expect(Troubled.knows(t)).toEqual(['mill']);
  });
  it('is said where they are too, and once', async () => {
    const t = await Troubled.start('', 'shrine');
    await t.play('Wait a while');
    expect(t.journey.latest).toContain('says Ned');
    await t.play('Wait a while');
    expect(t.journey.latest).not.toContain('Nobody grinds');
  });
  // A journey set out on is not stopped to be called to (Travel.aside): the trouble is told of the green gone by, and
  // is there to be taken up where the journey ends.
  it('is told on the way, and stops no journey', async () => {
    const t = await Troubled.start(`Place hill "the hill" is room outdoors.
      Passage climb "the hill path" is path between green and hill taking 5 minutes.
      Initially Assert been(party, mill).`);
    await t.play('To the green', 'To the hill', 'To the green', 'To the road');
    t.journey.assert('bringsUp', 't__ned', 't__hut_told');
    await t.play('map:the hill');
    expect([t.where(), t.session.journeyed?.legs.length]).toEqual(['t__hill', 2]);
    expect([Troubled.knows(t), Troubled.rows(t).some(r => r.includes('the lamp'))]).toEqual([['hut'], true]);
  });
  it('is said by nobody asleep, nor whose tongue is held, nor of where the company has been', async () => {
    const t = await Troubled.start('Initially Assert asleep(ned).');
    const now = (kind: 'assert' | 'retract', name: string, ...args: string[]) => t.campaign.commitWorld(
      t.world.apply([{ kind, call: ModuleWriter.call(name, ...args) }]));
    const known: string[][] = [];
    const heard = async () => { await t.play('Wait a while'); known.push(Troubled.knows(t)); };
    await t.play('To the green');
    await heard();
    now('assert', 'holdsTongue', 't__ned'); now('retract', 'asleep', 't__ned');
    await heard();
    now('assert', 'been', 'party', 't__mill'); now('retract', 'holdsTongue', 't__ned');
    await heard();
    now('retract', 'been', 'party', 't__mill');
    await heard();
    expect(known).toEqual([[], [], [], ['mill']]);
  });
});
