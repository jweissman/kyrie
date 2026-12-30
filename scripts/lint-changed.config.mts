import { join } from 'node:path';
import base from '../eslint.config.mts';

// The tree's lint, every rule and limit of it, over the program of the files that changed (scripts/lint-changed.ts):
// the one typed rule asks the types of what is linted, and had the whole tree's program loaded to be told (2.1 GB).
const root = join(import.meta.dirname, '..');
export default [...base, {
  files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
  languageOptions: { parserOptions: { projectService: false, tsconfigRootDir: root,
    project: [join(root, 'node_modules/.cache/eslint/changed.json')] } },
}];
