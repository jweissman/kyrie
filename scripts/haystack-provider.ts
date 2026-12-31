// Needlestack's projection of Kyrie's existing control plane. Kyrie's readers remain authoritative; this file maps
// their normalized facts into provider schema 1 and leaves the wire-format machinery below unchanged.
// Check it with: hs provider check --name native
import { Haystack } from './haystack';
import { FeatureMap } from './feature-map';
import { FeatureCoverage } from './features/coverage';
import { FeatureFiles } from './features/file';
import { RegisterTickets, type Row } from './register-tickets';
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

  static byId<T extends { id: string }>(values: T[]) {
    return [...values].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  static digest(values: { id: string }[]) {
    const ids = [...new Set(values.map(value => value.id))].sort().join('\n');
    return `sha256:${new Bun.CryptoHasher('sha256').update(ids).digest('hex')}`;
  }
}

const items: Item[] = bronze.rows.map(row => {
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

const proofContext = {
  quarantine: FeatureCoverage.quarantined(RegisterTickets.root),
  runs: FeatureCoverage.recorded(RegisterTickets.root),
};
const identified = bronze.files.flatMap(file => file.scenarios
  .filter(scenario => FeatureFiles.met(scenario) && scenario.id)
  .map(scenario => ({ file, scenario })));
const pins: Pin[] = identified.map(({ file, scenario }) => {
  const broken = FeatureCoverage.broken(RegisterTickets.root, scenario, proofContext);
  return {
    id: scenario.id!,
    capability: file.capability,
    claim: scenario.fields.Wanted ?? scenario.title,
    holds: !broken,
    proofs: FeatureFiles.proofs(scenario).filter(p => p.test)
      .map(p => ({ file: p.spec!, test: FeatureFiles.named(p) })),
    ...broken ? { detail: [broken] } : {},
  };
});
const met = bronze.files.flatMap(file => file.scenarios).filter(FeatureFiles.met).length;
console.error(`native identity gap: ${met - pins.length} of ${met} met scenarios have no authored pin id`);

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
