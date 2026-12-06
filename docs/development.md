# Turnnote 工程说明

## 目录结构

```text
Turnnote/
├── .github/                # CI、issue 和 PR 模板、CODEOWNERS
├── apps/
│   └── desktop/
│       ├── main/           # Electron Main / Node.js
│       │   └── storage/    # MeetingStore、IPC handlers、编号 SQL migrations
│       ├── preload/        # 安全 IPC bridge
│       └── renderer/       # React + TypeScript
│           └── mock/       # dev:web 使用的内存 API
├── packages/
│   └── contracts/          # 跨进程共享类型和 IPC 通道
├── services/
│   └── asr-worker/         # Python faster-whisper sidecar
├── tests/                  # Node 测试；support/ 为测试工具
├── docs/                   # 技术文档
├── requirements.in         # Python 直接依赖
├── requirements.txt        # Python 锁定依赖（生成文件）
└── requirements-dev.txt    # Python 开发工具
```

## 环境要求

| 工具 | 版本 | 来源 |
|---|---|---|
| Node.js | 24 | `.nvmrc` |
| npm | 11 | 随 Node.js |
| Python | 3.12 | `.python-version` |

## 初始化

```bash
nvm use
npm install
python3.12 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt
```

`npm install` 会下载 Electron 二进制。下载失败时 `npm run dev` 无法启动，重新执行 `node node_modules/electron/install.js`。

