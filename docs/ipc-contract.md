# W1 IPC 契约基线（#3）

本文件定义可供前后端并行开发的 v1 契约。类型、白名单和运行时 schema 的事实源分别是 `packages/contracts/src/contracts.ts`、`schemas/index.ts`；状态启动条件共用 `lifecycle.ts`。这是工程冻结候选，正式冻结仍须前端、后端各一人在 PR 留下审核记录；自动化检查不替代人工审核。

## 调用和所有权

- Renderer 仅使用 `window.turnnote`。Preload 通过 `createInvokeApi` 构造白名单，不暴露任意 invoke、文件路径或凭证读取入口。
- Main 在调用 handler 前执行共享 schema 校验；无效参数返回 `INVALID_INPUT`，合法但尚未实现的方法返回 `NOT_IMPLEMENTED`。
- Main 只接收窗口主 frame 的请求，阻止页面导航和新窗口。窗口保持 `contextIsolation=true`、`sandbox=true`、`nodeIntegration=false`。
- 所有业务调用返回 `Result<T>`；预期错误使用共享安全错误目录，未知异常返回 `INTERNAL`。不得向 Renderer 或日志输出底层异常、路径、API Key 和会议正文。
- 错误文案和恢复分类由共享 `errorMessages` / `errorRecovery` 定义；AI 错误统一为 `AI_*`。历史错误码由数据库迁移 6 转换，未知错误或历史文本不直接展示。参见 [错误处理](error-handling.md)。
- `loopback.enable/disable` 是第三方库固定通道，不返回 `Result`；Electron 中固定通道已接入库的平台初始化，并增加主 frame 校验及安全的采集拒绝结果。浏览器 mock 中为空操作。
- 本地状态和副作用归 Main；Python 不接触数据库、凭证和 DeepSeek。数据库提交完成后再发布事件。

## 状态、取消和失败

| 入口 | 成功返回／状态 | 失败或取消边界 |
|---|---|---|
| `meetings.create` | `created` | 标题为空或超限拒绝 |
| `recording.start` | `recording`，带 `activeJobId` | 一场会议可以录多段：第一段（`created`），或暂停后继续、对已有转写追加的下一段（`captured` / `transcribed` / `ready`，以及转写或生成失败后）。正在录音、转写、生成，或有失败的录音（须先丢弃）时返回 `INVALID_STATE`；一个活动任务 |
| `recording.appendChunk` | `null` | 只接受正在录音会议的 PCM16；失败后 Renderer 停止轨道并调用 `recording.fail` |
| `recording.stop` | 固定返回已提交的 `captured` 快照 | WAV finalize 完成后提交；随后 Main 自动启动转写，用事件报告 `transcribing`，不在响应中混用两种状态 |
| `recording.cancel` | 文件清理完成后返回录音前的状态 | 允许录音中或失败阶段为 recording；只丢弃这一段（最新的一段），已有转写、纪要和之前各段音频保持。第一段回到 `created`；追加的一段回到 `captured`（还有待转写的音频）、`ready`（有纪要）或 `transcribed`。清理失败保留引用和可恢复数据 |
| `recording.fail` | `failed`，`lastError.kind=recording` | 仅接受采集四种错误码，由 Main 生成安全信息；保留音频，重录前显式 cancel |
| `recording.openPermissionSettings` | `null` | 参数只能是 `'microphone'` 或 `'screen'`，地址由 Main 按平台固定（macOS：麦克风、屏幕与系统音频录制；Windows：麦克风）。该平台没有对应设置页返回 `NOT_IMPLEMENTED`。授权后通常需要重新打开应用 |
| `meetings.importAudio` | 取消为 `null`；成功为 `captured` | Main 打开文件选择并复制到管理目录（随机文件名，原文件只读），随后自动转写；Renderer 不提交路径。仅接受 `.wav`/`.mp3`/`.m4a`（大小写不敏感，与 sidecar 一致），空文件和不支持的格式返回 `AUDIO_DECODE_FAILED`，文件缺失/非普通文件 `AUDIO_NOT_FOUND`，超过 2 GiB `INVALID_INPUT`，复制失败 `WRITE_FAILED`；任何失败都回收副本、不创建会议。无法解码的文件在转写阶段以 `AUDIO_DECODE_FAILED` 失败并保留副本供重试 |
| `transcription.start` | `transcribing` | 只允许 captured 或 failed/transcribing，且有待转写的音频；Main 启动前检查实际文件。一次任务按录音先后依次转写**所有待转写的段**，每段的时间加上它在整场会议里的起点（前面各段音频的总时长），全部成功后一次提交并追加在已有转写之后；任何一段失败都不留下部分结果。完成后有纪要的会议回到 `ready`（`noteStale` 为 true），否则为 `transcribed` |
| `transcription.cancel` | `captured` | 杀死进程、结束当前 job，不保存部分片段；音频保留 |
| `notes.generate` | `generating` | 只允许 transcribed、ready 或 failed/generating，且有非空转写；须具备凭证，由用户显式请求。基于**全部**转写生成；成功后 `noteStale` 变为 false。继续录音后纪要会被标记为 `noteStale`（不会自动重新生成），由用户决定是否重新生成 |
| `notes.saveEdit` | 新 `NoteVersion`（`generatedBy` 为 null） | 校验 schema 和 `expectedVersion`；旧版本返回 `CONFLICT`，不覆盖新编辑 |
| `exports.markdown` | `{ saved: true }`；用户取消为 `{ saved: false }` | Main 打开保存对话框，写入**写入时刻**已保存的最新纪要版本（含用户编辑）。无纪要返回 `INVALID_STATE` 且不弹对话框；会议不存在 `NOT_FOUND`；写入失败 `WRITE_FAILED`。任何失败都不改变会议记录，先写同目录临时文件再 rename，不截断已有文件 |
| `models.getStatus` | 当前转写模型的 `ModelStatus`（`ready` / `missing` / `downloading` / `failed`，含字节进度） | 状态取自磁盘与下载进度；清单外的模型 `downloadable=false` |
| `models.download` | 返回当前 `ModelStatus` | `missing` / `failed` → `downloading`；已就绪或已在下载时直接返回当前状态；清单外的模型返回 `MODEL_NOT_READY` |
| `models.cancelDownload` | 取消后的 `ModelStatus`（`missing`） | 保留已下载部分以便续传；不是失败 |
| `meetings.delete` | `null` | 先提交 deleted 墓碑并取消任务，再清文件，最后级联删库；清理失败保留墓碑，列表和 get 不可见，允许重试 |

