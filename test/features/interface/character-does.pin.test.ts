import { describe, expect, it } from 'bun:test';
import type { Amount } from 'kyr-lang';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../../support/tiny';
import { Battle } from '../../../src/arena';
import { Content } from '../../../src/content';
import { CombatProjection } from '../../../src/combat-projection';
import { Effects } from '../../../src/effects';
import { Amounts } from '../../../src/rules/amounts';
import { Fighting } from '../../../src/rules/fighting';
import { CharacterDoes } from '../../../web/reader/character-does';
import { SheetFacts } from '../../../src/frame/sheet-facts';
import type { MemberRow } from '../../../src/presentation/screen-types';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › What they do (the character page's
// section B, doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 2; OR-6304, OR-6300):
// every act a member can use in a fight
// is a `does` row with a kind, and no row is one the fight's hand would not offer (one that waits on something, a
// charge prepared, says what); a cantrip is `cantrip`, a
// first-level spell `spell` with level 1; a spell of a level the member has no slot for is in the not-yet group; the
// difficulty shown is the one a cast rolls against; the slots are circles in ink, and each skill says its check.
const yard = 'Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.';
const life = (classId: string, raceId: string, level = 1) => Tiny.start(yard, { horizon: [], party: [{ name: 'Averil',
  raceId, classId, level, backgroundId: 'sage' }] });
// The fight's hand for the member's first turn against one foe at the yard: every act it offers (Battle.usable).
const hand = (t: Awaited<ReturnType<typeof life>>) => {
  const m = t.screen.party[0]!, c = t.campaign.readout.creatures.find(x => x.id === m.id)!;
  const f = CombatProjection.fighter(t.campaign.catalog, c, 'fighters');
  const foe = { ...new Content('does').character('warrior', 'foe', 'goblins'), hp: 300, maxHp: 300 };
  const b = new Battle({ id: 'does', combatants: [f, foe], abilities: Content.abilities }, 'does', 20);
  return { f, usable: new Set(b.usable(f).map(a => a.id)) };
};

describe('Interface › What they do', () => {
  it('holds every act the fight\'s hand offers as a row with its kind, and none it would not offer', async () => {
    for (const [classId, raceId] of [['mage', 'elf'], ['warrior', 'human'], ['thief', 'human']] as const) {
      const t = await life(classId, raceId), sheet = t.screen.party[0]!.sheet!, { f, usable } = hand(t);
      const rows = sheet.does.filter(d => !d.yet);
      // An act that waits on something (a charge prepared, a spear in hand) says what, and the hand offers the rest.
      for (const d of rows) { expect([classId, d.id, usable.has(d.id)]).toEqual([classId, d.id, !d.needs]); }
      const offered = [...usable].filter(id => !['wait', 'flee', 'demand'].includes(id) && !f.stock?.[id]);
      expect(offered.filter(id => !rows.some(d => d.id === id))).toEqual([]);
      expect(rows.filter(d => d.kind === 'blow')).toHaveLength(1);
      for (const d of sheet.does) { expect(['blow', 'cantrip', 'spell', 'ability']).toContain(d.kind); }
    }
  });
  it('calls a cantrip a cantrip, a first-level spell a spell of level 1, and a third-level one not yet', async () => {
    const t = await life('mage', 'elf'), does = t.screen.party[0]!.sheet!.does;
    const at = Fighting.maxSpellLevel(1);
    for (const d of does.filter(x => x.kind === 'cantrip')) { expect(Content.abilities.find(a => a.id === d.id)!.spell!.level).toBe(0); }
    for (const d of does.filter(x => x.kind === 'spell')) {
      expect(d.level).toBe(Content.abilities.find(a => a.id === d.id)!.spell!.level);
      expect(!!d.yet).toBe(d.level! > at);
    }
    expect(does.some(d => d.kind === 'cantrip' && !d.yet)).toBe(true);
    expect(does.some(d => d.kind === 'spell' && d.level === 1 && !d.yet)).toBe(true);
    expect(does.filter(d => d.kind === 'spell' && d.level! >= 2).every(d => d.yet)).toBe(true);
    expect(does.some(d => d.yet && d.level === 3)).toBe(true);
  });
  it('shows the difficulty a cast rolls against, for the spells and each act that is resisted', async () => {
    const t = await life('mage', 'elf'), { sheet } = t.screen.party[0]!, { f } = hand(t);
    const values = Effects.context(f);
    const resisted = sheet!.does.filter(d => d.dc !== undefined);
    expect(resisted.length).toBeGreaterThan(0);
    for (const d of resisted) {
      const a = Content.abilities.find(x => x.id === d.id)!;
      const said = a.resist?.difficulty ?? (a.effects.find(e => 'save' in e && e.save) as unknown as
        { save: { difficulty: Amount } }).save.difficulty;
      expect([d.id, d.dc]).toEqual([d.id, Math.floor(Amounts.mean(said, values))]);
    }
    const castable = resisted.filter(d => (d.kind === 'spell' || d.kind === 'cantrip') && !d.yet).map(d => d.dc);
    expect(castable).toContain(sheet!.spellcasting!.dc!);
  });
  it('draws the slots as circles in ink, filled while ready, and says each skill with its check', async () => {
    const t = await life('mage', 'elf'), m = t.screen.party[0]! as MemberRow, sheet = m.sheet!;
    const levels = sheet.spellcasting!.levels;
    expect(levels[0]!.ready + levels[0]!.spent).toBe(m.maxSlots![0]!);
    const html = renderToStaticMarkup(createElement(CharacterDoes.View, { member: m }));
    expect(html.match(/class="circle"[^>]*>●</g)).toHaveLength(levels[0]!.ready);
    expect(html).not.toMatch(/<button[^>]*class="[^"]*\bprepare/);
    expect(html).toContain(`Resisted at <b>DC ${sheet.spellcasting!.dc}</b>`);
    expect(html).toMatch(/class="label">Not yet<\/span>/);
    for (const k of sheet.skills.filter(s => !s.means && s.check !== undefined)) {
      expect(html).toContain(`${k.name}<b class="check"> ${SheetFacts.signed(k.check!)}</b>`);
    }
    expect(html).not.toMatch(/style="[^"]*color/);
  });
  // Round 9 could not tell a prepared spell from one only known (OR-6194).
  it('names the spell prepared in each slot beside its circle', async () => {
    const t = await life('mage', 'elf'), m = t.screen.party[0]! as MemberRow;
    const slots = m.sheet!.spellcasting!.levels[0]!.slots;
    const html = renderToStaticMarkup(createElement(CharacterDoes.View, { member: m }));
    expect(slots.map(s => !!s.name)).toEqual(slots.map(() => true));
    expect(slots.length).toBeGreaterThan(0);
    const named = [...html.matchAll(/class="prepared-name">([^<]*)</g)].map(x => x[1]);
    expect(named.slice(0, slots.length)).toEqual(slots.map(s => `${s.name}${s.ready ? '' : ', spent'}`));
  });
});
