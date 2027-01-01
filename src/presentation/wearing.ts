import { Delta } from 'kyr-lang';
import { CatalogContext } from '../item-catalog';
import { Services } from '../record';
import type { Choice } from './choice-list';
import type { GlancePage } from './glance-page';
import { LedUnchosen } from './led-unchosen';
import { RowPerson } from './row-person';
import type { ItemRow, Screen } from './screen-types';
import { Words } from './words';

// A thing carried that could be worn or held (OR-14048): the company's own choice to put it on, on the page of the
// place as well as on the sheet of whoever carries it. A ring of protection had been bought for three hundred coin and
// told to go "into the pack, not yet worn or in hand", and a player who read every page of the place found no row that
// wore it. Where nothing is in its place, wherever they go; where it would take another thing off, only where it was
// bought, and saying what it takes off: after that it is the sheet's.
interface Worn { item: ItemRow; command: string; off: ItemRow[]; binds?: Choice['binds']; minutes?: number }
export class Wearing {
  private static readonly mark = 'wear:';
  private static readonly worn: ReadonlySet<string> = new Set(['head', 'neck', 'cloak', 'arms', 'body', 'hands', 'ring',
    'waist', 'feet']);
  static readonly does = 'equip_item';
  // Whether a command is one of these rows'.
  static has(screen: Screen, command: string | undefined): boolean {
    return this.choices(screen).some(c => c.command === command);
  }
  // One to a slot of each who carries them: never while somebody warns the company off or holds it at something.
  static choices(screen: Screen): Choice[] {
    if (screen.warned || screen.engaged) { return []; }
    return screen.items.flatMap(i => this.open(i, screen.items))
      .filter((x, n, all) => all.findIndex(o => o.item.owner === x.item.owner && o.item.slot === x.item.slot) === n)
      .map(({ item, command, off, ...rest }) => ({ id: `${this.mark}${item.id}`, tone: 'item' as const, command,
        does: this.does, label: RowPerson.does(screen, { id: item.owner, name: item.ownerName }, this.said(item, off)),
        ...rest }));
  }
  // Its act, where its slot has room for it, or it was bought here to go in another's place.
  private static open(item: ItemRow, all: readonly ItemRow[]): Worn[] {
    const act = item.equipped || !item.slot ? undefined : item.acts.find(a => a.does === this.does && !a.disabled);
    if (!act?.command) { return []; }
    const on = all.filter(o => o.equipped && o.owner === item.owner && o.slot === item.slot);
    const off = on.slice(0, Math.max(0, on.length - CatalogContext.holds(item.slot!) + 1));
    return off.length && item.gained !== 'bought' ? [] : [{ item, command: act.command, off,
      ...act.binds ? { binds: act.binds } : {}, ...act.minutes ? { minutes: act.minutes } : {} }];
  }
  private static said({ name, slot }: ItemRow, off: readonly ItemRow[]): string {
    const place = off.length ? ` in place of ${Words.listed(off.map(o => Words.definite(o.name)))}` : '';
    return this.worn.has(slot ?? '') ? `put on ${Words.definite(name)}${place}`
      : `take ${Words.definite(name)} in hand${place}`;
  }
  // What was come by where the company stands, by its id, since it came there. Not a thing put on here and taken off
  // again for another: of two daggers bought, each had been led in the other's place without end (OR-14248).
  static gained(campaign: GlancePage['campaign']): Map<string, Required<Pick<ItemRow, 'gained'>>> {
    const actor = campaign.playerActor ?? 'party', log = campaign.history, out: ReturnType<typeof this.gained> = new Map();
    const tried = new Set<string>();
    for (let n = log.length - 1; n >= Math.max(0, log.length - LedUnchosen.reach); n--) {
      for (const [item] of Delta.facts(campaign.changed(log[n]!), 'wearing')) { tried.add(item!); }
      for (const c of log[n]!.consequences ?? []) {
        if (c.kind === 'acquired' && 'item' in c && !tried.has(c.item)) {
          out.set(c.item, { gained: Services.wares.has(log[n]!.act?.declaration ?? '') ? 'bought' : 'found' });
        }
      }
      if (Delta.facts(campaign.changed(log[n]!), 'at').some(a => a[0] === actor)) { break; }
    }
    return out;
  }
  // Those come by here, and not stood there unchosen as long as any row may (LedUnchosen): led on the page, before it
  // goes on from here.
  static fresh({ campaign, screen }: Pick<GlancePage, 'campaign' | 'screen'>): ReadonlySet<string> {
    const come = new Set(screen.items.filter(i => i.gained).map(i => `${this.mark}${i.id}`));
    return new Set(this.choices(screen).filter(c => come.has(c.id) && !LedUnchosen.stood(campaign, screen.place.id,
      { choice: c.id, command: c.command! })).map(c => c.id));
  }
}
