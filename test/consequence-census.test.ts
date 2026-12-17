import { describe, expect, it } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PlayTool } from '../src/cli/play-tool';
import { ConsequenceCensus, type Class, type Counted } from '../src/cli/consequence-census';
import { SpeechCensus } from '../src/cli/speech-census';

// The consequence census over the reference country (OR-2352; the critical path's fourth gate): every act of the
// player's in s0 whose words claim a change now, classed by what it writes (shared, local, private, opaque, absent:
// see ConsequenceCensus). Its counts are held to a baseline that may only improve: no class below shared grows, by
// kind or in all, and an act that claims a change and writes nothing fails at once, by its id, whatever the counts.
// The reference loop's acts (the first settlement's, the opening's) are listed first. Written again with
// KYRIE_CONSEQUENCES_WRITE=1 when a row is mended, and said so in the commit.
const path = join(import.meta.dir, 'consequence-census.baseline.json');
interface Kept { counts: Record<Class, number>; byKind: Record<string, number>; absent: string[] }
const worse: readonly Class[] = ['local', 'private', 'opaque', 'absent'];
const listed = (rows: readonly Counted[], c: Class) => rows.filter(r => r.class === c)
  .sort((a, b) => +b.loop - +a.loop || a.id.localeCompare(b.id))
  .map(r => `${r.loop ? 'loop ' : ''}${r.kinds.join(',')} ${r.id}`);
// The reference country, started once for both censuses.
const reference = PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna']));
// The speech census over it (OR-9500): acts that address a person outside their talk, a ratchet that only falls. It
// stood at 24 (28 addressed, 13 of them the rules') before the rules' words to a person were said in the talk of
// whoever they bind (speech-1223): their 9 left it, and the 4 kept outside each say why (SpeechCensus.kept). What is
// left is the authored acts', each to be made a topic or an act `with` its speaker.
const speechMost = 15;
describe('the consequence census over the reference country', () => {
  it('holds every class below shared where it was, and fails at once on a new act of words alone', async () => {
    const { journey } = await reference;
    const rows = ConsequenceCensus.census(journey.campaign.module);
    const { byKind, ...counts } = ConsequenceCensus.counts(rows);
    if (process.env.KYRIE_CONSEQUENCES_WRITE === '1') {
      writeFileSync(path, `${JSON.stringify({ about: 'The acts of the reference country (s0) whose words claim a change '
        + 'now, by what they write (OR-2352; test/consequence-census, src/cli/consequence-census.ts): a ratchet that may '
        + 'only improve', counts, byKind, absent: rows.filter(r => r.class === 'absent').map(r => r.id).sort(),
      rows: Object.fromEntries(ConsequenceCensus.classes.map(c => [c, listed(rows, c)])) }, null, 1)}\n`);
    }
    const kept = JSON.parse(readFileSync(path, 'utf8')) as Kept;
    expect(rows.filter(r => r.class === 'absent' && !kept.absent.includes(r.id)).map(r => r.id)).toEqual([]);
    expect(worse.filter(c => counts[c] > kept.counts[c]).map(c => `${c} ${counts[c]} > ${kept.counts[c]}`)).toEqual([]);
    expect(Object.entries(byKind).filter(([k, n]) => !k.endsWith(' shared') && n > (kept.byKind[k] ?? 0))
      .map(([k, n]) => `${k} ${n} > ${kept.byKind[k] ?? 0}`)).toEqual([]);
  }, 60000);
  it('counts no word of the rules said outside a talk without a reason, and no more said outside one than it did',
    async () => {
      const counted = SpeechCensus.counted((await reference).journey.campaign.module);
      expect(counted.filter(a => a.kernel)).toEqual([]);
      expect(counted.length).toBeLessThanOrEqual(speechMost);
    }, 60000);
});
