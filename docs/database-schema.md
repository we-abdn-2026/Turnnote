# 数据库 Schema

SQLite 数据库，使用 `better-sqlite3`，存储路径 `userData/turnnote.db`。

## 表结构

### meetings

| 列 | 类型 | 约束 |
|---|---|---|
| id | TEXT | PRIMARY KEY |
| title | TEXT | NOT NULL |
| status | TEXT | NOT NULL, CHECK(status IN ('created','recording','captured','transcribing','transcribed','generating','ready','failed','deleted')) |
| retain_audio | INTEGER | NOT NULL DEFAULT 0 |
| keywords | TEXT | NOT NULL DEFAULT '[]', JSON 数组 |
| created_at | TEXT | NOT NULL |
| updated_at | TEXT | NOT NULL |
| timeline_ms | INTEGER | NOT NULL DEFAULT 0，已转写录音的总时长 |
| transcript_revision | INTEGER | NOT NULL DEFAULT 0，转写每追加一次文字加 1（没有识别出话语的录音不递增，但 `timeline_ms` 仍会推进） |

`keywords` 存储用户标注的关键词（JSON 数组，如 `["定价讨论","技术债务"]`），用于引导 AI 生成纪要。

索引：`CREATE INDEX idx_meetings_status ON meetings(status)`

### audio_assets

| 列 | 类型 | 约束 |
|---|---|---|
| id | TEXT | PRIMARY KEY |
| meeting_id | TEXT | NOT NULL, FOREIGN KEY REFERENCES meetings(id) ON DELETE CASCADE |
| file_path | TEXT | NOT NULL |
| created_at | TEXT | NOT NULL |
| part_no | INTEGER | NOT NULL DEFAULT 1，第几段录音（导入的音频是第 1 段） |
| transcribed_at | TEXT | NULL 表示这段还没转写（待处理） |

一场会议可以有多段录音（暂停后继续、对已转写的会议追加）：`idx_audio_part(meeting_id, part_no)` 唯一，`part_no` 取已有最大值加 1；文件路径另设唯一索引 `idx_audio_one_owner`。转写完成并按保留策略清理后音频行会被删除，所以总时长记在 `meetings.timeline_ms`，不从音频行推导。

### transcript_segments

| 列 | 类型 | 约束 |
|---|---|---|
| meeting_id | TEXT | NOT NULL, FOREIGN KEY REFERENCES meetings(id) ON DELETE CASCADE |
| sequence | INTEGER | NOT NULL |
| start_ms | INTEGER | NOT NULL |
| end_ms | INTEGER | NOT NULL |
| text | TEXT | NOT NULL |

主键：`PRIMARY KEY (meeting_id, sequence)`

复合主键索引已覆盖 meeting_id 查询，不额外建立重复索引。

### note_versions

| 列 | 类型 | 约束 |
|---|---|---|
| meeting_id | TEXT | NOT NULL, FOREIGN KEY REFERENCES meetings(id) ON DELETE CASCADE |
| version | INTEGER | NOT NULL |
| source | TEXT | NOT NULL, CHECK(source IN ('generated','user')) |
| content_json | TEXT | NOT NULL |
| created_at | TEXT | NOT NULL |
| generated_by | TEXT | NULL，AI 生成时的 `{provider,label,model,local}` 快照 |
| transcript_revision | INTEGER | NOT NULL DEFAULT 0，这一版写成时看到的转写修订 |

主键：`PRIMARY KEY (meeting_id, version)`

**纪要是否过期**：最新一版的 `transcript_revision` 小于会议当前的 `transcript_revision`，即 `MeetingSummary.noteStale`。AI 生成的版本记录生成时的修订；用户编辑沿用上一版的修订（编辑不会让纪要“包含”新录音），首次手写纪要视为基于当前转写。没有纪要时恒为未过期。

最新版本：`SELECT * FROM note_versions WHERE meeting_id = ? ORDER BY version DESC LIMIT 1`

`content_json` 结构（符合 `MeetingNote` 类型）：
```json
{
  "summary": "...",
  "keyTopics": ["..."],
  "decisions": [{"text": "...", "timestampMs": 12300}],
  "openQuestions": ["..."],
  "actionItems": [{"task": "...", "owner": "...", "dueDate": "...", "timestampMs": 45600}]
}
```

`timestampMs` 用于跳转到对应转写片段。

### processing_jobs

