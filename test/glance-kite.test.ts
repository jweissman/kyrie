import { beforeAll, describe, expect, it, setDefaultTimeout } from 'bun:test';
import { Glanced } from './support/glanced';
import type { Glance } from '../src/presentation/glance-types';
import { BoundSite } from './support/bound-site';

// Each step plays a few watches of a whole drawn country, four or five seconds on CI: more than bun's five allows once
// the open country had its meetings to write.
setDefaultTimeout(30000);
import { ModuleWriter } from 'kyr-lang';

// A place at a glance in a generated country (OWN-18, OWN-19): kite, come home as kin, Wenna the warrior. The page had
// opened the bridge-foot on some two hundred and forty words, five people and animals and twenty-three choices; the
// glance leads with its one line, the brother on the rail, and three things to do, each with why. Coming back is
// briefer; the aim ranks what is led with; a danger is met with what can be done about it and the way back; nothing the
// company could do is left out of what the page draws.
class Kite {
  static g: Glanced;
  // What the page draws to choose among holds everything the glance leads with and rows.
  static drawn(g: Glanced, glance: Glance) {
    const menu = new Set(g.menu());
    expect(glance.acts.map(a => a.choice).filter(id => !menu.has(id))).toEqual([]);
    expect(glance.ways.filter(id => !menu.has(id))).toEqual([]);
    // Three at most besides whoever is talked to by their own plate, two of those at most (M19-24).
    expect(glance.acts.filter(a => !/#talk$/.test(a.choice)).length).toBeLessThanOrEqual(3);
    expect(glance.acts.filter(a => /#talk$/.test(a.choice)).length).toBeLessThanOrEqual(2);
    for (const a of glance.acts) { expect([a.why, a.tier, a.facets[0]]).toEqual([a.why, expect.any(Number), 'here']); }
    // And nothing legal is lost: every command is still to be had somewhere the page draws.
    const reachable = g.reachable();
    expect(g.legal().filter(c => !reachable.has(c))).toEqual([]);
  }
}
describe('kite at a glance', () => {
  beforeAll(async () => { Kite.g = await Glanced.country('kite'); }, 120000);
  it('opens on the road in with one way to go on, toward the aim, and the carter in the ditch', () => {
    const glance = Kite.g.glance;
    expect(glance.arrival).toBe('opening');
    // The way on first; then whoever is met on the road, whose meeting is said near them, and their cart
    // (data/origins/prologue.kyrt): the cart, marked worth a look, before the wagoner's talk, which bears no mark
    // (AT-11, the owner, 19 November: what the Atlas marks outweighs what it does not).
    expect(glance.acts.map(a => [a.choice, a.why])).toEqual([['exit:region__s2_green', 'toward'],
      ['origin__cart#look', 'own'], ['origin__carter#talk', 'life']]);
    expect(glance.aim).toMatch(/^Look along the (?:[a-z-]+ern )?bridge .* for your father/);
    expect(glance.aimed).toContain('exit:region__s2_green');
    Kite.drawn(Kite.g, glance);
  });
  it('comes to the bridge-foot: its own line, the brother on the rail, the hand, two things to do', async () => {
    const glance = await Kite.g.choose(/,region__s2_green\)$/);
    expect(glance.arrival).toBe('first');
    expect(glance.sight?.id).toBe('region__s2_day');
    expect(Glanced.sentences(glance.sight!.text)).toBeLessThanOrEqual(2);
    expect(structuredClone(glance.life)).toMatchObject({ subject: 'drover__son', text: expect.stringMatching(/^Your brother is sitting on a rail/) });
    expect(glance.acts.map(a => [a.choice, a.why, a.note])).toEqual([
      // The aim's way first, gold (the owner, 18 November: a golden option first), then the brother.
      ['exit:region__s5_s2_way', 'named', 'your aim'],
      ['drover__son#talk', 'kin', 'your brother'],
      // The one on the green who would come along (AT-08), by her plate, the second of two (M19-24); then the notice
      // of what is under the town, the town's own (OWN-57), where the grey dog's sign had been fourth before her
      // (MT-15); Wynn the carter is not led with.
      ['region__s2_u_hand#talk', 'companion', 'might come along'],
      // Keyed by its label, not its place among the company's rows (ChoiceIds: it had been company/1, then company/4
      // once the four waits were each a row of their own, PB-02).
      ['company/0:Read the notice on the well-post', 'own', undefined]]);
    expect(glance.acts[0]!.facets).toEqual(['here', 'aimed']);
    // The taproom the dog lies at the door of is named: first of the ways rowed.
    expect(glance.ways[0]).toBe('exit:region__s2_taproom');
    const words = Kite.g.words();
    expect(words.glance).toBeLessThan(words.full / 2);
    Kite.drawn(Kite.g, glance);
  });
  it('stays where it is on a wait: what was done leads, and the place is not told again', async () => {
    const glance = await Kite.g.choose(/^wait(\(|$)/);
    expect([glance.arrival, glance.sight, glance.life]).toEqual(['stay', undefined, undefined]);
    expect(glance.acts.slice(0, 2).map(a => a.choice)).toEqual(['exit:region__s5_s2_way', 'drover__son#talk']);
  });
  it('at the bridge the aim names, searches it, and has the ruts that run off the road', async () => {
    const glance = await Kite.g.to('region__s5_s2_way');
    expect(glance.arrival).toBe('first');
    // The ruts first, and the aim's next step: following them brings about what it waits on (Mission 19: they had
    // come after Search here; M21's PL-05: they had been the aim's only for being at the road it names).
    expect(glance.acts[0]).toMatchObject({ choice: 'drover__ruts#look', why: 'advance', continues: true });
    // The search beside them, for what it finds (the cart, by type), not for being made where the aim is (PL-08).
    expect(glance.acts.some(a => /^Search/.test(a.label))).toBe(true);
    Kite.drawn(Kite.g, glance);
  });
  it('comes back to the bridge-foot more briefly: the line recalled, no one listed', async () => {
    const first = Kite.g.words();
    const glance = await Kite.g.to('region__s2_green');
    expect(glance.arrival).toBe('return');
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Brightbridge is Brookfast).
    expect(glance.sight?.text).toBe('The road runs down between the houses of Brookfast straight into the Redwater, and out dark with wet on the far bank.');
    expect(glance.life).toBeUndefined();
    expect(Kite.g.words().glance).toBeLessThan(first.glance);
    expect(glance.acts.slice(0, 2).map(a => a.why)).toEqual(['named', 'kin']);
    Kite.drawn(Kite.g, glance);
  });
  // A bed the company can pay for comes before a step out under the night sky (29 December: OR-13428, DR-510); the
  // aim's way had come first, marked for the dark, and is the gold still.
  it('at nightfall leads with the way to a bed, and then the aim, marked for the dark', async () => {
    const glance = await Kite.g.choose(/^wait_for_dark(\(|$)/);
    expect(glance.arrival).toBe('stay');
    const [inn, bridge] = glance.acts;
    expect(inn).toMatchObject({ choice: 'exit:region__s2_taproom', why: 'night', tier: 2 });
    expect(bridge).toMatchObject({ choice: 'exit:region__s5_s2_way', why: 'named', continues: true });
    expect(bridge!.marks.map(m => m.kind)).toContain('night');
  });
  it('comes back at night to its night line, whole, and nothing said to have changed', async () => {
    await Kite.g.to('region__s5_s2_way');
    const glance = await Kite.g.to('region__s2_green');
    expect(glance.arrival).toBe('return');
    expect(glance.sight).toEqual({ id: 'region__s2_night', text: 'Brookfast is shuttered for the night.' });
    expect(glance.changed).toEqual([]);
  });
  // The way back is led with only from a fight the company would lose (see Glance): the den's hounds, biting with
  // their jaws and no rending bite beside them (the owner, 6 November), are a fight a warrior should win.
  it('meets the den with what can be done about it, and the attack weighed', async () => {
    let glance = await Kite.g.to(await BoundSite.of('kite', 'den', 'den'));
    expect(structuredClone(glance.life)).toMatchObject({ subject: 'den__beasts', danger: true });
    // Come to at night, weary and alone, it leads her back and says why: since a hound springs (OR-11142) a fight she
    // should win rested could end her tired.
    expect(glance.acts.slice(0, 2).map(a => [a.why, a.exit ?? a.note])).toEqual([['retreat', 'exit:region__t2'],
      ['exposed', 'you are weary']]);
    const c = Kite.g.campaign as unknown as { world: { apply(x: unknown[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('weary', 'party') }]));
    glance = Kite.g.look();
    // Kite's den is led (Deem's richer dens: a leader among the beasts), and a led den is not smoked out: its pack and
    // its leader are each met, a fight weighed for each.
    // The pack, whose reckoned fights felled the lone warrior, is not led into (OR-412): its leader is, and the way
    // back is led as from a fight that could end her.
    expect(glance.acts.slice(0, 2).map(a => [a.why, a.subject ?? a.exit])).toEqual([['danger', 'den__leader'],
      ['retreat', 'exit:region__t2']]);
    const attack = glance.acts[0]!;
    // Won, if not unhurt: fair, or hard where the trials found a fall.
    expect(attack.marks).toEqual([expect.objectContaining({ kind: 'fight' })]);
    expect(['fair', 'hard']).toContain((attack.marks[0] as { danger: string }).danger);
    expect(glance.acts.some(a => a.subject === 'den__beasts')).toBe(false);
    Kite.drawn(Kite.g, glance);
  });
  it('on the fells leads with their own act, and rows the compass', async () => {
    // Who goes about the fells has been met already: a danger come to the company leads by rule, and whether one
    // ranges over t2 is the world's draw (since AR-17 ranked the wild's stretches, a rover's range takes it in).
    const c = Kite.g.campaign as unknown as { world: { apply(x: unknown[]): unknown }; commit(w: unknown): void };
    const rovers = Kite.g.campaign.world.related('region__roams').filter(r => r.args[1] === 'region__t2');
    c.commit(c.world.apply(rovers.map(r => ({ kind: 'assert', call: ModuleWriter.call('roved', r.args[0]!) }))));
    let glance = await Kite.g.to('region__t2');
    // The camp only for the company's weariness; come there weary before dawn (as the walks before this one leave it,
    // E126's road times), the company sleeps, and then the fells lead with their own act.
    for (const camp of glance.acts.filter(a => a.why === 'exposed')) { expect(camp.note).toBe('you are weary'); }
    const camp = glance.acts.find(a => a.why === 'exposed');
    if (camp && !glance.acts.some(a => a.why === 'own')) { glance = await Kite.g.perform(camp.command!); }
    expect(glance.acts.map(a => a.why)).toContain('own');
    expect(glance.ways.length).toBeGreaterThan(1);
    expect(Kite.g.screen.exits.filter(e => glance.ways.includes(e.id)).every(e => !!e.bearing)).toBe(true);
  });
  it('offers the den\'s plunder at the den, not on the fells beside it, once its beasts and their leader are gone', async () => {
    const c = Kite.g.campaign as unknown as { world: { apply(x: unknown[]): unknown }; commit(w: unknown): void };
    const site = await BoundSite.of('kite', 'den', 'den');
    c.commit(c.world.apply(['den__beasts', 'den__leader'].flatMap(who => [
      { kind: 'assert', call: ModuleWriter.call('den__driven', who) }, { kind: 'assert', call: ModuleWriter.call('peaceable', who) },
      { kind: 'retract', call: ModuleWriter.call('at', who, site) }])));
    await Kite.g.choose(/^wait(\(|$)/);
    expect(Kite.g.legal().filter(id => id.includes('plunder'))).toEqual([]);
    const den = await Kite.g.to(site);
    expect(Kite.g.legal().filter(id => id.includes('plunder'))).toHaveLength(1);
    expect(den.acts.map(a => a.why)).not.toContain('danger');
  });
  // About a millisecond alone; the bound leaves room for a machine running sixteen suites at once (its quickest of
  // nine had still come to six there), and still catches a glance grown slow.
  // A few milliseconds where they can be measured (6.5 ms here at M20's landing); on CI's shared runners even the
  // fastest of nine took 102 ms, and the budget only says nothing has gone pathological there.
  it('works the glance out in a few milliseconds', () => {
    expect(Kite.g.timed()).toBeLessThan(process.env.CI ? 250 : 8);
  });
});
