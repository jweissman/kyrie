import '../../src/boot/preload';
import { AimBeside } from './aim-beside';

// Loaded before specs or a census: every page's lead asked both ways, and kept in a file, or said on the error stream
// where no file is named (AimBeside).
AimBeside.watch(process.env.KYRIE_BESIDE);
