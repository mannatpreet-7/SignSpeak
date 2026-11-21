# SignSpeak native + Serverpod staging area

This directory is an additive first-stage scaffold inside the existing SignSpeak repository. The React/Vite app remains at the repository root and has not been moved, replaced, or modified for this stage.

## Proposed generated layout

After installing Flutter/Dart and the Serverpod CLI, run `serverpod quickstart signspeak` from `native/serverpod/`. The generated workspace is expected to contain:

```text
native/
  README.md
  serverpod/
    signspeak/
      signspeak_server/   # Dart Serverpod endpoints, models, migrations, config
      signspeak_client/   # Generated Dart protocol and endpoint client
      signspeak_flutter/  # Flutter app; depends on the generated client
```

Only `native/README.md` and the empty `native/serverpod/` staging directory exist now. The package directories above are a plan, not generated or configured projects. No Flutter screens, endpoints, schema, dependency manifests, database credentials, or mock backend have been added.

## Environment inspection (2026-11-15)

- Existing web application: React 18 + Vite 5 at the repository root; local MediaPipe JS/WASM/TFLite assets are in `public/mediapipe/`.
- Existing five static labels are Open Palm → Hello, Thumbs Up → Yes, Closed Fist → I need help, Peace → Peace, and Index Point → I need this. The live implementation is JavaScript and uses browser camera APIs; it cannot be imported directly into Flutter/Dart.
- Flutter SDK: not installed (`flutter` not found); Dart SDK: not installed (`dart` not found).
- Serverpod CLI: not installed (`serverpod` not found); no Serverpod project/configuration or `pubspec.yaml` exists yet.
- Git: 2.47.3 is installed, but this opened workspace is not a Git repository (`git status` reports no `.git`). No repository was initialized.
- PostgreSQL: no `psql`, `pg_isready`, Docker, Podman, or running PostgreSQL service was detected. Java is 11; Android SDK tools (`adb`, `sdkmanager`) are absent.
- Target recommendation: install Flutter stable 3.47.9 or later (Dart bundled with Flutter), then use a matching Serverpod 4.1.x CLI/server/client package version. Current Serverpod 4 docs specify Flutter 3.44.4 / Dart 3.12.2 minimum; Google’s MediaPipe Flutter repository reports testing with Flutter 3.47.9. Pin Serverpod package versions together when generated; verify exact stable versions at setup time.

## Integration decision (no code implemented yet)

- Generate the Serverpod Dart client from the server endpoints; the Flutter app should use that generated package via a local path dependency. Endpoint calls become typed client methods after `serverpod generate`.
- During development the Serverpod API defaults to port 8080. `localhost` works for desktop/web on the development host; Android Emulator uses `10.0.2.2:8080`; a physical phone uses the development computer’s reachable LAN address. Production uses an HTTPS Serverpod host. Set Serverpod `publicHost`, `publicPort`, and `publicScheme` to match the address the device can reach.
- Keep all camera frames and hand landmarks on the device. Only phrase CRUD requests and completed-practice summaries should cross the network to Serverpod. PostgreSQL stores saved phrases and practice-history rows; no authentication system is planned for this hackathon scope.
- Do not reuse the browser JavaScript MediaPipe bundle as if it were Dart. For Flutter, the preferred candidate is Google’s MediaPipe Tasks Flutter package `mediapipe_vision` plus Flutter camera capture, subject to an SDK/device smoke test. Google’s Flutter package documents Hand Landmarker and multiple Flutter target platforms. The `hand_landmarker` pub.dev plugin is Android-only, so it is not the default cross-platform choice.
- For local development, current Serverpod 4 documentation describes an integrated start workflow and an embedded PostgreSQL option; neither is installed or verified in this workspace. Production still needs a real PostgreSQL service/configuration and secure connection settings.

## Next steps (later implementation stage)

1. Install Flutter (and verify `flutter doctor`), then install the matching Serverpod 4.1.x CLI and verify `serverpod version`.
2. From this staging directory, generate the standard Serverpod server/client/Flutter workspace; keep it nested here.
3. Implement only Saved Phrases CRUD and Practice History create/list endpoints with PostgreSQL models and migrations.
4. Connect the generated client from the Flutter app, first using an emulator/localhost configuration and then a device-reachable development URL.
5. Port and test the five existing angle rules in Dart separately from the React code; exercise local MediaPipe hand tracking with actual supported devices. Camera frames must not be sent to the backend.

## References checked

- Serverpod quickstart and generated server/client/Flutter workflow: https://docs.serverpod.dev/quickstart
- Serverpod endpoint generation and typed client calls: https://docs.serverpod.dev/concepts/working-with-endpoints
- Serverpod configuration (API host/port and database settings): https://docs.serverpod.dev/concepts/server-fundamentals/configuration
- Google MediaPipe Tasks Flutter packages and supported platforms: https://github.com/google/flutter-mediapipe
- Android-only Flutter hand-landmarker package details: https://pub.dev/packages/hand_landmarker
