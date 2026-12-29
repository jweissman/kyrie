import { describe, expect, it } from 'bun:test';
import { GearAudit } from '../../scripts/census/gear-audit';
import { Canon } from '../../src/canon/canon';

// Every piece of gear says in the encyclopedia what it is for, and what limits it (the owner, 29 December: "they should
// each have some use in the game, and some rules or limitations that govern them (which should be spelled out and
// readable in the encyclopedia)"; OR-13536). The words are read from the catalog and the rules (GearUses), so that an
// entry says no more than the game does; a kind kept for no use says why (the catalog's `idle`).
const readings = GearAudit.read(false).filter(r => GearAudit.whole.has(r.file));
const of = (id: string) => readings.find(r => r.id === id)!.entry;
// The kinds with neither: this list only gets shorter (OR-9862).
const mute = ['alms_bowl', 'barrel', 'bedroll', 'blanket', 'boots', 'box', 'bracers', 'canvas', 'chain', 'cloak_pin',
  'dead_mans_map', 'dice', 'doublet', 'firewood', 'fish_hook', 'flask', 'gloves', 'gown', 'hammer', 'hose', 'lock',
  'manacles', 'mirror', 'needle_and_thread', 'quill', 'quiver', 'robe', 'sandbag', 'shoes', 'signal_whistle', 'skillet',
  'soap', 'tent', 'tunic', 'twine', 'vellum', 'whetstone', 'wind_chime', 'yoke'];

describe('what the encyclopedia says a piece of gear is for', () => {
  it('names a use and its limits for every kind, but those on a list that only gets shorter', () => {
    expect(readings.length).toBeGreaterThanOrEqual(118);
    expect(readings.filter(r => !r.uses.length && !r.idle).map(r => r.id).sort()).toEqual(mute);
    expect(readings.filter(r => !mute.includes(r.id) && !(r.says && r.bounds)).map(r => r.id)).toEqual([]);
    expect(readings.filter(r => r.uses.some(u => !u.limits.length)).map(r => r.id)).toEqual([]);
  });
  it('keeps no reason for having no use beside a use', () => {
    expect(readings.filter(r => r.uses.length && r.idle).map(r => r.id)).toEqual([]);
  });
  it('reads the numbers from the record and the rules that do it', () => {
    expect(of('torch')[0]).toBe('Lit, it gives light and a flame for 1 hour. Then it is spent. Put out early, what is '
      + 'left is lost.');
    expect(of('lantern')[0]).toBe('Filled and lit, it gives light and a flame for 6 hours. Each filling spends a flask '
      + 'of lamp oil, and without one it is dark.');
    expect(of('backpack')[0]).toStartWith(`Its bearer carries ${Canon.items.backpack!.carries} more`);
    expect(of('pot')[0]).toStartWith('A ration cooked in it lasts the company 4 hours longer.');
    expect(of('caltrops')[0]).toEndWith('Only in a fight. Spent in one use.');
  });
  it('tells the tries a thing is wanted for by their own acts, and the ways and the things that ask for it by name', () => {
    expect(of('crowbar')[0]).toBe('With it you can pry at a thing. Once to each, never in the dark.');
    expect(of('rope')[0]).toBe('Some climbs and shafts ask for one. It is kept.');
    expect(of('ladder').join(' ')).toContain('It is no rope.');
    expect(of('climbing_harness').join(' ')).toContain('It helps only while worn.');
  });
});
