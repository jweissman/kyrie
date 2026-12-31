import type { ReaderApp } from '../reader-app';
import type { PageRow } from '../../../src/creation/opening-pages';
import { PartyAside } from '../../../src/creation/party-aside';
import { StandingPage } from '../../../src/creation/standing-page';
import { HexHeld } from '../hex-held';
import { PageActs } from '../page-acts';
import { ZxPages } from './zx-pages';
import { ZxPlay } from './zx-play';
import { ZxScreen } from './zx-screen';
import { ZxTree } from './zx-tree';
import type { ZxRow } from './zx-rows';

// The page of how the company stands, the engine's (StandingPage, DR-630), in the Spectrum, which has no aside: its
// words, its rows, and the cross it is left by, as any page read over play is drawn. Over whatever play stands at, and
// that is there again after. The hex the company is in is asked of the engine only while it is up and has no
// row for the map (HexHeld).
export class ZxStanding {
  static View({ app }: { app: ReaderApp }) {
    const frame = app.state.frame!, laid = HexHeld.use(app, !PartyAside.land(frame)), at = app.state.standing!;
    const page = StandingPage.of(laid?.hex ? { ...frame, screen: { ...frame.screen, hex: laid.hex } } : frame, at);
    const back = PageActs.take(app, page.away!);
    return <ZxScreen.View parts={{ kind: 'page', id: `standing:${page.ask}`, title: page.ask, ...ZxPlay.picture(frame),
      lines: page.report!.map(text => ({ text: ZxPages.plain(text), kind: 'line' })),
      rows: page.rows.map(r => ZxStanding.row(app, r)), lit: 0, back, rail: [ZxTree.cross(page.away!, back)] }} />;
  }
  // Whether something is written among the aims that has not been read is said on the row that opens them (News).
  private static row(app: ReaderApp, row: PageRow): ZxRow {
    const aside = row.aside ?? (row.id === 'aims' && app.state.news?.length ? 'something new' : undefined);
    return { id: row.id, label: ZxPages.plain(row.label), ...aside ? { aside: ZxPages.plain(aside) } : {},
      ...row.say ? { say: ZxPages.plain(row.say) } : {}, go: PageActs.take(app, row) };
  }
}
