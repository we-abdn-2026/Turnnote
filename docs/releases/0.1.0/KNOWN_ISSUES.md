# Turnnote 0.1.0 · Known issues and release conditions

## Before release approval

| Item | Impact and next action |
| --- | --- |
| Meeting library during exit on Apple Silicon | The installed app launched normally. An interruption notice and an unavailable meeting list appeared during two quit/reopen attempts. Reload did not restore the list. After a confirmed full quit and relaunch the saved meeting and transcript were intact. Check reproducibility on a fresh profile and track confirmed failures under [#52](https://github.com/we-abdn-2026/Turnnote/issues/52). |
| Microphone capture on Apple Silicon | A retry recorded data. The app marked the meeting as transcribed with no visible segments. Verify the input device and repeat with known speech before relying on the status label. |
| Device coverage | Hosted tests passed on two Mac architectures and Windows Server. Confirm clean installation, ordinary launch, exit, data retention and removal on the intended desktop systems. Obtain the team's original records for [#50](https://github.com/we-abdn-2026/Turnnote/issues/50) if available. Avoid claiming full support across all target OS versions until the matrix is complete. |
| Signing and access | The candidate lacks production signing. System policy may prevent opening it. Keep platform protections enabled. Request an approved build if blocked. The team must authorise any signing or external distribution separately. |
| Release decision | Review unresolved findings with the owner of [#52](https://github.com/we-abdn-2026/Turnnote/issues/52), identify any release blockers and verify fixes on the affected targets. Confirm a retained, accessible handoff copy before the Actions downloads expire. |

## Limitations for evaluators

- **Speech model setup.** The installed worker requires model files for transcription. The first download needs connectivity and disk space. Complete it before an offline demonstration. A tiny-model CI result cannot predict performance with the normal model on a long recording.
- **Recording and recovery.** Keep the original sample file until you have checked the transcript. With the default cleanup policy, a completed transcription can release managed audio even when no text was recognised. Choose audio retention before recording if the original must be preserved. This is a code-review risk, not a reproduced loss incident.
- **System audio.** OS permissions or unavailable capture sources can leave only microphone input. Check the selected sources and warnings with a short test before relying on a recording.
- **Notes.** Generation needs a configured provider. External providers may charge for requests. Review the destination, use authorised sample data and check AI-generated names, decisions and dates before export.
- **Known issue tracking.** Reconcile these observations with the team's [#55](https://github.com/we-abdn-2026/Turnnote/issues/55) record. Keep screenshots and logs free of private meeting content, credentials and local account details.
