import { Looks, type Face, type Inks, type Look } from './inks';
import type { Manner, Stance } from './stances';
import type { V } from './space';
import { Wardrobe, type Worn } from './wardrobe';

// How those of a calling are drawn before anything is changed: what they wear in each place, by the catalogue's names;
// how their plain clothing is cut; how they stand; and their colours. own: the one that they are known by, which is
// that of their crystal in the hall of the tree.
interface Calling { wears: Readonly<Record<string, string>>; clothing: Worn; manner: Manner; inks?: Partial<Inks>;
  face?: Face; own?: V }
export interface Dressed { look: Look; stance: Stance }

// The callings that have a drawing. The rest are named by the catalogue, and wait for theirs (OR-14191).
export class Callings {
  static readonly drawn: Readonly<Record<string, Calling>> = {
    commoner: { wears: { body: 'cloth', weapon: 'club', feet: 'boots' }, manner: 'easy',
      clothing: Wardrobe.tunic('wool', 'walnut', 'gall'),
      face: { slope: -0.9, brow: 0.3, eyes: 0.3 } },
    // Robe and hood are of their own deep blue: no cloth that people dye comes near it, and no foe wears it, so that
    // whoever plays is found among a hundred (DR-733).
    mage: { wears: { head: 'cowl', body: 'cloth', weapon: 'staff', feet: 'boots' }, manner: 'learned',
      clothing: { ...Wardrobe.robe('blue', 'gold'),
        inks: { cloth: [30, 62, 158], trim: [150, 126, 72], hose: [24, 46, 118] } },
      inks: { hood: [34, 72, 176] }, own: [30, 62, 158],
      face: { slope: -0.3, nose: 0.5, chin: 0.4, jaw: -0.5 } },
    // A red that no foe wears, in the cloak and the skirts of the coat, and dark mail between (DR-733).
    warrior: { wears: { head: 'iron_helm', body: 'ring', back: 'war_cloak', weapon: 'longsword', shield: 'round_shield',
      feet: 'boots' }, manner: 'square',
      clothing: { ...Wardrobe.tunic('scarlet', 'gall', 'walnut'),
        inks: { cloth: [168, 26, 26], trim: [120, 90, 54], hose: [58, 46, 42] } },
      face: { slope: 0.1, jaw: 0.8, brow: -0.2, cheeks: 0.2 } },
    mystic: { wears: { body: 'cloth', charm: 'aeon_stone', feet: 'boots' }, manner: 'still',
      clothing: Wardrobe.robe('linen', 'grey'),
      inks: { hair: [58, 54, 52], belt: [118, 104, 82] }, face: { slope: -0.7, eyes: -0.5, cheeks: -0.7, jaw: -0.3 } },
  };
  // Somebody of a calling, in what they have on: a thing to a place, by its name in the catalogue.
  static dressed(calling: string, on: Readonly<Record<string, string | undefined>>, inks: Partial<Inks> = {}): Dressed {
    const { look, stance } = this.clad(calling, on, inks);
    return { stance, look: this.human(look) };
  }
  static readonly weapons: readonly string[] = ['staff', 'sword', 'spear', 'axe', 'hammer', 'club'];
  // Once the whole outfit is known, choose the hands for its grips. Mail with a shield and a cloak leaves
  // little room for trimmings. The common bare rig and other peoples keep their own parts.
  static human(look: Look): Look {
    const { parts } = look, worn = new Set(parts);
    const weapon = this.weapons.some(p => worn.has(p));
    if (!worn.has('hands') || (worn.has('trunk') && !weapon)) { return { ...look, adult: true }; }
    const mail = worn.has('mail'), coat = mail || worn.has('jerkin'), covered = worn.has('cloak.mail');
    const heavy = (mail || covered) && worn.has('shield');
    const fine = !worn.has('trunk') && !coat && !worn.has('shield')
      && !worn.has('cloak') && !worn.has('cowl') && !worn.has('hood');
    const boots = worn.has('shoes') && !(heavy && (worn.has('cowl') || worn.has('hood')));
    const tucked = boots && worn.has('hose') && worn.has('shafts');
    const on = parts.filter(p => p !== 'hands' && !(boots && p === 'shoes') && !(fine && p === 'head')
      && !(tucked && p === 'hose') && !(coat && p === 'tunic.mid'));
    if (tucked) { on.push(worn.has('robe') ? 'stockings' : 'breeches'); }
    if (fine && !worn.has('portrait')) { on.push('portrait'); }
    on.push(worn.has('shield') ? 'left grip' : 'left fingers', weapon ? 'right grip' : 'right fingers');
    if (boots) { on.push('boots'); }
    if (!heavy && !worn.has('trunk') && !worn.has('stones')) {
      on.push(coat || worn.has('girdle') ? 'buckle' : 'clasp');
      if (worn.has('tunic') && !coat) { on.push('cuffs'); }
      if (fine && worn.has('tunic')) { on.push('laces'); }
    }
    // The portrait has another vertex on the lower lip. Match its seam even on a villager.
    const portrait = on.includes('portrait');
    const cut = on.map(p => {
      if (portrait && p === 'beard') { return 'trimmed'; }
      // Some villagers add a jerkin to a complete outfit. Keep the hanging cloth
      // and close the coat at the shoulder in place of the shirt beneath it.
      if (coat && p === 'tunic') { return 'lining'; }
      if (coat && p === 'robe') { return 'gown'; }
      if (coat && p === 'belt') { return 'girdle'; }
      if (coat && (p === 'tunic.under' || p === 'robe.under')) {
        return mail ? 'fitted mail.under' : 'fitted jerkin.under';
      }
      return /^(tunic|robe|mail|jerkin)(\.|$)/.test(p) ? 'fitted ' + p : p;
    });
    return { ...look, parts: cut, adult: true };
  }
  static clad(calling: string, on: Readonly<Record<string, string | undefined>>, inks: Partial<Inks> = {}): Dressed {
    const of = this.drawn[calling], all = Object.values(on).flatMap(thing => (thing === 'cloth' ? of?.clothing
      : thing && Wardrobe.of(thing)) || []);
    // A coat that is worn over a tunic has the calling's own under it.
    const own = all.some(w => w.parts.includes('tunic')) ? of?.clothing.inks : {};
    const dyed = { ...of?.inks, ...own, ...Object.assign({}, ...all.map(w => w.inks ?? {})) as Partial<Inks> };
    const ink: Inks = { ...Looks.plain, ...dyed, ...inks }, known = of?.own && !inks.cloth ? of.own : undefined;
    const look = { parts: this.parts(all), face: of?.face, inks: { ...ink,
      hem: known ?? ink.cloak, ...known && this.faint(ink.cloth) && { trim: known } } };
    return { look, stance: `${of?.manner ?? 'easy'} ${all.some(w => w.skirt) ? 'skirt' : 'free'} ${
      all.find(w => w.right)?.right ?? 'empty'} ${all.find(w => w.left)?.left ?? 'empty'}` };
  }
  // The light colour of whoever plays, that of their cloak or their robe, by which their outline is drawn over a press
  // (OR-14400): as bright as it can be, and a part of the way to white.
  static line(calling: string): readonly [number, number, number] {
    const { own, clothing } = this.drawn[calling] ?? this.drawn.commoner!, [r, g, b] = own ?? clothing.inks!.cloth!;
    const most = Math.max(r, g, b), [x, y, z] = [r, g, b].map(n => Math.round(255 * (0.62 * n / most + 0.38)));
    return [x!, y!, z!];
  }
  // Whether cloth is of no strong colour, as most is that anybody wears: whoever is known by a colour has it then at
  // its edges, as at the hem of every cloak, so that what they have found does not hide them (DR-733).
  private static faint([r, g, b]: V): boolean { return Math.max(r, g, b) - Math.min(r, g, b) < 70; }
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
