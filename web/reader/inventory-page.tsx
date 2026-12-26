import type { SheetPage } from '../../src/frame/sheet-menu';
import type { ItemRow, MemberRow } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import { CardFace } from './card-face';
import { CharacterCarries } from './character-carries';
import type { ReaderApp } from './reader-app';
import { Told } from './stage/told';

// The same menu turns from the pack to one of its things. The reading space follows it on either side of that turn.
export class InventoryPage {
  static View({ app, page, member }: { app: ReaderApp; page: SheetPage; member: MemberRow }) {
    const frame = app.state.frame!, screen = frame.screen, exchange = frame.leaf.exchange;
    const pack = frame.question?.books?.company[member.id]?.sections.find(s => s.id === `pack:${member.id}`);
    const item = screen.items.find(i => i.id === page.inventory?.item && i.owner === member.id);
    return <article className="character inventory" data-region="inventory" aria-label={page.ask}>
      {exchange?.act === 'equip_item' && <Told.Happened exchange={exchange} />}
      {item ? <div className="inventory-item">
        {item.plate && <InventoryPage.Plate item={item} />}
        <div className="item-account"><p className="bearer">{Typography.curl(member.name)}</p>
          <h2>{Typography.curl(page.ask)}</h2>
          {page.says.map((line, i) => <p key={i}>{Typography.curl(line)}</p>)}</div>
      </div> : <section className="kit"><h2>{Typography.curl(page.ask)}</h2>
        <CharacterCarries.View member={member} screen={screen} carried={pack} /></section>}
    </article>;
  }
  private static Plate({ item }: { item: ItemRow }) {
    const plate = item.plate!;
    return <div className="inventory-plate" aria-hidden="true">{plate.card ? <CardFace.View picture={plate.card} />
      : <img src={plate.src} alt="" decoding="async" />}</div>;
  }
}
