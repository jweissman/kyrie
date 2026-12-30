import { describe, expect, it } from 'bun:test';
import { CompanySitters } from '../../src/paintings/company-sitters';
import { Likeness } from '../../src/paintings/likeness';
import { Spread, type SpreadKind } from '../../src/paintings/spread';
import { Stances } from '../../src/paintings/stances';

// A company drawn by who looks where (DR-537, OR-13383), and within that by what they wear or what they are (DR-610;
// the owner, 29 December: "a color spread for the title as one of the random options (or a things to try to achieve
// _within_ the other constraints -- circular glances etc)").
describe('a spread of sitters', () => {
  const drawn = Array.from({ length: 300 }, (_, i) => Spread.drawn(`visit ${i}`)), lines = drawn.map(d => d.ids);
  const of = (kind: SpreadKind) => Array.from({ length: 40 }, (_, i) => Spread.drawn(`${kind} ${i}`, kind).ids);
  it('has one or two who look left, one or two who look at you, and one or two who look right, in turn', () => {
    const ways = lines.map(ids => ids.map(id => Spread.gaze(id)).join(' '));
    expect(ways.filter(w => !/^(left ?){1,2}(viewer ?){1,2}(right ?){1,2}$/.test(w))).toEqual([]);
    expect(new Set(ways).size).toBeGreaterThanOrEqual(7);
  });
  it('has nobody twice, and both men and women; four at the least', () => {
    expect(lines.filter(ids => new Set(ids).size < ids.length || ids.length < 4)).toEqual([]);
    expect(lines.filter(ids => new Set(ids.map(id => Likeness.sitter(id)!.sex)).size < 2)).toEqual([]);
  });
  it('is the same for the same key, of every kind it draws, and brings nearly everybody who may stand there in time', () => {
    expect(Spread.drawn('visit 7')).toEqual(drawn[7]!);
    expect(new Set(drawn.map(d => d.kind))).toEqual(new Set(Spread.kinds));
    const many = new Set(Array.from({ length: 900 }, (_, i) => Spread.drawn(`many ${i}`, 'glances').ids).flat());
    expect(many.size).toBeGreaterThan([...CompanySitters.heroes].filter(id => Spread.whole(id)).length * .9);
  });
  // Three could lead it at the least, or the same face would stand first every time.
  it('is drawn by no kind that only one or two could begin, and by hue', () => {
    expect(Spread.kinds.filter(kind => Spread.leads(kind) < 3)).toEqual([]);
    expect(Spread.kinds).toContain('hue');
  });
  it('goes round the wheel from red to violet where hue drew it, a colour to each', () => {
    for (const ids of of('hue')) {
      const worn = ids.map(id => Spread.hues.indexOf(Spread.worn(id)!));
      expect([ids, worn]).toEqual([ids, worn.toSorted((a, b) => a - b)]);
      expect([worn.length, new Set(worn).size, worn[0], worn.at(-1)]).toEqual([5, 5, 0, 5]);
    }
  });
  it('is of its theme alone where a theme drew it, and every sitting has one', () => {
    for (const theme of ['divinity', 'virtue', 'fiction', 'archetype'] as const) {
      expect(of(theme).flat().filter(id => !Spread.themes[theme].has(id))).toEqual([]);
    }
    const tagged = new Set(Object.values(Spread.themes).flatMap(ids => [...ids])), all = Object.keys(Likeness.sittings);
    expect(all.filter(id => id.startsWith(CompanySitters.prefix) && !tagged.has(id))).toEqual([]);
    expect([...tagged].filter(id => !Likeness.sittings[id])).toEqual([]);
  });
  // (The owner: "to deal with sharp edges ... we could exclude those from the lineup".)
  it('shows nobody\'s picture cut off: not at either end, nor two cut ones together, nor one cut on both sides', () => {
    const cut = (id: string) => Stances.of(id).cut;
    for (const ids of lines) {
      expect([ids, cut(ids[0]!)[0] <= Spread.cut, cut(ids.at(-1)!)[1] <= Spread.cut]).toEqual([ids, true, true]);
      const bare = ids.slice(1).filter((id, i) => Math.min(cut(ids[i]!)[1], cut(id)[0]) > .05);
      expect([ids, bare]).toEqual([ids, []]);
    }
    expect(lines.flat().filter(id => Stances.of(id).shaft)).toEqual([]);
  });
});

// How any company stands as one picture (DR-610, OR-13643).
describe('a company composed', () => {
  const ids = Object.keys(Stances.all), five = Array.from({ length: 200 }, (_, i) =>
    [0, 1, 2, 3, 4].map(n => ids[(i * 31 + n * 47) % ids.length]!));
  it('measures every sitter who may go with one', () => {
    expect(Object.keys(CompanySitters.stands).filter(id => !(id in Stances.all))).toEqual([]);
  });
  it('hides nobody\'s face, and leaves no two of them apart', () => {
    for (const line of five) {
      const stand = Stances.together(line), at: number[] = [];
      stand.reduce((x, s) => { at.push(x + s.wide / 2 + s.aside); return x + s.wide; }, 0);
      for (let i = 1; i < line.length; i++) {
        const apart = at[i]! - at[i - 1]!, left = stand[i - 1]!.depth > stand[i]!.depth;
        const [a, b] = [Stances.of(line[i - 1]), Stances.of(line[i])];
        // Whoever is behind has their face clear of the head before it; and the two overlap at the shoulder.
        const face = Math.min(Stances.near.most, left ? a.head[1] : b.head[0]);
        expect([line, i, apart >= face - .01]).toEqual([line, i, true]);
        expect([line, i, apart <= Stances.near.most + .01]).toEqual([line, i, true]);
      }
    }
  });
  it('stands whoever is whole before whoever the painting\'s edge cuts, and has somebody foremost', () => {
    for (const line of five) {
      const stand = Stances.together(line);
      expect(Math.max(...stand.map(s => s.depth))).toBe(0);
      const wrong = line.slice(1).filter((id, i) => {
        const mine = Stances.of(line[i]).cut[1], theirs = Stances.of(id).cut[0];
        return Math.abs(mine - theirs) >= .05 && (mine < theirs) !== (stand[i]!.depth > stand[i + 1]!.depth);
      });
      expect([line, wrong]).toEqual([line, []]);
    }
  });
});
