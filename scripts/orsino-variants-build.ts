import '../src/boot/preload';
import { OrsinoVariantsBuild } from '../src/cli/orsino-variants-build';

await OrsinoVariantsBuild.write(process.argv[2] ?? process.cwd());