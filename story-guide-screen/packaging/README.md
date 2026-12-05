# Packaging

The installers are built by Compose's packaging tasks; every setting lives in `hostApp/build.gradle.kts` (`nativeDistributions`).

- **Windows installer (`.msi`):** `.\gradlew.bat :hostApp:packageMsi` (on Windows). Output: `hostApp/build/compose/binaries/main/msi/`. It installs per user (no admin needed), asks for the folder, adds a Start menu group "Teller's Forge" and a desktop shortcut. Newer versions replace older ones (fixed upgrade code).
- **Debian package (`.deb`):** `./gradlew :hostApp:packageDeb` (on Debian or Ubuntu, needs `fakeroot` and `dpkg`). Output: `hostApp/build/compose/binaries/main/deb/`. Install with `sudo apt install ./tellers-forge-screen_*.deb`.
- **Bundled Bestiary:** the build copies `wiki/Bestiary/*.md` and the Bestiary pictures (`wiki/Images/BE-*`) into the app (`bundleWiki` task), so the creature picker works without the wiki folder. A wiki folder set in `TF_WIKI`, `~/Teller's Forge Screen/wiki` or above the app still wins.
- **Java runtime:** each installer carries its own trimmed Java runtime (the `modules(...)` list). If the installed app fails with a missing class, run `.\gradlew.bat :hostApp:suggestRuntimeModules` and add what it lists.
- **Icons:** `icons/app.ico` (Windows) and `icons/app.png` (Linux) are made from the Teller's Forge icon (`TellersForge_Icon_Badge_round.png`: a d20 with "TF" on its front face, in a gold-roped round badge, 1024 px, see-through corners) in the owner's Teller's Forge folder. In the Windows icon, the small sizes (16 to 48 px) use the d20-only icon (`TellersForge_Icon_d20.png`, transparent around the die), so it stays readable in the taskbar (owner's choice); 64 px and up show the whole badge.
- **Windows Firewall:** the first start asks whether the app may use the network. Choose private networks. A per-user install can't add the rule by itself (that needs an administrator).
