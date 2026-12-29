import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleSource } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { RegionBorders } from '../../src/world/region-borders';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import { SettlementWriter } from '../../src/world/settlement-writer';
import type { Region } from '../../src/world/region-writer';
import { WorldDrawings } from '../../src/world/world-drawings';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Countries } from '../../src/world/countries';
import { RegionIds } from '../../src/region-ids';
import { Pursuit } from '../../src/session/pursuit';
import { Undertakings } from '../../src/presentation/undertakings';

// A story seen through is told of in the town its company lives in, and is an aim there (DR-508, OR-13244). Every town
// of a country had its "Tell … you have been to …" but the one a life begins in, so that no life was led by the page
// to say at home where it had been.
const after = { talk: 'Quiet still.', told: "{keeper} leans on {bar}. 'And it was a bear,' {keeper} says.",
  by: { struck: { told: "'Seven years,' {keeper} says." } } };
const quarn = { name: 'the Quarn Edge', terrain: 'mountain', rumour: 'It is quiet.', heard: 'It is quiet.', after };
// What the folk of a country of two towns are written to say of it, the first of them home.
const said = (home: object) => {
  const settlements = [{ id: 'home', name: 'Thorn', ...home }, { id: 'far', name: 'Larch', innkeeper: 'Wat', merchant: 'Sib' }];
  const region = { name: 'Thorn', settlements } as unknown as Region;
  const spies = [spyOn(ReferenceSettlement, 'of').mockReturnValue(region.settlements[0]),
    spyOn(SettlementWriter, 'livesBy').mockImplementation((_, s, role) =>
      role === 'merchant' ? 'buys' : s.id === 'home' ? 'heals' : 'lodges'),
    spyOn(SettlementWriter, 'standing').mockImplementation((_, s, role) => `${s.id}_${role === 'merchant' ? 'gate' : 'taproom'}`)];
  const lines = ModuleSource.text(RegionBorders.rumour({ room: 'gate_quarn', way: 'the road to Quarn', seat: 1 }, quarn,
    region));
  spies.forEach(s => s.mockRestore());
  return lines.join('\n');
};
// Written as one module, the story's: a tiny world has no country drawn beside it, whose ids say whose telling an aim
// is (RegionIds.tellingOf, proved below).
const world = (lines: string) => `Module pquarn "The Quarn Edge" {
  Place green "the green" is room outdoors.
  Place gate_quarn "the road to Quarn" is room outdoors.
  Place home_gate "the town gate" is room outdoors.
  Place far_taproom "an inn a long way off" is room.
  Passage out "the way out" is path between green and gate_quarn.
  Passage up "the way up" is path between green and home_gate.
  Passage off "the long road" is road between green and far_taproom.
  Person home_merchant "Hild" at home_gate { Peaceable. }
  Person far_innkeeper "Wat" at far_taproom { Peaceable. }
  Relation dug(group). Relation fed(group). Relation paid(group).
  Objective errand when not dug(party) toward green "Dig the green.".
  Objective bear when not fed(party) toward gate_quarn "Feed the bear.".
  Objective wheel when fed(party) and not paid(party) toward gate_quarn "Take a wheel.".
  Action dig(actor: group, site: place) "Dig the green" {
    Requires able(actor) and at(actor, site) and at(actor, green) and not dug(actor). On success { Assert dug(actor). } }
  Action feed(actor: group, site: place) "Feed the bear" {
    Requires able(actor) and at(actor, site) and at(actor, gate_quarn) and not fed(actor).
    On success { Assert fed(actor). Assert stale(gate_quarn_beyond). } }
  Action wheel_got(actor: group, site: place) "Take a wheel" {
    Requires able(actor) and at(actor, site) and at(actor, gate_quarn) and fed(actor) and not paid(actor).
    On success { Assert paid(actor). } }
  ${lines}
  Company party "You" of 1 at home_gate.
  Goal false.
}`;
describe('a story told of at home', () => {
  it('is told to whoever lodges travellers there, or where nobody does, to who buys of them; and is an aim', () => {
    const inn = said({ innkeeper: 'Finnan', merchant: 'Levan' }), gate = said({ innkeeper: '', merchant: 'Hild' });
    expect(inn).toContain('Topic gate_quarn_beyond_back_home with home_innkeeper "Tell {home_innkeeper} you have been to the Quarn Edge"');
    expect(inn).toContain('Objective gate_quarn_beyond_back_home_aim when stale(gate_quarn_beyond) until '
      + 'done(gate_quarn_beyond_back_home) or done(gate_quarn_beyond_back_home_struck) toward home_innkeeper by home_taproom ');
    expect(gate).toContain('Topic gate_quarn_beyond_back_home with home_merchant "Tell {home_merchant} you have been to the Quarn Edge"');
    expect(gate).toMatch(/Objective gate_quarn_beyond_back_home_aim when .* toward home_merchant by home_gate /);
    // The home town is asked nothing of a country nobody has been to; any other town may be, and has no aim of it.
    expect(inn).not.toContain('Topic gate_quarn_beyond_told_home ');
    expect(inn).toContain('Topic gate_quarn_beyond_told_far with far_innkeeper ');
    expect(inn).toContain('Topic gate_quarn_beyond_back_far with far_innkeeper ');
    expect(inn).not.toContain('back_far_aim');
    // And one the player may choose of what was asked after (DR-541).
    expect(inn).toContain('Objective gate_quarn_beyond_go when seeks(party, gate_quarn_beyond) until ');
    expect(inn.match(/Objective /g)).toHaveLength(2);
    expect(['region__gate_quarn_beyond_back_home_aim', 'region__gate_quarn_lead_aim', 'pquarn__bear']
      .map(a => RegionIds.tellingOf(a))).toEqual(['pquarn', undefined, undefined]);
  });
  // Seventeen lines of what is told at home leaned on a bar, whoever heard them: a healer has none, nor a trader.
  it('is heard at a bar where there is an inn, and across whatever else stands there where there is none', async () => {
    const at = (lines: string, topic: string) => new RegExp(
      `Topic ${topic} [^\\n]*\\n\\s+Says "\\{\\w+\\} leans on ([^.]+)\\.`)
      .exec(lines)?.[1];
    const healer = said({ innkeeper: 'Finnan', merchant: 'Levan' }), trader = said({ innkeeper: '', merchant: 'Hild' });
    expect([at(healer, 'gate_quarn_beyond_back_home'), at(trader, 'gate_quarn_beyond_back_home'),
      at(healer, 'gate_quarn_beyond_back_far')]).toEqual(['the dresser', 'the counter', 'the bar']);
    const { region } = await WorldDrawings.of('s0', NodeBundleSource.shared), home = ReferenceSettlement.of(region)!;
    expect(SettlementWriter.livesBy(region, home, 'innkeeper')).toBe('heals');
    expect(SettlementWriter.livesBy(region, home, 'merchant')).toBe('buys');
    for (const s of ReferenceSettlement.others(region)) {
      const inn = SettlementWriter.rooms(region, s).taproom;
      expect(SettlementWriter.livesBy(region, s, 'innkeeper')).toBe(inn ? 'lodges' : 'hosts');
    }
    const told = Countries.list.flatMap(c => [c.rumour, c.after?.told,
      ...Object.values(c.after?.by ?? {}).map(b => b.told)]
      .filter(t => /\bthe (bar|taproom|counter)\b/.test(t ?? '')).map(() => c.id));
    expect(told).toEqual([]);
  }, 30000);
  it('is followed once the story has nothing more to do, and what was set aside for it after that', async () => {
    const t = await Tiny.start(world(said({ innkeeper: '', merchant: 'Hild' })), { horizon: ['services'] }), c = t.campaign;
    const followed = () => Undertakings.followed(c)?.id;
    const whose = spyOn(RegionIds, 'tellingOf').mockImplementation(a => a.includes('_beyond_back_') ? 'pquarn' : undefined);
    Pursuit.follow(c, 'pquarn__errand'); Pursuit.follow(c, 'pquarn__bear'); t.look();
    await t.play('To the green', 'To the road to Quarn');
    // The telling arises with the story's own next part, which is followed first.
    await t.play('Feed the bear');
    expect(followed()).toBe('pquarn__wheel');
    await t.play('Take a wheel');
    expect(followed()).toBe('pquarn__gate_quarn_beyond_back_home_aim');
    expect(t.gold.map(a => a.label)).toEqual(['To the green']);
    await t.play('To the green', 'To the town gate', 'Talk to Hild', 'Tell Hild you have been to the Quarn Edge');
    expect(c.history.at(-1)?.response).toContain("'And it was a bear,' Hild says.");
    // Told, it is worth a bed that night, of whoever hears it: the world has heard, and keeps something of it (OR-234).
    expect(c.history.at(-1)?.response).toContain("'There is a bed for you here tonight,' Hild says, 'and nothing to pay.'");
    expect(c.world.related('onTheHouse').map(f => f.args)).toEqual([['pquarn__home_merchant', 'party']]);
    expect(followed()).toBe('pquarn__errand');
    whose.mockRestore();
  }, 30000);
});
