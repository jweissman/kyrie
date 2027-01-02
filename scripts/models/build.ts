// bun scripts/models/build.ts [output.html] — a portable study, with the reference paintings.
import { Likenesses } from '../../web/arenas/beasts/likenesses';

const data = import.meta.dir + '/../../data/paintings/';
const root = import.meta.dir, path = process.argv.slice(2).find(arg => arg !== '--heads') ?? '/tmp/kyrie-models.html';
const result = await Bun.build({ entrypoints: [root + '/viewer.ts'], target: 'browser', minify: true });
if (!result.success) { throw new AggregateError(result.logs, 'Could not bundle the model viewer'); }
const page = await Bun.file(root + '/index.html').text(), code = await result.outputs[0]!.text();
const { sources } = await Bun.file(data + 'sources.json').json();
const { paintings } = await Bun.file(data + 'registry.json').json();
const refs: Record<string, unknown> = {};
for (const id of Object.keys(Likenesses.all)) {
  const painting = paintings.find((p: { id: string }) => p.id === id);
  if (!sources[id] || !painting?.large) { throw new Error('Missing sitting ' + id); }
  const bytes = await Bun.file(root + '/../../web/reader/' + painting.large).arrayBuffer();
  refs[id] = { ...sources[id], image: 'data:image/webp;base64,' + Buffer.from(bytes).toString('base64') };
}
const start = process.argv.includes('--heads') ? page.replace('<body>', '<body data-heads>') : page;
const html = start.replace('/* paintings */', () => JSON.stringify(refs).replaceAll('<', '\\u003c'));
await Bun.write(path, html.replace('/* viewer */', () => code.replaceAll('</script', '<\\/script')));
console.log(path);
