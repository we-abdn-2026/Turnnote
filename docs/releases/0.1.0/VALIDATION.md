# Release evidence · Turnnote 0.1.0

**Disposition on 14 December 2026** — Internal review only. All three installer files have matching build provenance. Interactive desktop acceptance and team approval remain open.

## Build identity

| Reference | Value |
| --- | --- |
| Source used by all three builds | [5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57](https://github.com/we-abdn-2026/Turnnote/commit/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57) |
| Merge into main | [a1858a1806abb4e6d5e26e0b8434650695dac959](https://github.com/we-abdn-2026/Turnnote/pull/108) |
| Shared Git tree | `deb6665f97bdff990b9621112a1ea559a0167fc1` |
| Packaging | [Run 47631005880](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880) · 6 December 2026 UTC |
| Source checks | [dev](https://github.com/we-abdn-2026/Turnnote/actions/runs/47630982387) and [main](https://github.com/we-abdn-2026/Turnnote/actions/runs/49132707247) passed |

The dev push test log records 487 passes, 2 skips and 0 failures. The release review reused three original CI artifacts. The two commit IDs differ because of the merge. Their file trees matched when checked. The packaging run predates this documentation.

## Platform results

The first column links to the platform job. The last column links to its time-limited archive.

| Target | CI operating system | ASAR entries | Installed SQLite + worker | Real tiny model | Artifact |
| --- | --- | ---: | --- | --- | --- |
| [macos-arm64](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/job/146023292527) | macOS 15.8.2 | 958 | Pass | Pass | [15979653366](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/artifacts/15979653366) |
| [macos-x64](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/job/146023292474) | macOS 15.7.9 | 958 | Pass | Pass | [15979204813](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/artifacts/15979204813) |
| [windows-x64](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/job/146023292277) | Windows Server 2025 (10.0.26100) | 975 | Pass | Pass | [15979926535](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880/artifacts/15979926535) |

- The workflow copied the Mac app from each mounted image and installed the Windows NSIS package. The installed app ran with `--packaging-smoke`. All reports identified Electron 44.4.5 and ABI 149.
- With the speech worker deliberately unavailable, all three negative controls returned `SIDECAR_CHECK_FAILED`. The normal installed copies reported both SQLite and the worker as operational.
- The packaged worker processed the English fixture with a pinned [tiny model](https://huggingface.co/Systran/faster-whisper-tiny/tree/d90ca5fe260221311c53c58e660288d3deb8d356) and no Python on its search path. Each real-model report recorded 16,981 ms of audio, two segments and English as the detected language. This checks integration only. It provides no accuracy or long-meeting benchmark.
- Each archive includes normal and negative `packaging-validation.json` reports and a `turnnote-asr-validation.json` report. The directory ending in `-failure` holds the intentional negative control.

## Archive integrity

These digests cover complete Actions ZIP files. For the DMG and EXE files use [SHA256SUMS.txt](SHA256SUMS.txt).

| Actions artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| turnnote-windows-x64 | 285830403 | `f27a8d18a324a8d560ad3408109b6fe38442ca4090ce0635ffae70fbb417aaaa` |
| turnnote-macos-arm64 | 282367281 | `e6d30fe88ee9678a6d65261e27ef60d9020ebf39c05c859776f7f52b92453847` |
| turnnote-macos-x64 | 314405792 | `9be4d5ac46b9ed0b93898fc1e7394acd8e407f01dac26aee7b54fff2fb0c4900` |

## Independent checks

A local rerun of `npm run typecheck` and `npm run build` passed. `npm test` reported 479 passes, 0 failures and 10 skips. Eight skips required faster-whisper in the development Python environment and two needed explicit model or audio settings. The bundled worker has its own runtime and was tested separately.

The three downloaded ZIP files matched the recorded sizes and digests and passed ZIP integrity checks. Both DMGs passed `hdiutil verify`. The Windows installer contained a 64-bit application payload that passed its 7-Zip integrity test. The project checker verified the extracted package identity, entry point and resource layout on all three targets. The counts above matched CI.

| Local environment | Observed result | Remaining check |
| --- | --- | --- |
| Apple Silicon, macOS 27.0.1 | The extracted worker passed ping, fake mode and real tiny-model inference. Finder mounted the verified arm64 DMG. The installed app launched after ejecting the image. See the interactive results below. | Repeat with a fresh profile and verify removal separately. |
| Intel Mac | Bundle metadata, x86_64 binaries and contents checked. | No independent Intel machine was available for an interactive test. |
| Windows 11 x64 | The test device was identified, but the initial installer transfer was interrupted. A subsequent transfer could not be confirmed. | Verify the installer hash on the device before installation, startup and uninstall checks. |

### Apple Silicon desktop check · 14 December 2026

The earlier command-line session could not mount the image and the extracted desktop process aborted during AppKit registration. That failure did not recur when installing through Finder. The desktop test used an existing profile with a cached small model.

1. Copy the app from the mounted image to Applications, eject the volume and launch the installed copy. The meeting library opened.
2. Switch from Chinese to English, keep automatic language detection and import the repository fixture `tests/fixtures/sample-en.wav`. The app displayed 16 seconds and two transcript segments starting at 0 and 6 seconds. The project name and a speech recognition term differed from the reference. This verifies the workflow only.
3. During quit/reopen attempts the library showed an interruption notice. Reload did not resolve it. After confirming process exit and starting the installed copy again, English was still selected. Both timestamps and segment texts matched the pre-exit transcript. The interface was restored to Chinese.
4. Save a manual summary for the sample meeting and export Markdown. The exported summary matched the saved text. AI generation was not tested.
5. In a separate meeting with system audio disabled, the UI initially indicated recording while Stop was disabled and the WAV file remained at 44 bytes for over a minute. After exiting, that meeting showed a recording failure. The system microphone switch was on when checked. A new microphone-only meeting recorded for about 29 seconds. The WAV grew during capture, Stop worked and transcription finished, but the transcript panel was empty. Speech input was uncontrolled. Repeat with a known spoken phrase before accepting live speech recognition. The sample meeting still contained its manual summary and both transcript segments after restart.

## Reproduce the file checks

From the candidate bundle root containing `Installers/` and `SHA256SUMS.txt`, run the following on macOS.

```sh
shasum -a 256 -c SHA256SUMS.txt
hdiutil verify Installers/Turnnote-0.1.0-macos-arm64.dmg
hdiutil verify Installers/Turnnote-0.1.0-macos-x64.dmg
```

To check extracted application contents from the pinned source checkout with dependencies installed, run `node scripts/verify-package-contents.mjs "<app-directory>"` for each Mac .app and the extracted Windows directory containing resources. The [workflow](https://github.com/we-abdn-2026/Turnnote/blob/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57/.github/workflows/packaging-validation.yml) specifies the native build, installation, negative control and real-model commands.

Follow the [device checklist](INSTALLATION.md) before extending the support statement. Track failures against [#52](https://github.com/we-abdn-2026/Turnnote/issues/52). A closed tracking task alone cannot verify a particular OS, CPU or uninstall path.
