# Decisions

Every decision about the app, with its date. Newest at the bottom.

## 2026-12-04

- **Tech:** one Kotlin + Compose Multiplatform codebase builds the Windows host, the Debian host and the Android app. The host does all the math and has final say.
- **Clients are real apps.** The Android app is a proper installed app with Player and Table modes. HTML is used only for visual mock-ups.
- **Connection:** the app reconnects the moment it is opened or looked at, shows the last known information at once, and catches up on missed changes ("While you were away"). A background connection is optional, off by default. See `connection.md`.
- **Keep screen on:** a switch keeps the window open and the screen awake even if the connection drops. On by default in Table mode, off by default in Player mode.
- **Same game, same credentials:** each saved game has a permanent ID and join key; each phone gets a permanent seat. Phones reconnect to the same game across pauses, restarts and days, as long as both devices are on and on the same network.
- **Concept rule kept:** the first test version is everything in the concept (section 10). Milestones are checkpoints on the way.
- **Concept rule kept:** other devices with a web browser can join too (section 3), built last.
- **Distro:** the app will be included in the user's own Linux distro as a `.deb`.
- **Milestones:** 0 mock-ups → 1 connect and track a hero → 2 combat → 3 game data → 4 AI helper → 5 Debian, installers, browser clients, polish.
- **Mock-ups:** look tentatively approved; to revisit stats, art choices, double-tap, extra buttons.
- **Versions:** Kotlin 2.4.21, Compose Multiplatform 1.13.0, Android Gradle Plugin 9.5.3, Gradle 9.9.3, Java 21, Android compile SDK 37, minimum Android 8 (SDK 26).

## 2026-12-05

- **Licence (owner's ruling):** the game system is Creative Commons (CC BY-SA 4.0). The name Teller's Forge, its branding, creative works made from it by the owner, and any physical products (hardware, accessories) are not Creative Commons. The owner may still change the licence. The app's code is under the MIT licence, like the Teller's Forge scripts; the rules it contains stay CC BY-SA 4.0.
- **Where the app lives:** as the folder `story-guide-screen/` inside the public Teller's Forge GitHub project (tellersforge/tellersforge), because the app carries the Teller's Forge rules.
- **Art:** original Teller's Forge art is fine to show publicly (owner's ruling).
- **Hard division from adapted stories (owner's ruling):** adapted Creative Commons stories and their images may be published under their own licences, as separate story packs, each with its own credits and licence. They never become part of the app's own look, examples or built-in content, and nothing from them is shown as if it were original Teller's Forge work. The app keeps each story pack's licence and credits with it and shows them.

- **Milestone 1, step 1 (hero rule book):** the shared code now knows heroes, stats (current and full total), items, and the two change rules: Story Guide changes apply at once with a notice; player changes wait for Approve or Decline. Notices are numbered, so a phone can ask for everything since the last one it saw ("While you were away"). Code: `shared/src/commonMain/kotlin/org/tellersforge/screen/game/`.
- **Stats stay between 0 and the full total.** 0 Life is the floor (the Basic rules: at 0 Life the Story Guide decides what happens), and healing never goes past the full total. The Story Guide can change a full total, for example after a level up. Stat names are free text, so any genre and both editions (d20, d100) fit.
- **Milestone 1, step 2 (host listens, shows a QR code):** each saved game has a `game-card.json` (game id, name, join key) in its own folder under `~/Teller's Forge Screen/games/`. The host listens on port 47820 (or the next free one up to 47829) on the home network and answers `/tf/hello` with the game's id and name, never the key. The QR code holds `tfscreen://join?v=1&game=…&key=…&name=…&host=…&port=…`. Building blocks: Ktor (network), ZXing (QR code), kotlinx.serialization (save files and messages). Until game picking exists, the host opens the made-up sample game "The Ember Bridge".
- **Milestone 1, step 3 (phone joins):** a phone sends the game id and join key from the QR code to `/tf/join` and gets a permanent seat (seat number, seat id and a secret seat token). The host saves seats in `seats.json` beside the game card. Opening the app again sends the seat ticket to `/tf/seat` and the phone is let straight back in, even after the host was closed for days. The phone side of this lives in shared code (`HostClient`), so the automatic checks run the real host against the real phone code. The hero sheet on the phone comes in step 4.
- **Scanner:** the Android app uses its own scanner (CameraX 1.7.0 for the camera, ZXing to read the code), so it works without Google services. A "Paste join link" button is the fallback for the emulator and for tablets without a camera; the host has a matching "Copy join link" button.
- **Android 17 local network permission:** apps that target Android 17 (SDK 37) must ask the player before reaching devices on the home network (`ACCESS_LOCAL_NETWORK`). The app asks just before it first connects. Older Android versions don't ask.
- **Milestone 1, steps 4 and 5 (track a hero live, staying connected):** the host keeps the rule book in `game-state.json` beside the game card, saved after every change. The Story Guide gives each seat a hero; a phone sees only its own hero. The phone asks the host for its sheet about every 1.5 seconds while the app is on screen (`/tf/sheet`), and sends requests to `/tf/ask`; nothing runs in the background (background connection stays off by default). Polling was picked over a permanent connection because it is simpler and recovers by itself after Wi-Fi drops; it can be swapped later.
- **Staying connected:** the last known sheet shows at once on opening; the phone reconnects when opened or woken; notices that arrived while it was away are listed under "While you were away" with a "Got it" button; Keep screen on is a switch on the sheet (off by default in Player mode). The host announces the game on the Wi-Fi by name (mDNS, `_tfscreen._tcp`, with the game id but never the key), and a phone that can't reach the old address looks for its game by name. "Pause hosting" keeps the door open but tells phones to wait; they carry on by themselves when hosting resumes. The Story Guide can remove a seat and make a new join code.
- **Sample heroes:** until real game data arrives (Milestone 3), a new game gets two made-up heroes, Captain Sweatpants and Bill.
- **Not in Milestone 1 yet:** a player typing in a starting hero on the phone (the rule book supports it; the phone form comes with game data in Milestone 3).
