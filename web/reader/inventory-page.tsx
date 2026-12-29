import type { SheetPage } from '../../src/frame/sheet-menu';
import { SheetTold } from '../../src/frame/sheet-told';
import type { ItemRow, MemberRow } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import { CardFace } from './card-face';
import { CharacterCarries } from './character-carries';
import type { ReaderApp } from './reader-app';
import { Act } from './stage/act';
import { Scrolled } from './stage/scrolled';
import { useRef, type ReactNode } from 'react';
import { Told } from './stage/told';

// The same menu turns from the pack to one of its things. The reading space follows it on either side of that turn.
export class InventoryPage {
  static View({ app, page, member }: { app: ReaderApp; page: SheetPage; member: MemberRow }) {
    const frame = app.state.frame!, screen = frame.screen, exchange = SheetTold.of(frame.leaf, { pack: true });
    const pack = frame.question?.books?.company[member.id]?.sections.find(s => s.id === `pack:${member.id}`);
    const item = screen.items.find(i => i.id === page.inventory?.item && i.owner === member.id);
    return <article className="character inventory" data-region="inventory" aria-label={page.ask}>
      {exchange && <Told.Happened exchange={exchange} />}
      {item ? <div className="inventory-item">
        {item.plate && <InventoryPage.Plate item={item} />}
        <div className="item-account"><p className="bearer">{Typography.curl(member.name)}</p>
          <h2>{Typography.curl(page.ask)}</h2>
          {page.says.map((line, i) => <p key={i}>{Typography.curl(line)}</p>)}</div>
      </div> : <section className="kit"><h2>{Typography.curl(page.ask)}</h2>
        <CharacterCarries.View member={member} screen={screen} carried={pack} /></section>}
    </article>;
  }
  // Each occupied slot and pack tile draws the frame row for that exact item. Back stays below the scroll.
  static Board({ app, page }: { app: ReaderApp; page: SheetPage }) {
    const frame = app.state.frame!, screen = frame.screen;
    const member = screen.party.find(m => m.id === app.state.member) ?? screen.party[0]!;
    const pack = frame.question?.books?.company[member.id]?.sections.find(s => s.id === `pack:${member.id}`);
    const choices = new Map(page.rows.slice(0, page.list ?? 0).map(c => [c.id, c]));
    const draw = Act.draw(app), at = useRef<HTMLDivElement>(null);
    Scrolled.useCue(at, member.id);
    const choose = (id: string, body: ReactNode) => {
      const c = choices.get(id);
      return c ? <Act.View choice={c} draw={draw} variant="glyph" className="gear-choice"
        said={[c.label, c.note].filter(Boolean).join(', ')}>{body}</Act.View> : body;
    };
    return <div className="pack-scroll" ref={at} data-list><section className="character inventory" data-region="inventory">
      <div className="kit"><h2>{Typography.curl(page.ask)}</h2>
        <CharacterCarries.View member={member} screen={screen} carried={pack} choose={choose} /></div>
    </section></div>;
  }
  private static Plate({ item }: { item: ItemRow }) {
    const plate = item.plate!;
    return <div className="inventory-plate" aria-hidden="true">{plate.card ? <CardFace.View picture={plate.card} />
      : <img src={plate.src} alt="" decoding="async" />}</div>;
  }
}
