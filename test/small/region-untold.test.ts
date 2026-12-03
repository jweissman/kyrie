import { describe, expect, it, spyOn } from 'bun:test';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter, type Region } from '../../src/world/region-writer';
import { RegionRumours } from '../../src/world/region-rumours';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// A country written again for what an inn's count says of the sites the kits made their own (region.told: FH-24),
// into the same files (as WorldAssembler.built writes it), writes only the count (RegionUntold, 3 December): its other
// lines, and the deep under its woods, are taken up as they were written, and its files are the files the country
// written whole with that count makes. Changed otherwise in between, it is written again whole.
describe('a country written again for its count', () => {
  const vocabulary = CanonVocabulary.context(), company = { size: 1, contacts: [] };
  // Into the files given (one world's assembling), as a copy.
  const write = (region: Region, files: Record<string, string> = {}) => {
    RegionWriter.write(files, 'w', region, { company, taken: {}, vocabulary });
    return { ...files };
  };
  const drawn = () => WorldAssembler.region('s0', [0, 0]);
  it('writes only the count, and the files the whole writing makes', () => {
    const region = drawn(), files = {}, first = write(region, files);
    const site = [...RegionRumours.counted(region)][0]!;
    region.told = { [site]: 'the hobs\' hold now' };
    const works = spyOn(RegionWriter as unknown as { after: () => string[] }, 'after');
    const again = write(region, files);
    expect(works).not.toHaveBeenCalled();
    works.mockRestore();
    const whole = drawn();
    whole.told = region.told;
    expect(again).toEqual(write(whole));
    expect(again).not.toEqual(first);
  });
  it('writes a country changed otherwise whole', () => {
    const region = drawn(), files = {};
    write(region, files);
    region.name = 'Elsewhere';
    const works = spyOn(RegionWriter as unknown as { after: () => string[] }, 'after');
    write(region, files);
    expect(works).toHaveBeenCalled();
    works.mockRestore();
  });
});
