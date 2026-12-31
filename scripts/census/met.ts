import '../../src/boot/preload';
import { EntityIndex, Spatial } from 'kyr-lang';
import type { CampaignView } from '../../src/campaign-view';
import { ItemCatalog } from '../../src/item-catalog';
import { Canon } from '../../src/canon/canon';
import { Depth } from '../../src/topology/depth';
import { SkillReading } from '../../src/presentation/skill-reading';
import { Crossings } from '../../test/support/crossings';
import { LedWatch, type LedRead } from '../../test/support/led-watch';
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { PageLacks } from './page-lacks';
import { SituationsMet, type Reached } from './situations-met';

// What a life meets (DR-395; the owner, 28 December: "It's no use if we add a bunch of things to the game that don't
// actually end up encountered in play"): lives made as the page makes one and led by the page alone (HonestPlayer), and
// of every catalogue what each came upon. The stage after "placed", which says only that a life could (ItemPipeline).
//   foes      kinds fought;            spells    offered in a fight's hands, offered in a place, and cast in either;
//   fights    each fight, by the move it began at and who was fought (OR-11676: how soon a life comes to its first);
//   beside    kinds that stood where the company stood, fought or not (an animal seen, a beast that warned);
//   things    carried, or named by an act the page draws; deeds    the kinds of act done;
//   places    stood in, and the towns and sites they are of (site); back    moves onto ground already stood on;
//   walked    moves that ended in another place, a journey one however many its legs (deeds.go counts each leg);
//   floors    the floors of a dungeon come to, each with the move it was first stood on (OR-13727);
//   crossed   those moves by the reason the page led with (Why; gold where it was the aim's step);
//   came      those moves by what the company had that it had not when it was last there (Crossings, OR-11283): empty
//             is ground lost, and the rest is coming back;
//   trail     each move: where, the aim followed, the reason, the row led with and what stands said, for whoever takes
//             a life apart (OR-11102);
//   unled     the moves with an aim held and nothing leading toward it, by why the page said so; aimless    those with
//             no aim held at all (OR-11282: an intention made, and its thread lost);
//   lacks     pages that show no way never taken where there is one, or no work where the aim is beyond the company
//             (PageLacks): which, its move and its place;
//   situations  of each situation of the library in its world, how far the life came with it (SituationsMet, OR-13850);
//   broken    every breach of the gold's contract on its way: a round, a promise not kept, a stop unsaid
//             (GoldWatch, OR-2430);
//   toward    how far toward an adventure of its hex it came (Toward, OR-8125). A life of a country the corpus is
//             counted on goes on for it past the moves its other readings are of;
//   stopped   the page led nowhere before the moves were done; fell    the company did;
//   asked     what an act there asked for that nobody of the company had, and at how many places.
//   bun scripts/census/met.ts [--moves=120] [--callings=warrior,mage] [s0 s1 s4 …]   (a life to a line, as JSON)
export interface Life extends Partial<LedRead> {
  life: string; moves: number; stopped?: string; fell?: true;
  // Observed in the pack, equipped, and spent in combat. Older kept lives have none of these readings.
  carried?: string[]; equipped?: string[]; usedInCombat?: string[];
  foes: string[]; fights?: string[]; beside?: string[]; things: string[]; places: number; back: number; walked?: number;
  crossed: Record<string, number>; came?: Record<string, number>; trail: string[];
  sites: string[]; floors?: Record<string, number>; deeds: Record<string, number>; known: string[];
  field: string[]; cast: string[]; fieldCast: string[];
  asked: Record<string, number>; unled: Record<string, number>; aimless: number;
  lacks?: string[];
  situations?: Reached;
}
export class Met {
  static readonly callings = ['warrior', 'mage', 'thief', 'cleric'];
  // Why nothing led toward the aim, by the words the page had for it.
  static readonly stands: [string, RegExp][] = [['beyond the company', /more seasoning|beyond (you|the company)/],
    ['no way known', /do not know the way/], ['the way goes on nowhere here', /nothing here goes on along it/],
    ['still to be found', /still to be (found|explored)/]];
  static unled(said = ''): string { return this.stands.find(([, words]) => words.test(said))?.[0] ?? (said ? 'other' : 'unsaid'); }
  static async life(seed: string, calling: string, moves: number): Promise<Life> {
    const { s } = await FirstHour.made(calling, undefined, seed), c = s.campaign, h = new HonestPlayer(s);
    const foes = new Set<string>(), things = new Set<string>(), places = new Set<string>(), field = new Set<string>();
    const sites = new Set<string>(), floors: Record<string, number> = {}, watch = new LedWatch(h);
    const cast = new Set<string>(), fieldCast = new Set<string>(), deeds: Record<string, number> = {};
    const carried = new Set<string>(), equipped = new Set<string>(), usedInCombat = new Set<string>();
    const asked = new Map<string, Set<string>>(), beside = new Set<string>(), trail: string[] = [];
    const crossed: Record<string, number> = {}, came: Record<string, number> = {}, stories = new SituationsMet(c);
    const unled: Record<string, number> = {}, fights: string[] = [], walk = new Crossings(s), lacks: string[] = [];
    let stopped: string | undefined, n = 0, aimless = 0, walked = 0;
    for (; n < moves && c.running; n++) {
      const here = c.world.one('at', 'party') ?? '', floor = Depth.level(c.module, here); places.add(here);
      Met.site(c, here).forEach(id => sites.add(id)); if (floor) { floors[floor] ??= n; }
      const { glance: g, screen } = h.glanced, lead = g.acts[0];
      const led = lead ? `${lead.why}${lead.continues ? ' gold' : ''}` : 'none';
      const aim = screen.aims?.find(a => a.followed)?.id;
      lacks.push(...PageLacks.of(h.glanced).map(k => `${k} ${n} ${here}`));
      stories.page(n, h.glanced); watch.page();
      if (!aim) { aimless++; } else if (!g.acts.some(a => a.continues)) {
        const why = Met.unled(g.continuance?.said);
        unled[why] = (unled[why] ?? 0) + 1;
      }
      trail.push(`${here} <${aim ?? 'no aim'}> ${led}: ${lead?.label ?? ''}${
        g.continuance?.said ? ` (${g.continuance.said})` : ''}`);
      Met.wanted(c, asked, here);
      for (const [, id] of JSON.stringify(h.glanced.screen).matchAll(/"command":"([^"]+)"/g)) {
        for (const x of Met.named(c, id!)) { (Canon.abilities[x]?.spell ? field : things).add(x); }
      }
      Met.packed(screen.items, { things, carried, equipped });
      for (const kind of Met.beside(c, h.glanced.screen.people.map(p => p.id))) { beside.add(kind); }
      const from = c.history.length, need = Crossings.need(h.glanced);
      try { if (!await h.step()) { stopped = 'nothing led'; break; } } catch (e) { stopped = String(e).slice(0, 160); break; }
      const again = walk.after(need);
      if (c.world.one('at', 'party') !== here) { walked++; }
      if (again) { for (const [of, k] of [[crossed, led], [came, again.as]] as const) { of[k] = (of[k] ?? 0) + 1; } }
      for (const e of stories.moved(n, c.history.slice(from))) {
        const deed = /^\w+/.exec(e.action)?.[0] ?? e.action;
        deeds[deed] = (deeds[deed] ?? 0) + 1;
        for (const x of Met.named(c, e.action)) { if (Canon.abilities[x]?.spell) { fieldCast.add(x); } }
        const met = new Set<string>();
        Met.fought(c, e.combat, met, cast);
        for (const kind of met) { foes.add(kind); }
        Met.used(c.readout.partyIds, e.combat).forEach(kind => usedInCombat.add(kind));
        if (met.size && e.combat.some(x => x.type === 'initiative')) { fights.push(`${n} ${[...met].join('+')}`); }
      }
    }
    const met = { life: `${seed} ${calling}`, moves: n, ...stopped ? { stopped } : {}, ...c.running ? {} : { fell: true as const },
      foes: [...foes], fights, beside: [...beside], things: [...things],
      carried: [...carried], equipped: [...equipped], usedInCombat: [...usedInCombat], trail, unled, aimless,
      places: places.size, back: Object.values(came).reduce((a, b) => a + b, 0), crossed, came, walked, lacks,
      sites: [...sites], floors, deeds, situations: stories.reached,
      known: this.known(c), field: [...field], cast: [...cast], fieldCast: [...fieldCast],
      asked: Object.fromEntries([...asked].map(([k, at]) => [k, at.size])) };
    return { ...met, ...await watch.read(seed, stopped) };
  }
  // The skills a page asked for that nobody in the company has, each with the places that asked.
  private static wanted(c: CampaignView, asked: Map<string, Set<string>>, here: string): void {
    for (const { skill } of SkillReading.read(c).wanting) {
      (asked.get(skill) ?? asked.set(skill, new Set()).get(skill)!).add(here);
    }
  }
  // The town or the site a place is of, by the map; none in open country. By the first word of a place's id a town was
  // one with the crypt under its church and the deep below that, and each room of a story's own was a site by itself:
  // the middle life's count went 17, 7.5, 2 in three nights (27 to 29 December), where the map has 4, 3, 3 (OR-11102).
  static site(c: Pick<CampaignView, 'module'>, at: string): string[] {
    const of = Spatial.ancestry(EntityIndex.of(c.module.entities).byId, at);
    return of.filter(e => e.space!.kind === 'site' || e.space!.kind === 'settlement').slice(0, 1).map(e => e.id);
  }
  // What the company carries, and what of it is worn or in hand.
  private static packed(items: readonly { kind: string; equipped?: unknown }[],
    to: Record<'things' | 'carried' | 'equipped', Set<string>>): void {
    for (const i of items) {
      for (const at of [to.things, to.carried, ...i.equipped ? [to.equipped] : []]) { at.add(i.kind); }
    }
  }
  // The spells the company knows.
  private static known(c: Pick<CampaignView, 'readout'>): string[] {
    const known = c.readout.partyIds.flatMap(id => {
      const x = c.readout.creatures.find(k => k.id === id);
      return [...x?.base.abilities ?? [], ...x?.state.learnedAbilities ?? []];
    });
    return [...new Set(known.filter(a => Canon.abilities[a]?.spell))];
  }
  // The catalogue's ids among an act's arguments: a thing's own id ends in its kind.
  static named(c: Pick<CampaignView, 'catalog'>, id: string): string[] {
    return id.split(/[(),]/).slice(1).flatMap(a => [a, a.split('__').at(-1)!])
      .filter(a => !!c.catalog.definition(a) || !!Canon.abilities[a]?.spell);
  }
  static used(party: readonly string[],
    events: readonly { type: string; command?: { actor: string; ability: string } }[]) {
    return events.flatMap(({ type, command }) => type === 'action' && command && party.includes(command.actor)
      && ItemCatalog.carried(command.ability) ? [command.ability.slice('item-'.length)] : []);
  }
  static fought(c: Pick<CampaignView, 'readout'>, events: readonly { type: string }[], foes: Set<string>,
    cast: Set<string>): void {
    for (const e of events) {
      if (e.type !== 'action') { continue; }
      const { command } = e as unknown as { command: { actor: string; ability: string; target?: string } };
      const { actor, ability, target } = command;
      if (c.readout.partyIds.includes(actor) && Canon.abilities[ability]?.spell) { cast.add(ability); }
      for (const id of [actor, target]) {
        const x = c.readout.creatures.find(k => k.id === id);
        if (x && !c.readout.partyIds.includes(x.id)) { foes.add(x.raceId === 'human' ? `human ${x.classId ?? ''}` : x.raceId); }
      }
    }
  }
  // The kinds of those the page shows where the company stands: each one's own, or its members', people apart.
  static beside(c: Pick<CampaignView, 'readout' | 'world' | 'module'>, shown: readonly string[]): string[] {
    const members = c.world.related('memberOf').filter(r => shown.includes(r.args[1]!)).map(r => r.args[0]!);
    const ids = new Set(c.module.entities.filter(e => members.includes(e.id) || shown.includes(e.id))
      .map(e => e.creatureId ?? e.id));
    return c.readout.creatures.filter(k => ids.has(k.id) && k.raceId !== 'human').map(k => k.raceId);
  }
  static asked(args: readonly string[], of: string): string | undefined {
    return args.find(a => a.startsWith(`--${of}=`))?.slice(of.length + 3);
  }
  static async main(args: string[]): Promise<void> {
    const seeds = args.filter(a => !a.startsWith('--')), moves = Number(this.asked(args, 'moves') ?? 120);
    for (const seed of seeds.length ? seeds : ['s0']) {
      for (const calling of this.asked(args, 'callings')?.split(',') ?? this.callings) {
        console.log(JSON.stringify(await this.life(seed, calling, moves)));
      }
    }
  }
}
// The host goes on making the country ready after the last life: the reading is over with its last line.
if (import.meta.main) { await Met.main(process.argv.slice(2)); process.exit(0); }
