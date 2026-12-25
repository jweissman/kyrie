// The files the code reads as it loads, and the page's copy of data/, made in one process, in the order each needs the
// last: the install's (scripts/bootstrap-artifacts.sh), and what an edit to data/ asks for. Run without the
// repository's boot (--config=/dev/null: bunfig.toml's preload starts the engine, which reads what is made here).
// The reports are made when they are asked for (scripts/reports.ts): made here too, they had been most of the sixteen
// seconds each tree, rebase and page build paid (28 December).
const root = process.cwd();
const { GenerationImplements } = await import('./generation-implements');
await GenerationImplements.write(root);
const { OrsinoCatalog } = await import('../src/cli/orsino-catalog');
await OrsinoCatalog.write(root);
const { PerkReading } = await import('./perk-reading');
await PerkReading.write(root);
const { GenerationStones } = await import('./generation-stones');
GenerationStones.write(root);
const { OrsinoVariantsBuild } = await import('../src/cli/orsino-variants-build');
await OrsinoVariantsBuild.write(root);
const { GenerationFeats } = await import('./generation-feats');
GenerationFeats.write(root);
const { GenerationSpells } = await import('./generation-spells');
GenerationSpells.write(root);
const { OrsinoWorldBuild } = await import('../src/cli/orsino-world-build');
await OrsinoWorldBuild.write(root);
const { GenerationFormulas } = await import('./generation-formulas');
await GenerationFormulas.write(root);
const { QualityBaseline } = await import('./quality/baseline');
await QualityBaseline.write();
const { QuantityBaseline } = await import('./quantity/baseline');
await QuantityBaseline.write();
// The book's names are read from the setting, which the boot gives; and the page's copy holds them all.
await import('../src/boot/preload');
await import('./encyclopedia-names');
const { AssetCatalog } = await import('../src/cli/asset-catalog');
await AssetCatalog.write(root);
