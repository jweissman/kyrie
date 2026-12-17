import { FlightMarks } from '../../web/engine/flight-marks';

// The watchdog's spec worker beats five times a second, so that its bounds, and the spec, are short (OR-9661).
FlightMarks.beat = 200;
