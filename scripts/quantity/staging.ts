import type { PlaySession } from '../../src/session/play-session';
import { ScreenModel } from '../../src/ui/screen-model';
import { FreshSeeds } from '../../src/world/fresh-seeds';

// The five expeditions' company made ready to go down (OR-1920): what it buys in the town, what it keeps, and the
// stair below the woods, the secure way in (data/generation/town/below.kyrt), made ready to go on from as a player
// reading the page there does: the ledge searched (an earlier party's cache under a slab: a lantern, its oil, food, a
// rope), and the one who waits on it, come down alone and not going on alone, asked and taken on for their fee.
// AGENTS.md's first dungeon has "a companion to recruit there, and gear to find near a secure entry"; the careful
// company had walked past both on every expedition of every reference life, and s0's, two and without a healer, came
// home from the first fight below on its third, fourth and fifth. Kept apart from the delver's own policy
// (expeditions.ts), so that each can change alone.
export interface Stager {
  act(s: PlaySession, id?: string): Promise<unknown>; ids(s: PlaySession): string[];
  walk(s: PlaySession, to: string): Promise<void>;
}
export class QuantityStaging {
  // The expeditions are made only of a life begun in the reference game's town, as a new life rolled for no people is
  // (FreshSeeds): elsewhere the deep is no place beside it. s8's first town is a dwarf's in the mountains, its deep
  // under the vault under the town and past the vault's keeper: the first trip, following the gold, never came there,
  // and the second threw at the shop's counter for a way the company does not know, and the rules rightly give none
  // (OR-10544).
  static begins(seed: string): void {
    if (!FreshSeeds.referenced(seed)) {
      throw new Error(`No expeditions are made on ${seed}: its first town is not the reference game's (FreshSeeds)`);
    }
  }
  static readonly stair = 'region__s1_ud';
  static readonly waiting = 'region__s1_ud_waiting';
  // The gear the company goes down with, never sold (the jar of noonlight the halls' bane, OR-1620; the cloth, herbs
  // and draught it mends a hurt with below).
  static readonly kept = new RegExp('^(torch|candle|rations|oil_firebomb|longsword|chainmail|pole|rope|lamp_oil|lantern'
    + '|noonlight|bandages|herbs|minor_healing_potion|healing_potion|major_healing_potion|cloak_of_protection)$');
  // What it buys in the town, as the purse allows, by who sells it, cheapest want first: at the house, a draught (a
  // minor potion of healing, eighteen) once it can pay for one; at the shop, two torches, a ration, cloth to bind two
  // hurts below (bandages, a coin each: the cheapest mending the town sells, within reach of a poor company), and a
  // firebomb. The shop last, where the company sets out from.
  static readonly buys: readonly (readonly [string, string, number])[] = [['region__s1_taproom', 'minor_healing_potion', 1],
    ['region__s1_shop', 'torch', 2], ['region__s1_shop', 'rations', 1], ['region__s1_shop', 'bandages', 2],
    ['region__s1_shop', 'oil_firebomb', 1]];
  // And once it has come back from the second level (the Company's tally, s1_deepest), what the deep there asks: the
  // house's greater draught and its cloak of protection out of its chest (worn at once), and a potion of healing off
  // the store's dearer shelf, each the town's one. Bought once the old hand is with it: it saves for her first, and
  // goes down to the second level with her.
  static readonly deep: readonly (readonly [string, string, number])[] = [['region__s1_taproom', 'major_healing_potion', 1],
    ['region__s1_taproom', 'cloak_of_protection', 1], ['region__s1_shop', 'healing_potion', 1]];
  static async buy(s: PlaySession, d: Stager): Promise<void> {
    await this.enlist(s, d);
    const below = s.campaign.world.number({ kind: 'call', name: 'region__s1_deepest', args: ['party'] }) >= 2
      && !!this.invested.get(s);
    const deep = new Set(this.deep.map(([, kind]) => kind));
    for (const [room, kind, want] of [...below ? this.deep : [], ...this.buys]) {
      if (this.count(s, kind) >= want || !this.affords(s, kind)) { continue; }
      await d.walk(s, room);
      const before = this.gold(s);
      while (this.count(s, kind) < want) {
        const buy = d.ids(s).find(id => {
          const item = /^buy_item\(([^,]+),/.exec(id)?.[1];
          return item && s.campaign.world.one('itemKind', item) === kind;
        });
        if (!buy || !await d.act(s, buy)) { break; }
        // Both choices name the same instance and bearer. The kind is bound by the rule (OR-10335).
        if (kind === 'cloak_of_protection') {
          const wear = buy.replace(/^buy_item/, 'equip_item');
          if (d.ids(s).includes(wear)) { await d.act(s, wear); }
        }
      }
      // What the deep asks is bought off the ladder's rungs, as her hire is: kept beside the purse, so that buying it
      // is not read as a trip that brought nothing home (QuantityLadder.of).
      if (deep.has(kind) && this.gold(s) < before) {
        this.invested.set(s, (this.invested.get(s) ?? 0) + before - this.gold(s));
      }
    }
    await d.walk(s, 'region__s1_shop');
    // And food to go down with (OR-5442: below is hungry work, a ration within the hour of each descent and every six
    // hours there), bought of the shop's sacks as goods, a ration at a time, up to `provision`.
    for (let i = 0; i < 6 && this.rations(s) < this.provision; i++) {
      const buy = d.ids(s).find(id => id.startsWith('buy_goods(rations,'));
      if (!buy || !await d.act(s, buy)) { break; }
    }
  }
  // A level gained is spent at once: the protagonist's strength, each companion's constitution.
  static async raise(s: PlaySession, d: Stager): Promise<void> {
    for (let i = 0; i < 6; i++) {
      const raise = d.ids(s).find(id => /^raise_quality\(region__member_party_1,strength\)/.test(id))
        ?? d.ids(s).find(id => /^raise_quality\([^,]+,constitution\)/.test(id));
      if (!raise || !await d.act(s, raise)) { break; }
    }
  }
  // Something worth saving for (OR-5443): the Company's old hand, at the board's house once the company has been met
  // there, asked her price, and taken on once the purse holds it (off: test/economy-teeth's contrast, a company that
  // never takes her on).
  static readonly veteran = 'region__s1_veteran';
  static enlists = true;
  // What each life has spent on her, kept beside its purse: the ladder reads what it saved and bought dear alike.
  static readonly invested = new WeakMap<PlaySession, number>();
  static async enlist(s: PlaySession, d: Stager): Promise<void> {
    const w = s.campaign.world, at = w.one('at', this.veteran);
    if (!this.enlists || !at || at.includes('_ud_')) { return; }
    if (w.test({ kind: 'call', name: 'willing', args: [this.veteran, 'party'] }) && !this.affordsHire(s)) { return; }
    await d.walk(s, at);
    const ask = d.ids(s).find(id => id.startsWith(`${this.veteran}_ask`));
    if (ask) { await d.act(s, ask); }
    if (this.affordsHire(s)) { await this.room(s, d); }
    const recruit = d.ids(s).find(id => id.startsWith('recruit(') && id.includes(this.veteran));
    const before = this.gold(s);
    if (recruit) { await d.act(s, recruit); }
    if (this.gold(s) < before) { this.invested.set(s, (this.invested.get(s) ?? 0) + before - this.gold(s)); }
  }
  // A company of four has no room for her, and the page says what would make it: "Someone must stay behind first". So
  // whoever of those taken on has the fewest hit points at their best is asked to wait where she stands. Seven lives of
  // the seventeen from s0 to s20 had stood before her with her price in hand, three cheap hands beside them, and gone
  // down without her (OR-12262, 29 December).
  private static async room(s: PlaySession, d: Stager): Promise<void> {
    const w = s.campaign.world;
    if (!w.test({ kind: 'call', name: 'companyFull', args: ['party'] })) { return; }
    const hands = [...s.campaign.fighters].sort((a, b) => a.maxHp - b.maxHp)
      .map(f => w.one('joinedAs', f.id.replace(/^region__/, 'region__member_')));
    const ids = d.ids(s), stay = hands.map(h => `hold_here(${h})`).find(id => ids.includes(id));
    if (stay) { await d.act(s, stay); }
  }
  private static gold(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
  }
  private static affordsHire(s: PlaySession): boolean {
    const w = s.campaign.world;
    return w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] })
      >= w.number({ kind: 'call', name: 'hire', args: [this.veteran] });
  }
  // How many rations the company goes down with, at most: the careful player's two (none: a company that does not
  // provision, test/economy-teeth's contrast).
  static provision = 2;
  private static rations(s: PlaySession): number {
    return s.campaign.world.number({ kind: 'call', name: 'quantity', args: ['party', 'rations'] });
  }
  // How many of a kind the company carries, in whosever pack it is; whether the purse holds its price where it is sold
  // in the town. Read off the packs of the life's own members alone, a hand taken on had carried nothing: each torch
  // put in theirs was one still wanted, and the next was bought, until the shelf's eight were gone (OR-12264).
  private static count(s: PlaySession, kind: string): number {
    const w = s.campaign.world;
    const ours = new Set(['party', ...w.related('memberOf').filter(r => r.args[1] === 'party').map(r => r.args[0]!)]);
    return w.related('ownedItem').filter(r => ours.has(r.args[1]!) && w.one('itemKind', r.args[0]!) === kind).length;
  }
  private static affords(s: PlaySession, kind: string): boolean {
    const w = s.campaign.world, gold = w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    return w.related('soldBy').some(r => r.args[1]!.startsWith('region__s1_') && w.one('itemKind', r.args[0]!) === kind
      && w.test({ kind: 'call', name: 'forSale', args: [r.args[0]!] })
      && w.number({ kind: 'call', name: 'price', args: [r.args[0]!] }) <= gold);
  }
  // Whether there is anything at the stair still to do: its ledge not yet searched, or the one waiting there still
  // waiting, and the company able to pay them.
  static wanted(s: PlaySession): boolean {
    const w = s.campaign.world;
    return !w.test({ kind: 'call', name: 'searched', args: ['party', this.stair] }) || this.hireable(s);
  }
  private static hireable(s: PlaySession): boolean {
    const w = s.campaign.world, gold = w.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] });
    return w.one('at', this.waiting) === this.stair && gold >= w.number({ kind: 'call', name: 'hire', args: [this.waiting] });
  }
  // Gone to the stair where there is something there still to do, and done: a light lit to search by, the ledge
  // searched, the one waiting asked, and taken on.
  static async stage(s: PlaySession, d: Stager): Promise<void> {
    if (!this.wanted(s)) { return; }
    if (s.campaign.world.one('at', 'party') !== this.stair) { await d.walk(s, this.stair); }
    const tried = new Set<string>();
    for (let i = 0; i < 4 && s.campaign.world.one('at', 'party') === this.stair; i++) {
      const id = this.staged(d.ids(s), s.campaign.world.test({ kind: 'call', name: 'benighted', args: ['party'] }), tried);
      if (!id) { return; }
      tried.add(id);
      await d.act(s, id);
    }
  }
  // The next of it the page offers at the stair (ids, its rows; dark, whether the company has no light here).
  static staged(ids: readonly string[], dark: boolean, tried: ReadonlySet<string> = new Set()): string | undefined {
    const verbs = [...dark ? ['light_item(', 'light_lamp('] : [], `search(${this.stair})`, `${this.waiting}_ask`, 'recruit('];
    for (const verb of verbs) {
      const id = ids.find(x => x.startsWith(verb) && !tried.has(x) && (verb !== 'recruit(' || x.includes(this.waiting)));
      if (id) { return id; }
    }
    return undefined;
  }
  // What the page offers to bind a hurt with (ids, its rows), on whoever is worst hurt (member: their id, as a command
  // ends with it): a dose used (bandages, herbs, a draught).
  static dose(ids: readonly string[], member: string): string | undefined {
    return ids.find(id => id.startsWith('use_item(') && id.endsWith(`member_${member})`));
  }
  // Whether anyone of the company is ready for a level, as its sheet says ("Ready for level 2: a night under a roof"):
  // a level is gained only at a sheltered rest, and a company that rested only when hurt had gone down a fifth time at
  // the first level, its experience for a second long since earned (s4: three ghouls of the third rank on its fourth).
  static rising(s: PlaySession): boolean {
    return ScreenModel.build(s.campaign).party.some(m => m.hp > 0 && m.toward?.ready === true);
  }
}
