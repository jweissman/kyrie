import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../../src/world/kyr-template';
import { ModuleSource } from '../../src/world/kyr-values';
import { Village } from '../../src/world/village';
import { VillageFolk } from '../../src/world/village-folk';
import { Tiny } from '../support/tiny';

// The hours those for hire in a village keep (DR-510, OR-13291), as they are played: one comes to a place as another
// goes from it, and is told of; nobody goes from under a talk, nor while they follow or wait where they were told to;
// one who is hired keeps no hours; and whoever keeps a place says who is about now. The village's own rules, on a
// green, a gate and two for hire who share a day.
const { template } = Village, filled = (lines: string[], more: Record<string, string> = {}) =>
  ModuleSource.text(KyrTemplates.declared(lines, { t: 'v', unwronged: '', ...more }, 'spec'));
const group = (name: string, more?: Record<string, string>) =>
  filled(template.sections.filter(s => s.group === name && (name !== 'who' || s.option === 'merchant')).flatMap(s => s.lines), more);
const hand = (id: string, name: string, hours: number, from: string) => {
  const [comes, goes] = VillageFolk.hours[hours]!;
  return [`Person ${id} "${name}" at ${from} { Role "a thatcher". Ancestry human. Calling thief. Level 1. Peaceable. Pronouns she. }`,
    `Action ${id}_roof(actor: group, site: place) "Learn a roof of ${name}" at v_green with ${id} { Time 60 minutes.
      Requires at(${id}, site) and able(actor). Result "She shows you every straw of it.". }`,
    `Initially Assert willing(${id}, party). Initially Set hire(${id}) to 1.`,
    `Entity ${id}_told: fact "'${name}, on the green.'".`,
    ...group('for_hire', { id, at: 'v_green', comes: `${comes}`, goes: `${goes}` })];
};
const village = (...more: string[]) => [`Place v_green "the green" is room outdoors. Place v_shop "the gate" is room outdoors.
  Place elsewhere "somewhere else" is room. Passage v_way "the way to the gate" is path between v_green and v_shop.
  Person v_merchant "Mabel" at v_shop { Role "the trader". Ancestry human. Peaceable. Pronouns she. }
  Company party "You" of 1 at v_green. Initially Set quantity(party, rations) to 9. Initially Set quantity(party, gold) to 5.`,
...hand('ann', 'Ann', 0, 'v_green'), ...hand('bet', 'Bet', 1, 'elsewhere'),
...['hours', 'who', 'told', ...more].flatMap(g => group(g)), 'Goal false.'].join('\n');
class Day {
  static async begun() {
    return Tiny.start(village(), { horizon: this.horizon });
  }
  private static readonly horizon = ['inhabitants', 'belongings', 'bonds', 'services', 'needs'];
  // With whoever is on the green calling to one who comes by alone.
  static async called() { return Tiny.start(village('calls'), { horizon: [...this.horizon, 'roles'] }); }
  static hour(t: Tiny): number { return t.world.number({ kind: 'call', name: 'hour', args: ['clock'] }); }
  static at(t: Tiny, ...who: string[]): string[] {
    return who.map(w => t.world.one('at', `t__${w}`)?.replace('t__', '') ?? 'nowhere');
  }
  // What the world told with what was last done.
  static told(t: Tiny): string[] {
    return (t.campaign.history.at(-1)!.perceptions ?? []).filter(p => p.kind === 'event').map(p => p.text);
  }
  static async until(t: Tiny, hour: number): Promise<string[]> {
    const told: string[] = [];
    while (Day.hour(t) < hour) { await t.play('^Wait an hour'); told.push(...Day.told(t)); }
    return told;
  }
}
const goes = 'Ann goes off to the fields.', comes = 'Bet comes in from the fields.';
describe('the hours those for hire keep', () => {
  // Each of them had broken off a wait until dark, which a company in a village pressed three times (OR-13339).
  it('are told of as a wait goes on, and break off none but one kept watch in', async () => {
    const t = await Day.begun();
    await t.play('^Wait until dark');
    expect(Day.told(t).filter(x => x.includes('the fields')).sort())
      .toEqual([goes, comes, 'Bet goes off to the fields.']);
    expect(t.journey.choices().some(c => c.label.endsWith('Wait until dark'))).toBe(false);
    const kept = await Day.begun();
    await kept.play('^Wait and watch, until something changes');
    expect(Day.told(kept).sort()).toEqual([goes, comes]);
  });
  it('bring one in from the fields as another goes, both told of where the company stands', async () => {
    const t = await Day.begun();
    expect((await Day.until(t, 12)).sort()).toEqual([goes, comes]);
    expect(Day.at(t, 'ann', 'bet')).toEqual(['elsewhere', 'v_green']);
    const away = await Day.begun();
    await away.play('>t__v_shop');
    expect(await Day.until(away, 13)).toEqual([]);
    expect(Day.at(away, 'ann', 'bet')).toEqual(['elsewhere', 'v_green']);
  });
  it('take nobody from under a talk: whoever is spoken with goes once it is over', async () => {
    const t = await Day.begun();
    await Day.until(t, 11);
    await t.perform('talk_to(party,t__ann,t__v_green)');
    await t.play('Learn a roof of Ann');
    expect(Day.hour(t)).toBe(12);
    expect(Day.at(t, 'ann', 'bet')).toEqual(['v_green', 'v_green']);
    await t.play('^Take your leave');
    await t.play('^Wait a while');
    expect(Day.at(t, 'ann')).toEqual(['elsewhere']);
  });
  it('are kept no longer by one who is hired, who goes and stays with the company', async () => {
    const t = await Day.begun();
    await t.perform('recruit(party,t__ann,t__v_green)');
    expect(await Day.until(t, 13)).toEqual([comes]);
    expect(t.world.test({ kind: 'call', name: 'travelsWith', args: ['t__ann', 'party'] })).toBe(true);
    expect(Day.at(t, 'ann')).toEqual(['nowhere']);
  });
  // OR-13386: "Ask whether she would come along" had stood lit under "Emeny Godsell joins you", a page later too.
  it('are asked whether they would come along till they have said they would, and never once they have come', async () => {
    const twelve = template.sections.filter(s => VillageFolk.callings.includes(s.group as never)).map(s => ({ s, id: `${s.group}_${s.option}` }));
    const t = await Tiny.start([`Place v_green "the green" is room outdoors. Place v_crypt "the crypt" is room.
      Person v_merchant "Mabel" at v_green { Role "the trader". Ancestry human. Peaceable. Pronouns she. }
      Person v_smith "Osric" at v_green { Role "the smith". Ancestry human. Peaceable. Pronouns he. }
      Company party "You" of 1 at v_green.`,
    ...twelve.flatMap(({ s, id }) => filled(s.lines, { id, from: 'v_green', he: `Him ${s.option}`, she: `Her ${s.option}` })),
    'Goal false.'].join('\n'), { horizon: ['inhabitants', 'belongings', 'bonds', 'services', 'people'] });
    const asked = () => t.campaign.offered().filter(o => / would come along$/.test(o.name)).map(o => o.speaker!);
    const first = asked();
    expect(first).toHaveLength(4);
    const come = (name: string, sign: 'assert' | 'retract' = 'assert') => (t.campaign as unknown as { commit(w: unknown): void })
      .commit(t.world.apply(first.map(id => ({ kind: sign, call: { kind: 'call', name, args: [id, 'party'] } }))));
    for (const been of ['willing', 'travelsWith', 'waitsHere']) {
      come(been);
      expect([been, asked()]).toEqual([been, []]);
      come(been, 'retract');
    }
    expect(asked()).toEqual(first);
  });
  it('find one who comes by alone: somebody on the green calls to them, once in a life, and never to two', async () => {
    const calls = "'By yourself?' says Ann, and looks behind you.", t = await Day.called();
    await t.play('>t__v_shop', '>t__v_green');
    expect(Day.told(t)).toEqual([calls]);
    await t.play('>t__v_shop', '>t__v_green');
    expect(Day.told(t)).toEqual([]);
    expect((await Day.until(t, 13)).sort()).toEqual([goes, comes]);
    const two = await Day.called();
    await two.perform('recruit(party,t__ann,t__v_green)');
    expect(Day.told(two)).not.toContain(calls);
    expect(await Day.until(two, 13)).toEqual([comes]);
  });
  it('are known to whoever keeps a place, who says who is about now', async () => {
    const t = await Day.begun(), asked = async () => {
      await t.perform(t.campaign.offered().find(o => o.name === 'Ask Mabel who would come along')!.id);
      return Day.told(t);
    };
    await t.play('>t__v_shop');
    expect(await asked()).toEqual(["'Ann, on the green.'"]);
    expect(await asked()).toEqual(["'Ann, on the green.'"]);
    await Day.until(t, 13);
    expect(await asked()).toEqual(["'Bet, on the green.'"]);
  });
});
