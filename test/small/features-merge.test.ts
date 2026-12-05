import { describe, expect, test } from 'bun:test';
import { FeaturesMerge } from '../../scripts/landing/features-merge';

const catalog = (rows: Record<string, string>) => JSON.stringify({
  pins: { files: {}, describes: {} }, rows, byPrefix: {},
});
const rowsOf = (text: string) => (JSON.parse(text) as { rows: Record<string, string> }).rows;

describe('the features.json merge driver', () => {
  test('two sides adding different keys union cleanly, sorted', () => {
    const merged = FeaturesMerge.text(catalog({ 'OR-1': 'a' }), catalog({ 'OR-1': 'a', 'OR-3': 'c' }),
      catalog({ 'OR-1': 'a', 'OR-2': 'b' }));
    expect(rowsOf(merged)).toEqual({ 'OR-1': 'a', 'OR-2': 'b', 'OR-3': 'c' });
    expect(Object.keys(rowsOf(merged))).toEqual(['OR-1', 'OR-2', 'OR-3']);
  });
  test('the same key set differently keeps ours, main\'s value in a rebase', () => {
    const merged = FeaturesMerge.text(catalog({}), catalog({ 'OR-5': 'main' }), catalog({ 'OR-5': 'branch' }));
    expect(rowsOf(merged)).toEqual({ 'OR-5': 'main' });
  });
  test('a key one side changed or removed follows that side', () => {
    const merged = FeaturesMerge.text(catalog({ 'OR-1': 'a', 'OR-2': 'b' }), catalog({ 'OR-1': 'a', 'OR-2': 'b' }),
      catalog({ 'OR-1': 'z' }));
    expect(rowsOf(merged)).toEqual({ 'OR-1': 'z' });
  });
});
