# Installation and verification

Use a test account or disposable profile with no existing Turnnote installation or meetings. Record the operating system, CPU architecture, filename and SHA-256 before testing. Use the installer that matches the machine. For an illustrated end-user walkthrough of all features and settings, see [Turnnote_User_Manual.pdf](Turnnote_User_Manual.pdf).

Check the [tested environments](VALIDATION.md#compatibility-review) first. Neither Mac architecture has a verified macOS 13 transcription path. Use the included speech fixture in an offline review bundle only after the model is available.

## Check the download

1. For an offline bundle, use the file in `Installers/`. For an Actions download, extract the selected DMG or EXE from its ZIP. The [archive hashes](VALIDATION.md#archive-integrity) apply to the original ZIP.
2. Compare the installer digest below with the same filename in [SHA256SUMS.txt](SHA256SUMS.txt). Stop on any mismatch. Download a fresh copy from the recorded run. A matching hash verifies the bytes against the record. It cannot establish publisher identity.
3. If the operating system blocks the unsigned build, record the warning and stop. Keep system protections enabled and request an approved build.

### Mac

In the folder containing the installer, run the command for your processor.

```sh
# Apple Silicon
shasum -a 256 Turnnote-0.1.0-macos-arm64.dmg
# Intel
shasum -a 256 Turnnote-0.1.0-macos-x64.dmg
```

Open the DMG, copy Turnnote.app to a writable Applications folder and eject the image. Start the copied app. If asked to replace another copy, cancel and use a clean test profile.

### Windows x64

In PowerShell, from the folder containing the installer, run

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Turnnote-0.1.0-windows-x64.exe
```

Run the EXE under the test account. Choose an unused directory and start Turnnote from the installed copy.

## First run

1. Open Settings. Select the interface language (`中文` or `English`) and prepare the speech model. Allow time and storage (~550 MB free margin) for the first download. The tiny model used in CI is a separate test fixture.
2. Import a non-sensitive WAV, MP3 or M4A file. The repository includes self-recorded [English (`sample-en.wav`)](https://github.com/we-abdn-2026/Turnnote/blob/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57/tests/fixtures/sample-en.wav) and [Chinese (`sample-zh.wav`)](https://github.com/we-abdn-2026/Turnnote/blob/5e4ae3fc4735fb9e1cf2afa2bf3d955070baad57/tests/fixtures/sample-zh.wav) fixtures (also placed under `Supporting-Files/` in the offline evaluation bundle). Check the timestamped transcript against the audio.
3. If testing recording, use consenting participants and grant only the requested input permissions. Check microphone and system audio separately (on macOS, granting Screen & System Audio Recording requires quitting and reopening Turnnote once). Keep an independent copy of important test material, or enable `Keep audio after transcription` before transcription finishes.
4. To test AI notes, either select `Ollama (local)` (`http://localhost:11434/v1`, no API key or external transmission) or configure an approved provider (`DeepSeek`, `OpenAI`, or custom HTTPS endpoint) in Settings and run `Test connection`. Check the destination and possible charges before confirming a request. If no LLM service or credential is available, click `Write notes` to verify the structured editor and Markdown export offline.
5. Review names, decisions and dates against the transcript using the `HH:MM:SS` source timecode pills. Edit and save the note, export Markdown, quit completely (on macOS, wait 1–2 seconds until the Dock running indicator clears so `before-quit` worker teardown finishes) and reopen the app. Verify the saved meeting and exported file.
6. Remove only the test copy. Use Windows Installed Apps or move the copied Mac app to the Bin. Check that the test app is gone and unrelated files are intact. Record whether test data remains. Never remove existing user profiles as part of this test.

Report the first failing step, expected and observed results, OS version and architecture. Redact credentials, account names, local paths and meeting content before sharing evidence.
