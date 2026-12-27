import { describe, expect, it } from 'bun:test';
import making from '../data/origins/making.json';
import type { CreationChoice } from '../src/creation/creation-flow';
import type { Frame, Setting } from '../src/creation/protocol';
import { MenuTree } from '../src/frame/menu-tree';
import { ChoiceList } from '../src/presentation/choice-list';
import { CombatModel } from '../src/ui/combat-model';
import { WorldStart } from '../src/world/world-start';
import { Creation } from '../web/engine/creation';
import { EngineCreation } from '../web/engine/engine-creation';
import { Played } from './support/played';
import { Tiny } from './support/tiny';

// What one page promised, played to where another keeps it (OR-12641). A promise is made by one part of the game and
// answered some presses later by another: a keeper's thanks by the night's beds, creation's last line by the first
// blow, an aim by every page it is followed over. A blind player was failed by all three on one outing (returner-v3-2),
// and each was held by a spec of its own moment. Here every press leaves the page as the player has it (Page), from
// the promise to its keeping, and what was said is held to what is offered, shown and taken.
interface Page { at: string; told: string; coin: number; aim?: string; why?: string; gained: boolean }
class Outing {
  readonly pages: Page[] = [];
  private constructor(readonly t: Tiny) { this.seen('', false); }
  static readonly averil = { name: 'Averil', raceId: 'human', classId: 'warrior' };
  static async start(kyr: string, horizon: string[], life: { member?: object; aim?: string } = {}) {
    const t = await Tiny.start(kyr, { horizon, party: [(life.member ?? this.averil) as never] });
    return new Outing(life.aim ? t.follow(life.aim) : t);
  }
  get last(): Page { return this.pages.at(-1)!; }
  async play(...steps: string[]): Promise<Page> {
    for (const step of steps) { await this.press(() => this.t.play(step), () => this.t.journey.taken.at(-1)?.told ?? ''); }
    return this.last;
  }
  // The rows of the talk's first page with somebody here, and what each costs.
  talk(who: string): { label: string; costs: number }[] {
    const frame = MenuTree.framed({ screen: this.t.screen, leaf: this.t.leaf } as Frame) as Frame;
    return MenuTree.question(frame, { kind: 'talk', with: who, page: 0, trading: false })!.talk!.rows
      .map(r => ({ label: r.label, costs: r.costs ?? 0 }));
  }
  // The aim's gold pressed, page after page, until there is none.
  async gold(most = 12): Promise<Page[]> {
    for (let n = 0; n < most && this.t.look().gold[0]; n++) {
      const lead = this.t.gold[0]!;
      await this.press(() => this.t.perform(lead.for ?? lead.command!),
        () => (this.t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '));
    }
    return this.pages;
  }
  // The pages come back to with nothing gained since they were last seen, and no reason given on the way: the gold that
  // goes round.
  static round(pages: readonly Page[]): string[] {
    return pages.flatMap((p, i) => {
      const was = pages.findLastIndex((x, j) => j < i && x.at === p.at && pages[j + 1]?.at !== p.at);
      const since = was < 0 ? [] : pages.slice(was + 1, i + 1);
      return since.length && !since.some(x => x.gained || x.why) ? [p.at] : [];
    });
  }
  private async press(act: () => Promise<unknown>, told: () => string): Promise<void> {
    const { history } = this.t.campaign, from = history.length;
    await act();
    this.seen(told(), history.slice(from).some(e => this.t.campaign.changed(e).changes
      .some(c => !Outing.passing.has(c.name) && c.args[0] !== 'clock')));
  }
  // What going about changes, and the hour: nothing gained by it.
  private static readonly passing = new Set(['at', 'stoodAt', 'enteredFrom', 'wentBack', 'been', 'tookWay', 'arrivedAt', 'lingered']);
  private seen(told: string, gained: boolean): void {
    const { t } = this, { glance } = t.look(), aim = t.campaign.following?.id;
    this.pages.push({ at: t.where()!, told, coin: t.screen.purse.coin, gained, ...aim ? { aim } : {},
      ...glance.continuance && 'said' in glance.continuance ? { why: glance.continuance.said } : {} });
  }
}
// A town whose shrine lets a pallet for a coin; Aiden keeps the inn, and lets a bed there or none.
const town = (lets: string) => `
  Place ley "Ley" is settlement.
  Place market "the market" is room within ley outdoors.
  Place inn "the inn" is room within ley.
  Place shrine "the shrine" is room within ley.
  Passage inn_door "the inn door" is doorway between inn and market taking 1 minute.
  Passage lane "the lane" is path between shrine and market taking 2 minutes.
  Person aiden "Aiden" at inn { Role "innkeeper". Ancestry human. Peaceable. Pronouns she. ${lets} }
  Person ruth "Ruth Coll" at shrine { Role "priestess". Ancestry human. Peaceable. Pronouns she.
    Offers lodging "a pallet by the fire" for 1 coin. }
  Initially Assert hearsTalk(aiden, ley, inn_talk).
  Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 10.
  Goal false.`;
const loft = 'Offers lodging "a bed in the loft" for 3 coin.';
// Each: what the keeper lets, whether they were shown what is wrong with their door and gave a bed for it, and the row
// and the coin of the night.
describe.each([
  ['given by a keeper who lets none', '', true, { label: 'Take the bed Aiden has kept for you', costs: 0 }],
  ['given by a keeper who lets one', loft, true, { label: 'Take a bed in the loft from Aiden, on the house', costs: 0 }],
  ['asked its price', loft, false, { label: 'Take a bed in the loft', costs: 3 }],
])('a bed %s', (_, lets, given, night) => {
  it('is led to at nightfall, offered by them and costs what was said', async () => {
    const o = await Outing.start(town(lets), ['roles', 'care', 'needs', 'services', 'belongings']);
    if (given) {
      await o.play('^Tell Aiden the door-bar is rotten');
      expect(o.last.told).toContain("Tonight's bed is paid for.");
    }
    await o.play('To the market', 'To the shrine', 'To the market', '=21:30');
    expect(o.t.glance.acts.map(a => a.label).filter(l => /a bed/.test(l))).toEqual(['To the inn, for a bed and supper']);
    await o.play('To the inn');
    expect(o.talk('t__aiden')[0]).toEqual(night);
    await o.play(`^${night.label}`);
    expect([o.last.coin, o.t.screen.expedition.daylight]).toEqual([10 - night.costs, 'day']);
  });
});
// The life made as creation makes it, and set out as the world outfits it.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'standing', names)], offers: { ancestries: making.ancestries,
    callings: making.callings, unasked: ['before', 'trade'], standings: making.standings } };
