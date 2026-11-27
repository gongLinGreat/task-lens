# Task Lens

Task Lens 是一个**零依赖**的 Node.js 命令行工具，用于读取任务列表、统计各状态数量，或按状态筛选任务。

项目使用 ES Modules，仅依赖 Node.js 内置模块，不需要安装任何第三方包。

## 功能

- 从 `data/tasks.json` 读取任务
- 校验每个任务的 `title` 和 `status` 字段
- 默认输出 `todo`、`doing`、`done` 三种状态的数量及总数
- 通过 `--status` 只显示指定状态的任务
- 使用 Node.js 内置的 `node:test` 编写测试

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
done: 1
total: 4
```

只显示某一状态的任务：

```bash
npm start -- --status todo
npm start -- --status doing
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

`--status` 只接受小写的 `todo`、`doing`、`done`。传入其他值会输出错误和用法说明，并以退出码 `1` 结束。

查看帮助：

```bash
npm start -- --help
```

## 任务数据格式

任务保存在 `data/tasks.json`，内容必须是 JSON 数组。每个任务包含：

- `title`：非空字符串
- `status`：只能是 `todo`、`doing`、`done` 之一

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
    "title": "Write node:test test suite",
    "status": "todo"
  }
]
```

如果 JSON 无法解析、根节点不是数组，或任一任务的字段不合法，CLI 会输出明确的错误信息并返回退出码 `1`。

## 测试

```bash
npm test
```

测试由 Node.js 内置的 `node:test` 和 `node:assert/strict` 编写，覆盖：

- 默认任务数据读取与状态校验
- 各状态数量及总数统计
- 按状态筛选且不修改原数组
- 非法任务数据和非法 JSON 的错误处理
- CLI 参数解析
- 默认输出、`--status`、`--status=`、`--help` 及错误退出

预期结果：

```text
ℹ tests 16
ℹ pass 16
ℹ fail 0
```

测试脚本使用 `--test-isolation=none`，让多个测试文件在同一个进程中由内置测试运行器执行，不启动带管道的子进程，因此在受限环境中也能运行。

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
