import { expect } from 'bun:test';
import type { Journey } from '../../src/session/journey';
import { WhyCommand } from '../../src/cli/why-command';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { StockOpenings } from '../../src/world/stock-openings';
import { readFileSync } from 'node:fs';

export const script = readFileSync('data/openings/oubliette/opening.scene', 'utf8').split('\n');
export const written = await StockOpenings.written(NodeBundleSource.shared, 'oubliette');

// Inspect the played commands against the original script, through world substitutions and lowering.
export async function inspected(j: Journey) {
  const origins = await WhyCommand.script(j);
  const reports = await Promise.all(j.campaign.history.map((e, i) => WhyCommand.report(j, e, i, { script: origins })));
  const lines = reports.flat().map(line => ({ line, row: script[Number(/opening\.scene:(\d+)/.exec(line)?.[1]) - 1] }));
  const at = (kind: string) => lines.filter(l => l.line.trimStart().startsWith(kind)).map(l => l.row);
  expect(at('act:')).toContainEqual(expect.stringContaining('* Strike a match'));
  expect(at('act:')).toContainEqual(expect.stringContaining('[id wenna_out]'));
  expect(at('resolved:')).toContainEqual(expect.stringContaining('core captain:'));
  expect(at('advanced:')).toContainEqual(expect.stringMatching(/done when|turn:/));
}
