import { NodeBoot } from './node-boot';

// Kyrie booted before anything asks of it: before every spec by bunfig.toml, by bin/kyrie first of all
// (src/cli/kyrie.ts), and by each script that asks anything of the game, as its first import (scripts/booted.ts).
NodeBoot.boot();
