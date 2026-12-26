import type { ReactNode } from 'react';
import { CardFace } from './card-face';
import type { Choice, Section } from '../../src/presentation/choice-list';
import type { ItemRow } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import { Words } from '../../src/presentation/words';

// What one of the company carries, as the things themselves (the owner's own play, 7 November: the pack had been "a
// jagged list of buttons"): a grid of each thing's plate with its name under it, read and not pressed; what it is and
// what can be done with it are the frame's menu's (SheetMenu, OR-8545), the thing turned to there (of) marked here. A
// thing with no plate cut is its name on a blank plate.
export type PackChoice = (id: string, tile: ReactNode) => ReactNode;

export class PackGrid {
  // What is worn or in hand, the supplies a journey uses up, and everything else carried, each apart (the owner, 9
  // November: everything carried and worn had been one grid).
  static readonly stows: [ItemRow['stow'], string][] = [['worn', 'Worn and in hand'], ['supplies', 'Supplies'],
    ['carried', 'Carried']];
  // One of the company's things. Only the stows asked for are drawn (the character page draws what is worn in its body
  // plan, and the rest here).
  static Owner({ section, items, stows = PackGrid.stows, of, choose }: { section: Section; items: ItemRow[];
    stows?: [ItemRow['stow'], string][]; of?: string; choose?: PackChoice }) {
    return (
      <section className="pack-owner" data-owner={section.id}>
        <h3>{section.title}</h3>
        <div className="pack-kept">{stows.map(([stow, title]) => {
          const kept = section.choices.filter(c => (items.find(i => i.id === c.id)?.stow ?? 'carried') === stow);
          return kept.length ? <div key={stow} className={`pack-stow ${stow}`} data-stow={stow}>
            <h4>{title}</h4>
            <ul className="pack-grid" aria-label={`${section.title}: ${title}`}>{kept.map(c => <li key={c.id}>
              {PackGrid.wrap(c.id, <PackGrid.Tile choice={c} item={items.find(i => i.id === c.id)} chosen={c.id === of} />, choose)}</li>)}</ul></div> : null;
        })}</div>
      </section>
    );
  }
  static wrap(id: string, tile: ReactNode, choose?: PackChoice) { return choose ? choose(id, tile) : tile; }
  // A thing by its plate and its name.
  static Tile({ choice: c, item, chosen }: { choice: Choice; item?: ItemRow; chosen: boolean }) {
    return <span className={`pack-tile${chosen ? ' chosen' : ''}`}>
      <span className={`pack-plate${item?.plate ? '' : ' blank'}`} aria-hidden="true">
        {item?.plate?.card ? <CardFace.View picture={item.plate.card} />
          : item?.plate && <img src={item.plate.src} alt="" decoding="async" />}</span>
      <span className="n">{Typography.curl(Words.upper(c.label))}</span></span>;
  }
}
