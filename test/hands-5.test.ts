import { test } from 'bun:test';
import { Walks } from '../scripts/survival/hands-walks';

test('walks 5', () => { for (const plays of ['keeps', 'minds'] as const) { Walks.of('hall-of-the-tree', plays, 'slinger', 30); } }, 3_400_000);
