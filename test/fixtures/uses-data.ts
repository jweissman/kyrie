import conditions from '../../data/catalog/conditions.json';
import stones from '../../data/generation/tables/stones.generated.json';

// A browser's script that holds data, much and little (test/small/engine-prebuilt): what it was given, for the spec to
// ask.
(globalThis as unknown as { held: unknown }).held = { conditions, stones };
