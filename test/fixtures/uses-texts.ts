import { Scenarios } from '../../web/scenarios';

// A script built as the engine's is (test/small/texts-apart): the authored files as it has them, for the spec to ask.
(globalThis as unknown as { given: unknown }).given = Scenarios.texts;
