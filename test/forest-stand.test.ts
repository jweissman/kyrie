import { expect, it } from 'bun:test';
import { ForestRoad } from '../src/topology/road/forest-road';
import { Standing } from './support/standing';

// By itself, since so long a place takes some seconds to lay (DR-756, DR-757).
it('nothing that stands on the forest road is gone through by whoever walks there', () => {
  expect(Standing.through(ForestRoad.laid('one'))).toEqual([]);
}, 20000);
