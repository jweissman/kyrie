import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import type { ReaderApp } from '../../web/reader/reader-app';
import { WhereTold } from '../../src/frame/where-told';
import { Told } from '../../web/reader/stage/told';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// Where the company is, headed the same in both dresses (OR-11913): the Spectrum's head had named the room alone, and
// said nothing of the country or the chapter a place opens.
class Where {
  static frame(name: string, path: [string, string][], leaf: Partial<Frame['leaf']> = {}): Frame {
    return { title: 'the Reedlands', leaf, screen: { elapsed: 0, place: { id: 'p', name },
      path: path.map(([kind, n]) => ({ id: n, kind, name: n })), purse: { coin: 0, rations: 0 },
      aims: [] } } as unknown as Frame;
  }
  static head(frame: Frame): string[] | undefined {
    return ZxPlay.head({ state: { frame, options: {} } } as unknown as ReaderApp, frame).head;
  }
}

describe('where the company is, in both dresses', () => {
  it('names the town, the site or the level a room is in, and never what the name says already', () => {
    expect(Where.head(Where.frame('the guard room', [['settlement', 'Hythe'], ['room', 'the guard room']])))
      .toEqual(['The guard room', 'Hythe']);
    expect(Where.head(Where.frame('the market of Hythe', [['settlement', 'Hythe']])))
      .toEqual(['The market of Hythe', 'the Reedlands']);
    expect(WhereTold.nearest(Where.frame('the long stair', [['site', 'the old dead'], ['level', 'the long halls']])))
      .toEqual(['the long halls', 'the old dead']);
  });
  it('says the country and the chapter a place opens', () => {
    const into = Where.frame('the green', [], { heading: { kind: 'country', title: 'the Marches' } });
    expect(ZxPlay.told({ state: {} } as unknown as ReaderApp, into)[0]).toEqual({ text: 'Into the Marches', kind: 'heading' });
    expect(renderToStaticMarkup(createElement(Told.Heading, { frame: into }))).toContain('>Into the Marches</p>');
    expect(WhereTold.heading({ heading: { kind: 'chapter', title: 'the long night' } })).toBe('The long night');
  });
});
