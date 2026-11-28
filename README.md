# Task Lens

Task Lens 是一个**零依赖**的 Node.js 命令行工具，用于读取任务列表、统计各状态数量，或按状态筛选任务。

项目使用 ES Modules，仅依赖 Node.js 内置模块，不需要安装任何第三方包。

## 功能

- 从 `data/tasks.json` 读取任务
- 校验每个任务的 `title` 和 `status` 字段
- 默认输出 `todo`、`doing`、`blocked`、`done` 四种状态的数量及总数
- 通过 `--status` 只显示指定状态的任务
- 通过 `--summary-only` 强制只输出各项数量，不显示任务明细
- 使用 Node.js 内置的 `node:test` 编写测试

## 状态说明

任务支持四种状态：

| 状态 | 含义 |
| --- | --- |
| `todo` | 待开始 |
| `doing` | 进行中 |
| `blocked` | 当前无法继续，需要等待外部条件 |
| `done` | 已完成 |

四种状态同等参与默认汇总、`--summary-only` 输出和 `--status` 筛选；默认汇总按 `todo`、`doing`、`blocked`、`done` 的顺序输出。

## 环境要求

- Node.js **24 或更高版本**（已在 Node.js v26.13.0 验证）
- npm（随 Node.js 一起安装）

## 安装

将项目放到本地后进入项目目录：

```bash
cd task-lens
```

**无需执行 `npm install`。** 本项目没有 `dependencies` 或 `devDependencies`，也不需要 `node_modules`。

可以用以下命令确认 Node.js 版本：

```bash
node --version
```

## 运行

默认统计所有状态的数量和总数：

```bash
npm start
```

输出：

```text
todo: 2
doing: 1
blocked: 1
done: 1
total: 5
```

只显示某一状态的任务：

```bash
npm start -- --status todo
npm start -- --status doing
npm start -- --status blocked
npm start -- --status done
```

也可以使用等号形式：

```bash
npm start -- --status=done
```

例如 `doing`：

```text
doing (1)
- Build zero-dependency CLI
```

`--status` 只接受小写的 `todo`、`doing`、`blocked`、`done`。传入其他值会输出错误和用法说明，并以退出码 `1` 结束。

### 只输出数量

使用 `--summary-only` 可以强制只输出 `todo`、`doing`、`blocked`、`done` 和 `total` 的数量，不显示任何任务明细：

```bash
npm start -- --summary-only
```

输出：

```text
todo: 2
doing: 1
blocked: 1
done: 1
total: 5
```

由于默认输出本身就不含任务明细，单独使用 `--summary-only` 时结果与默认完全一致；该参数主要用于与 `--status` 组合时压制任务标题。

与 `--status` 同时使用时，`--status` 仍会校验取值是否合法，但摘要始终包含全部状态，因此不会列出该状态的任务标题：

```bash
npm start -- --status doing --summary-only
```

输出：

```text
todo: 2
doing: 1
blocked: 1
done: 1
total: 5
```

`--summary-only` 是布尔开关，不接受取值。写成 `--summary-only=1` 会被当作未知参数并报错。

查看帮助：

```bash
npm start -- --help
```

## 任务数据格式

任务保存在 `data/tasks.json`，内容必须是 JSON 数组。每个任务包含：

- `title`：非空字符串
- `status`：只能是 `todo`、`doing`、`blocked`、`done` 之一
- `reason`：可选，若存在必须是非空字符串；不参与统计，也不显示在输出中

示例：

```json
[
  {
    "title": "Draft project README",
    "status": "done"
  },
  {
    "title": "Build zero-dependency CLI",
    "status": "doing"
  },
  {
    "title": "Wait for sandbox API credentials",
    "status": "blocked",
    "reason": "Waiting for the infra team to issue a token"
  },
  {
    "title": "Write node:test test suite",
    "status": "todo"
  }
]
```

`blocked` 任务建议附带一个 `reason` 字段说明阻塞原因，这是团队约定。该字段是可选的：缺了不影响读取，但一旦出现就必须是非空字符串，否则整份数据会被判为非法。它不参与统计，也不会显示在输出里。

如果 JSON 无法解析、根节点不是数组，或任一任务的字段不合法，CLI 会输出明确的错误信息并返回退出码 `1`。

## 测试

```bash
npm test
```

测试由 Node.js 内置的 `node:test` 和 `node:assert/strict` 编写，覆盖：

- 默认任务数据读取与状态校验
- 各状态数量及总数统计
- 摘要按 `todo`、`doing`、`blocked`、`done` 的顺序输出
- 按状态筛选且不修改原数组，含 `blocked`
- 非法任务数据和非法 JSON 的错误处理
- CLI 参数解析
- 默认输出、`--status`、`--status=`、`--help` 及错误退出
- `--summary-only` 的参数解析，以及与 `--status` 的组合
- `--summary-only` 只输出各项计数、压制任务明细，且非法状态仍然报错
- `--status blocked` 只列出阻塞任务
- `reason` 字段的软校验：可选，但出现时必须是字符串

预期结果是全部通过：`fail` 为 `0`，`pass` 与 `tests` 相等。具体测试数量随测试增删变化，本文档不再固定该数字。

测试脚本使用 `--test-isolation=none`，让多个测试文件在同一个进程中由内置测试运行器执行，不启动带管道的子进程，因此在受限环境中也能运行。

`test/cli.test.js` 直接以 `data/tasks.json` 作为端到端夹具，其中的计数与明细断言是精确匹配的；修改示例数据后需要同步更新这些断言。

## 兼容性说明

1.1.0 起 `blocked` 是合法状态，因此：

- `--status blocked` 由「报错并以退出码 `1` 结束」变为「正常列出阻塞任务并以退出码 `0` 结束」。依赖旧行为做参数校验的脚本，需要改用真正非法的取值（例如 `archived`）。
- 默认输出与 `--summary-only` 输出都多了一行 `blocked: …`，`total` 也随之包含阻塞任务；按行或按字段数解析输出的消费者需要同步更新。
- 任务记录新增了可选的 `reason` 约定（见「任务数据格式」），不影响旧数据的读取；但此前 `reason` 会被完全忽略，现在若它存在且不是非空字符串，整份数据会被判为非法。

## 项目结构

```text
task-lens/
├── data/
│   └── tasks.json       # 示例任务数据
├── src/
│   ├── cli.js           # 参数解析、CLI 入口
│   ├── report.js        # 文本输出格式
│   └── tasks.js         # 读取、校验、统计、筛选
├── test/
│   ├── cli.test.js      # CLI 测试
│   └── tasks.test.js    # 任务逻辑测试
├── package.json
└── README.md
```

## 可用脚本

| 命令 | 说明 |
| --- | --- |
| `npm start` | 运行 CLI |
| `npm test` | 运行内置测试套件 |
