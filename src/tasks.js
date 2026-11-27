import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Order matters: STATUSES also drives the summary line order in report.js.
export const STATUSES = Object.freeze(['todo', 'doing', 'blocked', 'done']);

export const DEFAULT_DATA_PATH = fileURLToPath(
  new URL('../data/tasks.json', import.meta.url),
);

export class TaskDataError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'TaskDataError';
  }
}

export function assertStatus(status) {
  if (!STATUSES.includes(status)) {
    throw new TaskDataError(
      `Unknown status ${JSON.stringify(status)}. Expected one of: ${STATUSES.join(', ')}.`,
    );
  }
}

export function validateTasks(tasks) {
  if (!Array.isArray(tasks)) {
    throw new TaskDataError('Task data must be a JSON array.');
  }

  tasks.forEach((task, index) => {
    const label = `Task at index ${index}`;

    if (task === null || typeof task !== 'object' || Array.isArray(task)) {
      throw new TaskDataError(`${label} must be an object.`);
    }

    if (typeof task.title !== 'string' || task.title.trim() === '') {
      throw new TaskDataError(
        `${label} must have a non-empty "title" string.`,
      );
    }

    if (!STATUSES.includes(task.status)) {
      throw new TaskDataError(
        `${label} has invalid "status" ${JSON.stringify(task.status)}. Expected one of: ${STATUSES.join(', ')}.`,
      );
    }

    if (
      Object.hasOwn(task, 'reason') &&
      (typeof task.reason !== 'string' || task.reason.trim() === '')
    ) {
      throw new TaskDataError(
        `${label} must have a non-empty "reason" string when "reason" is present.`,
      );
    }
  });

  return tasks;
}

export async function loadTasks(filePath = DEFAULT_DATA_PATH) {
  let contents;

  try {
    contents = await readFile(filePath, 'utf8');
  } catch (error) {
    throw new TaskDataError(`Could not read task data at ${filePath}.`, {
      cause: error,
    });
  }

  let data;

  try {
    data = JSON.parse(contents);
  } catch (error) {
    throw new TaskDataError(`Task data at ${filePath} is not valid JSON.`, {
      cause: error,
    });
  }

  return validateTasks(data);
}

export function countTasksByStatus(tasks) {
  validateTasks(tasks);

  const counts = {};

  for (const status of STATUSES) {
    counts[status] = 0;
  }

  counts.total = tasks.length;

  for (const task of tasks) {
    counts[task.status] += 1;
  }

  return counts;
}

export function filterTasksByStatus(tasks, status) {
  validateTasks(tasks);
  assertStatus(status);

  return tasks.filter((task) => task.status === status);
}
