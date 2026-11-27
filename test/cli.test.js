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
  assert.deepEqual(parseArgs([]), {
    help: false,
    status: undefined,
    summaryOnly: false,
  });
});

test('parses both supported --status forms', () => {
  assert.deepEqual(parseArgs(['--status', 'todo']), {
    help: false,
    status: 'todo',
    summaryOnly: false,
  });
  assert.deepEqual(parseArgs(['--status=done']), {
    help: false,
    status: 'done',
    summaryOnly: false,
  });
});

test('parses --summary-only alone and combined with --status', () => {
  assert.deepEqual(parseArgs(['--summary-only']), {
    help: false,
    status: undefined,
    summaryOnly: true,
  });
  assert.deepEqual(parseArgs(['--summary-only', '--status', 'doing']), {
    help: false,
    status: 'doing',
    summaryOnly: true,
  });
  assert.deepEqual(parseArgs(['--status=done', '--summary-only']), {
    help: false,
    status: 'done',
    summaryOnly: true,
  });
  assert.deepEqual(parseArgs(['--summary-only', '--summary-only']), {
    help: false,
    status: undefined,
    summaryOnly: true,
  });
});

test('rejects a value attached to --summary-only', () => {
  assert.throws(() => parseArgs(['--summary-only=1']), UsageError);
});

test('rejects invalid, missing, and repeated status options', () => {
  assert.throws(() => parseArgs(['--status', 'archived']), UsageError);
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
    'todo: 2\ndoing: 1\nblocked: 1\ndone: 1\ntotal: 5\n',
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

test('CLI --summary-only prints only the summary counts', async () => {
  const result = await runCli('--summary-only');

  assert.equal(result.exitCode, 0);
  assert.equal(
    result.stdout,
    'todo: 2\ndoing: 1\nblocked: 1\ndone: 1\ntotal: 5\n',
  );
  assert.doesNotMatch(result.stdout, /- /);
  assert.equal(result.stderr, '');
});

test('CLI --summary-only suppresses --status task details', async () => {
  const result = await runCli('--status', 'doing', '--summary-only');

  assert.equal(result.exitCode, 0);
  assert.equal(
    result.stdout,
    'todo: 2\ndoing: 1\nblocked: 1\ndone: 1\ntotal: 5\n',
  );
  assert.doesNotMatch(result.stdout, /Build zero-dependency CLI/);
});

test('parses the blocked status in both forms', () => {
  assert.deepEqual(parseArgs(['--status', 'blocked']), {
    help: false,
    status: 'blocked',
    summaryOnly: false,
  });
  assert.deepEqual(parseArgs(['--status=blocked']), {
    help: false,
    status: 'blocked',
    summaryOnly: false,
  });
});

test('CLI --summary-only still validates --status values', async () => {
  const result = await runCli('--summary-only', '--status', 'archived');

  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /Invalid status "archived"/);
  assert.equal(result.stdout, '');
});

test('CLI exits with an error for an invalid status', async () => {
  const result = await runCli('--status', 'archived');

  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /Invalid status "archived"/);
  assert.match(result.stderr, /Usage: task-lens/);
  assert.equal(result.stdout, '');
});

test('CLI --status blocked lists only blocked tasks', async () => {
  const result = await runCli('--status', 'blocked');

  assert.equal(result.exitCode, 0);
  assert.equal(
    result.stdout,
    'blocked (1)\n- Wait for sandbox API credentials\n',
  );
});

test('CLI --help prints usage and exits successfully', async () => {
  const result = await runCli('--help');

  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /^Usage: task-lens/);
  assert.match(result.stdout, /--status <value>/);
  assert.match(result.stdout, /todo\|doing\|blocked\|done/);
  assert.match(result.stdout, /--summary-only/);
});
