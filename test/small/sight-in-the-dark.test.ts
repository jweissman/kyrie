import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { ModuleWriter } from 'kyr-lang';

// Nothing seen is told where the company cannot see (the owner, 29 November: "disable [senses] that don't make sense
// (visual stimuli in darkness, magical silence)";
// doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28)). Today a line's sense is
// its aspect: `as sound` and `as felt` reach the company in the dark, every other aspect is seen. In a dark room the
// engine tells only what is heard or felt; with a light, what is seen, and not the words written for the dark. And over
// the corpus, a line written to be told only in the dark (its condition requires benighted) is heard or felt, never
// seen: the barrow's dark rooms, the ledge under the fallen stones, the undercroft's first frame.
const vault = `
  Place vault "the vault" is room at 0, 0 underground.
  Company party "You" of 1 at vault.
  Initially Assert unlit(vault).
  Observe vault_scene at vault when true "Painted kings walk the vault's walls.".
  Observe vault_felt at vault as felt when benighted(party) "The wall is cold and smooth under your hand.".
  Observe vault_drip at vault as sound when true "Water drips somewhere.".`;
const told = (t: Tiny) => ScreenModel.build(t.campaign).observed.map(o => o.text).join(' ');
describe('sight in the dark', () => {
  it('tells a dark room by touch and sound, and a lit one by sight, not by the words for the dark', async () => {
    const t = await Tiny.start(vault, { horizon: ['probing'] });
    expect(t.journey.holds('benighted', 'party')).toBe(true);
    expect(told(t)).toContain('cold and smooth');
    expect(told(t)).toContain('Water drips');
    expect(told(t)).not.toContain('Painted kings');
    const c = t.journey.campaign;
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('unlit', 't__vault') }]));
    expect(t.journey.holds('benighted', 'party')).toBe(false);
    expect(told(t)).toContain('Painted kings');
    expect(told(t)).not.toContain('cold and smooth');
  });
  it('writes every line told only in the dark as heard or felt, never seen', () => {
    const files = [...new Glob('data/**/*.{kyr,kyrt}').scanSync('.')].sort();
    const seen = files.flatMap(f => readFileSync(f, 'utf8').split('\n')
      .filter(l => /^\s*Observe /.test(l) && /\bwhen\b.*(?<!not )\bbenighted\(/.test(l.split('"')[0]!))
      .filter(l => !/ as (sound|felt) /.test(l)).map(l => `${f}: ${l.trim().slice(0, 100)}`));
    expect(seen).toEqual([]);
    // The barrow's dark rooms are among them (data/generation/deep/sites.kyrt's dark).
    expect(readFileSync('data/generation/deep/sites.kyrt', 'utf8')).toMatch(/as felt when benighted\(party\)/);
  });
});
