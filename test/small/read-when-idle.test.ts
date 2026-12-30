import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { BattleRoll } from '../../src/battle-roll';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { FantasyVerbs } from '../../src/canon/fantasy-verbs';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';
import type { Fighter } from '../../src/model';
import { ModuleParser } from 'kyr-lang';
import { EngineLull } from '../../web/engine/engine-lull';
import { ParsePack } from '../../web/engine/parse-pack';

// What a new life's first press had waited behind and never read (OR-13225): the rules every world is drawn by, and the
// parses kept of them, while the engine is asked anything; and the catalog's abilities, each looked at again by the
// first fight a page reckons, though the build that made the engine had found them sound.
const { quiet } = EngineLull;
afterEach(() => { EngineLull.quiet = quiet; BattleRoll.built = false; });

describe('what waits until the engine is asked nothing', () => {
  // A lull whose waits are ended by hand, one at each call, and not by the clock: on a busy machine a wait of 12 ms had
  // outlasted a lull of 20 (OR-13306).
  const held = async (body: (lull: EngineLull, waited: () => Promise<boolean>) => Promise<void>) => {
    const waits: (() => void)[] = [], timer = spyOn(globalThis, 'setTimeout')
      .mockImplementation(((done: () => void) => { waits.push(done); return 0; }) as unknown as typeof setTimeout);
    try {
      const lull = new EngineLull();
      await body(lull, async () => {
        waits.shift()?.();
        for (let i = 0; i < 5; i++) { await Promise.resolve(); }
        return !waits.length;
      });
    } finally { timer.mockRestore(); }
  };
  it('comes once nothing has been asked for a while', async () => {
    await held(async (lull, waited) => {
      let come = false;
      const coming = lull.come().then(() => { come = true; });
      for (let i = 0; i < 3; i++) { lull.heard(); expect(await waited()).toBe(false); }
      expect(come).toBe(false);
      expect(await waited()).toBe(true);
      await coming;
    });
  });
  it('does not come while one thing asked is still being answered, but after it', async () => {
    await held(async (lull, waited) => {
      lull.under();
      const coming = lull.come();
      expect([await waited(), await waited()]).toEqual([false, false]);
      lull.answered();
      expect([await waited(), await waited()]).toEqual([false, true]);
      await coming;
    });
  });
  it('comes all the same where the engine is asked without a pause', async () => {
    EngineLull.quiet = 1;
    const lull = new EngineLull(), asking = setInterval(() => { lull.heard(); }, 0);
    try { await lull.come(); } finally { clearInterval(asking); }
  }, 2000);
  it('is not fetched until a world is to be drawn', async () => {
    const read: string[] = [], store = { content: 'c', read: (k: string) => { read.push(k); return Promise.resolve(undefined); } };
    // As in a page just opened: another spec of this process may have drawn a world, and the pack is fetched once.
    delete (ParsePack as unknown as { text?: unknown }).text;
    ParsePack.given(store, Promise.resolve('parses'));
    await Bun.sleep(0);
    expect(read).toEqual([]);
    await ParsePack.fetch(); await ParsePack.fetch();
    expect(read).toEqual(['parses']);
  });
});
describe('the catalog\'s abilities, found sound as the engine was built', () => {
  const { found } = BattleRoll as unknown as { found: WeakSet<object> };
  const fighter = { id: 'wenna', name: 'Wenna', team: 'fighters', hp: 8, maxHp: 8, speed: 3, strength: 3, mana: 0,
    maxMana: 0, abilities: [], statuses: [] } as unknown as Fighter;
  it('are those the build lowered, the same to the letter, and no rule is read for them or for a vocabulary', () => {
    const canon = CanonRuntime as unknown as { lowAbilities?: unknown }, lowered = CanonRuntime.arena();
    const verbs = FantasyVerbs as unknown as { bound?: unknown }, { bound } = verbs, was = canon.lowAbilities;
    const read = spyOn(ModuleParser, 'parse');
    try {
      delete canon.lowAbilities; delete verbs.bound;
      CanonRuntime.built = () => JSON.parse(JSON.stringify(lowered)) as typeof lowered;
      expect(CanonRuntime.arena()).toStrictEqual(lowered);
      const context = CanonVocabulary.context();
      expect(read).not.toHaveBeenCalled();
      // Read as the first verb is asked for, its edition's name the same.
      expect(context.verbKey).toBe(FantasyVerbs.key);
      expect(read).toHaveBeenCalled();
    } finally { read.mockRestore(); delete CanonRuntime.built; canon.lowAbilities = was; verbs.bound = bound; }
  });
  it('are every one sound', () => { expect(() => { BattleRoll.whole(); }).not.toThrow(); });
  it('are not looked at by a fight, and what a fight brings of its own is', () => {
    const [first] = Content.abilities, looked = spyOn(Effects, 'validate');
    try {
      // As in a process that has fought nothing yet, and a list of the fight's own, so that nothing kept of the
      // catalog's stands for it.
      const fresh = (built: boolean) => {
        for (const a of Content.abilities) { found.delete(a); }
        looked.mockClear(); BattleRoll.built = built;
        BattleRoll.validate([fighter], [...Content.abilities]);
        return looked.mock.calls.length;
      };
      expect(fresh(false)).toBeGreaterThan(300);
      expect(fresh(true)).toBe(0);
      const own = { ...first!, id: 'of_its_own', effects: [{ kind: 'nothing known' }] } as unknown as typeof first;
      expect(() => { BattleRoll.validate([fighter], [...Content.abilities, own!]); }).toThrow();
      expect(looked).toHaveBeenCalledTimes(1);
    } finally { looked.mockRestore(); }
  });
});
