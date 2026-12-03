import { expect, it } from 'bun:test';
import { CatalogContext } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { Effects } from '../../src/effects';

// Every thing's use, read as the ability a fight uses it as, names only conditions there are (OR-7366, found by the
// long soak: a warrior on s4 carrying an Elixir of Mind into a fight at level three, "Apply intelligence to ally",
// threw "Unknown status intelligence" as the fight began; four of the five elixirs named the attribute they raise
// where the condition that raises it belongs). Read for the whole catalog, so a use cannot name one that is not.
it('reads every catalog use as an ability whose effects are sound', () => {
  const catalog = CatalogContext.canon, abilities = Content.abilities.map(a => a.id), unsound: string[] = [];
  for (const id of catalog.ids) {
    const use = catalog.use(id);
    for (const effect of use?.effects ?? []) {
      try { Effects.validate(effect, abilities); } catch (e) { unsound.push(`${id}: ${(e as Error).message}`); }
    }
  }
  expect(unsound).toEqual([]);
});

it('raises each score by the elixir of it, as the condition that raises it', () => {
  const raises = (id: string) => {
    const e = CatalogContext.canon.use(id)!.effects.find(x => x.kind === 'apply')!;
    return e.kind === 'apply' ? Effects.status(e.status).modifiers.attributes : undefined;
  };
  expect(raises('elixir_of_mind')).toMatchObject({ intelligence: 2 });
  expect(raises('elixir_of_agility')).toMatchObject({ dexterity: 2 });
  expect(raises('elixir_of_constitution')).toMatchObject({ constitution: 2 });
  expect(raises('potion_of_glibness')).toMatchObject({ charisma: 2 });
});
