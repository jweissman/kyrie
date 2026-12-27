import type { MemberRow } from '../../src/presentation/screen-types';
import type { SheetPage } from '../../src/frame/sheet-menu';
import { Typography } from '../../src/presentation/typography';
import { Together } from './together';

// The company on its own page (DR-431), standing together over what they can rehearse.
export class CompanyTable {
  static View({ page, party }: { page: SheetPage; party: MemberRow[] }) {
    return <article className="company-table" data-region="party" data-dream={page.list === undefined ? undefined : 'memories'}>
      <h1>{page.ask}</h1>
      <Together.View company={party.map(m => ({ ...m, src: m.likeness?.src }))} />
      <div className="rehearsal-intro">{page.says.map(s => <p key={s}>{Typography.curl(s)}</p>)}</div>
    </article>;
  }
}
