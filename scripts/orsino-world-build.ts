import '../src/boot/preload';
import { OrsinoWorldBuild } from '../src/cli/orsino-world-build';

await OrsinoWorldBuild.write(process.argv[2] ?? process.cwd());