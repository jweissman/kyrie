import { readFileSync } from 'node:fs';
import { AtomicFile } from '../src/cli/atomic-file';
import type { Encounters } from '../src/cli/srd-encounters';

// Each report's making, by its name (scripts/reports.ts). What answers anything but nothing or zero has failed.
export class ReportMaker {
  async perkMap() {
    const { PerkMap } = await import('./perk-map');
    await AtomicFile.write(PerkMap.out, `${PerkMap.markdown()}\n`);
  }
  // What asks of the game boots it first: the reports that ask nothing of it are not kept waiting.
  private static async game() { await import('../src/boot/preload'); }
  async lookbook() { await ReportMaker.game(); return (await import('../src/cli/lookbook')).LookbookTool.main(['--build-only']); }
  async handbook() { await ReportMaker.game(); return (await import('../src/cli/handbook')).HandbookTool.main([]); }
  async srdFidelity() {
    await ReportMaker.game();
    const { SrdFidelityReport } = await import('../src/cli/srd-fidelity-report');
    const kept = JSON.parse(readFileSync('data/sources/srd35/encounters.json', 'utf8')) as Encounters;
    await AtomicFile.write('doc/architecture/mission-21/rules/srd-fidelity.md', SrdFidelityReport.markdown(kept));
  }
  async orsinoCoverage() { return ReportMaker.orsino('report'); }
  async orsinoInventory() { return ReportMaker.orsino('inventory'); }
  private static async orsino(what: string) {
    await ReportMaker.game();
    return (await import('../src/cli/orsino-registry')).OrsinoRegistryTool.main([what]);
  }
  async featureMap() { return (await import('./feature-map')).FeatureMap.run(['--write']); }
  async srdManifest() { await ReportMaker.game(); return (await import('./srd-manifest')).SrdManifest.main([]); }
  async srdConditions() { return (await import('./srd-condition-manifest')).SrdConditionManifest.main([]); }
  async srdCreatures() { return (await import('./srd-creature-manifest')).SrdCreatureManifest.main([]); }
  async srdFeats() { return (await import('./srd-feat-manifest')).SrdFeatManifest.main([]); }
  async specAudit() { return (await import('./spec-audit')).SpecAudit.main([]); }
  async exit() { return (await import('./health/exit')).MissionExit.run(true); }
  async paintings() { return (await import('../src/cli/painting-report')).PaintingReport.write(process.cwd()); }
  async inventory() {
    const { DocInventory } = await import('./doc-inventory');
    await AtomicFile.write(DocInventory.out, DocInventory.render());
  }
}
