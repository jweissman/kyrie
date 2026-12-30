import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { InspectTool } from '../src/cli/inspect-tool';
import { PlayTool } from '../src/cli/play-tool';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';

// The studio's `kyrie inspect` (brief X): why a choice is or is not on offer where a game stands. Offered, and how the
// page shows it; or, for the bindings nearest to being offered, which of its conditions fail, with what holds instead,
// and what a query that fails means there. And `kyrie play --world`: a generated world played from the terminal, by
// the labels a player sees and by where to go (>z3_deep).
class Tool {
  static async run(tool: typeof InspectTool | typeof PlayTool, ...args: string[]): Promise<string[]> {
    const out: string[] = [];
    await tool.main(args, line => out.push(line));
    return out;
  }
}

describe('kyrie inspect', () => {
  const probe = 'test/fixtures/probes/state-note/probe.campaign.json';
  it('says a choice on offer is, and how the page shows it', async () => {
    expect((await Tool.run(InspectTool, probe, 'Wind the sluice up')).slice(1)).toEqual(['offered: Wind the sluice up'
      + ' (change_thing(party,p__sluice_up,p__sluice,p__wound_down,p__wound_up)), on the page as "Wind the sluice up"']);
  }, 60000);
  it('says which condition fails of a choice not on offer, and what holds instead', async () => {
    expect((await Tool.run(InspectTool, probe, 'Wind the sluice up', 'Wind the sluice up')).slice(1)).toEqual([
      'change_thing "{how}": not offered',
      '  nearest: "Wind the sluice up" (actor=party, how=p__sluice_up, thing=p__sluice, origin=p__wound_down,'
        + ' result=p__wound_up)',
      '    fails: state(p__sluice, p__wound_down); instead state(p__sluice, p__wound_up)']);
    expect((await Tool.run(InspectTool, probe, 'Dance a jig')).slice(1)).toEqual(['Nothing in the rules is called /Dance a jig/.']);
  }, 60000);
  // The line its author edits, of an act a scene declares (OR-12942): test/installed-places holds which module's.
  it('says where an act of a scene is written', async () => {
    const at = 'test/fixtures/probes/asked-in-a-scene', file = `${at}/talk.scene`;
    const out = await Tool.run(InspectTool, `${at}/probe.campaign.json`, 'Ask how the water stands');
    const lines = readFileSync(file, 'utf8').split('\n');
    const line = lines.findIndex(l => l.includes('[id ask_water]'));
    expect(out.at(-1)).toBe(`written: ${file}:${line + 1}: ${lines[line]!}`);
  }, 60000);
  // In a generated world, what is left in the turf hut is not to be taken until it has been seen there.
  it('says what part of a query fails, in a generated world', async () => {
    const out = await Tool.run(InspectTool, '--world', 'wren', '--as', 'elf/mage', 'Collect a pine-knot torch', '>z3_deep');
    expect(out[1]).toBe('take_item "Collect {find} for {recipient}": not offered');
    expect(out.at(-1)).toStartWith('    fails: noticed(region__z3_deep_hut_find, party): noticed means');
    expect(out.at(-1)).toEndWith('does not hold, though revealedBy(region__z3_deep_hut_find, region__z3_deep_hut_looked)');
  }, 120000);
  // One whose every condition holds, but which would take a count below nothing, is not offered, and says why
  // (thirty coin paid by one who had none: Liberty of the Ice's friction 3; A Winter in Carth's friction 2).
  it('says when what a choice does cannot be done: a count taken below nothing', async () => {
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      'pay/site.kyr': `Module pay "Pay" { Place field "Field" is wilderness.
        Place yard "the yard" is room within field. Company party "You" of 1 at yard.
        Action pay(actor: group, site: place) "Pay thirty coin for the horse" { Requires at(actor, site).
          On success { Decrease quantity(actor, gold) by 30. } Result "Paid.". } }`,
      'pay/module.json': JSON.stringify({ version: 1, source: 'site.kyr', rules: ['world'], globals: ['party'],
        exports: { party: 'party' } }),
      'pay.campaign.json': JSON.stringify({ version: 1, name: 'pay', modules: [{ id: 'p', bundle: 'pay/module.json' }],
        party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] }) });
    const s = await PlaySession.start(source.resolve('pay.campaign.json'), 'pay', source);
    const lines = InspectTool.report(s.campaign, 'Pay thirty');
    expect(lines[0]).toBe('p__pay "Pay thirty coin for the horse": not offered');
    expect(lines.at(-1)).toMatch(new RegExp('^ {4}cannot be done: it takes 30 from quantity\\(party, gold\\), which stands at \\d+,'
      + ' and a count is never taken below nothing$'));
  }, 60000);
});

describe('kyrie play --world', () => {
  it('plays a generated world by where to go and the labels a player sees', async () => {
    const out = await Tool.run(PlayTool, '--world', 'wren', '--as', 'elf/ranger/Aud', '>z3_deep', 'the turf hut: Examine');
    expect(out.at(-2)).toContain('Stuck in the turf over the doorway is a pine-knot torch');
    expect(out.at(-1)).toBe('-- watch 67, at region__z3_deep, 7:10 p.m.');
  }, 120000);
});
