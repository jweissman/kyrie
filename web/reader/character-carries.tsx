import type { MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Section } from '../../src/presentation/choice-list';
import type { WornSlot } from '../../src/presentation/worn-slots';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';
import { CardFace } from './card-face';
import { PackGrid, type PackChoice } from './pack-grid';
import { Counted } from '../../src/counted';
import { PackAlight } from '../../src/presentation/pack-alight';

// What they carry (the character page's section C,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 4): the body plan,
// every slot a thing is worn in laid out by the body as the engine's sheet holds them (CharacterSheet.worn: head to
// foot, left to right; no silhouette, the likeness is the body), each cell its slot's name in small caps and the thing
// in it, or the slot's name alone in the quiet ink where nothing is. Under it the pack, each thing in the same square
// frame, the same things counted together; how much they carry against what they can, in one line; the company's purse.
// What is done with a thing (worn, taken off, given) is the frame's menu's (SheetMenu, OR-8545); the thing turned to
// there (of) is marked here, wherever it is drawn.
export class CharacterCarries {
  // The stows the pack draws under the body plan: what is worn is in the body plan already.
  static View({ member: m, screen, carried, of, choose }: { member: MemberRow; screen: Screen; carried?: Section; of?: string; choose?: PackChoice }) {
    // A flame borne is the body plan's light cell (lit, or put out and carried), not a row of the pack again (PackAlight):
    // the cell is pressed as that row is, and what is done with the light is on its page.
    const sheet = m.sheet, placed = new Set(sheet?.worn.flatMap(w => w.item ? [w.item.id] : []) ?? []);
    const light = sheet?.worn.find(w => w.flame && !w.item), borne = light && PackAlight.rows(screen, m.id)[0]?.id;
    if (borne) { placed.add(borne); }
    const held = (w: WornSlot) => w.item?.id ?? (w === light ? borne : undefined);
    const section = carried && { ...carried, choices: carried.choices.filter(c => !placed.has(c.id)) };
    return <section className="carries">
      <div className="pack-account">{sheet && <p className="burden">{Typography.curl(sheet.burden.said)}</p>}
        <p className="how">{CharacterCarries.purse(screen)}</p></div>
      {sheet && <section className="body-plan-of" aria-label="Worn and in hand"><h3>Worn and in hand</h3>
        <ul className="body-plan">{sheet.worn.map(w => <li key={w.cell} data-cell={w.cell} style={{ gridArea: w.cell }}
          className={`cell${w.item || w.flame ? '' : ' empty'}`}>
          {PackGrid.wrap(held(w) ?? w.cell, <CharacterCarries.Cell slot={w} chosen={!!of && held(w) === of}
            item={screen.items.find(i => i.id === w.item?.id)} />, held(w) ? choose : undefined)}
        </li>)}</ul></section>}
      {section ? <PackGrid.Owner section={section} items={screen.items} of={of} choose={choose} />
        : <CharacterCarries.Named member={m} screen={screen} />}
    </section>;
  }
  // A cell of the body plan: the slot's name, and the thing worn in it, or the flame borne (lit, or put out and
  // carried, with what is left of it), or nothing.
  static Cell({ slot: w, chosen, item }: { slot: WornSlot; chosen: boolean; item?: Screen['items'][number] }) {
    return <span className={`worn-thing${chosen ? ' chosen' : ''}`}><span className="slot">{w.slot}</span>
      {item?.plate && (item.plate.card ? <span className="slot-card"><CardFace.View picture={item.plate.card} /></span>
        : <img className="slot-plate" src={item.plate.src} alt="" decoding="async" />)}
      {w.item && <span className="worn-name">{Typography.curl(Words.upper((item?.name ?? w.item.name).replace(/^(a|an|some) /i, '')))}</span>}
      {w.flame && <span className="flame">{w.flame.name}<small>{Typography.curl(w.flame.said)}</small></span>}</span>;
  }
  // Where the pack's section is not offered (a member asleep, a page with no acts): what is worn and what is carried,
  // by name, the same things together.
  static Named({ member: m, screen }: { member: MemberRow; screen: Screen }) {
    const gear = Counted.together(screen.items.filter(i => i.owner === m.id && !i.equipped));
    return gear.length ? <p className="gear-line">{gear.map(({ item: i, count }) =>
      Words.upper(count > 1 ? Words.many(count, Words.bare(i.name)) : Words.bare(i.name))).join(' · ')}</p> : null;
  }
  // The company's coin and rations, under what is carried.
  static purse(screen: Screen): string {
    const p = screen.purse;
    return `${p.coin} ${p.currency ?? 'coin'} · ${p.rations} ${p.rations === 1 ? 'ration' : 'rations'}`
      + `${p.other.length ? ` · ${p.other.join(', ')}` : ''}`;
  }
}
