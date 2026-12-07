import { ParseCache } from 'kyr-lang';
import { ParseStore } from './parse-store';

// A process with a file system keeps what it parses on disk (see ParseStore), whatever it reads its bundles from: the
// specs and walks host the engine on bundles held in memory (Scenarios.source), and had opened no store, so every spec
// worker parsed the shared rules and its world's declarations afresh. Preloaded (bunfig.toml), and by NodeBundleSource.
ParseCache.store ??= ParseStore.open();
