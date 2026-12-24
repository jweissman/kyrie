import { Draw } from './land/draw';
import { KyrTemplates, type KyrSection } from './kyr-template';
import { ReferenceSettlement } from './reference-settlement';
import { RegionKey } from './region-key';
import { RegionMeetings } from './region-meetings';
import { RegionRovers } from './region-rovers';
import type { Region, Settlement } from './region-writer';

// One thing an hour's exploring can come on: a meeting at a place of its own, by the place's name, or someone who goes
// about.
interface Find { id: string; meeting: KyrSection; place?: string }

// What Explore comes on in the wild beside the first town (OR-8560, DR-381; data/rules/exploring.kyr): a deck of
// places nobody has told the company of, each with one of the open country's own meetings at it (RegionMeetings), and
// of those who go about the country (RegionRovers), its order drawn by the country's seed. The places and their names
// are the author's, beside what is met at each (data/generation/wild/meetings.kyrt: `>> place`, and `beside`). The
// whole of the draw is here: what is in the deck, in what order, and which known place each way goes from.
export class RegionExplore {
  // How many of the places its lands have a first town's wild is given: another life in the same land finds others.
  static readonly most = 5;
  static lines(region: Region, s: Settlement): string[] {
    const t = s.id, key = `${RegionKey.of(region)}:${t}:explore`, deep = this.beside('deep').map(x => this.said(x))[0];
    const lead = s.cell === undefined ? undefined : RegionMeetings.lead(region, s.cell);
    return [...this.written('open', { t }), ...this.deck(region, key).flatMap((find, i) => {
      const draw = new Draw(`${key}:${find.id}`), p = `${t}_wood_${find.id}`, m = `${t}_wx_${find.id}`;
      const who = { ...RegionMeetings.who(region, s.cell ?? 0, draw.chance(0.5)), town: s.name };
      // The folk of the wild speak of the deep under it; an old stone, and one from off the roads, of what is beyond.
      const far = !find.place || find.meeting.group === 'any';
      const values = { ...who, t, turn: `${i + 1}`, ...far && lead ? RegionMeetings.toward(region, s.cell!, lead)
        : { ...deep, site: `${t}_ud` } };
      const perilous = find.meeting.said.includes('danger');
      if (!find.place) {
        const rover = { ...values, r: m, home: 'elsewhere', met: 'crossesPath', odds: '0' };
        return [...KyrTemplates.declared(find.meeting.lines, rover, 'roving'), ...this.written('rover', rover),
          ...perilous ? this.written('danger', rover) : []];
      }
      // A field is at the wood's edge; the rest is off its ride or its clearing.
      const hub = find.meeting.group === 'meadow' ? 'edge' : draw.pick(['ride', 'burners']);
      const at = { ...values, m, p, place: find.place, r: `${p}_known`, f: `${p}_known`, tract: p,
        hub: `${t}_wood_${hub}`, n: draw.pick(['10', '15', '20']), x: `${3 + Math.floor(i / 3)}`, y: `${i % 3}` };
      return [...this.written('way', at), ...KyrTemplates.declared(find.meeting.lines, at, 'explore'),
        ...this.written(hub, at), ...perilous ? this.written('danger', at) : []];
    })];
  }
  // The deck, in its order: some of the places its lands have, and those who go about any country.
  static deck(region: Region, key: string): Find[] {
    const lands = this.beside(ReferenceSettlement.archetype(region).id).flatMap(s => s.said).flatMap(l => l.split(' '));
    const places = RegionMeetings.template.sections.flatMap(meeting => {
      const place = lands.includes(meeting.group) && this.said(meeting).place;
      return place ? [{ id: meeting.option, meeting, place }] : [];
    });
    const rovers = RegionRovers.template.sections.filter(r => r.group === 'any')
      .map(meeting => ({ id: `r${meeting.option}`, meeting }));
    return this.shuffled(`${key}:deck`, [...this.shuffled(`${key}:places`, places).slice(0, this.most), ...rovers]);
  }
  // In an order drawn by the finds' weights, each by its own name: one added to the template moves no other.
  private static shuffled(key: string, finds: Find[]): Find[] {
    return finds.map(find => ({ find, at: Draw.race(`${key}:${find.id}`, find.meeting.weight) }))
      .sort((a, b) => a.at - b.at).map(x => x.find);
  }
  // The sections written for the wild beside a first town, by what each is.
  private static beside(option: string): KyrSection[] {
    return RegionMeetings.template.sections.filter(s => s.group === 'beside' && s.option === option);
  }
  // What a section says of itself (">> name: words").
  private static said(section: KyrSection): Record<string, string> {
    return Object.fromEntries(section.said.filter(l => l.includes(': '))
      .map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  }
  private static written(option: string, values: Record<string, string>): string[] {
    return KyrTemplates.declared(this.beside(option).flatMap(s => s.lines), values, `explore ${option}`);
  }
}
