import { Pressable } from './pressable';
import { BackgroundCatalog } from '../../src/rules/background-catalog';
import type { ChangeEvent, MouseEvent } from 'react';
import type { CompanyView, Member } from '../../src/creation/protocol';
import type { ReaderApp } from './reader-app';
import { CompanionRows } from '../../src/creation/companion-rows';
import { ChoiceRow } from './stage/choice-row';

type Preview = CompanyView['members'][number];

// One companion, told in a sentence ("Elen, an elf ranger, once a hunter"), what their calling means in practice and
// what they bring; changed in place.
export class CompanionCard {
  static View({ app, index, member, preview }: { app: ReaderApp; index: number; member: Member; preview?: Preview }) {
    const catalog = app.state.catalog!, editing = app.state.editing === index;
    const ancestry = catalog.ancestries.find(a => a.id === member.raceId)?.name.toLowerCase() ?? member.raceId ?? '';
    const calling = catalog.callings.find(c => c.id === member.classId);
    const background = catalog.backgrounds.find(b => b.id === member.backgroundId);
    const brings = [preview?.skills.length ? `knows ${preview.skills.join(', ').toLowerCase()}` : '',
      preview?.gear.length ? `carries ${preview.gear.join(', ').toLowerCase()}` : ''].filter(Boolean).join('; ');
    return (
      <li className={`companion${editing ? ' editing' : ''}`} data-companion={index}>
        <p className="who">
          <b>{member.name || `Companion ${index + 1}`}</b>, {CompanionCard.a(ancestry)} {ancestry}{' '}
          {calling?.name.toLowerCase()}{member.level && member.level > 1 ? ` of level ${member.level}` : ''}
          {background ? `, once a ${BackgroundCatalog.called(background, member.pronouns).toLowerCase()}` : ''}.{' '}
          <Pressable.Own className="change" data-action="change-companion" data-index={index} aria-expanded={editing}
            onClick={CompanionCard.toggle.bind(null, app)}>{editing ? 'done' : 'change'}</Pressable.Own>
        </p>
        {preview && <p className="practice">{preview.practice}</p>}
        {brings && <p className="brings">{brings.charAt(0).toUpperCase() + brings.slice(1)}.</p>}
        {preview?.contact && <p className="brings">Has {preview.contact}.</p>}
        {preview?.requires && <p className="warn">{preview.requires}.</p>}
        {editing && CompanionCard.editor(app, index, member)}
      </li>
    );
  }
  private static a(word: string): string { return /^[aeiou]/i.test(word) ? 'an' : 'a'; }
  private static toggle(app: ReaderApp, e: MouseEvent<HTMLButtonElement>) {
    const index = Number(e.currentTarget.dataset.index);
    app.setState({ editing: app.state.editing === index ? -1 : index });
  }
  // The name written, and the rest changed by the engine's rows (CompanionRows, OR-5144), each a press to the next.
  private static editor(app: ReaderApp, index: number, member: Member) {
    const field = CompanionCard.change.bind(null, app, index);
    return (
      <div className="editor">
        <label>Name <input data-field="name" maxLength={40} value={member.name ?? ''} onChange={field} /></label>
        <ol className="rows companion-rows">{CompanionRows.of(app.state.catalog!, member).map(r => <li key={r.id}>
          <ChoiceRow.Button data={{ action: 'companion', field: r.field }} plain="neutral" label={r.label}
            {...r.aside ? { aside: r.aside } : {}} onClick={() => app.opening.edit(index, r.field, r.next)} /></li>)}</ol>
      </div>
    );
  }
  private static change(app: ReaderApp, index: number, e: ChangeEvent<HTMLInputElement>) {
    app.opening.edit(index, e.target.dataset.field!, e.target.value);
  }
}
