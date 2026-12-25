import type { ReaderApp } from '../reader-app';
import type { Moment } from '../../../src/presentation/serial';
import { PageActs } from '../page-acts';
import { SerialSet } from '../serial-set';
import { ZxPages } from './zx-pages';
import { ZxPainting } from './zx-painting';
import { ZxScreen, type ZxParts } from './zx-screen';

// The serial on the Spectrum's own screen (DR-393): the same moments the painted page stages, each the place's
// painting, or whoever speaks held at their face as a talk's screen holds them, over their words; its marks in the
// console line, its two rows at the end.
export class ZxSerial {
  static View({ app }: { app: ReaderApp }) {
    SerialSet.use(app);
    return <ZxScreen.View parts={ZxSerial.parts(app)} />;
  }
  static parts(app: ReaderApp): ZxParts {
    const page = SerialSet.page(app), now: Partial<Moment> = SerialSet.moment(app) ?? { card: '' }, words = now.words;
    const titled = now.card ?? words?.who;
    return { kind: 'page', id: `serial:${page.rows.length}`, ...ZxSerial.picture(now),
      // The place where there is one, else the show: a phone's bar holds 26 letters, and the show took half of them.
      head: [now.where && now.card === undefined ? now.where : page.line ?? ''].map(ZxPages.plain),
      ...titled ? { title: ZxPages.plain(titled) } : {},
      lines: words ? [{ text: ZxPages.plain(words.text), ...words.kind === 'aside' ? { kind: 'how' } : {} }] : [],
      rows: page.rows.map(row => ({ id: row.id, label: row.label, go: PageActs.take(app, row) })), lit: 0,
      rail: (page.rail ?? []).map(row => ZxPages.mark(app, row)), back: () => SerialSet.off(app) };
  }
  private static picture(now: Partial<Moment>): Pick<ZxParts, 'picture'> {
    const figure = now.side && now[now.side];
    if (!figure) { return now.painting ? { picture: { src: `paintings/large/${now.painting}.webp`, focus: 45 } } : {}; }
    // One cut out for the painted page is on this one as they were painted, held by the face.
    const [across, focus] = figure.at;
    return { picture: ZxPainting.sitter(figure.src.replace('/cut/', '/large/'), { across, focus }) };
  }
}
