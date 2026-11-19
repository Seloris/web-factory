// Runs a command and prints only what an agent needs: OK or FAILED, the exit code, and the summary
// and error lines of its output (one line of context each side), capped; a failure with no such
// line prints its last lines. For a session without the Agent tool, in place of `runner`.
// Usage: node quiet.mjs {command…} (one argument: a command string; several: joined, each quoted
// when it holds a space). Exits with the command's code.
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MATCH = /error|fail|warn|not ok|×|✗|✖/i;
const SUMMARY = /^\s*[#ℹ]\s*(tests|suites|pass|fail|cancelled|skipped|todo)\b|^\s*(tests?|test suites?):|\b\d+\s+(tests?|passed|passing|failed|failing|errors?|warnings?)\b/i;
const PASSED = /^\s*(ok \d|✓|✔|√|PASS\b)/; // a passing test's name may hold "error": noise
const CAP = 60;
const TAIL = 20;
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;

export function quiet(output, code) {
  const lines = output.replace(ANSI, "").split(/\r?\n/).map((l) => l.trimEnd());
  while (lines.length && !lines.at(-1)) lines.pop();
  const head = code === 0 ? "OK · exit 0" : `FAILED · exit ${code}`;
  const keep = new Set();
  lines.forEach((l, i) => {
    if (SUMMARY.test(l)) keep.add(i);
    else if (MATCH.test(l) && !PASSED.test(l)) [i - 1, i, i + 1].forEach((j) => j >= 0 && j < lines.length && lines[j] && keep.add(j));
  });
  let body = [...keep].sort((a, b) => a - b).map((i) => lines[i]);
  if (code === 0 && body.every((l) => SUMMARY.test(l))) body = []; // a pass: only its warnings matter
  if (code !== 0 && !body.some((l) => MATCH.test(l) && !SUMMARY.test(l))) body = lines.slice(-TAIL);
  if (body.length > CAP) body = [...body.slice(0, CAP), `… ${body.length - CAP} more lines`, ...body.slice(CAP).filter((l) => SUMMARY.test(l))];
  return [head, ...body].join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error("usage: node quiet.mjs {command…}");
    process.exit(2);
  }
  // shortcut: an argument holding a double quote is passed as is; give such a command as one string
  const command = args.length === 1 ? args[0] : args.map((a) => (/[\s&|<>^()$`;]/.test(a) ? `"${a}"` : a)).join(" ");
  // the wrapper must never become a way around the push denial of a session's allowlist
  if (/\bgit\b(\s+-\S+(\s+[^-\s]\S*)?)*\s+push\b/.test(command)) {
    console.error("FAILED · refused: quiet.mjs never runs git push");
    process.exit(2);
  }
  const r = spawnSync(`(${command}) 2>&1`, { shell: true, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const code = r.error ? 1 : (r.status ?? 1);
  console.log(quiet(r.error ? String(r.error.message) : r.stdout ?? "", code));
  process.exit(code);
}
