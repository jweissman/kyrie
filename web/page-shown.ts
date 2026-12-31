import { SettingShown } from '../src/canon/setting-shown';
import { PaintingsShown } from '../src/paintings/paintings-shown';
import { Installed } from '../src/ports/installed';
import { SettingPort } from '../src/ports/setting-port';
import { BuiltAtlas } from './built-atlas';

// What the reader's page is given before anything is asked of it (its entry imports this first): what its setting and
// its paintings show, and no more, which is all its title draws with. The rules' tables come after (page-rules.ts,
// OR-14085; what this brings in is held by test/small/page-imports). Where Kyrie has booted already (a spec's process),
// it has given all this.
if (!SettingPort.installed()) {
  Installed.before('the page');
  SettingShown.install(); PaintingsShown.install();
}
BuiltAtlas.given();
