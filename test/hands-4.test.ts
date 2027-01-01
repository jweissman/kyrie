import { test } from 'bun:test';
import { Hands } from '../scripts/survival/hands-asked';

test('hands 4', () => { Hands.part(4 - 1); }, 3_400_000);
