# Handoff: Story Guide screen app

*Written 2026-12-05 by the Teller's Forge Collaboration Team. Read this first, then `concept.md`, `decisions.md`, `connection.md` and `ai-helper.md` in this folder.*

## Where things stand

- **Milestone 0 (look):** done. HTML mock-ups of the three screens are in `mockups/`: `story-guide.html`, `player.html` and `table.html`. The owner approved the look *tentatively* and will come back to it.
- **Milestone 1 (connect and track a hero):** in progress. Step 1 of 5 (the hero rule book: heroes, stats, items, Story Guide changes and player requests, notices) is in `shared/.../game/` (13 checks). Step 2 (game ID card, host listens on the Wi-Fi, QR code on the host screen) is in `shared/.../connect/` and `hostApp/` (12 more checks: `:shared:desktopTest` and `:hostApp:test`). Step 3 (phone scans or pastes the join link, gets a permanent seat, is let back in on reopening) adds `SeatBook`, the `/tf/join` and `/tf/seat` doors, `HostClient`, and the Android scanner and pages (8 more checks, 33 in all). Steps 4 and 5 (hero sheet on the phone, Story Guide changes with notices, player requests with Approve / Decline, saved game state, While you were away, Keep screen on, find by name, pause hosting, remove seat, new join code) add `HostTable`, `Announcer`, `/tf/sheet`, `/tf/ask`, `PlayerSession` and `FindByName` (9 more checks, 42 in all). Steps: 1 rule book, 2 host listens and shows a QR code, 3 phone joins, 4 track a hero live, 5 staying connected. The host window shows the game name, the QR code, a "Copy join link" button and the list of seats; the Android app can scan or paste the join link and shows its seat. The first time the host runs, Windows asks whether to let it use the network: allow it on private networks.
- **Milestone 1:** done and merged (PRs 3 to 6), tested on the Windows PC with the emulator.
- **Milestone 2 (combat):** built: `shared/.../game/Combat.kt`, the host's `CombatPanel.kt`, the phone's battle card and a basic Table screen, plus the Eggs Over Sunburn test pack in `sample-game/`. 54 automatic checks.
- **Milestone 3 (wiki game data):** in progress. Done: `shared/.../game/Bestiary.kt` reads wiki Bestiary pages, `hostApp/.../WikiLibrary.kt` finds the wiki, the combat panel has a creature picker, and stories open as zips (`StoryMarkdown.kt`, `StoryZip.kt`, format in `docs/story-pack.md`). 79 automatic checks.
- **Milestone 3:** done and merged (PRs 8 to 14).
- **Milestone 4 (AI helper):** built: context maps from a big online AI (`shared/.../ai/ContextMap.kt`), the layered live context (`LiveContext.kt`), prompts and packets (`Prompts.kt`), Accept / Edit / Decline cards (`Suggestion.kt`), travel encounter rolls (`Travel.kt`); on the host `AiDesk.kt`, `LocalAi.kt` (Ollama and Whisper), `Listener.kt` (microphone), `AiHelper.kt` and the third-column `AiPanel.kt`. The test story ships with a test map (`sample-game/eggs-over-sunburn/context-map.md`). `:hostApp:aiCheck` checks it against the real Ollama without the window. Full guide: `ai-helper.md`. 113 automatic checks.
- **Milestone 4:** done and merged (PRs 15 to 17).
- **Milestone 5 (installers, Debian, browser clients):** done and merged (PRs 18 to 21, plus the icon): the Windows installer and `.deb` settings with the bundled Bestiary and the Teller's Forge icon (`packaging/README.md`), and docking the online AI's window beside the screen (`WindowDock.kt`). Linux is tested in a VirtualBox Debian machine on the Windows PC (owner's choice, 2026-12-05). Browser clients: the host serves a player and Table page at `/play`, and the QR code now holds that web link (the app reads it too); see `connection.md`.
- **Skins (2026-12-07):** the three approved skins from `skins/` (Tavern Table, Wildlands, Deep Hauler) are built into the host, the phone app and the browser page, beside Plain. Painters: `shared/.../skin/` (Kotlin copies of the JavaScript, checked pixel by pixel). Skinned parts: `shared/.../screens/SkinParts.kt`; colours and fonts: `Theme.kt` (`LocalSkin`, `Look`). Story `Skin:` line, "Next look" in the host's Story panel. Fonts in `hostApp/src/main/resources/web/fonts/` and `androidApp/src/main/assets/fonts/`.
- **All drafted skins (2026-12-10):** the host and the browser page also offer every other skin in `skins/` (52 more, decor included). They are not ported to Kotlin: the host runs the skins' own JavaScript painters in V8 (Javet) with a stand-in canvas that draws through Skia (`hostApp/.../host/skin/`: `JsSkins.kt`, `SkiaCanvasBridge.kt`; `web/skins/app/canvas-shim.js`). Which painter paints which part: `web/skins/app/app-skins.js` (`TFApp`); colours and fonts: `SkinLooks.kt` + `web/skins/app/looks.js`, both made by `tools/skins/gen_looks.py`. Look picker: Back / Next / All looks in the Story panel. Android shows these skins as Plain for now. How to refresh after a skin changes: `tools/skins/README.md`.
- **Three modes checked (2026-12-09):** the Table screen now shows what the Story Guide pushes from the host's new "Table screen" panel (place, situation, a map or scenery picture), in and out of fights; heroes can gain new items (host "Add item", player "Ask" for a new item). See `decisions.md`.
- The app lives in the public Teller's Forge project on GitHub, in the folder `story-guide-screen/`.

## What works (checked 2026-12-05)

- The host app opens a window on Windows (`:hostApp:run`).
- The Android app builds (`:androidApp:assembleDebug`, an APK of about 9 MB) and runs on an Android emulator.
- The shared automatic test passes (`:shared:desktopTest`).
- All three builds were rerun and passed in this folder after the move into the public project.

## What's next, in order

1. **Milestone 1: connect and track a hero.** Build the host and phone connection from `connection.md`: QR join, a permanent game ID and join key, permanent seats, find-by-name on the Wi-Fi, reconnect on open or wake, "While you were away", Keep screen on. Also the approve/decline flow for player changes and instant Story Guide changes with a notice. Includes a test where a phone reconnects to the same game after the host was paused for days.
2. Milestone 2: combat (turn order by Courage, battle groups, conditions counting down, vague enemy health for players).
3. Milestone 3: game data read from the Teller's Forge wiki files.
4. Milestone 4: AI helper (local Ollama and Whisper; a large online AI for prep). Done; see `ai-helper.md`.
5. Milestone 5: Debian host, the `.deb` package, a Windows installer, browser clients, polish.

Milestones are checkpoints only. The first test version is everything in the concept (concept section 10).

## Open questions (ask the owner, one at a time)

- Mock-up details to revisit: stats and numbers shown, art choices, double-tap behaviour, the extra buttons.
- Debian test setup: WSL or a VirtualBox virtual machine. WSL may conflict with VirtualBox.
- **d100 edition (owner, 2026-12-05: must be supported):** the d100 rules aren't fully built yet. The app already has a per-story dice setting (`DiceSystem`, the story file's `Dice:` line, shown in the host's Story panel). Nothing in the app is tied to d20: stats are free names and numbers, the app never rolls dice, and vague health is a fraction of full Life. When the d100 rules are ready, anything that does check maths (AI tips, check helpers) must read the story's dice setting instead of assuming d20.

## Known problems

- Cloud sessions can't download from Google's Android site (dl.google.com is blocked), so the full Gradle build only runs on the Windows PC. The shared game logic can be checked in the cloud with a small stand-alone Kotlin build that points at `shared/src/*/kotlin/org/tellersforge/screen/game` (or `.../skin` for the painters). If Maven Central refuses with 429, use the mirror `https://maven-central.storage-download.googleapis.com/maven2/`.

- `compose.desktop.currentOs` was replaced by plain Compose dependencies (2026-12-05), as the Compose 1.13 plugin asks.
- Windows path length: this repo needs `git config core.longpaths true`, because some source paths are long.
- Debian builds and the installers are untested.

## Rules that must not be broken

- The game master is the **Story Guide**, never "Story Teller".
- **The host has final authority** and does all calculation. Anything a client can do, the host can do too.
- **Player changes** need Story Guide approval. **Story Guide changes** apply at once and notify the player.
- **Table mode** is display only.
- **Naming:** the game or product is "Teller's Forge". The people who make it are the "Teller's Forge Collaboration Team", which is also the name on Git commits, with the email tellersforgeRPG@gmail.com.
- **Hard division:** adapted Creative Commons stories may be published only as separate story packs under their own licences and credits. Nothing from them appears in the app's own look, examples or built-in content, or is shown as original Teller's Forge work.
- Use only original Teller's Forge art in the app and mock-ups. Check where an image comes from before using it.
- Generic names only: nothing from any film, game or book.
- British spelling (armour, colour, grey).

## Decisions so far

The full dated list is in `decisions.md`. In short:

- One Kotlin + Compose Multiplatform codebase builds the Windows host, the Debian host and the Android app (Player and Table modes). Browser clients come last.
- Clients are real installed apps. HTML is only for checking the look.
- Connection: see `connection.md`. Reconnect the moment the app is opened or looked at; Keep screen on (on by default in Table mode); optional background connection, off by default; same game, same credentials across days.
- The app goes into the owner's own Linux distro as a `.deb`.
- Licence: app code MIT (`LICENSE`). Rules CC BY-SA 4.0. The name, branding, artwork and physical products are not Creative Commons.
- The app is a folder in the public Teller's Forge project, because it carries the rules.

## How to build and run

### Tools (as installed on the main Windows computer, 2026-12-04)

| Tool | Version |
|---|---|
| Java | Eclipse Temurin JDK 21 (`JAVA_HOME` set) |
| Git | 2.56 |
| Android Studio | 2026.2 |
| Android SDK (`ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`) | platforms `android-37.0` and `android-37.2`, build-tools 37.0.0, platform-tools, emulator, command-line tools 24.0 |
| Emulator image | `android-37.0` Google APIs x86_64; virtual device named `TF_Phone` (Pixel 8) |

### Project versions

Kotlin 2.4.21 · Compose Multiplatform 1.13.0 · Android Gradle Plugin 9.5.3 · Gradle 9.9.3 (wrapper included) · Java 21 · Android compile SDK 37.2 (written as `release(37) { minorApiLevel = 2 }`; Compose 1.13 needs it) · target SDK 37 · minimum Android 8 (SDK 26). All versions live in `gradle/libs.versions.toml`.

### Windows

Run these from inside the `story-guide-screen` folder:

```powershell
.\gradlew.bat :hostApp:run                 # open the host app window
.\gradlew.bat :shared:desktopTest          # run the automatic checks
.\gradlew.bat :hostApp:test               # the host's automatic checks
.\gradlew.bat :hostApp:aiCheck            # the AI helper against the real Ollama (no window)
.\gradlew.bat :hostApp:packageMsi          # Windows installer (see packaging/README.md)
```

The first build downloads its building blocks, which takes a few minutes.

### Android

```powershell
.\gradlew.bat :androidApp:assembleDebug
# The APK is at androidApp\build\outputs\apk\debug\androidApp-debug.apk
& "$env:ANDROID_HOME\emulator\emulator.exe" -avd TF_Phone      # start the emulator
& "$env:ANDROID_HOME\platform-tools\adb.exe" install -r androidApp\build\outputs\apk\debug\androidApp-debug.apk
```

To use a real phone instead, turn on USB debugging on it and run the same `adb install` command.

### Debian

`./gradlew :hostApp:packageDeb` builds the `.deb` (see `packaging/README.md`). Tested 2026-12-05 in a VirtualBox Debian 13 machine: builds (64 MB) without the Android SDK, installs, starts on GNOME, 69 host checks pass on Linux. In a VM the log may say "Cannot create Linux GL context"; the app falls back to software drawing and works.
