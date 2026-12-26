import type { CSSProperties } from 'react';
import type { MemberRow } from '../../src/presentation/screen-types';
import type { SheetPage } from '../../src/frame/sheet-menu';
import type { RehearsalView } from '../../src/presentation/rehearsal-view';

export class CompanyTable {
  static View({ page, party }: { page: SheetPage; party: MemberRow[] }) {
    const trial = page.rehearsal === 'ready' ? undefined : page.rehearsal;
    return <article className="company-table" data-region="party">
      <h1>{page.ask}</h1>
      <div className="company-gallery"><div className="company-plate" style={{ '--count': String(party.length) } as CSSProperties}>
        <div className="company-art" aria-hidden="true">{party.map((m, i) =>
          <CompanyTable.Sitter key={m.id} member={m} place={i} count={party.length} />)}</div>
        <ul className="company-names">{party.map(m => <li key={m.id}>{m.name}
          <small>{trial?.fighters.find(f => f.id === m.id)?.role ?? m.line}</small></li>)}</ul>
      </div></div>
      {trial ? <CompanyTable.Bout trial={trial} /> : <p className="rehearsal-intro">{page.says[0]}</p>}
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
  private static Bout({ trial: t }: { trial: RehearsalView }) {
    const next = t.fighters.find(f => f.id === t.actor);
    return <section className="trial-field" aria-label="Rehearsal">
      <header><h2>{t.order === 'hold' ? 'Hold the line' : 'Strike together'}</h2>
        <p>{t.outcome ?? (next ? `${next.name} acts next` : '')}</p></header>
      <ol className="trial-exchanges" aria-label="Recent exchanges">{t.lines.map((line, i) => <li key={i}>{line}</li>)}</ol>
      {t.costs && <ul className="trial-costs" aria-label="Cost of the bout">{t.costs.map((s, i) => <li key={i}>{s}</li>)}</ul>}
      <div className="trial-sides">{[true, false].map(ours => <section key={String(ours)}>
        <h3>{ours ? 'Your company' : 'The doubles'}</h3><ul>{t.fighters.filter(f => f.ours === ours).map(f =>
          <li key={f.id} data-ready={t.actor === f.id || undefined}><span>{f.name}</span><small>{f.hp}/{f.maxHp} HP</small>
            <span className="trial-meter" role="meter" aria-valuemin={0} aria-valuemax={t.full}
              aria-valuenow={f.points} aria-label={`${f.name} readiness`}>
              <i style={{ width: `${100 * f.points / t.full}%` }} /></span></li>)}</ul>
      </section>)}</div></section>;
  }
}