const den = `
  Place den "the den" is room outdoors.
  Company party "You" of 1 at den.
  Person wolf "a grey wolf" at den { Role "a wolf that lairs here". Species wolf. }
  Goal false.`;
describe.each([
  ["a calling's own", { calling: 'warrior' }, 'battleaxe'],
  ["a loadout's", { calling: 'warrior', perk: 'flamebearers_harness' }, '+1 longsword of flames'],
  ["a standing's", { standing: 'commoner' }, 'dagger'],
])('%s weapon', (_, chosen, weapon) => {
  it('is the one said at the making, worn, shown and struck with at the first blow', async () => {
    const e = new EngineCreation();
    e.begun(setting, { campaign: 'generated', seed: 'promise' });
    for (const [step, value] of Object.entries(chosen)) { e.choose(step as CreationChoice, value); }
    expect(e.state().life.at(-1)).toBe(`A ${weapon} in hand.`);
    const o = await Outing.start(den, ['inhabitants', 'belongings'], { member: WorldStart.kit(e.starting().party[0]!) });
    const { fighting, worn } = o.t.screen.party[0]!.sheet!;
    expect(fighting.find(l => l.label === 'Strikes with')?.value).toStartWith(`${weapon}: `);
    expect(worn.flatMap(w => w.item?.name ?? [])).toContain(weapon);
    let row: string | undefined;
    const fought = await Played.leg(o.t.session, 'attack(t__wolf)', b => {
      row ??= ChoiceList.combat(CombatModel.build(b, undefined, undefined, { quick: true }))
        .find(s => s.id === 'strike')?.choices[0]?.label;
      return Promise.resolve(b.chosen());
    });
    expect(row).toBe(`Strike with the ${weapon}: a grey wolf`);
    expect(fought.combat.flatMap(x => x.type === 'attack' && x.actor === 't__party_1' ? [x.weaponName] : [])[0])
      .toBe(weapon);
  });
});
// Two rooms past a hall, a third off it, and a cup at the end.
const hold = (aim: string) => `
  Place moor "the moor" is room outdoors.
  Place hold "the hold" is site.
  Place door "the door of the hold" is room within hold outdoors.
  Place hall "the hall" is room within hold indoors.
  Place west "the west room" is room within hold indoors.
  Place east "the east room" is room within hold indoors.
  Place vault "the vault" is room within hold indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage west_door "the west door" is door between hall and west.
  Passage east_door "the east door" is door between hall and east.
  Passage stair "the vault stair" is steps between east and vault.
  Kind cup_kind "a cup" is gear worth 9 weighing 1.
  Item cup "the silver cup" is cup_kind at vault.
  Relation kept(group).
  Company party "You" of 1 at moor.
  ${aim}
  Goal false.`;