| 列 | 类型 | 约束 |
|---|---|---|
| id | TEXT | PRIMARY KEY |
| meeting_id | TEXT | NOT NULL, FOREIGN KEY REFERENCES meetings(id) ON DELETE CASCADE |
| kind | TEXT | NOT NULL, CHECK(kind IN ('recording','transcribing','generating')) |
| status | TEXT | NOT NULL, CHECK(status IN ('pending','running','completed','failed','cancelled')) |
| attempt | INTEGER | NOT NULL DEFAULT 1 |
| base_note_version | INTEGER | 生成开始时的纪要版本，首次为 0；其他任务为 NULL |
| error_code | TEXT | NULL |
| error_message | TEXT | NULL |
| created_at | TEXT | NOT NULL |
| updated_at | TEXT | NOT NULL |

索引：`CREATE INDEX idx_jobs_meeting_kind ON processing_jobs(meeting_id, kind)`

部分唯一索引 `idx_jobs_one_active` 保证每个会议最多一个 pending/running 任务。只有 failed job 可以有 error_code/error_message，错误信息来自共享安全目录。迁移 6 将历史 `DEEPSEEK_*` 码转换为 `AI_*`，不改变任务状态或会议内容；读取任务和会议失败信息时均按当前安全目录重建文案，不直接信任历史 `error_message`，未知码统一为 `INTERNAL`。音频用 `idx_audio_part` 保证同一会议的段号唯一，`idx_audio_one_owner` 禁止不同会议共享同一个文件路径。

### app_settings

| 列 | 类型 | 约束 |
|---|---|---|
| key | TEXT | PRIMARY KEY |
| value | TEXT | NOT NULL |

key 白名单：microphoneDeviceId、includeSystemAudio、transcriptionModel、transcriptionLanguage、noteProvider、noteModel、uiLanguage。value 为 JSON；未知字段（包括 API Key）在共享 schema 和 SQL CHECK 两层拒绝。API Key 按 provider 分存于 `CredentialStore`（#16），不进此表。v3 迁移将历史 `deepseekModel` 重命名为 `noteModel`，并补默认 `noteProvider=deepseek`。v7 扩展白名单并将旧库的 `uiLanguage` 初始化为 `zh`；应用 schema 只接受 `zh` / `en`，与转写语言独立。

## 迁移

`PRAGMA user_version` 追踪 schema 版本。正式迁移在 `apps/desktop/main/storage/migrations/`：当前版本为 7，新增 `007_ui_language` 扩展设置白名单并保留原有设置。

Main 获取 IMMEDIATE 写锁后读取版本，将所有待执行迁移整批原子提交。任一步失败回滚数据、schema 与 user_version；高于当前应用的数据库版本拒绝打开，不降级或重建。SQL 通过 ?raw 打包进 Main，测试构建同样读取正式 SQL。

启用：`PRAGMA foreign_keys = ON`

启用 WAL 和 5 秒 busy timeout。数据库路径为 userData/turnnote.db；音频引用只接受 userData/audio 内的绝对路径，不向 Renderer 暴露。Main 保持单实例，文件副作用同步协调；数据库事务不执行文件或网络操作。

## 状态机

```
created → recording → captured → transcribing → transcribed → generating → ready
            ↓                         ↓                           ↓
          failed                    failed                      failed
```

| 转换 | 条件 |
|---|---|
| `recording → captured` | WAV finalize 成功，录音 job 完成；stop 固定返回 captured，自动转写随后由事件报告 |
| `recording / failed(recording) → created` | 用户显式取消并清理本次音频；历史错误保留，当前 lastError 清空 |
| `failed → transcribing` | 最近失败 job 的 `kind='transcribing'`，且音频仍存在 |
| `failed → generating` | 最近失败 job 的 `kind='generating'` |
| `ready → generating` | 用户重新生成（如修改关键词） |
| `transcribing → captured` | 用户取消转写 |
| 任意 → `deleted` | 用户删除会议 |

`failed` 的失败阶段和原因记录在 `processing_jobs`。生成失败不影响已保存的转写和纪要版本。

每次任务启动都新建 job ID，attempt 按会议和阶段递增。取消记 cancelled；失败、取消和删除使旧 ID 失效，旧结果提交返回 false。activeJobId 从当前活动 job 推导。片段/纪要、任务完成和会议状态须在一次事务中提交。

