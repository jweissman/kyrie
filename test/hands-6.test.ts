import { test } from 'bun:test';
import { Walks } from '../scripts/survival/hands-walks';

test('walks 6', () => { for (const plays of ['keeps', 'minds'] as const) { Walks.of('hall-of-the-tree', plays, 'ogre', 30); } }, 3_400_000);
