# Turnnote 0.1.0 · Candidate for internal evaluation

**Internal evaluation only · Release on hold · 14 December 2026**

[Issue #56](https://github.com/we-abdn-2026/Turnnote/issues/56) · [Source revision](https://github.com/we-abdn-2026/Turnnote/tree/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57) · [Packaging run](https://github.com/we-abdn-2026/Turnnote/actions/runs/47631005880) · [User Manual (PDF)](Turnnote_User_Manual.pdf)

This build records or imports meeting audio, transcribes it locally, and lets you check, edit and export meeting notes. It supports multi-part recording and remembers the selected interface language (English or Chinese). Cloud note generation sends transcript text and saved keywords to the selected service after confirmation; choosing a local `Ollama` endpoint keeps note generation on the device.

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

## Proof-of-Concept submission bundle layout

When assembling the offline archive for coursework evaluation (single ZIP submission), keep the verified installers unchanged so every digest in [SHA256SUMS.txt](SHA256SUMS.txt) holds, and export the source tree directly from Git so `node_modules/`, `.venv/`, `out/` and local untracked files never enter the archive:

```text
Turnnote-0.1.0-PoC/
├── Turnnote_User_Manual.pdf                  # 12-page illustrated PDF user manual (8–12 page spec)
├── Installers/
│   ├── SHA256SUMS.txt                        # Exact SHA-256 digests for the three installers
│   ├── Turnnote-0.1.0-macos-arm64.dmg        # Apple Silicon installer (Run 47631005880)
│   ├── Turnnote-0.1.0-macos-x64.dmg          # Intel Mac installer (Run 47631005880)
│   └── Turnnote-0.1.0-windows-x64.exe        # Windows x64 NSIS installer (Run 47631005880)
├── Supporting-Files/
│   ├── sample-en.wav                         # Self-recorded English speech fixture (16.98 s)
│   ├── sample-zh.wav                         # Self-recorded Mandarin speech fixture (14.68 s)
│   ├── INSTALLATION.md                       # Clean-profile verification checklist
│   ├── VALIDATION.md                         # CI and physical device validation evidence
│   └── KNOWN_ISSUES.md                       # Compatibility boundaries and operational notes
└── Source/                                   # Clean export: git archive --prefix=Source/ 5e4ae3f
```

## Review the candidate

1. Read [Turnnote_User_Manual.pdf](Turnnote_User_Manual.pdf) for illustrated installation, configuration, audio-import/recording, note verification and troubleshooting instructions (LaTeX source in [`docs/user-manual/`](../../user-manual/main.tex)).
2. Follow [installation and verification](INSTALLATION.md) to check the installer hash, launch the app on a clean profile and test it with non-sensitive sample audio.
3. Compare [validation results](VALIDATION.md) with the target machine and record any errors.
4. Resolve the [outstanding checks](KNOWN_ISSUES.md) with the team before marking the candidate ready. No signing, public release or automatic issue closure is part of this handoff.
