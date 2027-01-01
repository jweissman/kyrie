import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';

// Home in a town from a barrow under the hill, with what is left of the barrow, a mill an hour off and a farmer to be
// asked all held (Homecoming, HeldLead.besides; OR-13903, DR-652).
class Home {
  static world(...aims: string[]): string {
    return `
  Place ley "Ley" is settlement. Place green "the green" is room within ley outdoors.
  Place house "the long house" is room within ley indoors.
  Place barrow "the barrow" is site. Place mouth "the forecourt" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors. Place niche "the niche" is room within barrow indoors.
  Place mill "the old mill" is region outdoors.
  Passage door "the house door" is door between green and house.
  Passage track "the track" is path between green and mouth taking 10 minutes.
  Passage arch "the arch" is path between mouth and hall. Passage slot "the slot" is path between hall and niche.
  Passage road "the road" is road between green and mill taking 60 minutes.
  Person ruth "Ruth Coll" at house { Role "a farmer". Ancestry human. Peaceable. Pronouns she. }
  Relation heard(group).
  Topic gate with ruth "Ask Ruth about the gate" when true once { Says "'It sticks,' says Ruth.". On discuss { Assert heard(actor). } }
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 5.
  ${aims.join('\n  ')}
  Goal false.`;
  }
  static readonly niche = 'Objective deep when not been(party, niche) toward niche "Go to {niche}.".';
  static readonly mill = 'Objective far when not been(party, mill) toward mill "Go to {mill}.".';
  static readonly gate = 'Objective ask when not heard(party) toward house "Ask at {house} about the gate.".';
  static readonly hall = 'Objective bones when not been(party, hall) toward hall "Go to {hall}.".';
  // The barrow's forecourt, of a trouble told of by somebody of the town (bringsUp).
  static readonly told = `Entity bones_told: fact "Someone has been sleeping in {mouth}.".
  Initially Assert established(bones_told). Initially Assert knows(party, bones_told). Initially Assert bringsUp(ruth, bones_told).
  Initially Assert leadsTo(bones_told, mouth).
  Objective sleeper when not been(party, mouth) toward mouth "Look for the sleeper in {mouth}.".`;
  static async start(...aims: string[]): Promise<Tiny> {
    return Tiny.start(this.world(...aims), { horizon: ['services', 'needs', 'inhabitants', 'bonds'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }] });
  }
  // Down into the barrow's forecourt and home again, no aim followed.
  static async come(...aims: string[]): Promise<Tiny> {
    const t = await this.start(...aims);
    await t.play('forecourt$', '^To the green|^To Ley|^Enter Ley');
    return t.follow();
  }
  static four(t: Tiny): string[] { return t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`); }
  static taking(t: Tiny): string[] { return t.glance.acts.filter(a => a.why === 'held' && a.aim).map(a => a.label); }
}

describe('a company home in a town', () => {
  it('is offered the work that leads elsewhere before what leads back to where it has just been', async () => {
    const t = await Home.start(Home.niche, Home.mill), before = Home.taking(t)[0];
    const home = await Home.come(Home.niche, Home.mill);
    expect([before, Home.taking(home)[0]]).toEqual([expect.stringContaining('niche'), expect.stringContaining('mill')]);
  });
  it('is offered what leads back there where it holds nothing else', async () => {
    expect(Home.taking(await Home.come(Home.niche))[0]).toContain('niche');
  });
  it('has a row for its other work, plain and next to the gold of the aim it follows', async () => {
    const t = (await Home.start(Home.niche, Home.mill, Home.gate)).follow('deep');
    const four = Home.four(t), gold = four.findIndex(l => l.startsWith('*'));
    expect([four[gold], four[gold + 1], four.length <= 4])
      .toEqual(['*To the forecourt', expect.stringMatching(/^Resolve to /), true]);
    expect(Home.taking(t).filter(l => l.includes('mill'))).toHaveLength(1);
    await t.perform(t.glance.acts[gold + 1]!.command!);
    expect(t.screen.aims?.find(a => a.followed)?.id).not.toBe('t__deep');
  });
  it('has none for what goes where the gold goes, nor out of the town, nor with nothing else held', async () => {
    const same = (await Home.start(Home.niche, Home.hall)).follow('deep');
    const alone = (await Home.start(Home.niche)).follow('deep');
    const out = await (await Home.start(Home.niche, Home.mill)).follow('deep').play('^To the forecourt');
    expect([same, alone, out].map(t => Home.taking(t))).toEqual([[], [], []]);
  });
  // OR-14165: every trouble of the wood by the village was taken to go where an errand under the fallen stones went.
  it('has one for a trouble just told of, though the gold goes into the same site', async () => {
    const t = (await Home.start(Home.niche, Home.told)).follow('deep');
    expect(Home.taking(t)).toEqual([expect.stringContaining('look for the sleeper')]);
  });
});
