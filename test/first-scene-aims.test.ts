import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';
import { AimSaid } from '../src/presentation/aim-said';
import { HeldActs } from '../src/presentation/held-acts';
import type { Screen } from '../src/presentation/screen-types';
// A row of the four: the glance's (Promoted) or the offer the page draws (Offered).
type Row = { choice: string; label: string; command?: string; exit?: string; aim?: string };
// The first scene of every origin (OR-6900, OR-6901): its four (the glance's, and the offer the page draws) say
// acts, not how things stand, and no two of them go to one place. On the lost sister's first page in the reference
// country the four had read "Your sister went into the fallen stones" (the aim to take up, by its first clause)
// beside "To the fallen stones under the beeches"; the wanderer's, "Go to Finnan's house" beside "To Finnan's
// house". s0 is the reference country (the fallen stones by the town); a1 has the courier, which s0 does not place.
class FirstScene {
  static readonly lives: [string, string][] = [...['debt', 'kin', 'map', 'order', 'wanderer']
    .map(o => ['s0', o] as [string, string]), ['a1', 'courier'], ['a1', 'lost']];
  // What is wrong with the four: a row said as a sentence, an aim to take up said by its statement, two rows that do
  // one thing or go one place, the aim to take up beside a way it leads by.
  static wrong(acts: Row[], aims: { id: string; places?: string[] }[]): string[] {
    const out: string[] = [];
    for (const a of acts) {
      if (!a.label.trim() || /[.!?]$|\. /.test(a.label)) { out.push(`said as a sentence: "${a.label}"`); }
      if (a.command?.startsWith('follow:') && a.label !== HeldActs.taking
        && !(/^Resolve to /.test(a.label) && AimSaid.doing(a.label.slice('Resolve to '.length)))) {
        out.push(`an aim taken up by its statement: "${a.label}"`);
      }
    }
    const seen = new Map<string, string>();
    for (const a of acts) {
      for (const key of [a.command, HeldActs.to(a) && `to:${HeldActs.to(a)}`].filter(Boolean) as string[]) {
        if (seen.has(key)) { out.push(`"${seen.get(key)}" and "${a.label}" both ${key}`); }
        seen.set(key, a.label);
      }
    }
    const taking = HeldActs.taken(acts, { aims: aims as Screen['aims'] });
    for (const a of taking ? acts : []) {
      if (HeldActs.leadsBy(a, taking!.pull, taking!.places)) { out.push(`the aim to take up beside a way it leads by, "${a.label}"`); }
    }
    return out;
  }
}

describe('the first scene of every origin', () => {
  const read = async (world: string, origin: string) => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', world, '--origin', origin,
      '--as', 'human/fighter/Aud']));
    const s = journey.session, r = new Runner(s);
    r.said();
    const g = r.leaf?.glance, aims = ScreenModel.build(s.campaign).aims ?? [];
    expect(g?.acts.length).toBeGreaterThan(0);
    // The glance's four, and the offer's four that every client draws (Offers.scene fills it from the ways).
    return [...FirstScene.wrong(g?.acts ?? [], aims), ...FirstScene.wrong(g?.offer?.primary ?? [], aims).map(w => `offer: ${w}`)];
  };
  it('s0, lost: its four say acts, and no two go one way', async () => {
    expect(await read('s0', 'lost')).toEqual([]);
  }, 60000);
  it.each(FirstScene.lives)('%s, %s: its four say acts, and no two go one way', async (world, origin) => {
    expect([origin, await read(world, origin)]).toEqual([origin, []]);
  }, 60000);
});
