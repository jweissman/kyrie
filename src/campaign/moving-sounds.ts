// The part of a kind's record that an ear can tell: what it wears is its own, or its people's gear (outfit).
interface Heard { type?: string; water?: true; traits?: string[]; statistics?: { armor?: string; weapon?: string };
  outfit?: { armor?: string } }
// What is heard of a band that only moves about, as far as an ear can tell, by the body its kind has: what it lives
// in, whether it flies, what covers it and what it has on its feet. Never a name, nor anything listed kind by kind: a
// kind added with its record is heard by it. "Something is moving in…" had been ten of the twenty signs that four
// lives of 120 presses were told (1 January; OR-14238), and it says nothing of what one is to be afraid of.
export class MovingSounds {
  private static readonly covered: Record<string, string> = { chainmail: 'snd_mail', ring: 'snd_mail', plate: 'snd_mail',
    feathers: 'snd_wings', chitin: 'snd_ticking', scale: 'snd_scraping' };
  private static readonly footed: Record<string, string> = { flutter: 'snd_wings', claws: 'snd_claws',
    talons: 'snd_claws', hooves: 'snd_hooves', kick: 'snd_hooves' };
  // What goes as no beast does, by its kind; and the dead, on feet that drag, but those with no body.
  private static readonly strange: Record<string, string> = { elemental: 'snd_weather', aberration: 'snd_wet',
    construct: 'snd_grinding', undead: 'snd_dragging' };
  static of({ type, water, traits, statistics, outfit }: Heard): string | undefined {
    if (water) { return 'snd_water'; }
    if (traits?.includes('incorporeal')) { return undefined; }
    const strange = this.strange[type ?? ''];
    if (strange) { return strange; }
    if (traits?.includes('flying')) { return 'snd_wings'; }
    const cover = this.covered[outfit?.armor ?? statistics?.armor ?? ''], foot = this.footed[statistics?.weapon ?? ''];
    return cover === 'snd_mail' || cover === 'snd_wings' ? cover : foot ?? cover ?? 'snd_feet';
  }
}