Markdown 导出的格式：标题、创建时间（本地时区 `YYYY-MM-DD HH:mm`），然后依次为摘要、关键主题、决策、未决问题、行动项，小节名与界面一致；决策和行动项带 `（来源 HH:MM:SS）`，空小节写“未指定”。用户文本一律按数据转义，不会被解释为 Markdown 或 HTML。输出样例见 [`tests/fixtures/exported-meeting.md`](../tests/fixtures/exported-meeting.md)，`tests/markdown-export.test.mjs` 逐字比对。

`lastError` 只在 failed 状态非空，包含失败 jobId 和 recording/transcribing/generating 的失败阶段。取消任务记为 cancelled，不能伪装成失败，也不自动发起重试。

保存编辑允许 transcribed、ready、generating 和 failed/generating。首次版本为 0；后续传入编辑时读到的 version。生成开始时保存 `base_note_version`；如果生成期间用户保存了新编辑，生成结果不得成为最新版本：数据库返回 `CONFLICT`，Main 将该生成 job 结束为 failed，保留用户版本和转写。

## 任务身份、事件和事务

- 每次启动或重试创建新的 job ID；同会议同阶段 attempt 递增。`MeetingDetail.activeJobId` 指向当前任务，结束后为 null。
- appendChunk、stop、recording.cancel/fail 和 transcription.cancel 必须携带启动时获得的 jobId。旧会话的 PCM、停止、失败或取消请求不得影响新任务；失败录音的显式丢弃使用 lastError.jobId。
- `onModelStatus`（`events:model-status`）推送 `ModelStatus`：下载开始、进度（约每 200 ms 一次）、完成、失败、取消，以及切换 `settings.transcriptionModel` 后的新状态。Renderer 启动时先 `models.getStatus()`，之后以事件为准。
- `onJobProgress` 包含 meetingId、jobId、kind 和 0–100 的整数 percent。Renderer 只显示 jobId 等于当前 activeJobId 的进度。
- Main 在转发进度和提交结果前调用 `store.isJobCurrent(jobId)`。取消、删除、失败或重试后的旧 ID 的完成／失败操作返回 false，不修改数据库、不发完成事件。单看会议状态不能区分旧任务和重试。
- ASR 片段先暂存在 Main；只有收到合法 done 才将全部片段、job completed 和 meeting transcribed 一次提交。
- 生成结果通过共享 schema 校验后，与 note version、job completed 和 meeting ready 一次提交。提交失败不得留下部分版本或假完成状态。
- 失败不删除音频、转写或已有纪要版本。数据库不做网络请求或自动生成，不在启动恢复时重试外部服务。
- Listener 收到独立快照；mock 使用同一参数校验和状态条件，任务令牌隔离旧异步循环，不承担生产副作用。

