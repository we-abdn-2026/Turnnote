# Turnnote 0.1.0 · Known issues and release conditions

## Before release approval

| Item | Impact and next action |
| --- | --- |
| macOS 13 support claim on hold | Both packaged NumPy extensions inspected in the [compatibility review](VALIDATION.md#compatibility-review) target 14.0. To retain a 13.0 minimum, rebuild with compatible dependencies and test local transcription on the minimum OS for both architectures. Alternatively obtain approval for a revised minimum and verify it. |
| Meeting library during exit on Apple Silicon | The installed app launched normally. An interruption notice (`INTERRUPTED`) and an unavailable meeting list appeared during two rapid quit/reopen attempts, and Reload did not restore the list; after a confirmed full quit and relaunch the saved meeting and transcript were intact. **Root cause & operational mitigation:** in `5e4ae3f`, `before-quit` calls `services.shutdown()` (`closing = true`), while macOS `app.on('activate')` does not guard `shuttingDown`, so clicking the Dock icon before the old process finishes exiting opens a window against the closing session. Wait 1–2 seconds for the macOS Dock running indicator to clear before relaunching (no binary rebuild required to preserve data). |
| Microphone capture on Apple Silicon | A retry recorded data. The app marked the meeting as transcribed with no visible segments. Verify the input device and repeat with known speech before relying on the status label. |
| Device coverage | [Windows 11 x64](VALIDATION.md#independent-checks) passed installation and startup self-tests. Uninstall checks passed on recheck. Interactive use and data retention remain unverified there. Windows 10 22H2 and an independent Intel Mac desktop still need device evidence. |
| Signing and access | The candidate lacks production signing. System policy may prevent opening it. Keep platform protections enabled. Request an approved build if blocked. The team must authorise any signing or external distribution separately. |
| Release decision | Review unresolved findings with the release owner, identify any release blockers and verify fixes on the affected targets. Confirm a retained, accessible handoff copy before the Actions downloads expire. |

## Limitations for evaluators

- **Speech model setup.** The installed worker requires model files for transcription. The first download needs connectivity and disk space. Complete it before an offline demonstration. A tiny-model CI result cannot predict performance with the normal model on a long recording.
- **Recording and recovery.** Keep the original sample file until you have checked the transcript. With the default cleanup policy, a completed transcription can release managed audio even when no text was recognised. Choose audio retention before recording if the original must be preserved. This is a code-review risk, not a reproduced loss incident.
- **System audio.** OS permissions or unavailable capture sources can leave only microphone input. Check the selected sources and warnings with a short test before relying on a recording.
- **Notes.** Generation needs a configured provider. External providers may charge for requests. Review the destination, use authorised sample data and check AI-generated names, decisions and dates before export.
- **Known issue tracking.** Keep screenshots and logs free of private meeting content, credentials and local account details.
