import {
  countTasksByStatus,
  filterTasksByStatus,
} from './tasks.js';

export function renderSummary(tasks) {
  const counts = countTasksByStatus(tasks);

  return [
    `todo: ${counts.todo}`,
    `doing: ${counts.doing}`,
    `done: ${counts.done}`,
    `total: ${counts.total}`,
    '',
  ].join('\n');
}

export function renderStatus(tasks, status) {
  const matchingTasks = filterTasksByStatus(tasks, status);
  const lines = [`${status} (${matchingTasks.length})`];

  if (matchingTasks.length === 0) {
    lines.push('No matching tasks.');
  } else {
    lines.push(...matchingTasks.map((task) => `- ${task.title}`));
  }

  return `${lines.join('\n')}\n`;
}
