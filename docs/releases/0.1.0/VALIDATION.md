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

## Compatibility review

**Hold approval for the advertised minimum versions.** The desktop application and the transcription worker load different native libraries. Checking only the app metadata misses a deployment target mismatch.

| Component | Apple Silicon | Intel Mac |
| --- | --- | --- |
| App Info.plist and Electron framework | 13.0 | 13.0 |
| NumPy multiarray extension | 14.0 | 14.0 |
| PyAV core extension | 14.0 | 11.0 |
| ONNX Runtime library | 14.0 | 13.3 |

These are build targets read from the packaged files. They establish a compatibility risk without demonstrating a crash. The successful macOS 15 CI runs do not exercise 13 or 14. Windows Server 2025 likewise does not establish Windows 10 22H2 or Windows 11 desktop support. Verify launch, a non-empty transcript from known speech, restart and removal on the claimed desktop targets before approval.

To repeat on each extracted Mac bundle, open a terminal in the folder containing Turnnote.app. Read the per-architecture `minos` values, keeping the slice matching the installer.

```sh
app=Turnnote.app/Contents
plutil -extract LSMinimumSystemVersion raw "$app/Info.plist"
otool -l "$app/Frameworks/Electron Framework.framework/Versions/A/Electron Framework" | grep -A3 LC_BUILD_VERSION
for file in "$app"/Resources/asr-worker/_internal/numpy/_core/_multiarray_umath*.so \
            "$app"/Resources/asr-worker/_internal/av/_core.abi3.so \
            "$app"/Resources/asr-worker/_internal/onnxruntime/capi/libonnxruntime.*.dylib
do
  printf '%s\n' "$file"
  otool -l "$file" | grep -A3 LC_BUILD_VERSION
done
```

## Archive integrity

These digests cover complete Actions ZIP files. For the DMG and EXE files use [SHA256SUMS.txt](SHA256SUMS.txt).

| Actions artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| turnnote-windows-x64 | 285830403 | `f27a8d18a324a8d560ad3408109b6fe38442ca4090ce0635ffae70fbb417aaaa` |
| turnnote-macos-arm64 | 282367281 | `e6d30fe88ee9678a6d65261e27ef60d9020ebf39c05c859776f7f52b92453847` |
| turnnote-macos-x64 | 314405792 | `9be4d5ac46b9ed0b93898fc1e7394acd8e407f01dac26aee7b54fff2fb0c4900` |

On 14 December all three artifact IDs remained downloadable according to GitHub metadata. The original ZIP hashes were rechecked. All three installer payloads matched the offline copies byte for byte. The nine CI reports (normal startup, missing worker and speech inference per platform) matched their retained JSON contents.

## Independent checks

A local rerun of `npm run typecheck` and `npm run build` passed. `npm test` reported 479 passes, 0 failures and 10 skips. Eight skips required faster-whisper in the development Python environment and two needed explicit model or audio settings. The bundled worker has its own runtime and was tested separately.

The three downloaded ZIP files matched the recorded sizes and digests and passed ZIP integrity checks. Both DMGs passed `hdiutil verify`. The Windows installer contained a 64-bit application payload that passed its 7-Zip integrity test. The project checker verified the extracted package identity, entry point and resource layout on all three targets. The counts above matched CI.

| Local environment | Observed result | Remaining check |
| --- | --- | --- |
| Apple Silicon, macOS 27.0.1 | The extracted worker passed ping, fake mode and real tiny-model inference. Finder mounted the verified arm64 DMG. The installed app launched after ejecting the image. See the interactive results below. | Repeat with a fresh profile and verify removal separately. |
| Intel Mac | Bundle metadata, x86_64 binaries and contents checked. | No independent Intel machine was available for an interactive test. |
| Windows 11 Home x64 (10.0.26300) | Installer SHA-256, per-user installation, startup self-test and uninstall recheck passed. | Interactive launch, recording, transcription and restart with saved data remain untested on this device. |

### Windows 11 x64 package check · 14 December 2026

1. Verify the EXE against [SHA256SUMS.txt](SHA256SUMS.txt) on Windows. The digest matched. Run the 0.1.0 installer with `/S /currentuser /D=<temporary-directory>` in an unused directory after checking for an existing installation and profile.
2. Run the installed `Turnnote.exe --packaging-smoke --user-data-dir="<test-profile>"`. The report at 00:17:04 UTC identified Windows x64 and confirmed a SQLite query and a successful speech worker ping. The probe did not open an interactive meeting or transcribe audio.
3. Run the test copy's `Uninstall Turnnote.exe` with `/S /currentuser`. The immediate check detected a matching registration or process without distinguishing which. A later read-only check found zero matching uninstall entries and zero Turnnote processes. Both the application executable and uninstaller were absent from the test directory. The installer and test report remained available for verification.

### Apple Silicon desktop check · 14 December 2026

The earlier command-line session could not mount the image and the extracted desktop process aborted during AppKit registration. That failure did not recur when installing through Finder. The desktop test used an existing profile with a cached small model.

1. Copy the app from the mounted image to Applications, eject the volume and launch the installed copy. The meeting library opened.
2. Switch from Chinese to English, keep automatic language detection and import the repository fixture `tests/fixtures/sample-en.wav`. The app displayed 16 seconds and two transcript segments starting at 0 and 6 seconds. The project name and a speech recognition term differed from the reference. This verifies the workflow only.
3. During rapid quit/reopen attempts the library showed an interruption notice (`INTERRUPTED`) and Reload did not resolve it. Code inspection confirmed the mechanism: `before-quit` sets `closing = true` on `SessionServices` while asynchronous services drain, and macOS `app.on('activate')` in `5e4ae3f` opens a window if triggered before final process termination. After confirming full process exit (Dock indicator cleared) and starting the installed copy again, English was still selected, and both timestamps and segment texts matched the pre-exit transcript. The interface was restored to Chinese.
4. Save a manual summary for the sample meeting and export Markdown. The exported summary matched the saved text. AI generation was not tested.
5. In a separate meeting with system audio disabled, the UI initially indicated recording while Stop was disabled and the WAV file remained at 44 bytes for over a minute. After exiting, that meeting showed a recording failure. The system microphone switch was on when checked. A new microphone-only meeting recorded for about 29 seconds. The WAV grew during capture, Stop worked and transcription finished, but the transcript panel was empty. Speech input was uncontrolled. Repeat with a known spoken phrase before accepting live speech recognition. The sample meeting still contained its manual summary and both transcript segments after restart.
6. Compare the extracted arm64 bundle with the installed app by relative path, SHA-256 for 525 files and link target for 36 symlinks. All matched. A disposable duplicate was copied, verified and removed. The installed bundle remained identical. This checks file removal only. Clean-profile uninstall and data retention remain untested.

## Reproduce the file checks

From the candidate bundle root containing `Installers/` and `SHA256SUMS.txt`, run the following on macOS.

```sh
shasum -a 256 -c SHA256SUMS.txt
hdiutil verify Installers/Turnnote-0.1.0-macos-arm64.dmg
hdiutil verify Installers/Turnnote-0.1.0-macos-x64.dmg
```

To check extracted application contents from the pinned source checkout with dependencies installed, run `node scripts/verify-package-contents.mjs "<app-directory>"` for each Mac .app and the extracted Windows directory containing resources. The [workflow](https://github.com/we-abdn-2026/Turnnote/blob/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57/.github/workflows/packaging-validation.yml) specifies the native build, installation, negative control and real-model commands.

Follow the [device checklist](INSTALLATION.md) before extending the support statement.
