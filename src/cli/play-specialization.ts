import { Creation } from '../../web/engine/creation';

type Calling = ReturnType<typeof Creation.catalog>['callings'][number];
type Way = Calling['specializations'][number];

export class PlaySpecialization {
  private static labels(way: Way): string[] {
    return [way.id, way.name, way.title, way.of].filter((s): s is string => !!s)
      .map(s => s.toLowerCase().replace(/[\s_-]+/g, ''));
  }
  private static matches(ways: { calling: Calling; way: Way }[], name: string) {
    const key = name.toLowerCase().replace(/[\s_-]+/g, '');
    const exact = ways.filter(w => this.labels(w.way).includes(key));
    return exact.length || key.length < 4 ? exact : ways.filter(w => this.labels(w.way).some(s => s.startsWith(key)));
  }
  private static resolve(ways: { calling: Calling; way: Way }[], name: string) {
    const found = this.matches(ways, name);
    if (found.length !== 1) {
      throw new Error(found.length ? `Ambiguous specialization ${name}: ${found.map(w => `${w.calling.id}/${w.way.id}`).join(', ')}`
        : `Unknown specialization ${name}`);
    }
    return found[0]!;
  }
  static chosen(calling: string | undefined, specialization: string | undefined, ancestry: string) {
    const catalog = Creation.catalog();
    const ways = catalog.callings.flatMap(c => c.specializations.map(way => ({ calling: c, way })));
    const [named, embedded, extra] = (calling ?? '').split('/');
    if (extra !== undefined || (calling?.includes('/') && !embedded)) { throw new Error('Invalid calling/specialization'); }
    const cls = catalog.callings.find(c => c.id.toLowerCase() === named?.toLowerCase());
    const inferred = named && !cls ? this.matches(ways, named) : [];
    const fromCalling = embedded ? this.resolve(ways.filter(w => w.calling.id === cls?.id), embedded)
      : inferred.length ? this.resolve(ways, named!) : undefined;
    const classId = cls?.id ?? fromCalling?.calling.id ?? (named || 'warrior');
    const fromField = specialization
      ? this.resolve(ways.filter(w => !calling || w.calling.id === classId), specialization) : undefined;
    if (fromCalling && fromField && fromCalling.way.id !== fromField.way.id) {
      throw new Error('Choose one specialization');
    }
    const selected = fromCalling ?? fromField;
    const resolved = selected?.calling.id ?? classId;
    if (selected && catalog.ancestries.find(a => a.id === ancestry)?.forbids.includes(selected.way.id)) {
      throw new Error(`${ancestry} may not take ${selected.way.id}`);
    }
    return { calling: resolved, ...selected ? { specialization: selected.way.id } : {} };
  }
}
