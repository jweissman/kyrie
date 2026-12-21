import type { MemberRow, Screen } from '../../src/presentation/screen-types';
import type { Choice } from '../../src/presentation/choice-list';
import type { WornSlot } from '../../src/presentation/worn-slots';
import type { ReaderApp } from './reader-app';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';
import { Act, type Draw } from './stage/act';
import { PackGrid } from './pack-grid';
import { Counted } from '../../src/counted';
import { PackAlight } from '../../src/presentation/pack-alight';

// What they carry (the character page's section C,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 4): the body plan,
// every slot a thing is worn in laid out by the body as the engine's sheet holds them (CharacterSheet.worn: head to
// foot, left to right; no silhouette, the likeness is the body), each cell its slot's name in small caps and the thing
// in it, or the slot's name alone in the quiet ink where nothing is; a thing worn pressed is the thing chosen, its acts
// the pack's own (wear, take off), beside the grid. Under it the pack, each thing in the same square frame, the same
// things counted together; how much they carry against what they can, in one line; the company's purse.
export class CharacterCarries {
  // The stows the pack draws under the body plan: what is worn is in the body plan already.
  static readonly stows = PackGrid.stows.filter(([stow]) => stow !== 'worn');
  static View({ app, member: m, screen }: { app: ReaderApp; member: MemberRow; screen: Screen }) {
    // A flame borne is the body plan's light cell (lit, or put out and carried), not a row of the pack again (PackAlight).
    const offered = app.menu.sections.find(s => s.id === `pack:${m.id}`), draw = Act.draw(app), sheet = m.sheet;
    const alight = new Set(PackAlight.rows(screen, m.id).map(c => c.id));
    const section = offered && (sheet ? { ...offered, choices: offered.choices.filter(c => !alight.has(c.id)) } : offered);
    const chosen = app.state.hovered;
    return <section className="carries">
      {sheet && <section className="body-plan-of" aria-label="Worn and in hand"><h3>Worn and in hand</h3>
        <ul className="body-plan">{sheet.worn.map(w => <li key={w.cell} data-cell={w.cell} style={{ gridArea: w.cell }}
          className={`cell${w.item || w.flame ? '' : ' empty'}`}>
          <CharacterCarries.Cell app={app} draw={draw} slot={w} chosen={chosen}
            choice={section?.choices.find(c => c.id === w.item?.id)} shown={screen.items.find(i => i.id === w.item?.id)?.name} />
        </li>)}</ul></section>}
      {section && <PackGrid.Owner app={app} draw={draw} section={section} items={screen.items}
        stows={CharacterCarries.stows} />}
      {!section && <CharacterCarries.Named member={m} screen={screen} />}
      {sheet && <p className="burden">{Typography.curl(sheet.burden.said)}</p>}
      <p className="how">{CharacterCarries.purse(screen)}</p>
    </section>;
  }
  // A cell of the body plan: the slot's name, and the thing worn in it (pressed, chosen beside the pack: its acts the
  // pack's), or the flame borne (lit, or put out and carried, with what is left of it), or nothing.
  static Cell({ app, draw, slot: w, choice, chosen, shown }: { app: ReaderApp; draw: Draw; slot: WornSlot; choice?: Choice;
    chosen?: string; shown?: string }) {
    const name = <span className="slot">{w.slot}</span>;
    const flame = w.flame && <span className="flame">{w.flame.name}<small>{Typography.curl(w.flame.said)}</small></span>;
    const thing = w.item && <span className="worn-name">{Typography.curl(Words.upper((shown ?? w.item.name).replace(/^(a|an|some) /i, '')))}</span>;
    if (choice) {
      return <PackGrid.Pick app={app} draw={draw} choice={choice} className={`worn-thing${choice.id === chosen ? ' chosen' : ''}`}
        chosen={choice.id === chosen}>{name}{thing}{flame}</PackGrid.Pick>;
    }
    return <span className="worn-thing still">{name}{thing}{flame}</span>;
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
