# Curbside for Plasma 6

This edition uses the Plasma panel, native controls, shell popup, colors and compositor effects. The theme determines whether it requests blur or contrast. The Electron app remains available separately.

## Local installation

Use Plasma 6 with plasma5support, KDE Notifications, `notify-send` (libnotify), Qt Multimedia, Qt Quick Dialogs and Node.js 22 or newer on PATH. Use the standard per-user Plasma data location. Install the widget with `kpackagetool6 -t Plasma/Applet -i /absolute/path/to/com.kennowtech.curbside-1.0.1.plasmoid`. Use `-u` for a package upgrade. Add Curbside to the panel from the widget picker. Plasma restores the widget at login.

Open the wrench to enable a reminder and set its hour, minute and AM or PM in Central time. The two reminders share a sound. Choose a built-in tone or use the folder button to pick a local audio file. Test previews up to 30 seconds. The audio file stays local. System notification settings can affect banners and sound.

Pick a weekday or choose **Help me find my day · offline**. Streets with multiple routes use a block and an odd or even side. No street selection is sent to a server. The settings button controls optional reminders and signed calendar checks.

A short-lived Node process runs the same schedule and signature code as the desktop edition. It runs locally on expansion and half-hour boundaries, with a daily network check when enabled. The shell starts no Electron process. The calendar cache lives under the user's data directory in curbside/calendar.json. From 1.0.1, only calendar updates are automatic by default. The refresh arrow verifies dates and shows a link to GitHub for new releases. Use **Install widget updates automatically** in settings to opt in. Turn both switches off for manual checks only. The new panel interface loads at your next login. Curbside never restarts the shell. When offline, the widget uses saved or bundled dates and reports missing coverage.

## Maintainers

From the repository root, use `bun install --frozen-lockfile`, `bun run build`, `bun run plasma` and `bun test`. Packaging requires zip. Only the resulting archive includes the generated offline street index, helper and icons. Inspect the installed widget in isolation with `plasmawindowed com.kennowtech.curbside`. Verify the route, bulk deadline and holiday rollover before switching away from another edition.
