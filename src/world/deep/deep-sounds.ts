import text from '../../../data/generation/deep/sounds.kyrt' with { type: 'text' };
import { BandSounds } from '../../campaign/band-sounds';
import { MovingSounds } from '../../campaign/moving-sounds';
import { Canon } from '../../canon/canon';
import { KyrTemplates } from '../kyr-template';
import type { DeepLayout } from './deep-layout';
import { DeepMechanisms } from './deep-mechanisms';

// Who can be heard from the next room before they are met, while they are there and able: a band that falls on
// whoever comes in, or keeps its ground, or one of the deep's worst. Each gives off the sound of its temperament and
// kind (gives), and the rules tell it in every next room it reaches (data/rules/inhabitants.kyr's comesBeside;
// OR-13580). What lies in wait makes no sound, and only someone who reads sign sees that it is there.
export class DeepSounds {
  static readonly q = JSON.stringify;
  // Of what falls on whoever comes in, what kind of thing it is can be told from the sound of it (the follow-up review
  // met a banshee as a fight the moment its room was entered, with breathing for its warning); and one of the worst who
  // is someone, not something (a robbers' captain), is heard as a man or a woman is.
  static readonly sounds: Record<string, string> = { ...BandSounds.by, elite: 'snd_large',
    leader: 'snd_whetstone' };
  // What lies in wait, as whoever reads sign knows it for a lair; and what anyone sees at the mouth of a way to it,
  // read for what it is or not: a lone first-level thief had walked into the barrow's ossuary spiders unwarned (PL-07,
  // decision 4: every lethal band is told before it is engaged; placements.md). The surprise is kept: it still springs.
  static readonly ambush = {
    sign: 'The stone at the way to {room} is slick and smells of sweet rot: a lair, its keeper waiting in there.',
    seen: 'The way to {room} is too quiet. The dust at its mouth is swept flat.' };
  // What a band that falls on whoever comes in, or one of the deep's worst, leaves on the ways to it, by what it is: a
  // second sign of its own kind beside its sound, seen by a light (OR-1854: the owner's ruling of 27 November, that an
  // unwarned fight is only very occasionally lethal and the place forebodes it; the barrow's forecourt dead had come
  // at a company whose way in had said only that it heard a sound).
  static readonly spoor: Record<string, string> = {
    undead: 'The dust on the way to {room} is marked by feet that drag, and none of the marks come back.',
    beast: 'Gnawed bones lie on the way to {room}.',
    person: 'Fresh boot-marks go in and out of {room}, many of them.',
    aberration: 'A trail of slime, dried to a shine, goes in at the way to {room}.',
    construct: 'The floor at the way to {room} is scored with long, fresh scrapes.',
    elemental: 'The stone at the way to {room} is cracked and stained by heat or frost.',
    any: 'Bones lie scattered at the way to {room}, picked clean.' };
  // And what it smells of there, light or no light, where its kind smells of anything (OR-11702).
  static readonly rank: Record<string, string> = { beast: 'rank_smell' };
  // What a band sounds like from far off, carried through the stone to a listening-room: anything that is about its
  // business there is heard, the wary too; what lies in wait is not.
  static readonly far: Record<string, string> = { savage: 'breathing',
    'savage:undead': 'a breath let out, and out, and never drawn in', 'savage:elemental': 'wind where no '
      + 'wind could be', 'savage:aberration': 'a wet sound, slow and patient', 'savage:construct': 'stone grinding on '
      + 'stone', territorial: 'movement', wary: 'soft steps that stop to listen',
    person: 'voices, too low to make out', elite: 'a large body, in no hurry',
    leader: 'a whetstone going on steel, slow and even' };
  static readonly template = KyrTemplates.parse(text);
  // What a band's species says of how it is told of: its kind of thing, whether it lives in the water,
  // and what is heard of it as it moves about.
  static of(species: string): Pick<Band, 'kind' | 'water' | 'moves'> {
    const made = Canon.creature(species), { type, water } = made, moves = MovingSounds.of(made);
    return { ...type ? { kind: type } : {}, ...water ? { water } : {}, ...moves ? { moves } : {} };
  }
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep sounds');
  }
  // What is told, quoted, its room named as Kyr names it.
  private static told(text: string, room: string): string { return this.q(text.replace('{room}', `{${room}}`)); }
  // The band heard in a room, from each room a way leads from it, and from wherever its level's sounds are carried.
  static lines(layout: DeepLayout, band: Band): string[] {
    const { room, temperament, person } = band, kindly = `${temperament}:${band.kind ?? ''}`, worst = this.worst(band);
    // Never up a drop within its level, which nobody goes by to it.
    const ways = layout.links.filter(l => l.b === room || (l.a === room && (l.between || !l.oneWay)));
    const next = [...new Set([...ways.map(l => l.a === room ? l.b : l.a), ...this.outside(layout, room)])];
    return [...this.beside(band, next),
      ...this.carried(layout, band, this.far[worst ?? (person ? 'person' : this.far[kindly] ? kindly : temperament)])];
  }
  private static worst(band: Band): 'leader' | 'elite' | undefined {
    return band.elite ? band.person ? 'leader' : 'elite' : undefined;
  }
  // People who keep their ground go on feet: robbers in their camp had been something moving.
  private static moves({ moves, person }: Band): string | undefined {
    return moves ?? (person ? 'snd_feet' : undefined);
  }
  // The band heard, or its sign seen, from each of the places beside its room; drawn: it can be drawn out though it
  // only keeps its ground (a work's dwellers: RegionDwellers).
  // One with a sound of its own (`heard`) is known by that.
  static beside(band: Band, next: string[], drawn = false): string[] {
    const { id, room, temperament, elite } = band, kindly = `${temperament}:${band.kind ?? ''}`;
    const waits = !elite && temperament === 'ambush', falls = !!elite || temperament === 'savage';
    const sound = waits ? undefined : BandSounds.closer(
      this.sounds[this.worst(band) ?? (this.sounds[kindly] ? kindly : temperament)], this.moves(band));
    const told = !waits && !!(band.heard ?? sound), { sign, seen } = this.ambush;
    return [...band.water ? this.kyr('water', { id }) : [],
      ...told && !band.water && (falls || drawn) ? this.kyr('drawn', { id }) : [],
      ...waits ? this.kyr('lurks', { id, room }) : [],
      ...band.heard && told ? this.kyr('own', { id, said: this.q(band.heard.replace('{room}', '{?q}')) })
        : sound ? this.kyr('sound', { id, sound }) : [],
      ...waits ? [...next.flatMap(at => this.kyr('scent', { id, room, at, said: this.told(band.heard ?? sign, room) })),
        ...next.flatMap(at => this.kyr('seen', { id, room, at, said: this.told(seen, room) }))] : [],
      ...told && falls ? this.tracks(band, next) : []];
  }
  // The way in outside a room, where it has one: the first room's (the stair down to the forecourt), and the vent's,
  // whose rungs climb to it (DeepMechanisms): it is heard from there, as from any next room.
  private static outside(layout: DeepLayout, room: string): string[] {
    const mouth = layout.levels[0]?.rooms[0]?.id === room, vent = DeepMechanisms.room(layout, 'vent')?.id === room;
    return mouth || vent ? [layout.site] : [];
  }
  // The spoor of a band that falls on whoever comes in, or of one of the worst, at each way to it, and what it smells
  // of, by its kind.
  private static tracks(band: Band, next: string[]): string[] {
    const { id, room } = band, kind = band.person ? 'person' : this.spoor[band.kind ?? ''] ? band.kind! : 'any';
    return [...this.kyr('spoored', { id }),
      ...next.flatMap(at => this.kyr('spoor', { id, room, at, said: this.told(this.spoor[kind]!, room) })),
      ...this.rank[kind] ? this.kyr('sound', { id, sound: this.rank[kind] }) : []];
  }
  // A thing that carries the sound of its level (a listening-room's bowl) can be listened at; once it has been, what
  // is about its business on that level is heard in it, small and near, while it is there.
  static listening(layout: DeepLayout): string[] {
    return layout.levels.flatMap(l => l.rooms).flatMap(r => r.hears
      ? this.kyr('listening', { room: r.id, thing: r.hears.thing, heard: r.hears.heard }) : []);
  }
  private static carried(layout: DeepLayout, band: Band, sound?: string): string[] {
    const level = layout.levels.find(l => l.rooms.some(r => r.id === band.room));
    return sound ? (level?.rooms ?? []).filter(r => r.hears && r.id !== band.room).flatMap(r => this.kyr('carried', {
      id: band.id, room: band.room, at: r.id, said: this.told(r.hears!.carried.replace('{sound}', sound), band.room),
    })) : [];
  }
}
export interface Band { id: string; room: string; temperament: string; elite?: boolean; person?: boolean;
  kind?: string; heard?: string; water?: true; moves?: string }
