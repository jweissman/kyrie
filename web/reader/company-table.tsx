import type { CSSProperties } from 'react';
import type { MemberRow } from '../../src/presentation/screen-types';
import type { SheetPage } from '../../src/frame/sheet-menu';
import { Typography } from '../../src/presentation/typography';

export class CompanyTable {
  static View({ page, party }: { page: SheetPage; party: MemberRow[] }) {
    return <article className="company-table" data-region="party" data-dream={page.list === undefined ? undefined : 'memories'}>
      <h1>{page.ask}</h1>
      <div className="company-gallery"><div className="company-plate" style={{ '--count': String(party.length) } as CSSProperties}>
        <div className="company-art" aria-hidden="true">{party.map((m, i) =>
          <CompanyTable.Sitter key={m.id} member={m} place={i} count={party.length} />)}</div>
        <ul className="company-names">{party.map(m => <li key={m.id}>{m.name}
          <small>{m.line}</small></li>)}</ul>
      </div></div>
      <div className="rehearsal-intro">{page.says.map(s => <p key={s}>{Typography.curl(s)}</p>)}</div>
    </article>;
  }
  private static Sitter({ member: m, place, count }: { member: MemberRow; place: number; count: number }) {
    const p = m.portrait, l = m.likeness, distance = Math.abs(place - (count - 1) / 2);
    const style = { '--focus': String((p?.focus ?? 30) / 100), '--scale': String(Math.max(.78, 1 - .07 * distance)),
      zIndex: p?.cut ? Math.round(10 - Math.min(9, distance)) : 12 } as CSSProperties;
    return <div className="company-seat" style={style}>{p?.cut ? <img className="company-cut" alt="" src={p.cut}
      style={{ transform: `translateX(-${p.across ?? 50}%)` }} /> : <span className="company-framed">
      {l ? <img src={l.src} alt="" style={{ objectPosition: l.position, transformOrigin: l.origin,
        transform: `scale(${l.zoom})` }} /> : m.name.slice(0, 1)}</span>}</div>;
  }
}
