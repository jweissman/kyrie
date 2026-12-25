import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type Operator } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { OpeningPages } from '../../src/creation/opening-pages';
import { SerialPage } from '../../src/creation/serial-page';
import { SerialStage, type Cue } from '../../src/presentation/serial';
import { Serials } from '../../web/engine/serials';

// Westernesse, the serial, in the game's own player (DR-393; the owner, 28 December: "a little TV button on the title
// page that starts up the TV … 'watch TV' as an action in Tethys"): what stands on the stage at each moment is the
// engine's, the same for both clients; the title's mark puts it on; and an act in a world puts it on by the fact it
// writes.
describe('the serial on the set', () => {
  const line = (speaker: string, text: string, cut = `${speaker}.webp`): Cue => ({ kind: 'line', speaker, text, cut });
  it('stands whoever speaks in the place, the other across from them, a third in place of who spoke longer ago', () => {
    const { moments } = SerialStage.of({ id: 'x', title: 'The cart', cues: [{ kind: 'scene', painting: 'road' },
      { kind: 'card', text: 'the road' }, { kind: 'narration', text: 'A cart is in the ditch.' }, line('A', 'Help.'),
      line('B', 'No.'), { kind: 'aside', text: 'B turns away.' }, line('C', 'I will.'), { kind: 'narration', text: 'Rain.' },
      { kind: 'narration', text: 'Dark.' }] });
    const seen = moments.map(m => [m.card ?? m.words?.text, m.where, m.left && `${m.left.who}${m.left.silent ? ' silent' : ''}`,
      m.right && `${m.right.who}${m.right.silent ? ' silent' : ''}`]);
    expect(seen).toEqual([['The cart', undefined, undefined, undefined],
      ['A cart is in the ditch.', 'the road', undefined, undefined], ['Help.', 'the road', 'A', undefined],
      ['No.', 'the road', 'A silent', 'B'], ['B turns away.', 'the road', 'A silent', 'B silent'],
      ['I will.', 'the road', 'C', 'B silent'], ['Rain.', 'the road', 'C silent', 'B silent'],
      ['Dark.', 'the road', undefined, undefined], ['The end', undefined, undefined, undefined]]);
    expect(moments.every(m => m.painting === 'road')).toBe(true);
  });
  it('keeps where each one\'s face is, cut out or not, and an old master\'s sitter only while they speak', () => {
    const whole: Cue = { kind: 'line', speaker: 'B', text: 'No.', face: 'b.webp', at: [40, 20] };
    const { moments } = SerialStage.of({ id: 'x', title: 'The cart', cues: [{ ...line('A', 'Help.'), at: [55, 12] }, whole,
      { kind: 'narration', text: 'Rain.' }] });
    expect(moments.slice(1, -1).map(m => [m.left, m.right])).toEqual([
      [{ who: 'A', src: 'A.webp', at: [55, 12] }, undefined],
      [{ who: 'A', src: 'A.webp', at: [55, 12], silent: true }, { who: 'B', src: 'b.webp', at: [40, 20], whole: true }],
      [{ who: 'A', src: 'A.webp', at: [55, 12], silent: true }, undefined]]);
  });
  it('is heard two sentences at a time, whoever speaks standing for all of them, and no speech left open', () => {
    const { moments } = SerialStage.of({ id: 'x', title: 'The cart', cues: [{ kind: 'narration', text: 'One. Two. Three.' },
      line('A', 'Help. The horse is down. Quick.'), { kind: 'narration',
        text: 'She stops you. ‘Have you any herbs?’ she says. ‘My child is ill. It is the fever. Nobody has any.’' }] });
    expect(moments.slice(1, -1).map(m => [m.side, m.words?.text])).toEqual([[undefined, 'One. Two.'], [undefined, 'Three.'],
      ['left', 'Help. The horse is down.'], ['left', 'Quick.'], [undefined, 'She stops you. ‘Have you any herbs?’ she says.'],
      [undefined, '‘My child is ill. It is the fever.’'], [undefined, '‘Nobody has any.’']]);
  });
  it('is the title\'s own mark, and a page of marks while it plays and two rows at its end', () => {
    expect(OpeningPages.rail[0]).toBe(SerialPage.mark);
    const playing = SerialPage.of({ playing: true }), ended = SerialPage.of({ ended: true, from: 'play' });
    expect([playing.rows, playing.rail!.map(r => r.id)]).toEqual([[], ['hold', 'voice', 'off']]);
    expect([ended.rail, ended.rows.map(r => r.label)]).toEqual([undefined, ['Watch it again', 'Turn away from the set']]);
  });
  it('is put on by the act that watches it in Tethys, and by no other', () => {
    // Every module of the corpus that says something was viewed, read as it is written.
    const root = join(import.meta.dir, '../..');
    const said = [...new Glob('data/**/*.kyr').scanSync(root)].filter(f => !f.includes('/specs/'))
      .map(f => readFileSync(join(root, f), 'utf8')).filter(kyr => kyr.includes('viewed('));
    const all = said.flatMap(kyr => ModuleParser.parseWithin(CanonVocabulary.context(), kyr).actions as Operator[]);
    const shown = (action: string, result: 'success' | 'failure') =>
      Serials.shown({ operator: id => all.find(a => a.id === id) }, { action, result }).serial;
    expect(all.length).toBeGreaterThan(5);
    expect(all.flatMap(a => shown(a.id, 'success') ? [[a.id, shown(a.id, 'success')]] : []))
      .toEqual([['watch_westernesse', 'a_fever_on_the_green']]);
    expect([shown('watch_westernesse', 'failure'), Serials.of('a_fever_on_the_green')?.title])
      .toEqual([undefined, 'A fever on the green']);
  });
});
