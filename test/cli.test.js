import assert from 'node:assert/strict';
import test from 'node:test';

import { UsageError, parseArgs, run } from '../src/cli.js';

function createOutput() {
  let value = '';

  return {
    get value() {
      return value;
    },
    write(chunk) {
      value += chunk;
      return true;
    },
  };
}

async function runCli(...args) {
  const stdout = createOutput();
  const stderr = createOutput();
  const exitCode = await run(args, { stdout, stderr });

  return {
    exitCode,
    stdout: stdout.value,
    stderr: stderr.value,
  };
}

test('parses no arguments as the default summary mode', () => {
  assert.deepEqual(parseArgs([]), { help: false, status: undefined });
});

test('parses both supported --status forms', () => {
  assert.deepEqual(parseArgs(['--status', 'todo']), {
    help: false,
    status: 'todo',
  });
  assert.deepEqual(parseArgs(['--status=done']), {
    help: false,
    status: 'done',
  });
});

test('rejects invalid, missing, and repeated status options', () => {
  assert.throws(() => parseArgs(['--status', 'blocked']), UsageError);
  assert.throws(() => parseArgs(['--status']), UsageError);
  assert.throws(
    () => parseArgs(['--status', 'todo', '--status', 'done']),
    UsageError,
  );
  assert.throws(() => parseArgs(['--verbose']), UsageError);
});

test('CLI prints counts for all statuses and the total by default', async () => {
  const result = await runCli();

  assert.equal(result.exitCode, 0);
  assert.equal(
    result.stdout,
    'todo: 2\ndoing: 1\ndone: 1\ntotal: 4\n',
  );
  assert.equal(result.stderr, '');
});

test('CLI --status lists only matching tasks', async () => {
  const result = await runCli('--status', 'doing');

  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'doing (1)\n- Build zero-dependency CLI\n');
  assert.doesNotMatch(result.stdout, /Draft project README/);
  assert.doesNotMatch(result.stdout, /Write node:test test suite/);
});

test('CLI supports --status=<value>', async () => {
  const result = await runCli('--status=done');

  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'done (1)\n- Draft project README\n');
});

test('CLI exits with an error for an invalid status', async () => {
  const result = await runCli('--status', 'blocked');

  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /Invalid status "blocked"/);
  assert.match(result.stderr, /Usage: task-lens/);
  assert.equal(result.stdout, '');
});

test('CLI --help prints usage and exits successfully', async () => {
  const result = await runCli('--help');

  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /^Usage: task-lens/);
  assert.match(result.stdout, /--status <value>/);
});
