import { Looks, type Face, type Inks, type Look } from './inks';
import type { Manner, Stance } from './stances';
import { Wardrobe, type Worn } from './wardrobe';

// How those of a calling are drawn before anything is changed: what they wear in each place, by the catalogue's names;
// how their plain clothing is cut; how they stand; and their colours.
interface Calling { wears: Readonly<Record<string, string>>; clothing: Worn; manner: Manner; inks?: Partial<Inks>;
  face?: Face }
export interface Dressed { look: Look; stance: Stance }

// The callings that have a drawing. The rest are named by the catalogue, and wait for theirs (OR-14191).
export class Callings {
  static readonly drawn: Readonly<Record<string, Calling>> = {
    commoner: { wears: { body: 'cloth', weapon: 'club', feet: 'boots' }, manner: 'easy',
      clothing: Wardrobe.tunic('wool', 'walnut', 'gall'),
      face: { slope: -0.9, brow: 0.3, eyes: 0.3 } },
    mage: { wears: { head: 'cowl', body: 'cloth', weapon: 'staff', feet: 'boots' }, manner: 'learned',
      clothing: Wardrobe.robe('woad', 'linen'), inks: { hood: [72, 84, 98] },
      face: { slope: -0.3, nose: 0.5, chin: 0.4, jaw: -0.5 } },
    warrior: { wears: { head: 'iron_helm', body: 'ring', weapon: 'longsword', shield: 'round_shield', feet: 'boots' },
      manner: 'square',
      clothing: Wardrobe.tunic('madder', 'gall', 'walnut'), face: { slope: 0.1, jaw: 0.8, brow: -0.2, cheeks: 0.2 } },
    cleric: { wears: { head: 'cowl', body: 'cloth', weapon: 'club', shield: 'round_shield', feet: 'boots' },
      manner: 'square', clothing: Wardrobe.robe('linen', 'madder'),
      inks: { hood: [112, 48, 40], shield: [198, 176, 128], belt: [112, 48, 40], hair: [116, 104, 92] },
      face: { slope: -0.5, jaw: 0.3, cheeks: 0.3, eyes: 0.2 } },
    thief: { wears: { head: 'hood', body: 'leather', weapon: 'longsword', feet: 'boots' }, manner: 'easy',
      clothing: Wardrobe.tunic('green', 'gall', 'gall'), inks: { hood: [62, 74, 58], hair: [34, 26, 22] },
      face: { slope: 0.5, jaw: -0.4, nose: 0.3, chin: 0.3, eyes: -0.2 } },
    mystic: { wears: { body: 'cloth', charm: 'aeon_stone', feet: 'boots' }, manner: 'still',
      clothing: Wardrobe.robe('linen', 'grey'),
      inks: { hair: [58, 54, 52], belt: [118, 104, 82] }, face: { slope: -0.7, eyes: -0.5, cheeks: -0.7, jaw: -0.3 } },
  };
  // Somebody of a calling, in what they have on: a thing to a place, by its name in the catalogue.
  static dressed(calling: string, on: Readonly<Record<string, string | undefined>>, inks: Partial<Inks> = {}): Dressed {
    const of = this.drawn[calling], all = Object.values(on).flatMap(thing => (thing === 'cloth' ? of?.clothing
      : thing && Wardrobe.of(thing)) || []);
    // A coat that is worn over a tunic has the calling's own under it.
    const own = all.some(w => w.parts.includes('tunic')) ? of?.clothing.inks : {};
    const look = { parts: this.parts(all), face: of?.face, inks: { ...Looks.plain, ...of?.inks, ...own,
      ...Object.assign({}, ...all.map(w => w.inks ?? {})) as Partial<Inks>, ...inks } };
    return { look, stance: `${of?.manner ?? 'easy'} ${all.some(w => w.skirt) ? 'skirt' : 'free'} ${
      all.find(w => w.right)?.right ?? 'empty'} ${all.find(w => w.left)?.left ?? 'empty'}` };
  }
  // The shoulders of a coat are drawn with it, but where a cloak or a hood lies over them; and a cloak is the wider
  // over mail.
  private static parts(all: readonly Worn[]): string[] {
    const on = [...Looks.bare, ...all.flatMap(w => w.parts)], hides = all.flatMap(w => w.hides ?? []);
    const over = ['cloak', 'hood', 'cowl'].some(p => on.includes(p)),
      thick = on.includes('mail') || on.includes('jerkin');
    return [...new Set(on)].filter(p => !hides.includes(p)).flatMap(p => p === 'cloak' && thick ? ['cloak.mail']
            : this.coats.includes(p) ? [p, ...over ? [] : [`${p}.under`], ...p === 'tunic' ? ['tunic.mid'] : []] : [p])
      .filter(p => !hides.includes(p));
  }
  private static readonly coats: readonly string[] = ['trunk', 'robe', 'tunic', 'mail', 'jerkin'];
}
