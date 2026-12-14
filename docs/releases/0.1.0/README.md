# Turnnote 0.1.0 · Candidate for internal evaluation

**Internal evaluation only · Release on hold · 14 December 2026**

[Issue #56](https://github.com/we-abdn-2026/Turnnote/issues/56) · [Source revision](https://github.com/we-abdn-2026/Turnnote/tree/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57) · [Packaging run](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880)

This build records or imports meeting audio, transcribes it locally, and lets you check, edit and export meeting notes. It supports multi-part recording and remembers the selected interface language (English or Chinese). Cloud note generation sends transcript text and saved keywords to the selected service after confirmation.

## Select one installer

| Device | Installer | Exact size in bytes |
| --- | --- | ---: |
| Apple Silicon Mac | Turnnote-0.1.0-macos-arm64.dmg | 207,802,215 |
| Intel Mac | Turnnote-0.1.0-macos-x64.dmg | 225,881,338 |
| Windows x64 | Turnnote-0.1.0-windows-x64.exe | 189,754,853 |

The project targets macOS 13+ and Windows 10 22H2+ x64. This candidate has narrower evidence. Both Mac installers include speech components built for macOS 14.0. Do not claim macOS 13 compatibility. Windows Server results leave Windows 10 and 11 desktop support unconfirmed. See the [compatibility review](VALIDATION.md#compatibility-review). These unsigned test packages require review before distribution. See [known issues](KNOWN_ISSUES.md) before opening an installer.

## Obtain the build

Use the matching file from the team's candidate bundle or download its artifact from the [Actions run](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880). Sign in to GitHub if prompted. Extract the installer from the nested `dist-packaging` folder. Keep the original filename. The separate build output in the artifact is for inspection. The installer already includes its worker.

The Actions archives start expiring on 20 December 2026 at 09:05 UTC. Retain the verified installers and reports in the team's approved submission location. A replacement build needs new checksums and a new test record, even if the version number stays the same.

## Review the candidate

1. Follow [installation and verification](INSTALLATION.md) to check the installer hash, launch the app and test it with non-sensitive sample audio.
2. Compare [validation results](VALIDATION.md) with the target machine and record any errors.
3. Resolve the [outstanding checks](KNOWN_ISSUES.md) with the team before marking the candidate ready. No signing, public release or automatic issue closure is part of this handoff.
