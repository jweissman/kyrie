import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Processes } from '../../src/process';

// Which acts end a situation is what its condition says and never how it is spelled (OR-11192; the owner's review of
// 24 December: `(A or C) and B` had no ends, and `(A and B) or (C and B)`, which says the same, had both). Four things
// may be done in a yard, each once, and a fifth undone; one may be so already. The acts the engine calls ends are held
// against the plain answer: the condition asked of the world with what the act brings about.
class Yard {
  static async acts(when: string, already: readonly string[] = [], more = '') {
    const act = (x: string) => `Action do_${x} "Do ${x}" at yard { Requires not ${x}(). On success { Assert ${x}(). }
    Result "Done.". }`;
    const t = await Tiny.start(`
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person keeper "Abel" at yard { Role "a fisher". Peaceable. }
  Relation a(). Relation b(). Relation c(). Relation d(). Relation shut().
  ${already.map(x => `Initially Assert ${x}().`).join(' ')}
  ${['a', 'b', 'c', 'd'].map(act).join('\n  ')}
  Action undo "Open it" at yard { Requires shut(). On success { Retract shut(). } Result "Done.". }
  ${more}
  Situation tale "A small matter" at yard {
    Core matter "what is to be done" of keeper resolved when ${when}.
    Done when ${when}.
  }
  Goal false.`, { horizon: ['belongings'], unread: true });
    await t.perform('wait');
    const core = t.campaign.module.semantic!.find(r => r.input.kind === 'situation')!.requires[0]!;
    const rows = PlayerFrame.of(t.campaign).rows.filter(r => /^(Do [abcd]|Open it)$/.test(r.choice.name));
    const named = (xs: typeof rows) => xs.map(r => r.choice.name.replace(/^Do /, '')).sort();
    return { ends: named(rows.filter(r => Processes.ending(t.campaign, r.action))),
      would: named(rows.filter(r => t.world.apply(r.action.success ?? []).test(core))) };
  }
}

describe('the ends of a situation, by what its condition says', () => {
  it.each([
    ['either', 'a() or c()', [], ['a', 'c']],
    ['a step of one way is no end, the other way is', '(a() and b()) or c()', [], ['c']],
    ['what both ways want, so already, asked of the two at once', '(a() or c()) and b()', ['b'], ['a', 'c']],
    ['the same, asked of each', '(a() and b()) or (c() and b())', ['b'], ['a', 'c']],
    ['neither, while what both want is not so', '(a() or c()) and b()', [], []],
    ['a way that needs more than another is none', 'a() or (a() and b()) or c()', ['b'], ['a', 'c']],
    ['a thing undone', 'not shut() or c()', ['shut'], ['Open it', 'c']],
    ['not both, said of the two together', 'not (shut() and a()) or c()', ['shut', 'a'], ['Open it', 'c']]
  ] as const)('%s: %s', async (_, when, already, ends) => {
    const read = await Yard.acts(when, already);
    expect(read.would).toEqual([...ends]);
    expect(read.ends).toEqual([...ends]);
  });
  it('a question the story names is read as what it says, alone and beside more', async () => {
    const query = 'Query settled() means a() or c().';
    expect((await Yard.acts('settled()', [], query)).ends).toEqual(['a', 'c']);
    expect(await Yard.acts('settled() and b()', ['b'], query)).toEqual({ ends: ['a', 'c'], would: ['a', 'c'] });
  });
});
