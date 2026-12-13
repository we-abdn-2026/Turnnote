export { MeetingStore } from '../../apps/desktop/main/storage/database';
export { createStorageHandlers } from '../../apps/desktop/main/storage/handlers';
export { migrate, migrations } from '../../apps/desktop/main/storage/migrations';
export { SidecarError, transcribe, withFakeFlag } from '../../apps/desktop/main/services/sidecar';
export { resolveSidecarCommand } from '../../apps/desktop/main/services/sidecar-command';
export { createSessionServices } from '../../apps/desktop/main/services/session';
export {
  createImportHandlers,
  IMPORT_EXTENSIONS,
  MAX_IMPORT_BYTES,
} from '../../apps/desktop/main/services/import-audio';
export { createAudioRetention } from '../../apps/desktop/main/services/audio-retention';
export { removeManagedFile } from '../../apps/desktop/main/storage/managed-file';
export { createExportHandlers } from '../../apps/desktop/main/services/export';
export {
  BUILTIN_PROVIDERS,
  DEEPSEEK_PROFILE,
  DEFAULT_PROVIDER,
  MAX_CUSTOM_PROVIDERS,
  createProviderCatalog,
  profileFor,
} from '../../apps/desktop/main/services/ai-providers';
export { createProviderHandlers } from '../../apps/desktop/main/services/providers';
export {
  BUILTIN_PROVIDER_PRESETS,
  PROVIDER_URL_PROBLEMS,
  parseProviderUrl,
} from '../../packages/contracts/src/providers';
export {
  createModelHandlers,
  createModelManager,
} from '../../apps/desktop/main/services/model-manager';
export {
  DEFAULT_MODEL_SOURCES,
  MODEL_MANIFEST,
  SIDECAR_MODEL_FILES,
  modelSizeBytes,
} from '../../apps/desktop/main/services/model-manifest';
export { deriveModelBanner, formatBytes } from '../../apps/desktop/renderer/shell/model-status';
export {
  markdownFileName,
  renderMeetingMarkdown,
} from '../../apps/desktop/main/services/markdown-export';
export { SafeLogger, safeLogPath } from '../../apps/desktop/main/safe-logger';
export { createMockApi } from '../../apps/desktop/renderer/mock/mock-api';
export { AudioDeviceSelector } from '../../apps/desktop/renderer/components/AudioDeviceSelector';
export {
  ENUMERATE_FAILED_MESSAGE,
  LOAD_FAILED_MESSAGE,
  SAVE_FAILED_MESSAGE,
  deriveDeviceView,
  loadDeviceSettings,
  saveDeviceSettings,
  scanAudioInputs,
} from '../../apps/desktop/renderer/components/audio-device-state';
export {
  EXPORTED_MESSAGE,
  REQUEST_FAILED_MESSAGE,
  TRANSCRIPT_LOAD_FAILED_MESSAGE,
  availableActions,
  canEditMeetingNote,
  createMeetingSession,
  isRecording,
  meetingActions,
} from '../../apps/desktop/renderer/workspace/meeting-session';
export { createMeetingLibrary } from '../../apps/desktop/renderer/library/meeting-library';
export { createRecordingClock } from '../../apps/desktop/renderer/workspace/recording-clock';
export { describeCode, describeError } from '../../apps/desktop/renderer/ui/errors';
export { segmentIndexAt, transcriptLength } from '../../apps/desktop/renderer/ui/timecode';
export { formatTimecode } from '../../packages/contracts/src/timecode';
export {
  activeConfirmation,
  deriveRecordingControls,
} from '../../apps/desktop/renderer/workspace/recording-controls';
export { createInvokeApi } from '../../packages/contracts/src/bridge';
export { createDispatcher } from '../../packages/contracts/src/invoke';
export {
  invokeChannels,
  eventChannels,
  loopbackChannels,
} from '../../packages/contracts/src/contracts';
export {
  defaultSettings,
  invokeSchemas,
  meetingNoteSchema,
  settingsPatchSchema,
  transcriptSegmentsSchema,
} from '../../packages/contracts/src/schemas';
export {
  errorMessages,
  errorRecovery,
  errorInfo,
  isErrorCode,
  ok,
  fail,
  TurnnoteError,
} from '../../packages/contracts/src/result';
export { ErrorRecoveryAction } from '../../apps/desktop/renderer/ui/ErrorRecoveryAction';
export { MeetingWorkspace } from '../../apps/desktop/renderer/workspace/MeetingWorkspace';

export { createAudioWriter, repairWavHeader } from '../../apps/desktop/main/platform/audio-writer';
export { createRecordingHandlers } from '../../apps/desktop/main/platform/recording';
export { PcmEncoder } from '../../apps/desktop/renderer/audio/pcm';
export { startCapture } from '../../apps/desktop/renderer/audio/capture';

export { createCaptureRecording } from '../../apps/desktop/renderer/audio/meeting-recording';
export { createMockRecording } from '../../apps/desktop/renderer/mock/mock-recording';
export { App } from '../../apps/desktop/renderer/App';
export { I18nProvider } from '../../apps/desktop/renderer/i18n';
export { english } from '../../apps/desktop/renderer/i18n/catalog';
export { translate, message } from '../../apps/desktop/renderer/i18n/translate';

export { checkPackagedSidecar, runPackagingSmoke } from '../../apps/desktop/main/packaging-smoke';

export {
  NOTE_EXAMPLE,
  NOTE_RESPONSE_FORMAT,
  NOTE_SYSTEM_PROMPT,
  UNSPECIFIED,
  buildNoteMessages,
  formatTranscript,
  parseNoteResponse,
} from '../../apps/desktop/main/services/note-prompt';

export {
  AiRequestError,
  MAX_OUTPUT_TOKENS,
  requestChatCompletion,
} from '../../apps/desktop/main/services/ai-client';
export {
  CHUNK_CHAR_BUDGET,
  MAX_CHUNKS,
  alignSources,
  chunkSegments,
  dedupeNote,
  generateNote,
} from '../../apps/desktop/main/services/note-pipeline';
export {
  buildMergeMessages,
  MERGE_SYSTEM_PROMPT,
} from '../../apps/desktop/main/services/note-prompt';

export { canAddRecording } from '../../packages/contracts/src/lifecycle';
export {
  SYSTEM_AUDIO_NEEDS_PERMISSION,
  SYSTEM_AUDIO_UNAVAILABLE,
  systemAudioBlocked,
  systemAudioWarning,
} from '../../apps/desktop/renderer/audio/permissions';
export { permissionSettingsUrl } from '../../apps/desktop/main/platform/permission-settings';
export { focusMainWindow } from '../../apps/desktop/main/window-focus';