## 输入限制

标题 trim 后 1–200 字符；搜索 0–200；关键词最多 50 个，每个 1–100 字符并去重。meetingId 不允许路径分隔符。PCM 必须为非空 Int16Array，每块最多 32000 样本（16kHz 的两秒）。模型设置为长度不超过 100 的名称 token，不能作为任意路径。

纪要只接受 summary、keyTopics、decisions、openQuestions、actionItems，来源时间戳为非负安全整数。保存纪要拒绝多余字段。设置只允许共享 `settingsSchema` 中的非敏感字段，API Key 只能走 setApiKey/clearApiKey，不能写入 SQLite 或在响应中读取。

## 界面语言设置

`AppSettings.uiLanguage` 为 `zh` / `en`，默认 `zh`，复用 `settings.get/update` 持久化，非法值返回 `INVALID_INPUT` 且整批 patch 不落库。界面只在保存成功后切换，读取或写入失败时保留最后确认的语言。切换无需重启，不改变当前会议、录音任务、未保存草稿、转写语言或生成请求；Markdown 正文保持现有导出格式。错误仍按稳定错误码和共享安全目录处理，Renderer 按当前界面语言显示对应译文。

## 当前实现边界

| 环境 | 已实现 | 尚未实现 |
|---|---|---|
| Electron Main | 应用信息、会议元数据 CRUD/搜索/删除、录音生命周期、AudioWriter、loopback、自动/手动转写和取消、任务错误持久化、转写读取、纪要读取/编辑、DeepSeek 纪要生成（[note-generation.md](note-generation.md)）、非敏感设置持久化、音频导入 | 真实模型引擎（#8）、导出 |
| 浏览器 mock | 全部业务接口的内存模拟、状态/失败/取消/进度/编辑冲突 | 真实录音、文件、数据库、外部 API |

`createSessionServices` 是 Electron 与集成测试共用的 Main 编排入口。recording.stop 在 WAV finalize 和 captured 提交后登记自动转写，再发布 captured；响应始终是该快照。手动启动、取消、删除和退出使待启动任务失效，旧任务的结果与进度按 jobId 丢弃。转写失败可通过 meetings.get 的 lastError 查询，音频不删除。

删除先提交墓碑，使正在执行或排队的任务失效，再等待 sidecar 和 AudioWriter 释放资源，最后删除文件和数据库记录。退出后拒绝新的业务请求，并等待所有已启动的 sidecar 结束后关闭数据库。转写成功后的音频自动清理仍属后续保留策略，当前保留成功音频。

## 冻结验证和后续变更

`tests/contracts.test.mjs` 检查 Preload 白名单、Main 参数校验、安全错误与 schema 完整性；`tests/mock-api.test.mjs` 检查取消/重试、停止返回状态、事件和编辑冲突；`tests/storage.test.mjs` 验证实际 SQLite 事务与重启持久化。

`tests/transcription-integration.test.mjs` 使用正式 Main 编排、共享 dispatcher、临时 SQLite 和文件目录，经 PCM IPC → WAV → 真实 worker --fake → 时间戳片段入库，验证失败、取消/重试、删除、退出、SQL 回滚和自动启动竞争。它不覆盖真机采集、安装包或真实模型质量，完整生成/导出集成仍由 #36 验收。

正式冻结前，前后端审核者需确认上述状态边界及 TurnnoteApi、Result/ErrorCode、事件、Main/Preload/mock 一致性，并留下可查记录。后续变更在同一个 PR 更新类型、通道、schema、调用方、mock、测试和契约文档；数据库结构变化必须新增编号 migration。禁止修改已经发布的迁移或保留旧接口转发层。
