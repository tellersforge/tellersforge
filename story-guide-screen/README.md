# Teller's Forge: Digital Story Guide Screen

A free, open helper app for Teller's Forge Story Guides. The host app runs on Windows or Debian; players and the table join from the Android app over home Wi-Fi with a QR code. No accounts, no internet.

**Start here:** [docs/HANDOFF.md](docs/HANDOFF.md) (where things stand, and how to build). Design: [docs/concept.md](docs/concept.md). Decisions: [docs/decisions.md](docs/decisions.md). Connection design: [docs/connection.md](docs/connection.md).

## Folders

| Folder | What's in it |
|---|---|
| `shared/` | Code every app uses: rules, game data, sync, screens |
| `hostApp/` | Story Guide app for Windows and Debian |
| `androidApp/` | Android app (Player and Table modes) |
| `mockups/` | HTML mock-ups, for checking the look only |
| `docs/` | Design papers |
| `packaging/` | Windows installer and Debian package (Milestone 5) |
| `sample-game/` | A small made-up game for testing |

## Building

Needs Java 21 and the Android SDK (`JAVA_HOME` and `ANDROID_HOME` set). Run the commands from inside this `story-guide-screen` folder. The first build downloads its building blocks.

```powershell
.\gradlew.bat :hostApp:run                 # start the host app
.\gradlew.bat :androidApp:assembleDebug    # build the Android app
.\gradlew.bat :shared:allTests             # run the automatic checks
```
