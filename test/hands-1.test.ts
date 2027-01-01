import { test } from 'bun:test';
import { Hands } from '../scripts/survival/hands-asked';

test('hands 1', () => { Hands.part(0); }, 3_400_000);