## 命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动 Electron 应用 |
| `npm run dev:web` | 浏览器中运行 Renderer，使用 mock API，不需要 Electron 和 Python |
| `npm run lint` | ESLint、Prettier、ruff 检查 |
| `npm run format` | 自动修复格式 |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run test` | Node 测试 |
| `npm run test:electron` | 用 Electron Node 运行时验证原生 SQLite 加载、迁移和持久化，不打开 GUI |
| `npm run test:ui` | 在本机 Chrome（headless）中运行 dev:web，挂载真实组件做界面测试；需要 Chrome 或设置 `CHROME_PATH`，不在 CI 中运行 |
| `npm run build` | 构建到 `out/` |

`npm run lint` 和 `npm run format` 需要先激活 `.venv`。

测试和 `dev:web` 会继承 shell 里的 `NODE_ENV`。如果环境已经导出 `NODE_ENV=production`，Vite 会加载 React 生产构建，`act`、StrictMode 双挂载等开发期断言会失败；这种情况下用 `NODE_ENV=development npm test` 和 `NODE_ENV=development npm run test:ui` 运行。

测试中的 Python 解释器按顺序选择：环境变量 `TURNNOTE_PYTHON`、`.venv`、系统 `python3`。

`TURNNOTE_ASR_FAKE=1 npm run dev` 使用不加载模型的真实 Python sidecar，录音停止后自动转写。Main 使用相同的 Python 选择顺序，Windows 系统命令为 python；安装包改用 resources/asr-worker/asr-worker[.exe]。`npm test -- tests/transcription-integration.test.mjs` 验证正式 Main 的 PCM/WAV/fake sidecar/SQLite 链路，不需要麦克风、API Key 或模型。

`npm test -- tests/storage.test.mjs` 可运行指定测试。测试脚本用 esbuild 将 TypeScript 和正式 SQL migrations 构建到 out/tests，再运行 Node test runner，不使用测试专用 schema。

better-sqlite3 13 是原生生产依赖。`electron-builder` 在各目标平台按 Electron 版本和架构
执行顺序重编译；`npm run test:electron` 验证开发环境的 Electron 运行时，安装包自检验证
安装后的原生模块和 sidecar 资源布局。Node 单测不能代替这两项验收，配置与复现方式见
[安装资源与原生模块](native-packaging.md)。

Main 启动时迁移数据库、结束中断的转写/生成任务、继续未完成的删除，并按保留策略收敛未完成的音频清理。录音 header 修复已接入，未结束录音保留音频并标记 INTERRUPTED；失败不重建或静默清空数据库。

## 更新依赖

- npm：`npm install --save-exact <package>@<version>`
- Python：修改 `requirements.in`，然后重新生成锁定文件：

```bash
uv pip compile requirements.in --universal --python-version 3.12 -o requirements.txt
```

## 协作流程

1. 用 issue 模板创建任务，设置 Milestone。
2. 从 `dev` 创建分支：`feat/*`、`fix/*`、`docs/*`、`chore/*`、`test/*`。
3. Commit 格式：`type(scope): 描述`，如 `feat(storage): 新增会议表迁移`。
4. PR 目标分支为 `dev`，关联 issue，按模板填写。
5. 合并条件：CI `check` 通过、至少 1 人批准、所有 Code Owner 批准。
6. `feature → dev` 使用 squash 合并；`dev → main` 使用 merge commit，只在里程碑发布时进行。

`main` 和 `dev` 禁止直接推送和强制推送。

## 标签

标签定义在 `.github/labels.json`，修改后由管理员同步：

```bash
npm run labels:sync              # 预览
npm run labels:sync -- --apply   # 应用
```

| 前缀 | 含义 | 来源 |
|---|---|---|
| `type/` | bug、feature、task、chore | issue 模板自动添加 |
| `group/` | frontend、backend、testing、deploy | 表单「分组」自动添加 |
| `area/` | audio、asr、deepseek、database、ipc、ui、export、security、packaging、ci、docs | 表单「模块」自动添加 |
| `priority/` | P0–P3 | 表单「优先级」自动添加；bug 未选时由维护者补充 |

| 优先级 | 标准 |
|---|---|
| P0 | 主流程不可用或数据丢失，立即处理 |
| P1 | 影响当前里程碑，本周处理 |
| P2 | 当前阶段内处理 |
| P3 | 有空再做 |

PR 手动添加 `type/` 和 `area/` 标签。

## 实现约束

1. UI 通过 Preload IPC 调用 Main，不直接使用 Node.js 能力。
2. Main 负责本地副作用和状态迁移，Renderer 不拥有业务状态真相。
3. Python sidecar 只通过 JSON Lines 处理转写，不访问数据库、凭证和 DeepSeek。
4. 共享类型和 schema 放在 `packages/contracts`，禁止在多个进程重复定义协议。
5. 失败任务必须保留可恢复数据，不得用静默清理掩盖错误。
6. 新增 IPC 方法：在 `packages/contracts` 添加类型和 `invokeChannels`，Main 通过 `registerIpc` 实现，同步更新 `renderer/mock/mock-api.ts`。Preload 自动暴露。
7. IPC 运行时参数校验放在共享 invokeSchemas；状态与任务身份遵循 [W1 IPC 契约基线](ipc-contract.md)。未实现方法保持 NOT_IMPLEMENTED。契约变更同步 schema、mock 和测试，前后端各一人审核。

## 界面语言

设置顶部的「界面语言」可在中文和 English 间即时切换，沿用现有玻璃面板与胶囊按钮。
`AppSettings.uiLanguage` 通过现有 `settings.get/update` 保存到 SQLite，默认 `zh`，重启后恢复。
它与 `transcriptionLanguage` 独立，不翻译会议标题、转写、纪要正文、用户输入或 Markdown 导出内容。

Renderer 的 `i18n/catalog.ts` 以中文原文为消息键保存英文文案；组件通过 `useI18n()` 取得当前翻译和日期区域。
动态文案使用参数插值；需要存入组件状态的提示使用 `message()` 保存消息键和参数，在显示时翻译，避免切换后残留旧语言。
只把产品文案传给翻译函数，会议内容、自定义服务商名称和设备原始名称直接显示。
新增文案需同时提供英文及相同的插值参数，交互控件的无障碍名称、提示和状态文字也要覆盖。

`tests/i18n.test.mjs` 检查消息参数和错误文案，`tests/language-startup.test.mjs` 检查启动恢复与旧响应竞争，
`tests/ui/language-switch.test.mjs` 用真实 Chrome 验证切换、录音连续性、草稿保留、保存失败和窄窗口布局；
旧数据库升级、设置原子校验与重开持久化由 `tests/storage.test.mjs` 验证。
