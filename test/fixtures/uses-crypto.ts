// A script that names node:crypto, as Deem's command line does (test/small/engine-prebuilt).
import { randomUUID } from 'node:crypto';
export const made = randomUUID();
