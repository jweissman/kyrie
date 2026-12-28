import { describe, expect, it } from 'bun:test';
import '../../src/campaign/node-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter } from '../../src/world/region-writer';
import { Content } from '../../src/content';
import { ObservationText } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A place found is said by the name the company knows it by. "You gain 11 experience: found Marsh Hold." had named a
// walled keep on its rise to a company that had only walked up to it (the narration audit's walk in the fen, 28
// December): a country's sites had their names written into the title of the milestone for reaching them
// (CountryLines.after). The title refers to the site, and is said as the company would say it when it is reached.
// The audit's walk is the higher rung (test/narration-audit); this is its cheap one.
const fen = `
  Place fen "the fen" is settlement.
  Place road "the road" is room within fen outdoors.
  Place keep "Marsh Hold" is room within fen outdoors seen as "a walled keep on its rise" until keep_named.
  Entity keep_named: fact "The keep on the rise is Marsh Hold.".
  Passage track "the track" between road and keep.
  Company party "You" of 1 at road.
  Milestone keep_reached "found {keep}" worth 10 when been(party, keep).
  Goal false.`;
describe('a place found', () => {
  it('is said by the name the company knows it by, as its milestone\'s title is read when it is reached', async () => {
    const t = await Tiny.start(fen, { horizon: [] });
    await t.play('To a walled keep on its rise');
    expect(t.world.related('achieved').map(r => r.args[0])).toEqual(['t__keep_reached']);
    // As Progression says its title (ObservationText.render): unlearned, by how it looks; learned, by its name.
    expect(ObservationText.render('found {t__keep}', t.world, false)).toBe('found a walled keep on its rise');
    const told = await Tiny.start(`${fen} Initially Assert established(keep_named). Initially Assert knows(party, keep_named).`, { horizon: [] });
    expect(ObservationText.render('found {t__keep}', told.world, false)).toBe('found Marsh Hold');
  });
  it('is written into a drawn country by reference, never by its name', () => {
    const files = RegionWriter.files(WorldAssembler.region('shapes-a', [0, 0]), null, {}, Content.vocabulary());
    const titles = Object.values(files).flatMap(text => [...text.matchAll(/Milestone (\S+)_reached "([^"]*)"/g)]);
    expect(titles.length).toBeGreaterThan(3);
    expect(titles.filter(m => m[2] !== `found {${m[1]}}`).map(m => m[0])).toEqual([]);
  }, 60000);
});
