import { ItemCatalog } from '../item-catalog';
import { HallClock } from './hall-clock';
import type { HallDraws } from './hall-draws';
import { HallLeft } from './hall-left';
import { HallSpace } from './hall-space';
import type { Ground, Happening, Place } from './hall-types';

// A thing that lies on the floor of the hall: its number, what it is in the catalogue, and where.
export interface Lying { id: number; of: string; at: Place }

// The things of the catalogue that the fallen leave (DR-710, OR-14318). Each lies where it fell until whoever plays
// walks to it. The hall says only which, where and how often: what one does is the catalogue's.
export class HallThings {
  // Each of these is found once, and again only where it is broken and gone: the boots first, then a charm, then
  // any, and the great ones only after so many others; and a potion again and again.
  private static readonly boots: readonly string[] = ['boots_of_speed'];
  private static readonly charms: readonly string[] = ['rams_horn', 'long_needle', 'looking_glass'];
  private static readonly tools: readonly string[] = ['rope', 'oil_flask'];
  private static readonly all: readonly string[] = [...this.boots, ...this.charms, ...this.tools, 'round_shield', 'suit_of_wood',
    'ring_of_protection', 'bracers_of_defense', 'cloak_of_protection'];
  private static readonly great: readonly string[] = ['greater_boots_of_speed', 'cloak_of_swiftness'];
  private static readonly after = 5;
  static readonly potion = 'healing_potion';
  // No more of them lie there at once than this.
  private static readonly lies = 2;
  // How much has to fall before the first is left, a rat being one; and how many seconds after it each other that has
  // not been found yet is, by the next who falls, so that they last through the first five minutes (OR-14330).
  private static readonly first = 12;
  private static readonly every = 27;
  // And how much has to fall before a potion is left; and by how much more each time.
  private static readonly drinks = { first: 45, more: 120 } as const;
  // From how near one is picked up; and how far aside of whoever left it it lies.
  private static readonly near = 1.2;
  private static readonly aside = 0.8;
  lying: Lying[] = [];
  private many = 0;
  // How many that were new have been left.
  private found = 0;
  private readonly shown = new Set<string>();
  private fell = 0;
  private next = 0;
  private due = HallThings.drinks.first;
  private gap = HallThings.drinks.first;
  constructor(private readonly ground: Ground, private readonly draws: HallDraws,
    private readonly say: (what: Happening) => void) {}
  // Somebody has fallen, who is worth so much: they leave a thing if it is time for one, or else a potion, if it is
  // time for that or they always leave something.
  falls(at: Place, worth: number, { tick, always = false, has }: { tick: number; always?: boolean;
    has: (of: string) => boolean }): void {
    this.fell += worth;
    const fresh = this.fell >= HallThings.first && tick >= this.next ? this.which(this.found + 1, has) : undefined;
    if (!fresh && this.fell < this.due && !always) { return; }
    if (fresh) { [this.next, this.found] = [tick + HallThings.every * HallClock.ticks, this.found + 1]; }
    else if (this.fell >= this.due) { this.due += this.gap += HallThings.drinks.more; }
    const { potion, lies } = HallThings;
    if (fresh || this.lying.filter(l => l.of === potion).length < lies) { this.leaves(at, fresh ?? potion); }
  }
  // One is used up, and is as if none had been found.
  again(of: string): void { this.shown.delete(of); }
  private leaves(at: Place, of: string): void {
    const turn = (this.many + 1) * 2.39996, { aside } = HallThings;
    this.lays(new HallLeft(this.ground, at, 0.3).at({ turn, aside }), of);
  }
  lays(at: Place, of: string): void {
    const id = ++this.many;
    this.shown.add(of);
    this.lying.push({ id, of, at });
    const { name, value = 0 } = ItemCatalog.canon.get(of);
    this.say({ kind: 'lies', thing: id, of, name, value, at });
  }
  // One that is neither had nor lies there; and none, where there is none left.
  private which(id: number, has: (of: string) => boolean): string | undefined {
    const { boots, charms, all, great, after } = HallThings;
    const left = (id === 1 ? boots : id === 2 ? charms : [...all, ...id > after ? great : []])
      .filter(of => !has(of) && !this.lying.some(l => l.of === of));
    // One that this run has not shown yet, before one that was broken.
    const never = left.filter(of => !this.shown.has(of)), some = never.length ? never : left;
    return some[Math.floor(this.draws.of('thing', id) * some.length)];
  }
  // Those that whoever plays has come to, as they stand at a place; one that they have no use for now lies on.
  on(you: Place, picks: (one: Lying) => boolean): void {
    this.lying = this.lying.filter(one => HallSpace.far(one.at, you) > HallThings.near || !picks(one));
  }
}
