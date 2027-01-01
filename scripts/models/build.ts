// bun scripts/models/build.ts [output.html] — a portable study, with no server or game assets.
const root = import.meta.dir, path = process.argv[2] ?? '/tmp/kyrie-models.html';
const result = await Bun.build({ entrypoints: [root + '/viewer.ts'], target: 'browser', minify: true });
if (!result.success) { throw new AggregateError(result.logs, 'Could not bundle the model viewer'); }
const page = await Bun.file(root + '/index.html').text(), code = await result.outputs[0]!.text();
await Bun.write(path, page.replace('/* viewer */', () => code.replaceAll('</script', '<\\/script')));
console.log(path);
