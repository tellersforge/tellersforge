# Handoff: CLAROS, the Teller's Forge distro

*Written 2026-12-05 by the Teller's Forge Collaboration Team. Read this first.*

## What this is

CLAROS (Computer Library Access Recovery Operating System) is the official operating system of Teller's Forge. It is a custom live-USB system built on Zorin OS 18.1 (Ubuntu 24.04 "noble") that runs from a 64 GB stick with a persistence partition, written with Rufus. CLAROS-UI 87 is its own desktop look (slug `claros-ui`). Before 2026-12-04 the look was called "Helm".

CLAROS is part of the same family of projects as the Story Guide screen app (`../story-guide-screen/`) and the owner's writing tools. It is the machine those apps run on and ship in:

- **Story Guide screen app.** It already builds a `.deb` and is tested on Debian, and CLAROS is noble-based. Installing that `.deb` during the build is the natural way to bake it in.
- **Writing tools** (writing suite, dashboard, map creator). These go in when each is ready for Linux. The writing suite still needs a Linux pass: it uses a Windows-only folder path, opens Edge, and places its window with Windows calls.

**How a finished app goes into the OS:**

1. Add it under `build/custom/overlay/opt/<name>/`, or add a `.deb` plus a hook in `build/custom/hooks/`.
2. Add a launcher in `build/custom/overlay/usr/share/applications/<name>.desktop`.
3. Rebuild.

## Where the files live

The build project lives on the owner's laptop in a folder called `ZorinRemaster`, not in this repository. That's because the ISO is not public yet (see "Rules"). The project's own notes are the source of truth, and this file is the public summary.

| Path in the project | What |
|---|---|
| `README.md` | Running log, newest first. The build commands are near the top. |
| `HANDOFF.md` | The full private version of this handoff. |
| `VM-TESTING.md` | How to test CLAROS-UI in the test VM. |
| `BACKLOG.md` | Build plan (milestones M0 to M8), conflicts and the owner's open decisions. |
| `DEV-QUEUE.md` | Apps that go into the OS, and OS requirements. |
| `TESTING.md`, `PROPRIETARY-AUDIT.md` | Hardware test checklist; what proprietary software is allowed and why. |
| `docs/` | Design briefs: layout and functionality, CLAROS-UI app access, palettes, idle panels, date formats, the Core-parity audit report, third-party licences. |
| `build/build.sh`, `build/config.sh` | The remaster script and its settings (label `CLAROS`, file prefix `claros-<base>`). |
| `build/custom/` | Package lists, Flatpak removals, debconf, hooks (`10-look`, `20-ollama`, `30-claude-code`, `40-comfyui`, `50-claros-ui`) and overlay files. |
| `build/claros-ui/` | Builds the CLAROS-UI engine into `/opt/claros-ui`: Hyprland 0.57.2, AGS, a patched GTK 4, hyprtoolkit and hyprland-guiutils. |
| `build/claros-ui-bundle/` | Makes a tar that installs CLAROS-UI on an already-installed Zorin 18 PC, offline. |
| `build/audit/core_parity.py` | Core-parity audit, run at the end of every build. |
| `build/dev/` | Helpers: build status, starting the test VM, ISO inspection, package-removal simulation. |
| `themes/claros-ui/` | CLAROS-UI itself: `shell/` (the real AGS shell), `session/`, `restyle/` and `vm-test/`. Also `mockup/`, a design page only, which isn't shipped. |
| `themes/patriot/` | Patriot UI (veteran edition), kept completely separate from CLAROS-UI. |
| `cache/` | Offline cache: debs, fonts, toolchains and the engine tarball. |
| `iso-in/`, `iso-out/` | The original Zorin ISOs, and the finished ISOs, checksums, logs and bundles. |

## How it builds

There are two VirtualBox VMs on the laptop. **Never run both at once**, and never snapshot a running VM.

- **Build VM.** Reached over SSH on localhost. It has no DNS, so packages are fetched on Windows into the project's cache and their checksums checked before use.
- **Test VM.** Boots an ISO from `iso-out/`. It needs the VBoxSVGA graphics adapter. Start it headless.

Inside the build VM:

```
sudo bash /mnt/remaster/build/build.sh            # full build (zstd -19), about 2 hours
sudo bash /mnt/remaster/build/build.sh --fast     # test build (zstd -3)
bash /mnt/remaster/build/dev/status.sh            # progress
```

`build.sh` does these steps in order:

1. Unpacks the Zorin ISO.
2. Works on it in a chroot: packages, KDE Plasma, hooks, overlay files, and CLAROS-UI copied to `/usr/share/claros-ui`.
3. Cleans up, then checks that every library is still present.
4. Splits the squashfs into layers under 4 GB, so Rufus ISO mode works.
5. Builds a hybrid ISO.
6. Runs the parity audit.

`OFFLINE=yes` in `config.sh` skips network updates.

## Where it stands (2026-12-05)

- **Newest ISO:** `claros-pro-20261204-1326.iso` (6.88 GB). The build is clean but it hasn't been tested in the VM yet. It fixes a shell crash seen on real hardware (a GTK 4 null-pointer bug) and adds hyprland-guiutils.
- **Last known good:** `claros-pro-20261204-1022.iso`, tested in the VM. CLAROS-UI started on real hardware before that crash.
- **VM testing works.** The real Hyprland + AGS session runs in the test VM, and a shared folder shows edits from Windows at once. Getting there found three bugs that hid or broke CLAROS-UI on the stick:
  - the live boot turned off Wayland
  - a cleanup step removed a library Hyprland needs
  - the OS star icon couldn't be read

  All three are fixed in the build.

## What's left, in order

1. **VM-test ISO 1326.** Boot it, start CLAROS-UI, check that `hyprland-dialog` is present and that the shell loads GTK from `/opt/claros-ui`, then record the result.
2. **Write the stick and test on real hardware.** Try the Palette with a mouse. Check whether persistence survives a known Ubuntu live-session panic at shutdown.
3. **Bring the apps in:** the Story Guide screen app `.deb` via a hook, then the writing tools as each gets its Linux pass.
4. **CLAROS-UI work:**
   - universal mode first, with Writing as a switchable mode
   - idle-screen content on the ISO
   - the Logseq restyle
   - check Krita on real hardware
   - carry the latest design-page changes (Zero point, Date display and Settings windows; idle timer) into the real AGS shell
5. **Backlog milestones M0 to M8.** These cover the Plasma layouts (Classic, Parchment, Typewriter, Archive, Noir, Cartographer), setup wizards, sync and publishing tools.
6. **Open decisions for the owner** (ask one at a time):
   - palette numbers
   - a trademark check on the name CLAROS (if it fails, the fallback name is "Teller's Forge OS", decided 2026-12-05)
   - a licence for the CLAROS code
   - when and how to release

## Rules that must not be broken

- **No public ISO yet.** Wait until the name is trademark-checked. The current ISO is built on Zorin OS Pro and can't be shared. A shareable edition must be built on Zorin Core + KDE Plasma and pass the Core-parity audit first.
- No proprietary binaries in the ISO except authorized hardware drivers and firmware. Everything else goes in the Proprietary Software Installer list. No AI model weights in the ISO.
- No personal files or manuscripts in the ISO.
- Logos and seals appear only in Patriot UI, which goes to the services' public affairs offices before distribution. The name LCARS never appears in files or code.
- Never delete anything; archive before overwriting. The owner types every password, code and payment detail.
- Naming: always "Teller's Forge"; the game master is the "Story Guide". Commits use "Teller's Forge Collaboration Team" with tellersforgeRPG@gmail.com.
