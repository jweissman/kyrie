import { test } from 'bun:test';
import { Hands } from '../scripts/survival/hands-asked';

test('hands 2', () => { Hands.part(2 - 1); }, 3_400_000);
