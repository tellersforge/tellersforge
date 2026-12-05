# How the host and the apps connect

Agreed 2026-12-04. Not built yet; this is the design Milestone 1 builds.

## Joining
- The host shows a QR code. The Android app scans it with its own scanner.
- No accounts, no passwords, no internet. Everything stays on the home Wi-Fi.

## Joining from a browser (no app)

The QR code holds a web link: `http://<computer>:47820/play#v=1&game=…&key=…&name=…`. A phone's own camera opens it in the browser, where the player names the device and joins; the Teller's Forge app reads the same link. The key sits after `#`, which a browser never sends over the network, and the page removes it from the address bar after joining. The seat ticket is kept in that browser, so reopening `http://<computer>:47820/` lets the player back in. The page (`hostApp/src/main/resources/web/play.html`) uses the same doors as the app and does everything the player app does: the starting-hero form, the hero sheet with asks, the battle card, While you were away, and the Table screen when the Story Guide makes the device the Table. It can't find the game by name after the computer's address changes, and can't keep the screen on (browsers allow that only on https); scan the code again if the address changed.

## Same game, same credentials
- **Game ID card:** every saved game gets a permanent ID and secret join key, saved with the game. The same QR code keeps working across pauses, restarts and days.
- **Seats:** the first time a phone joins, the host gives it a private seat ticket for that game. After that the phone never rescans; it shows its ticket and is let back in.
- **Find by name:** the host announces its game on the Wi-Fi. The phone looks for its game by name, so a new network address after a router restart doesn't matter. The last known address is tried too.
- **Paused vs gone:** if the host is on but hosting is paused, the phone shows "Waiting for the Story Guide to resume …" and joins on its own when hosting resumes.

## While the app is open
- Opening the app or waking the screen: the last known sheet shows at once, the app reconnects at the same moment, then lists changes made while it was away.
- Connection dot: green = live, amber = reconnecting.
- **Keep screen on:** keeps the window open and the screen awake. If the connection drops, the window stays and keeps retrying.
- Background connection: optional setting, off by default.

## The Story Guide stays in charge
- Remove a seat (lost phone, player left).
- Make a new join code for a game.
- See all seats and who is connected.

## What it can't fix
Host off or asleep, phone off or not on that Wi-Fi, or a router that blocks devices from seeing each other. The app says which is likely.