纪要编辑传入 expectedVersion；版本不符返回 CONFLICT。生成完成时与 base_note_version 比较；期间出现新用户编辑则拒绝提交，调用方以 CONFLICT 结束该 job，保留最新编辑。用户编辑不覆盖历史版本。

## 删除

1. 会议标记 `deleted`，活动任务记 cancelled
2. 删除音频文件
3. 删除 `meetings` 行，级联删除关联数据

`deleted` 只是删除过程中的中间状态，列表查询排除该状态。

get 同样排除 deleted。文件删除失败返回 WRITE_FAILED 并保留墓碑和音频引用，重试或启动后继续。缺失文件视为已清理；实际删除检查音频父目录 realpath，拒绝经符号链接访问管理目录之外的文件。

## 崩溃恢复

应用启动时检查：

| 状态 | 处理 |
|---|---|
| `recording` | Main 调用 repairWavHeader 尝试修复 WAV，然后以 INTERRUPTED 结束 recording job；保留音频，不自动启动转写 |
| `transcribing` / `generating` | 改为 `failed`，写入 `error_code='INTERRUPTED'` 的失败 job |
| `deleted` | 继续执行删除步骤 2、3 |

当前启动恢复覆盖 pending/running 的转写和生成任务，更新原 job 为 failed/INTERRUPTED，不创建重复恢复 job，不自动重试。

## 音频保留

- 转写成功且 `retain_audio=0`：删除这次转写覆盖的各段音频文件和 `audio_assets` 行（已转写的各段；还在等待转写的段永远不会被清理）
- 转写失败：保留音频，允许重试
- `audio_assets` 行存在即表示这段音频还在；`transcribed_at` 为空的是待转写输入

音频登记要求绝对路径位于管理目录内，父目录已存在。登记时将父目录和管理根目录按 realpath 规范化，并再次检查实际路径边界；目录内部的符号链接别名保存为同一个规范路径，由唯一索引阻止跨会议共享。文件本身不得为符号链接；文件可以尚未创建，以支持录音开始前预留所有权。调用方须使用 `getAudio().filePath` 返回的规范路径读写文件。

hasAudio 表示音频引用存在，实际文件存在性由 Main 在启动任务前验证；`retain_audio` 是用户策略，二者独立：开启保留不会恢复已清理的音频。

自动清理由 `services/audio-retention.ts` 执行，仅针对 `transcribed` / `generating` / `ready` 且 `retain_audio=0` 的会议（`MeetingStore.getReleasableAudio`）；`captured` 与 `failed` 的音频是重试输入，永不清理。触发点：

- 转写提交之后（`afterTranscribed`），事件在清理后发布，因此事件中的 `hasAudio` 即最终值；
- `setRetainAudio(false)` 作用于已转写会议时立即清理；
- 启动恢复（`recover`）末尾的 `sweep`，收敛上次中断或失败的清理以及策略上线前遗留的音频。

顺序固定为「转写已提交 → 删除文件 → 清除引用」，全程同步，保留标志的检查与删除之间不会被其他 IPC 打断。文件已删而引用残留时，`ENOENT` 视为成功，下一次触发即收敛；文件删除失败时保留引用并以 `audio_cleanup_failed` 记录稳定错误码，不改变转写结果。文件删除只作用于管理目录内（`storage/managed-file.ts`，会议删除共用同一实现），目录外路径一律拒绝。

## 数据库入口与验证

`MeetingStore` 提供会议 CRUD、音频引用、任务启动/取消/失败/完成、转写/纪要版本和设置存取。`createSessionServices` 合成 storage、recording 和 transcription handlers，接入真实 PCM 录音和 sidecar 转写；数据库仍不拥有文件和外部进程。`meetings.importAudio` 复制来源文件后以 `createCaptured` 入库，之后与录音共用同一条转写和保留/清理路径，清理只作用于管理目录内的副本。

运行 `npm test -- tests/storage.test.mjs` 验证新库、v1 升级、失败迁移回滚、重启持久化、非法状态、SQL 注入输入、真实 SQL 故障事务回滚、任务令牌、编辑冲突、设置白名单，以及会议管理：标题/转写检索（大小写不敏感、每会议一行、新到旧排序、无结果与通配符输入）、已删除会议不进入列表、重命名校验与持久化、对不存在/已删除会议的操作、墓碑删除（含文件已不存在、清理失败后重启续删、不触碰管理目录外的文件）。
