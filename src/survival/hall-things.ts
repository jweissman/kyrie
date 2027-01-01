import { ItemCatalog } from '../item-catalog';
import type { HallDraws } from './hall-draws';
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
  private static readonly all: readonly string[] = [...this.boots, ...this.charms, 'round_shield', 'suit_of_wood',
    'ring_of_protection', 'bracers_of_defense', 'cloak_of_protection'];
  private static readonly great: readonly string[] = ['greater_boots_of_speed', 'cloak_of_swiftness'];
  private static readonly after = 5;
  static readonly potion = 'healing_potion';
  // One of so many is a potion.
  private static readonly drinks = 3;
  // How much has to fall before the first is left, a rat being one; and by how much more each time.
  private static readonly each = { first: 12, more: 30 } as const;
  // From how near one is picked up; and how far aside of whoever left it it lies.
  private static readonly near = 1.2;
  private static readonly aside = 0.8;
  lying: Lying[] = [];
  private many = 0;
  private fell = 0;
  private due = HallThings.each.first;
  private gap = HallThings.each.first;
  constructor(private readonly ground: Ground, private readonly draws: HallDraws,
    private readonly say: (what: Happening) => void) {}
  // Somebody has fallen, who is worth so much; it is left by them if it is time for one, or if they always leave one.
  falls(at: Place, worth: number, { always = false, has }: { always?: boolean; has: (of: string) => boolean }): void {
    this.fell += worth;
    if (this.fell < this.due && !always) { return; }
    if (this.fell >= this.due) { this.due += this.gap += HallThings.each.more; }
    const id = ++this.many, of = this.which(id, has), turn = id * 2.39996, { aside } = HallThings;
    const lies = this.ground.stood([at[0] + Math.cos(turn) * aside, at[1] + Math.sin(turn) * aside], 0.3);
    this.lying.push({ id, of, at: lies });
    const { name, value = 0 } = ItemCatalog.canon.get(of);
    this.say({ kind: 'lies', thing: id, of, name, value, at: lies });
  }
  private which(id: number, has: (of: string) => boolean): string {
    const { boots, charms, all, great, after, drinks, potion } = HallThings;
    const left = (id === 1 ? boots : id === 2 ? charms : [...all, ...id > after ? great : []])
      .filter(of => !has(of) && !this.lying.some(l => l.of === of));
    return id % drinks === 0 || !left.length ? potion : left[Math.floor(this.draws.of('thing', id) * left.length)]!;
  }
  // Those that whoever plays has come to, as they stand at a place; one that they have no use for now lies on.
  on(you: Place, picks: (one: Lying) => boolean): void {
    this.lying = this.lying.filter(one => HallSpace.far(one.at, you) > HallThings.near || !picks(one));
  }
}
