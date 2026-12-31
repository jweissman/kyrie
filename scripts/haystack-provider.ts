// Needlestack's projection of Kyrie's existing control plane. Kyrie's readers remain authoritative; this file maps
// their normalized facts into provider schema 1 and leaves the wire-format machinery below unchanged.
// Check it with: hs provider check --name native
import { Haystack } from './haystack';
import { FeatureMap } from './feature-map';
import { FeatureCoverage } from './features/coverage';
import { FeatureFiles } from './features/file';
import { RegisterTickets, type Row } from './register-tickets';
import { Rulings } from './rulings';
type Capability = {
  id: string; // authored and stable
  title?: string;
  description?: string;
  path?: string[]; // its place in the map, as headings from the top: ["Play", "Travel"]
};
type Item = {
  id: string; // authored and stable: never a line number, the words of the claim, a file path or a test name
  what: string; // one line: what the item is
  state: string; // open, active, closed or held, or a word of the repository's own named in .haystack [register] states
  kind?: string; // defect, requirement, initiative, ...; hs's default is "requirement"
  // Priority, named "pri" (not "priority"): P0-P3, critical/major/minor/trivial, high/medium/low, or a number.
  pri?: string;
  capability?: string; // the id of the capability it concerns
  file?: string; // where the item is written, relative to the repository root (shown in findings in place of an index)
  line?: number; // the line in that file
  said?: string; // the state or note as the repository words it ("in progress", "wontfix"): shown as written
  date?: string; // when it was opened, YYYY-MM-DD; leave it out when unknown
  section?: string; // the heading or group it sits under
  owner?: string; // who holds it: human, agent, a name
  needs?: string[]; // ids of items it waits on
  source?: string; // the document it lives in
};
type Pin = {
  id: string; // authored and stable
  capability: string; // a capability id from the list above
  claim: string; // the sentence that is true or not
  holds: boolean; // whether it holds now
  proofs: { file: string; test: string }[]; // at least one: the file, and the test, scenario or check in it
  detail?: string[]; // why it does not hold, when it does not
};

const bronze = Haystack.bronze();
const mapCapabilities = FeatureMap.capabilities();

const capabilities: Capability[] = bronze.capabilities.map(c => ({
  id: c.id,
  title: c.title,
  path: [c.aspectName, c.section],
}));

class Provider {
  static state(row: Row): Item['state'] {
    if (row.state === 'closed' || row.state === 'duplicate') { return 'closed'; }
    if (row.state === 'deferred' || row.state === 'reference') { return 'held'; }
    return 'open';
  }

  // A met scenario with no row of its own is known by its capability and its title: 2,494 of 3,494 were left out for
  // want of a number, and `hs readiness` called what they prove unstarted (OR-14103). One reworded is another pin.
  static pin(capability: string, scenario: { id?: string; title: string }): string {
    return scenario.id ?? `${capability}/${scenario.title.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}`;
  }

  // One claim written once for each file that proves a part of it (the played census is four) is one pin: it holds
  // where all of them do.
  static joined(all: Pin[]): Pin[] {
    const out = new Map<string, Pin>();
    for (const pin of all) {
      const was = out.get(pin.id), detail = [...was?.detail ?? [], ...pin.detail ?? []];
      out.set(pin.id, was ? { ...was, holds: was.holds && pin.holds, proofs: [...was.proofs, ...pin.proofs],
        ...detail.length ? { detail } : {} } : pin);
    }
    return [...out.values()];
  }

  static byId<T extends { id: string }>(values: T[]) {
    return [...values].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  static digest(values: { id: string }[]) {
    const ids = [...new Set(values.map(value => value.id))].sort().join('\n');
    return `sha256:${new Bun.CryptoHasher('sha256').update(ids).digest('hex')}`;
  }
}

const rows: Item[] = bronze.rows.map(row => {
  const placed = FeatureMap.placed(row, mapCapabilities);
  return {
    id: row.id,
    what: row.what,
    state: Provider.state(row),
    kind: Haystack.kind(row),
    .../^P[0-3]$/.test(row.pri) ? { pri: row.pri } : {},
    ...placed ? { capability: placed.id } : {},
    section: row.section,
    ...row.wanted ? { source: row.wanted } : {},
  };
});

// What is built is delivered whether or not a row ever asked for it: hs counts what a capability has by its items.
const delivered: Item[] = bronze.files.flatMap(file => file.scenarios.filter(s => FeatureFiles.met(s) && !s.id)
  .map(s => ({ id: Provider.pin(file.capability, s), what: s.title, state: 'closed', kind: 'requirement',
    capability: file.capability })));
// The standing rulings, each by its number: settled where it binds or was met, held where it waits to be built.
const rulings: Item[] = Rulings.all().map(r => {
  const said = [r.state, r.besides, r.by && `by ${r.by}`].filter(Boolean).join(' ');
  return { id: r.id, what: `${r.title} | ${said}${r.text ? `: ${r.text}` : ''}`,
    state: r.state === 'held' || r.state === 'next' ? 'held' : 'closed', kind: 'ruling', said,
    ...r.section ? { section: r.section } : {}, ...r.date ? { date: r.date } : {}, file: Rulings.file, line: r.line,
    source: Rulings.file };
});
const items = [...rows, ...new Map(delivered.map(item => [item.id, item])).values(), ...rulings];

const proofContext = {
  quarantine: FeatureCoverage.quarantined(RegisterTickets.root),
  runs: FeatureCoverage.recorded(RegisterTickets.root),
};
const identified = bronze.files.flatMap(file => file.scenarios.filter(FeatureFiles.met)
  .map(scenario => ({ file, scenario })));
const pins = Provider.joined(identified.map(({ file, scenario }): Pin => {
  const broken = FeatureCoverage.broken(RegisterTickets.root, scenario, proofContext);
  return {
    id: Provider.pin(file.capability, scenario),
    capability: file.capability,
    claim: scenario.fields.Wanted ?? scenario.title,
    holds: !broken,
    proofs: FeatureFiles.proofs(scenario).filter(p => p.test)
      .map(p => ({ file: p.spec!, test: FeatureFiles.named(p) })),
    ...broken ? { detail: [broken] } : {},
  };
}));

// The wire format: stdout is exactly one JSON manifest; anything for people goes to stderr.
const revision = Bun.spawnSync(["git", "rev-parse", "HEAD"]).stdout.toString().trim();
const sorted = {
  capabilities: Provider.byId(capabilities),
  items: Provider.byId(items),
  pins: Provider.byId(pins),
};
const summary = {
  items: items.length, pins: pins.length, capabilities: capabilities.length,
  item_set: Provider.digest(items),
  pin_set: Provider.digest(pins),
  capability_set: Provider.digest(capabilities),
};

console.error(`native: ${items.length} items, ${pins.length} pins, ${capabilities.length} capabilities`);
console.log(JSON.stringify({ schema: 1, revision, summary, ...sorted }));
