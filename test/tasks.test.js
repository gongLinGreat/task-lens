import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_DATA_PATH,
  STATUSES,
  TaskDataError,
  countTasksByStatus,
  filterTasksByStatus,
  loadTasks,
} from '../src/tasks.js';

const fixtureTasks = [
  { title: 'Plan release', status: 'todo' },
  { title: 'Write docs', status: 'todo' },
  { title: 'Build CLI', status: 'doing' },
  { title: 'Ship v1', status: 'done' },
];

test('loads the default task data and validates every status', async () => {
  const tasks = await loadTasks();

  assert.ok(tasks.length > 0);
  assert.equal(DEFAULT_DATA_PATH, path.resolve('data/tasks.json'));

  for (const task of tasks) {
    assert.ok(STATUSES.includes(task.status));
  }
});

test('counts tasks for each status and the total', () => {
  assert.deepEqual(countTasksByStatus(fixtureTasks), {
    todo: 2,
    doing: 1,
    done: 1,
    total: 4,
  });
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

test('rejects an unsupported task status', () => {
  assert.throws(
    () => countTasksByStatus([{ title: 'Blocked task', status: 'blocked' }]),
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
