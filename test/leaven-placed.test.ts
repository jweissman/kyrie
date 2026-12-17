import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { Countries } from '../src/world/countries';
import { Provinces } from '../src/world/provinces';
import { Terrain } from '../src/world/land/terrain';
import { RegionGeography } from '../src/world/region-geography';
import { MapPlay } from './support/map-play';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ScenePlay } from '../src/cli/scene-play';
import { LintSource } from '../src/cli/lint-source';
import { SpeechCorpus } from '../src/cli/speech-corpus';
import { Played } from './support/played';

// The Mild Intention in a world that goes on: a province of the first country, as every adventure is
// (test/small/every-adventure-placed), placed after the others so that no way in placed before moves. Its way in
// stands to the south, on heath and fell where the old lake was, clear of the others and never in the first town's
// neighbourhood (what is integrated is found by travel, not at the start); set out for on the map, its road comes
// down to Maing, where the baker waits on the quay.
describe('The Mild Intention, placed', () => {
  it('stands its way in to the south, clear of the others, and away from the first town', async () => {
    expect(Countries.provinces.map(c => c.id)).toContain('leaven');
    const w = await WorldAssembler.assemble('kite', NodeBundleSource.shared), all = w.report.region.provinces ?? [];
    const province = all.find(p => p.country === 'leaven');
    expect(province?.name).toBe('the Ullamar country');
    expect(all.filter(p => p.gate.cell === province!.gate.cell).map(p => p.country)).toEqual(['leaven']);
    for (const seed of ['kite', 'a1', 'b2', 'debt']) {
      const region = WorldAssembler.region(seed, [0, 0]), town = region.settlements[0]!;
      const gate = Provinces.situate(region).find(p => p.country === 'leaven')!.gate;
      expect(Terrain.distance(RegionGeography.atlas(region).land, town.cell!, gate.cell)).toBeGreaterThanOrEqual(4);
      expect(gate.road.cells[0]).not.toBe(town.cell);
    }
  }, 120000);
  it('is set out for on the map, and its road comes down to Maing', async () => {
    const j = await MapPlay.start('kite', 'debt');
    expect(await MapPlay.press(j, 'region__gate_leaven')).toEqual({ to: 'region__gate_leaven', arrived: true });
    expect(j.campaign.installed).toContain('pleaven');
    const road = PlayerView.choices(j.campaign).find(x => x.choice.id.endsWith(',pleaven__road)'));
    expect(road?.choice.id).toBeDefined();
    await Played.leg(j.session, road!.choice.id);
    expect(MapPlay.at(j)).toBe('pleaven__road');
    expect(j.campaign.module.entities.some(e => e.id === 'pleaven__avert')).toBe(true);
  }, 900000);
});

// Leaven's own scripts, as the scene tools read them (scene2-1201): played in the campaign that installs them, its
// speech read line by line, a declaration found at the script line that wrote it. Ysmay Dreel's are her own file's
// (ysmay.persona, OR-7445), read by every tool as the script it is. Leaven's, so here, with its other
// test the spec dialect cannot yet say (test/small/adventure-bound).
describe('the Mild Intention as scripts', () => {
  const root = join(import.meta.dir, '..');
  it('plays an adventure\'s script in the campaign that installs it, at the script\'s place', async () => {
    const lines: string[] = [];
    expect(await ScenePlay.main(['data/adventures/leaven/ysmay.persona'], l => lines.push(l))).toBe(0);
    expect(lines[0]).toStartWith('-- at leaven__deck: The Mild Intention lies at her quay');
    expect(lines).toContain('  Ysmay Dreel, who pilots the Mild Intention: Ask Ysmay for a berth');
  });
  it('is read by the speech ratchets line by line, at the script\'s own lines', () => {
    const lines = SpeechCorpus.read('data/adventures/leaven/ysmay.persona');
    const rows = readFileSync(join(root, 'data/adventures/leaven/ysmay.persona'), 'utf8').split('\n');
    const pan = lines.find(l => l.text.startsWith("'It rings. Where it rings high"))!;
    expect(rows[pan.line - 1]).toStartWith('YSMAY. It rings.');
    // A line with a beat is read as the two sayings it is told as.
    expect(lines.find(l => l.text.startsWith("'Passengers,'"))?.text).toBe("'Passengers,' says, 'pay.'");
  });
  it('names a lint finding\'s declaration at the script line that wrote it', () => {
    expect(LintSource.at('data/campaigns/leaven.campaign.json', 'leaven__ysmay_pan_1', 'Topic'))
      .toBe('data/adventures/leaven/ysmay.persona:23:1: ');
  });
});
