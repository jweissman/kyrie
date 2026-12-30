import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { SpellModes } from '../../src/rules/spell-modes';
import { SpellForms } from '../../src/presentation/spell-forms';
import type { Choice } from '../../src/presentation/choice-list';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { FightHand } from '../../src/frame/fight-hand';

type Move = CombatScreen['abilities'][number];
// A spell and every way to cast it as a fight's page has them, each done at once or aimed at these.
const moves = (spell: string, ...at: string[]) => [spell, ...SpellModes.choices([spell])].map((id, i): Move => {
  const a = Content.ability(id)!;
  return { id, name: SpellModes.label(a), rank: i, targets: at.map(t => ({ id: t, name: t })) } as unknown as Move;
});
const drawn = (a: Move): Choice => ({ id: `ability:${a.id}`, label: a.name, tone: 'spell', note: '3 ready',
  rank: a.rank!, ...a.targets.length ? { children: a.targets.map((t): Choice => ({ id: `ability:${a.id}/${t.id}`,
    label: t.name, tone: 'spell', command: `${a.id}>${t.id}` })) } : { command: `${a.id}>mage` } });
describe('a spell with several ways to cast it', () => {
  it('is one row, which asks who answers a summons: every one that may, each cast by its own command', () => {
    const list = [...moves('summon_monster_v'), ...moves('sleep', 'wolf', 'rat')];
    const [row, sleep, ...others] = SpellForms.rows(list, drawn);
    expect([row!.id, row!.label, row!.note, others.length]).toEqual(['spell:summon_monster_v', 'Summon Monster V', '3 ready', 0]);
    expect(sleep!.id).toBe('ability:sleep');
    const ways = FightHand.whom(row!);
    expect(ways.length).toBeGreaterThan(20);
    expect(ways.map(w => w.command)).toEqual(list.slice(0, -1).map(a => `${a.id}>mage`));
    expect(ways.map(w => w.label)).toContain('Brown bear');
    expect(new Set(ways.map(w => w.label)).size).toBe(ways.length);
    expect(ways.every(w => !w.label.includes('Summon Monster') && w.alone!.startsWith('Summon Monster V'))).toBe(true);
    // As good as its best way; and the hand asks them four at a time.
    expect(row!.rank).toBe(ways.length - 1);
    expect(FightHand.aimed(row!).every(p => p.rows.length <= FightHand.room)).toBe(true);
  });
  it('asks the body and whom it is put on together', () => {
    const [row, ...others] = SpellForms.rows(moves('polymorph', 'Mira', 'Bram'), drawn), ways = FightHand.whom(row!);
    expect([row!.label, others.length]).toEqual(['Polymorph', 0]);
    expect(ways.slice(0, 3).map(w => w.label)).toEqual(['Bear: Mira', 'Bear: Bram', 'Spider: Mira']);
    expect(new Set(ways.map(w => w.command)).size).toBe(ways.length);
  });
});
