import { Chance, PlacePlanner, type Place, type PlaceBook, type Point, type Side,
  type Structure } from 'kyr-cartographer';
import { Ideas } from './ideas';
import { Ward } from './ward';
import { WardSite, type SiteEdge } from './ward-site';

// Some wards of a city that stand side by side, made as one: each from its own cell and its four edges, and all on the
// same floors, so that one goes over the edge between two of them and no page between (DR-715).
export class CityWards {
  private static readonly toward = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  readonly forgotten: string[] = [];
  private readonly cells: ReadonlyMap<string, Place['cells'][number]>;
  constructor(private readonly place: Place) { this.cells = new Map(place.cells.map(c => [c.id, c])); }
  static city(book: PlaceBook, key: string): CityWards {
    return new CityWards(new PlacePlanner(book).plan(key, 'city'));
  }
  // So many cells across and down, from one of them.
  record(id: string, [x, y]: Point, [across, down]: Point): Structure {
    const { wide } = WardSite, ward = new Ward([across * wide, down * wide]), ideas: string[] = [],
      { key } = this.place;
    for (let n = 0; n < across * down; n++) {
      const [i, j] = [n % across, Math.floor(n / across)], cell = this.cells.get(`cell ${x + i} ${y + j}`)!;
      const edges = ([0, 1, 2, 3] as const).map(side => {
        const [u, v] = [i + CityWards.toward[side][0], j + CityWards.toward[side][1]];
        return this.edge(cell.id, side, u >= 0 && v >= 0 && u < across && v < down);
      });
      const site = new WardSite(ward, { cell, edges, corner: [i * wide, j * wide],
        chance: new Chance(`${key} ${cell.id}`) });
      const idea = Ideas.of(site);
      idea.lay(site); site.done(); ideas.push(idea.principle);
      for (const r of site.forgotten()) { this.forgotten.push(`${cell.id}: ${r.join(' ')}`); }
    }
    return ward.record({ id, principle: ideas.join('; '), land: 'under', theme: 'dusk' });
  }
  private edge(id: string, side: Side, near: boolean): SiteEdge {
    const { place: { edges } } = this, [dx, dy] = CityWards.toward[side], [, x, y] = id.split(' ').map(Number);
    const other = this.cells.get(`cell ${x! + dx} ${y! + dy}`), first = side < 2 ? id : other?.id;
    const one = edges.find(e => e.side === side % 2 && e.between[0] === first);
    return { through: one?.through ?? [], near, ...other?.great !== undefined && { great: true } };
  }
}
