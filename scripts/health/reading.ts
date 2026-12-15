import { HealthPace, type Pace } from './pace';
import { Hypotheses, type Judged } from './hypotheses';
import { PerformanceSynthesis, type PerformanceRow } from './performance';

// What the health page reads of the repository beyond its snapshot: the performance measures against their targets,
// the register's pace (one pass of git's log over the registers' history, about three seconds) and the hypotheses
// judged. Given to the page (HealthReport.render), so that a spec of the page's words reads none of it (OR-8706: the
// pace's history had been three of project-health's three and a half seconds).
export interface HealthReading { performance(): PerformanceRow[]; pace(date: string): Pace; hypotheses(): Judged[] }
export class RepositoryReading implements HealthReading {
  constructor(private readonly root: string) {}
  performance(): PerformanceRow[] { return PerformanceSynthesis.rows(this.root); }
  pace(date: string): Pace { return HealthPace.read(this.root, date); }
  hypotheses(): Judged[] { return Hypotheses.judged(this.root); }
}
