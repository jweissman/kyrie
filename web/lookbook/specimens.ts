import type { Dress } from './lookbook-app';
import type { Specimen } from './specimen';
import { Frames } from './frames';
import { Elements } from './elements';
import { EmberTrial, type TrialId } from './ember-trial';
import { EmbersInstrument } from './embers-instrument';
import { Instruments } from './instruments';

// Every specimen of the lookbook, the frames, the elements, then the instruments, and where each is drawn: its page
// (specimen.html) by its id, the client and the variant, in the address's hash (#scene/mono, #rows/spec/held), and
// outlined where asked.
// Two trials are drawn over a page's own dress, here and nowhere in the game: the Atlas's colours in another hand
// (Hands), and the page with its sides exchanged (SidesPage).
export class Specimens {
  static readonly all: Specimen[] = [...Frames.all, ...Elements.all, ...Instruments.all,
    EmbersInstrument.specimen];
  static readonly dresses: Dress[] = ['mono', 'spec'];
  static find(id: string): Specimen | undefined { return Specimens.all.find(s => s.id === id); }
  static href(s: Specimen, dress: Dress, variant?: string, outline = false): string {
    return `lookbook/specimen.html#${[s.id, dress, variant ?? '-', ...outline ? ['outline'] : []].join('/')}`;
  }
  // The same on the painted page with the Atlas's colours in another hand (Hands, the sheet of colours).
  static handed(s: Specimen, hand: string, variant?: string): string {
    return `${Specimens.href(s, 'mono', variant)}/-/${hand}`;
  }
  // The same on the painted page with its menu on the other side (the sides' trial).
  static exchanged(s: Specimen): string { return `${Specimens.href(s, 'mono')}/-/-/exchanged`; }
  // The same on the painted page with its embers given a motion of the lookbook's (the embers' trial, DR-511).
  static moved(s: Specimen, motion: TrialId): string { return `${Specimens.href(s, 'mono')}/-/-/-/${motion}`; }
  static read(hash: string): { id: string; dress: Dress; variant?: string; outline: boolean; hand?: string;
    exchanged?: true; motion?: TrialId } {
    const [id = '', dress = 'mono', variant = '-', outline, hand = '-', sides, moved] = hash.replace(/^#/, '').split('/');
    const motion = EmberTrial.ids.find(m => m === moved);
    return { id, dress: dress === 'spec' ? 'spec' : 'mono', ...variant !== '-' ? { variant } : {},
      outline: outline === 'outline', ...hand !== '-' ? { hand } : {}, ...sides === 'exchanged' ? { exchanged: true } : {},
      ...motion ? { motion } : {} };
  }
  // Each page a specimen is drawn in: its variants, or itself.
  static pages(s: Specimen): (string | undefined)[] { return s.variants?.map(v => v.id) ?? [undefined]; }
}
