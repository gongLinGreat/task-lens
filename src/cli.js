#!/usr/bin/env node

import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

import { STATUSES, loadTasks } from './tasks.js';
import { renderStatus, renderSummary } from './report.js';

export const USAGE = [
  'Usage: task-lens [--status <todo|doing|done>]',
  '',
  'Show task counts by status, or list tasks with one status.',
  '',
  'Options:',
  '  --status <value>  Only show tasks with this status.',
  '  -h, --help        Show this help message.',
].join('\n');

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

export function parseArgs(argv) {
  let status;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--help' || argument === '-h') {
      return { help: true, status: undefined };
    }

    if (argument === '--status') {
      if (status !== undefined) {
        throw new UsageError('The --status option can only be used once.');
      }

      const value = argv[index + 1];

      if (value === undefined || value.startsWith('-')) {
        throw new UsageError('The --status option requires a value.');
      }

      status = value;
      index += 1;
      continue;
    }

    if (argument.startsWith('--status=')) {
      if (status !== undefined) {
        throw new UsageError('The --status option can only be used once.');
      }

      status = argument.slice('--status='.length);

      if (status === '') {
        throw new UsageError('The --status option requires a value.');
      }

      continue;
    }

    throw new UsageError(`Unknown argument ${JSON.stringify(argument)}.`);
  }

  if (status !== undefined && !STATUSES.includes(status)) {
    throw new UsageError(
      `Invalid status ${JSON.stringify(status)}. Expected one of: ${STATUSES.join(', ')}.`,
    );
  }

  return { help: false, status };
}

export async function run(
  argv = process.argv.slice(2),
  { stdout = process.stdout, stderr = process.stderr, dataPath } = {},
) {
  try {
    const { help, status } = parseArgs(argv);

    if (help) {
      stdout.write(`${USAGE}\n`);
      return 0;
    }

    const tasks = await loadTasks(dataPath);
    stdout.write(
      status === undefined ? renderSummary(tasks) : renderStatus(tasks, status),
    );
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr.write(`task-lens: ${message}\n`);

    if (error instanceof UsageError) {
      stderr.write(`\n${USAGE}\n`);
    }

    return 1;
  }
}

const entryPath = process.argv[1];
const isDirectRun = entryPath !== undefined
  && pathToFileURL(path.resolve(entryPath)).href === import.meta.url;

if (isDirectRun) {
  process.exitCode = await run();
}
