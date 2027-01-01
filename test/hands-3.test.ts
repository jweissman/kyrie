import { test } from 'bun:test';
import { Hands } from '../scripts/survival/hands-asked';

test('hands 3', () => { Hands.part(3 - 1); }, 3_400_000);
