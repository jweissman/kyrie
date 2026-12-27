import { GlanceLines } from './glance-lines';
import type { Glance } from './glance-types';
import type { Screen } from './screen-types';
import { Typography } from './typography';

// What the four are about is seen on the page that first offers them: of a place's things three are named as the
// company comes ("You see …"), the pump-rods, a pouch and a notebook under the great wheel, while the rows led with a
// pearl and a cabochon no line had told of (OR-12528). Those of the four are named first, and then the others.
export class RowsNamed {
  static with<G extends Pick<Glance, 'arrival' | 'sight' | 'life' | 'contents' | 'offer'>>(glance: G,
    screen: Pick<Screen, 'things' | 'dark'>): G {
    if (glance.arrival !== 'first' || screen.dark) { return glance; }
    const { sight, life, contents, offer } = glance, listed = contents?.subjects ?? [];
    const said = [sight?.text, life?.text].join(' ').toLowerCase();
    const led = new Set((offer?.primary ?? []).flatMap(o => Object.values(o.binds ?? {})));
    const here = screen.things.filter(t => led.has(t.id) && !t.note && !said.includes(this.bare(t.name)));
    if (here.every(t => listed.includes(t.id))) { return glance; }
    const rest = listed.flatMap(id => screen.things.filter(t => t.id === id && !here.includes(t)));
    return { ...glance, contents: GlanceLines.seen([...here, ...rest].slice(0, GlanceLines.listed)) };
  }
  private static bare(name: string): string {
    return Typography.curl(name).toLowerCase().replace(/^(?:an?|the|some) /, '');
  }
}
