import { ModuleWriter, World, type Change } from 'kyr-lang';

// A band as it is heard: how it meets a company, its kind of thing (the catalog's types), and whether it is folk.
// moves: what is heard of it as it moves about (MovingSounds).
export interface Heard { group: string; temper: string; type?: string | undefined; folk?: boolean;
  moves?: string | undefined }
// What tells a band from the next place where whoever placed it gave it no sign (DR-707: no way leads to a fight that
// nothing tells of). Of the places beside which a fight beyond a lone first company stands, 208 of 360 in the four
// reference countries told nothing at their ways in, and all 68 of the adventures': their makers had each to remember
// it. So it is the creature's own, as its temper's words are (Tempers): it gives off the sound of its temper and kind,
// heard by every open way (data/rules/inhabitants.kyr's comesBeside), its tracks are seen where that does not carry
// (unheardBeside), and one that lies in wait is known by the quiet (quietBeside).
export class BandSounds {
  // By temper, and by temper and kind where its kind is heard otherwise.
  static readonly by: Record<string, string> = { savage: 'snd_breathing', 'savage:undead': 'snd_cold_breath',
    'savage:elemental': 'snd_weather', 'savage:aberration': 'snd_wet', 'savage:construct': 'snd_grinding',
    territorial: 'snd_moving', defensive: 'snd_moving', seizing: 'snd_moving', wary: 'snd_soft', proud: 'snd_large',
    obedient: 'snd_moving', 'obedient:undead': 'snd_cold_breath', 'obedient:construct': 'snd_grinding' };
  static readonly folk = 'snd_someone';
  // A sound, told closer where it is only that something moves, and what moves can be told by ear.
  static closer(sound: string | undefined, moves?: string): string | undefined {
    return sound === 'snd_moving' ? moves ?? sound : sound;
  }
  // One that stands beside another is told by the other: two bands of one room had been two sounds of it.
  // What a band gives off, or that it lies in wait wherever it is, where nothing says so of it; of a tame one, nothing,
  // nor of one that is peaceable. Folk are heard as folk are, whatever their temper.
  static told(world: World, { group, temper, type, folk, moves }: Heard): Change[] {
    const bare = temper.replace(/^temper_/, '');
    const sound = this.closer(this.by[`${bare}:${type ?? ''}`] ?? this.by[bare], moves);
    if (!world.relates('gives') || !world.relates('liesLow') || world.related('gives', group).length
      || world.related('lurks', group).length || world.related('beside', group).length
      || world.holds(World.key(ModuleWriter.call('peaceable', group)))) { return []; }
    return bare === 'ambush' ? [{ kind: 'assert', call: ModuleWriter.call('liesLow', group) }]
      : sound ? [{ kind: 'assert', call: ModuleWriter.call('gives', group, folk ? this.folk : sound) }] : [];
  }
}
