import { describe, expect, it } from 'bun:test';
import { SceneScript } from '../src/scene-script';
import { SceneSockets } from '../src/scene-sockets';

// A front matter's entry said over more than one line (OR-11118): what a brick needs and what can be known of it had
// been one line each, the false tokens' facts 286 characters of it.
class Front {
  static read(...lines: string[]): Record<string, string> {
    return SceneScript.read(['---', 'id: x', ...lines, '---', 'SCENE a at home', '*A.*', ''].join('\n'), 'x.scene').front;
  }
}
describe('a front matter\'s entry', () => {
  it('that says nothing on its own line is a list, a line to an item, read as the one line is', () => {
    const one = Front.read('bound: home (the house, a place), near (somebody in the town, or nobody)',
      'facts: dish told ({keeper} keeps one dish. It is too much.), the legend (He kills wolves; held by Bet)', 'flags: a, b');
    const set = Front.read('bound:', '  home: the house, a place', '  near: somebody in the town, or nobody', 'facts:',
      '  dish told: {keeper} keeps one dish. It is too much.', '  the legend (He kills wolves; held by Bet)',
      'flags:', '  a', '  b');
    expect(set).toEqual(one);
    expect(SceneSockets.of(set.bound).map(s => [s.id, s.type, !!s.optional]))
      .toEqual([['home', 'place', false], ['near', 'group', true]]);
  });
  it('that is begun on its own line goes on in the lines set in below it', () => {
    expect(Front.read('unclocked: the man may search no house,', '  and sits there', 'title: The tokens'))
      .toEqual({ id: 'x', unclocked: 'the man may search no house, and sits there', title: 'The tokens' });
  });
  it('is refused where a line set in has nothing to go on with', () => {
    expect(() => SceneScript.read('---\n  id: x\n---\nSCENE a at home\n*A.*\n', 'x.scene')).toThrow(/x\.scene: not a scene script: Line 2, /);
  });
});
