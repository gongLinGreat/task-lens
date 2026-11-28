import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_DATA_PATH,
  STATUSES,
  TaskDataError,
  countTasksByStatus,
  filterTasksByStatus,
  loadTasks,
  validateTasks,
} from '../src/tasks.js';
import { renderSummary } from '../src/report.js';

const fixtureTasks = [
  { title: 'Plan release', status: 'todo' },
  { title: 'Write docs', status: 'todo' },
  { title: 'Build CLI', status: 'doing' },
  { title: 'Await credentials', status: 'blocked' },
  { title: 'Ship v1', status: 'done' },
];

test('loads the default task data and validates every status', async () => {
  const tasks = await loadTasks();

  assert.ok(tasks.length > 0);
  assert.equal(
    DEFAULT_DATA_PATH,
    fileURLToPath(new URL('../data/tasks.json', import.meta.url)),
  );

  for (const task of tasks) {
    assert.ok(STATUSES.includes(task.status));
  }
});

test('counts tasks for each status and the total', () => {
  assert.deepEqual(countTasksByStatus(fixtureTasks), {
    todo: 2,
    doing: 1,
    blocked: 1,
    done: 1,
    total: 5,
  });
});

test('counts every known status as an integer', () => {
  const counts = countTasksByStatus(fixtureTasks);

  for (const status of STATUSES) {
    assert.ok(Number.isInteger(counts[status]), `${status} count is an integer`);
    assert.ok(counts[status] >= 0, `${status} count is not negative`);
  }
});

test('shows blocked: 0 and the correct total when no task is blocked', () => {
  const tasks = [{ title: 'Plan release', status: 'todo' }];

  assert.deepEqual(countTasksByStatus(tasks), {
    todo: 1,
    doing: 0,
    blocked: 0,
    done: 0,
    total: 1,
  });
  assert.equal(
    renderSummary(tasks),
    'todo: 1\ndoing: 0\nblocked: 0\ndone: 0\ntotal: 1\n',
  );
});

test('filters tasks by status without changing the input array', () => {
  const original = structuredClone(fixtureTasks);
  const doing = filterTasksByStatus(fixtureTasks, 'doing');

  assert.deepEqual(
    doing.map((task) => task.title),
    ['Build CLI'],
  );
  assert.deepEqual(fixtureTasks, original);
});

test('returns an empty list when no task has the requested status', () => {
  assert.deepEqual(filterTasksByStatus([fixtureTasks[0]], 'done'), []);
});

test('filters tasks by the blocked status', () => {
  const original = structuredClone(fixtureTasks);
  const blocked = filterTasksByStatus(fixtureTasks, 'blocked');

  assert.deepEqual(
    blocked.map((task) => task.title),
    ['Await credentials'],
  );
  assert.deepEqual(fixtureTasks, original);
});

test('counts and filters multiple blocked tasks in input order', () => {
  const tasks = [
    { title: 'Await credentials', status: 'blocked' },
    { title: 'Ship v1', status: 'done' },
    { title: 'Await approval', status: 'blocked' },
  ];
  const original = structuredClone(tasks);

  assert.deepEqual(countTasksByStatus(tasks), {
    todo: 0,
    doing: 0,
    blocked: 2,
    done: 1,
    total: 3,
  });

  const blocked = filterTasksByStatus(tasks, 'blocked');

  assert.deepEqual(
    blocked.map((task) => task.title),
    ['Await credentials', 'Await approval'],
  );
  assert.deepEqual(tasks, original);
});

test('rejects an unsupported task status', () => {
  assert.throws(
    () => countTasksByStatus([{ title: 'Archived task', status: 'archived' }]),
    (error) => error instanceof TaskDataError && /invalid "status"/.test(error.message),
  );
});

test('rejects malformed task records', () => {
  assert.throws(
    () => countTasksByStatus([{ title: '', status: 'todo' }]),
    /non-empty "title"/,
  );
  assert.throws(
    () => countTasksByStatus([{ title: 'Missing status' }]),
    /invalid "status"/,
  );
  assert.throws(() => countTasksByStatus({}), /must be a JSON array/);
});

test('loads tasks from a custom file path', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'task-lens-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const filePath = path.join(directory, 'tasks.json');
  await writeFile(
    filePath,
    JSON.stringify([{ title: 'Custom task', status: 'doing' }]),
    'utf8',
  );

  assert.deepEqual(await loadTasks(filePath), [
    { title: 'Custom task', status: 'doing' },
  ]);
});

test('loads task data that uses the blocked status', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'task-lens-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const tasks = [
    { title: 'Await keys', status: 'blocked', reason: 'awaiting infra' },
  ];
  const filePath = path.join(directory, 'tasks.json');
  await writeFile(filePath, JSON.stringify(tasks), 'utf8');

  assert.deepEqual(await loadTasks(filePath), tasks);
});

test('accepts a reason on any status when it is a non-empty string', () => {
  assert.doesNotThrow(() =>
    validateTasks([
      { title: 'Await keys', status: 'blocked', reason: 'awaiting infra' },
      { title: 'Plan schema', status: 'todo', reason: 'needs design first' },
    ]),
  );
});

test('rejects a reason that is present but not a non-empty string', () => {
  const invalidReasons = [42, '', '   ', null];

  for (const reason of invalidReasons) {
    assert.throws(
      () => validateTasks([{ title: 'Await keys', status: 'blocked', reason }]),
      (error) =>
        error instanceof TaskDataError &&
        /non-empty "reason"/.test(error.message),
      `rejected reason ${JSON.stringify(reason)}`,
    );
  }
});

test('reports helpful errors for unreadable or invalid JSON files', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'task-lens-'));
  t.after(() => rm(directory, { recursive: true, force: true }));

  const invalidPath = path.join(directory, 'invalid.json');
  await writeFile(invalidPath, '{ not json', 'utf8');

  await assert.rejects(loadTasks(invalidPath), /not valid JSON/);
  await assert.rejects(
    loadTasks(path.join(directory, 'missing.json')),
    /Could not read task data/,
  );
});
