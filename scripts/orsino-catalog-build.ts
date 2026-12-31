import '../src/boot/preload';
import { OrsinoCatalog } from '../src/cli/orsino-catalog';

await OrsinoCatalog.write(process.argv[2] ?? process.cwd());