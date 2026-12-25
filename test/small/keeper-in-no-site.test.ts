import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// An aim waits on a keeper met in a room in no site (OR-481). On the weir route, Ilse the elf mage at 4 hp met the
// conger in the gate-well under Gatesend's gatehouse and reckoned it beyond her; the way down from the gatehouse was no
// longer led, and from the weir, the gate-yard and the sea-bank the sea-gate's aim led back to the gatehouse, round
// four times: AimAside had set an aim aside only for a keeper inside a site. A keeper the aim is itself about (the old
// buck rat of the nest the rats' job sends the company to clear) is the aim's own fight, and sets nothing aside.
const gate = (keeper: string, toward: string) => `
  Place hamlet "Gatesend" is settlement at 0, 0.
  Place bank "the sea-bank" is room within hamlet at 0, 0 outdoors.
  Place weir "the eel-weir" is room within hamlet at 1, 0 outdoors.
  Place gatehouse "the gatehouse" is room within hamlet at 0, 1 indoors.
  Place well "the gate-well" is room within hamlet at 0, 2.
  Passage weirpath "the weir path" is path between bank and weir.
  Passage gatedoor "the gatehouse door" is door between bank and gatehouse.
  Passage rungs "the iron rungs" is stair between gatehouse and well.
  Company party "You" of 1 at bank.
  Person ${keeper} "the conger in the gate-well" at well {
    Role "a sea-eel thicker than a man's arm". Species eel. Numbers 1. Level 5. Temperament territorial. Lair well.
    Warns "A grey back as long as you are rolls past the chain.".
  }
  Relation found(group).
  Objective pawl when not found(party) toward ${toward} by gatehouse "Find the sea-gate's lost pawl in the gate-well.".
  Initially Assert been(party, well). Initially Assert been(party, gatehouse).
  Goal false.`;
const party = [{ name: 'Ilse', raceId: 'elf' as const, classId: 'mage' as const }];
describe('an aim whose room in no site a keeper met bars', () => {
  it('is set aside from anywhere, and the need says why', async () => {
    const t = await Tiny.start(gate('conger', 'well'), { horizon: ['inhabitants'], party });
    t.follow('pawl');
    expect(t.gold).toEqual([]);
    expect(t.glance.continuance).toMatchObject({ kind: 'frontier', need: true,
      said: expect.stringMatching(/^Your aim waits: The gate-well: the conger in the gate-well is beyond it/) });
    await t.perform('go(t__gatedoor,t__gatehouse)');
    t.follow('pawl');
    expect(t.gold).toEqual([]);
    expect(t.glance.acts.map(a => a.command)).not.toContain('go(t__rungs,t__well)');
    expect(t.glance.continuance?.kind).toBe('frontier');
  });
  // Paid off, or won over: the Tallymen, their six coin had, stood aside, and going home past them was said to be
  // beyond a commoner all the same (OR-11102, s7).
  it('is not set aside for a keeper that lets the company be', async () => {
    const t = await Tiny.start(gate('conger', 'well').replace('Initially Assert been(party, well).',
      'Initially Assert been(party, well). Initially Assert tolerates(conger, party).'),
    { horizon: ['inhabitants'], party });
    t.follow('pawl');
    expect(t.gold.map(a => a.label)).toEqual(['To the gatehouse']);
  });
  it('is not set aside for a keeper it is itself about', async () => {
    const t = await Tiny.start(gate('conger', 'conger'), { horizon: ['inhabitants'], party });
    t.follow('pawl');
    expect(String((t.glance.continuance as { said?: string } | undefined)?.said ?? '')).not.toMatch(/^Your aim waits/);
  });
});

// Another aim beside one that waits (OR-8125, HeldLead.other): on s0 a thief followed the barrow's crown past his
// strength and was told for two hundred moves that nothing more of it was open to him, the town's word of the Lull
// asked and held all the while, and then was led nothing. The conger's aim waits, as above; the weir's is to be done.
const beside = gate('conger', 'well').replace('  Relation found(group).', `  Relation found(group). Relation net(group).
  Objective nets when not net(party) and not been(party, weir) toward weir "Go and see to the nets on the eel-weir.".
  Objective deep when not found(party) and not net(party) toward well "Bring up the drowned bell out of the gate-well.".`);
const taken = (t: Tiny) => t.glance.acts.filter(a => a.command?.startsWith('follow:')).map(a => a.command);
describe('an aim that waits on what is beyond the company', () => {
  it('has another held that has a step now led to meanwhile, in gold, and is gone back to for none', async () => {
    const t = await Tiny.start(beside, { horizon: ['inhabitants'], party });
    t.follow('pawl');
    // Why it waits is said still; the other is taken up by a decision, first, and the gold is on that (OR-11106: it had
    // stood there in no gold, and a led life went by it for forty moves), then on that one's own way.
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', witness: 'follow:t__nets',
      said: expect.stringMatching(/^Your aim waits.*other work in hand meanwhile\.$/) });
    expect(t.glance.acts[0]).toMatchObject({ command: 'follow:t__nets',
      label: 'Resolve to go and see to the nets on the eel-weir' });
    expect([taken(t), t.gold.map(a => a.command)]).toEqual([['follow:t__nets'], ['follow:t__nets']]);
    t.follow('nets');
    expect([taken(t), t.gold.map(a => a.command)]).toEqual([[], ['go(t__weirpath,t__weir)']]);
    // Done, the one set aside is held still and still beyond the company: not followed again, nor offered.
    await t.perform('go(t__weirpath,t__weir)');
    expect(t.campaign.following).toBeUndefined();
    expect(t.screen.aims?.map(a => a.id).sort()).toEqual(['t__deep', 't__pawl']);
    expect(taken(t)).toEqual([]);
  });
  it('is not what is offered with none followed, where another held is open', async () => {
    const t = await Tiny.start(beside.replace(/( {2}Objective nets .*\n)([^]*?)( {2}Objective pawl .*\n)/, '$2$3$1'),
      { horizon: ['inhabitants'], party });
    expect(t.screen.aims?.map(a => a.id)).toEqual(['t__deep', 't__pawl', 't__nets']);
    expect(taken(t)).toEqual(['follow:t__nets']);
  });
  it('is beside no other while its own step is to be taken', async () => {
    const t = await Tiny.start(beside, { horizon: ['inhabitants'], party });
    t.follow('nets');
    expect(taken(t)).toEqual([]);
  });
});
