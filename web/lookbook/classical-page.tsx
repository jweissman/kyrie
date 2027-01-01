import { useLayoutEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Figures } from '../reader/creation/figures';
import { ZxSprite } from '../reader/spectrum/zx-sprite';
import { ClassicalTelling } from './classical-telling';
import { LookbookApp, type LookbookRowSet } from './lookbook-app';

export type ClassicalScene = keyof LookbookRowSet['classical'];
export type ClassicalChoices = 'marked' | 'bare';
// One page in the classical look (OR-14112, DR-682; the owner, 31 December: "world log as a thin horizontal layer along
// the bottom where choices live … and conversation as a vertical aside"): the game's own page, drawn from the engine's
// own rows, in a dress of the lookbook's sheet alone (classical-page.html#place/marked). Nothing is moved in the page:
// what a reader is told, and in what order, is as it is in play. The first line is lit as it opens, as the Spectrum's
// is, so that a choice with no mark is still seen to be one; the arrows, the hand and Tab move the light.
export class ClassicalPage {
  static readonly scenes = ['place', 'talk', 'hall'] as const;
  // The hard cases, in the marked look alone.
  static readonly hard: readonly ClassicalScene[] = ['long', 'lead', 'shut', 'answer'];
  static href(scene: ClassicalScene, choices: ClassicalChoices): string {
    return `lookbook/classical-page.html#${scene}/${choices}`;
  }
  static read(hash: string): { scene: ClassicalScene; choices: ClassicalChoices } {
    const [scene, choices] = hash.replace(/^#/, '').split('/');
    return { scene: [...ClassicalPage.scenes, ...ClassicalPage.hard].find(s => s === scene) ?? 'place',
      choices: choices === 'bare' ? 'bare' : 'marked' };
  }
  static start(rows: LookbookRowSet) {
    const el = document.getElementById('classical');
    if (!el) { return; }
    const { scene, choices } = ClassicalPage.read(location.hash);
    Object.assign(document.documentElement.dataset, { look: 'classical', choices, specimen: `classical-${scene}` });
    window.addEventListener('hashchange', () => location.reload());
    createRoot(el).render(<ClassicalPage.View><ClassicalPage.Drawn rows={rows} scene={scene} /></ClassicalPage.View>);
  }
  static Drawn({ rows, scene }: { rows: LookbookRowSet; scene: ClassicalScene }) {
    return <>{LookbookApp.of({ frame: rows.classical[scene] }, 'mono').render()}{scene === 'hall' && <ClassicalPage.Hall />}</>;
  }
  static View({ children }: { children: ReactNode }) {
    useLayoutEffect(() => {
      // With marks, nothing is lit until a key or the hand lights it, so that no light is taken for the page's lead.
      if (document.documentElement.dataset.choices === 'bare') { ClassicalPage.light(ClassicalPage.lines()[0]); }
      void document.fonts.ready.then(ClassicalPage.settled);
      // A line's width is its face's, which may come after the page does.
      document.fonts.addEventListener('loadingdone', ClassicalPage.settled);
      window.addEventListener('resize', ClassicalTelling.lay);
      document.addEventListener('keydown', ClassicalPage.key);
      document.addEventListener('focusin', ClassicalPage.over);
      document.addEventListener('pointerover', ClassicalPage.over);
      document.addEventListener('click', ClassicalPage.pressed);
      const drawn = window.setTimeout(() => { document.documentElement.dataset.drawn = 'true'; }, 600);
      return () => {
        window.clearTimeout(drawn);
        document.fonts.removeEventListener('loadingdone', ClassicalPage.settled);
        window.removeEventListener('resize', ClassicalTelling.lay);
        document.removeEventListener('keydown', ClassicalPage.key);
        document.removeEventListener('focusin', ClassicalPage.over);
        document.removeEventListener('pointerover', ClassicalPage.over);
        document.removeEventListener('click', ClassicalPage.pressed);
      };
    }, []);
    return children;
  }
  private static lines(): HTMLElement[] { return [...document.querySelectorAll<HTMLElement>('[data-menu] .choice-row')]; }
  // One line is lit at a time, whoever lit it.
  private static light(line: HTMLElement | undefined) {
    if (line) { for (const l of ClassicalPage.lines()) { l.classList.toggle('sel', l === line); } }
  }
  private static settled(this: void) { ClassicalTelling.lay(); ClassicalPage.answered(); }
  // An answer longer than the panel stands at its own first words, and what may be said back stays under it.
  private static answered() {
    const lines = document.querySelector<HTMLElement>('.talk .lines'), asked = [...lines?.querySelectorAll<HTMLElement>('.you') ?? []].at(-1);
    if (!lines || !asked) { return; }
    lines.style.maxHeight = '';
    lines.scrollTop += asked.getBoundingClientRect().top - lines.getBoundingClientRect().top;
    // Where that is past its end, its head is the first line of a speech and never half of one: it stands so much lower.
    const head = lines.getBoundingClientRect().top, tops = [...lines.children].map(l => l.getBoundingClientRect().top - head);
    const over = tops.find(t => t > -1) ?? 0;
    if (lines.scrollTop > 0 && over > 1) { lines.style.maxHeight = `${lines.clientHeight - over}px`; lines.scrollTop += over; }
    ClassicalPage.whole(lines);
  }
  // Its foot is the foot of a line, never the half of one.
  private static whole(lines: HTMLElement) {
    const words = document.createRange(), foot = lines.getBoundingClientRect().bottom, at = lines.scrollTop;
    words.selectNodeContents(lines);
    const last = [...words.getClientRects()].reduce((low, r) => (r.bottom < foot + 3 ? Math.max(low, r.bottom) : low), 0);
    if (foot - last < 1 || lines.scrollHeight - at - lines.clientHeight < 1) { return; }
    lines.style.maxHeight = `${Math.ceil(last - lines.getBoundingClientRect().top)}px`;
    lines.scrollTop = at;
  }
  private static pressed(this: void, e: Event) {
    if (ClassicalTelling.column()?.contains(e.target as Node)) { ClassicalTelling.press(); }
  }
  private static over(this: void, e: Event) {
    const line = ClassicalPage.lines().find(l => l.contains(e.target as Node));
    if (line) { ClassicalPage.light(line); ClassicalTelling.settle(); }
  }
  // The line so many on from this one, round from the last to the first.
  // From none, the first by the one arrow and the last by the other.
  static next(at: number, by: number, of: number): number { return at < 0 ? (by > 0 ? 0 : of - 1) : (at + by + of) % of; }
  private static key(this: void, e: KeyboardEvent) {
    const lines = ClassicalPage.lines(), at = lines.findIndex(l => l.classList.contains('sel'));
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (by) { e.preventDefault(); lines[ClassicalPage.next(at, by, lines.length)]?.focus(); }
    if (document.activeElement !== document.body) { return; }
    // Before anything has the focus, the lit line is the one that is taken, and Space goes on with the telling.
    if (e.key === 'Enter') { lines[at]?.click(); }
    if (e.key === ' ') { e.preventDefault(); ClassicalTelling.press(); }
  }
  // The hall's still picture: the wizard's figure on its floor, and foes as dark outlines, small (DR-631). The game
  // draws its own; this stands where it will, so that what the band leaves of a hall is seen.
  static readonly foes = [['bone_scuttler', 20, 95, 34], ['rat', 27, 82, 20], ['wolf', 50, 97, 46], ['spider', 49, 81, 28],
    ['bone_scuttler', 13, 84, 26], ['wolf', 38, 77, 26], ['rat', 31, 76, 15]] as const;
  static Hall() {
    return <div aria-hidden="true">
      <div className="lb-hall lb-foes">{ClassicalPage.foes.map(([foe, x, y, high]) => <span key={`${foe}-${x}`}
        style={{ left: `${x}%`, top: `${y}%` }}><ZxSprite.View src={`paintings/animals/${foe}.webp`} inverse={false}
          size={[Math.round(high * 1.6), high]} className="lb-foe" /></span>)}</div>
      <div className="lb-hall"><span className="lb-wizard" style={{ left: '35%', top: '92%' }}>
        <Figures.View figure={{ sheet: 'callings', at: 0, of: 7 }} size="whole" /></span></div>
    </div>;
  }
}
