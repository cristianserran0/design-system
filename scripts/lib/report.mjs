/* How a check answers. In words, for a person (the default), or with --json as
   one object on stdout, for a program (output.schema.json):

     { check, version, status, summary, violations, notes }

   And by its exit code, which tells the three cases apart:
     0  passed      nothing breaks a rule
     1  violations  something does: read `violations`
     2  error       the check itself could not run, so it says nothing about the
                    code: a wrong argument, no browser, a failed self-test. Read
                    `error`: { code, message, fix } */
import { VERSION } from './system.mjs';

export function reporter(check, usage, { flags = [] } = {}) {
  const given = process.argv.slice(2), json = given.includes('--json');
  const args = given.filter((a) => !a.startsWith('--'));
  const print = (o) => process.stdout.write(JSON.stringify({ check, version: VERSION, ...o }, null, 2) + '\n');
  const api = {
    json, args,
    /** For a person only. */
    say: (...line) => { if (!json) console.log(...line); },
    complain: (...line) => { if (!json) console.error(...line); },
    /** The check could not run. `words` is what a person reads, if not the message and the fix. */
    error(code, message, fix, words) {
      if (json) print({ status: 'error', error: { code, message, fix }, violations: [], notes: [] });
      else console.error(words || `${message}\n${fix}`);
      process.exit(2);
    },
    /** It ran. */
    done({ summary = {}, violations = [], notes = [] }) {
      if (json) print({ status: violations.length ? 'violations' : 'passed', summary, violations, notes });
      // (not process.exit: a long answer into a pipe would be cut)
      process.exitCode = violations.length ? 1 : 0;
    },
  };
  // A crash is the check's fault, not the code's: Node would exit with 1, which
  // here means violations.
  const crashed = (e) => api.error('crashed', String((e && e.message) || e), 'This is a fault in the check, in csds/scripts/, not in the code it reads.', String((e && e.stack) || e));
  process.on('uncaughtException', crashed);
  process.on('unhandledRejection', crashed);
  const odd = given.filter((a) => a.startsWith('--') && a !== '--json' && !flags.includes(a));
  if (odd.length) api.error('bad-argument', `Unknown option ${odd.join(', ')}.`, usage);
  return api;
}
