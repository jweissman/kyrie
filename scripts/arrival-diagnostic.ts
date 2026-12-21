import { EconomyLoop } from './economy-loop';
import { QuantityCaution } from './quantity/caution';
import { QuantityTrace } from './quantity/expedition-trace';
const original = QuantityCaution.away.bind(QuantityCaution);
const arrivals = new WeakMap();
QuantityCaution.away = (s, beyond, at) => {
  const actual = arrivals.get(at.met);
  if (actual && process.argv[2] === 'remembered') at.arrival = actual;
  const away = original(s, beyond, at);
  arrivals.set(at.met, at.arrival);
  if (away) console.log('CHOOSE', QuantityTrace.trip, at.arrival.room, [...at.arrival.bands].join(','), beyond.join(','), away);
  return away;
};
console.log('RUN', process.argv[2]);
QuantityTrace.on = true;
const play = await EconomyLoop.trips('s0', 7);
console.log('COINS', play.returns.map(r => r.coin).join(','), JSON.stringify(play.trips.map(t => t.approach)));
