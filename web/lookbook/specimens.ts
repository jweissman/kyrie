import type { Dress } from './lookbook-app';
import type { Specimen } from './specimen';
import { Frames } from './frames';
import { Elements } from './elements';

// Every specimen of the lookbook, the frames then the elements, and where each is drawn: its page (specimen.html) by
// its id, the client and the variant, in the address's hash (#scene/mono, #rows/spec/held), and outlined where asked.
export class Specimens {
  static readonly all: Specimen[] = [...Frames.all, ...Elements.all];
  static readonly dresses: Dress[] = ['mono', 'spec'];
  static find(id: string): Specimen | undefined { return Specimens.all.find(s => s.id === id); }
  static href(s: Specimen, dress: Dress, variant?: string, outline = false): string {
    return `lookbook/specimen.html#${[s.id, dress, variant ?? '-', ...outline ? ['outline'] : []].join('/')}`;
  }
  static read(hash: string): { id: string; dress: Dress; variant?: string; outline: boolean } {
    const [id = '', dress = 'mono', variant = '-', outline] = hash.replace(/^#/, '').split('/');
    return { id, dress: dress === 'spec' ? 'spec' : 'mono', ...variant !== '-' ? { variant } : {},
      outline: outline === 'outline' };
  }
  // Each page a specimen is drawn in: its variants, or itself.
  static pages(s: Specimen): (string | undefined)[] { return s.variants?.map(v => v.id) ?? [undefined]; }
}
