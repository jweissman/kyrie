import { shapeNames, substanceNames } from '../../../src/looks/parts';
import type { Played } from '../../../src/canon/spell-book';
import { substanceLooks } from '../../effects/grammar/values';
import { SpellScene } from './spell-scene';
import { SpellStage } from './spell-stage';

declare const KYRIE_SPELLS: Played[];

// The book of spells (OR-14319): every spell there is, each played at a press, over and over until another is. They are
// narrowed by what they are of, by their shape, or by a word; and their names may be hid, to see whether a spell says
// what it is without one.
class SpellsMain {
  private readonly stage: SpellStage;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly by: { of?: string; shape?: string; school?: string; word: string } = { word: '' };
  private shown: readonly Played[] = [];
  private now = 0;
  private scene?: { of: Played; plays?: SpellScene; began: number };
  private hides = false;
  constructor() {
    this.stage = new SpellStage(SpellsMain.at('stage') as HTMLCanvasElement);
    this.narrows('of', substanceNames);
    this.narrows('shape', shapeNames);
    this.narrows('school', [...new Set(KYRIE_SPELLS.map(s => s.school))].filter(Boolean).sort());
    const word = SpellsMain.at('word') as HTMLInputElement;
    word.addEventListener('input', () => { this.by.word = word.value.toLowerCase(); this.list(); });
    SpellsMain.at('hide').addEventListener('click', () => { this.hides = !this.hides; this.list(this.now); });
    SpellsMain.at('last').addEventListener('click', () => { this.play(this.now - 1); });
    SpellsMain.at('next').addEventListener('click', () => { this.play(this.now + 1); });
    window.addEventListener('keydown', e => {
      if ((e.target as HTMLElement).tagName === 'INPUT') { return; }
      const on = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (on) { e.preventDefault(); this.play(this.now + on); }
    });
    const asked = new URLSearchParams(location.search).get('spell');
    this.list(Math.max(0, KYRIE_SPELLS.findIndex(s => s.key === (asked ?? 'fireball'))));
    requestAnimationFrame(this.frame.bind(this));
  }
  private static at(id: string): HTMLElement { return document.getElementById(id)!; }
  // A row of what there is to narrow them by: one at a time, and none again at a second press.
  private narrows(what: 'of' | 'shape' | 'school', names: readonly string[]): void {
    const row = SpellsMain.at(what);
    for (const name of names) {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
      if (what === 'of') {
        const { colours: [edge, , light] } = substanceLooks[name as typeof substanceNames[number]];
        button.style.setProperty('--own', `rgb(${(name === 'shadow' ? edge : light).join(' ')})`);
      }
      button.addEventListener('click', () => {
        if (this.by[what] === name) { delete this.by[what]; } else { this.by[what] = name; }
        for (const other of row.children) { other.setAttribute('aria-pressed', String(other.textContent === this.by[what])); }
        this.list();
      });
      row.append(button);
    }
  }
  private list(first = 0): void {
    const { of, shape, school, word } = this.by, list = SpellsMain.at('list');
    this.shown = KYRIE_SPELLS.filter(({ name, parts, school: its }) => (!of || parts?.of === of)
      && (!shape || parts?.shape === shape)
      && (!school || its === school) && name.toLowerCase().includes(word));
    list.replaceChildren(...this.shown.map((s, i) => {
      const row = Object.assign(document.createElement('button'), { type: 'button',
        textContent: this.hides ? `Spell ${i + 1}` : s.name });
      if (!s.parts) { row.className = 'none'; }
      row.addEventListener('click', () => { this.play(i); });
      return row;
    }));
    SpellsMain.at('count').textContent = `${this.shown.length} spells: the rule tells ${this.told('well')} well, `
      + `${this.told('passably')} passably and ${this.told('not')} not at all`;
    SpellsMain.at('hide').textContent = this.hides ? 'Show the names' : 'Hide the names';
    this.play(first);
  }
  private told(how: Played['how']): number { return this.shown.filter(s => s.how === how).length; }
  private play(to: number): void {
    const { shown } = this, of = shown[this.now = (to + shown.length) % (shown.length || 1)];
    if (!of) { delete this.scene; return; }
    this.scene = { of, began: performance.now(), ...of.parts && { plays: new SpellScene(of.key, of.parts) } };
    for (const row of document.querySelectorAll('#list [aria-current]')) { row.removeAttribute('aria-current'); }
    const list = SpellsMain.at('list'), row = list.children[this.now] as HTMLElement;
    row.setAttribute('aria-current', 'true');
    // The list alone goes to it: on a narrow page the stage stays where it is.
    const up = row.offsetTop - list.offsetTop, { scrollTop, clientHeight } = list;
    if (up < scrollTop || up + row.offsetHeight > scrollTop + clientHeight) { list.scrollTop = up - clientHeight / 2; }
    const { parts, name, level, school, how, why, hand } = of;
    SpellsMain.at('name').textContent = this.hides ? `Spell ${this.now + 1}` : name;
    SpellsMain.at('told').textContent = this.hides ? 'What does it do, and of what is it made?' : [
      parts ? `${parts.shape} · ${parts.of} · ${parts.means}` : 'Nothing is drawn', `level ${level}`, school,
      ...how === 'well' ? [] : [why], ...hand ? ['mended by hand'] : []].filter(Boolean).join(' · ');
  }
  private frame(ms: number): void {
    const { canvas } = this.stage, { clientWidth, clientHeight } = canvas, points = Math.min(2, devicePixelRatio);
    const [wide, tall] = [Math.round(clientWidth * points), Math.round(clientHeight * points)];
    if (canvas.width !== wide || canvas.height !== tall) { Object.assign(canvas, { width: wide, height: tall }); }
    const { scene, still } = this, { plays, began } = scene ?? { began: ms };
    const since = plays ? still ? 1.35 : ((ms - began) / 1000) % (plays.long + 0.5) : 0;
    this.stage.draw(plays?.at(since) ?? { drawn: [], lights: [] }, plays?.people ?? [], still ? 2 : ms / 1000 % 3600);
    requestAnimationFrame(this.frame.bind(this));
  }
}
Object.assign(window, { kyrieSpells: new SpellsMain() });