const cup = `Person ruth "Ruth" at moor { Role "clerk". Ancestry human. Peaceable. Pronouns she. }
  Topic give with ruth "Give Ruth the cup" when holding(actor, cup_kind) once {
    Says "'So it was there,' says Ruth.".
    On discuss { Spend cup from actor. Assert kept(actor). }
  }
  Objective cup when not carries(party, cup) and not kept(party) toward cup "Take the cup in {hold}.".
  Objective home when carries(party, cup) and not kept(party) toward moor "Take the cup back to {moor}.".`;
describe('an aim, over two rooms and back', () => {
  const horizon = ['probing', 'inhabitants', 'belongings'];
  it('goes to its end and is carried home from there, what it becomes said as it does', async () => {
    const o = await Outing.start(hold(cup), horizon, { aim: 'cup' });
    const pages = await o.gold(), taken = pages.findIndex(p => p.aim === 't__home');
    expect(pages.slice(0, taken).every(p => p.aim === 't__cup')).toBe(true);
    expect(pages[taken]!.told).toContain('Your aim now: Take the cup back to the moor.');
    // Out by the ways it came, and never into the room not yet seen (OR-12645).
    expect(pages.slice(taken).map(p => [p.at, p.aim])).toEqual([['t__vault', 't__home'], ['t__moor', 't__home'],
      ['t__moor', undefined]]);
    expect(o.last.told).toContain('says Ruth. You no longer carry the silver cup.');
    expect(Outing.round(pages)).toEqual([]);
  });
  it('comes back to no page with nothing gained but it says why', async () => {
    const o = await Outing.start(hold('Objective debt when quantity(party, gold) < 50 toward hold "You owe fifty coin.".'),
      horizon, { aim: 'debt' });
    const pages = await o.gold();
    expect(new Set(pages.map(p => p.at))).toEqual(new Set(['moor', 'door', 'hall', 'west', 'east', 'vault']
      .map(p => `t__${p}`)));
    expect([pages.every(p => p.aim === 't__debt'), Outing.round(pages)]).toEqual([true, []]);
    // The same pages with no reason given on them are a round.
    expect(Outing.round(pages.map(({ why: _, ...p }) => p))).toEqual(['t__hall']);
  });
});
