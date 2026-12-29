import { Deem } from 'deem';

// A browser's script that reads DEEM (test/small/engine-prebuilt): what it was built with, for the spec to ask.
(globalThis as unknown as { deemed: unknown }).deemed = Deem;
