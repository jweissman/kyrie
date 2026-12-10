import { NodeBoot } from './node-boot';

// Kyrie booted before any file run here asks anything of it (bunfig.toml's preload: the specs, and the scripts and
// tools run with bun), and first of all by bin/kyrie (src/cli/kyrie.ts).
NodeBoot.boot();
