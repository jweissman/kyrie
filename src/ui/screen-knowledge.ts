import { EntityIndex, ObservationText, type World } from 'kyr-lang';
import type { KnownNames } from '../presentation/known-names';
import type { Named } from '../presentation/screen-types';

// Whom and where what the company knows names, as a screen says it (ScreenModel.knowledge).
export class ScreenKnowledge {
  // Whom and where a fact names by its words' references (never by searching them), people and places alone, by the
  // names the company knows them by (the Notes' people and places: Notebook, OR-5141). It reads the module's
  // entities, no fact of the world's (test/small/knowledge-door).
  static about(world: World, names: KnownNames, fact: string): { about?: Named[] } {
    const byId = EntityIndex.of(world.module.entities).byId, ids = new Set<string>();
    ObservationText.map(byId.get(fact)?.name ?? '', () => '', id => { ids.add(id); return ''; });
    const named = [...ids].flatMap((id): Named[] => {
      const e = byId.get(id), kind = e?.type === 'place' ? 'place' : e?.type === 'group' ? 'person' : undefined;
      const name = kind && (names.get(id) ?? e?.name);
      return kind && name && !name.includes('{') ? [{ id, name, kind }] : [];
    });
    return named.length ? { about: named } : {};
  }
}
