# Curbside

**Is it just trash, or does recycling go out too?**

I have the Village calendar stuck to my refrigerator with a magnet. At 11 PM, my smart lights even change color in the hallway to remind me to take the trash out. Somehow I still miss the cue. And when I do notice, I still have to go back to the fridge to figure out which carts to roll out.

I spend most of my time on my PC or my phone, so I put the answer there. I built Curbside for my own household in Greenville, Wisconsin. I hope you find it useful too.

Curbside is the first release from [KennowTech Apps](https://apps.kennowtech.com/). [See the roadmap to 1.0.0](#roadmap-to-100).

## Download Curbside 0.1.10

This release fixes the paused update message and improves button contrast on light desktops. Plasma follows the shell theme even when application colors differ.

[GitHub release and checksums](https://github.com/seeknknow/curbside/releases/tag/v0.1.10) · [How automatic updates work](#automatic-updates-from-017)

| Your device | Direct download | Before installing |
| --- | --- | --- |
| Android 13+ | [Android app and widget · APK](https://apps.kennowtech.com/curbside/releases/Curbside-0.1.10.apk) | Developer-signed, outside Google Play |
| Windows x64 | [Windows installer · EXE](https://apps.kennowtech.com/curbside/releases/Curbside%20Setup%200.1.10.exe) | Unsigned preview, tested in a Windows 11 VM |
| KDE Plasma 6 | [Native widget · Plasmoid](https://apps.kennowtech.com/curbside/releases/com.kennowtech.curbside-0.1.10.plasmoid) | Requires Node.js 22+ |
| Linux x64 | [Desktop app · AppImage](https://apps.kennowtech.com/curbside/releases/Curbside-0.1.10.AppImage) | Needs a system tray |

[Setup and removal](INSTALL.md) · [Checksums](https://apps.kennowtech.com/curbside/releases/SHA256SUMS) · [All releases](https://github.com/seeknknow/curbside/releases) · [KennowTech downloads](https://apps.kennowtech.com/curbside/) · [Contribute](CONTRIBUTING.md)

The same [signed calendar](calendar/feed.json) serves all four editions. Leave calendar checks enabled to receive verified dates without reinstalling. Offline devices keep their saved schedule.

> **Public preview 0.1.10.** The signed update covers pickups through December 31, 2027. The installers include 2026, so connect once and use **Check for updates** to save 2027 dates offline. See the [Village calendar](https://www.greenvillewi.gov/2027%20Curbside%20Pick-Up%20and%20Holiday%20Schedule.pdf?t=202612280829030). Independent of the Village and provided as is without warranty. Alerts may be late or missed. Confirm your route, holiday changes, fees and booking deadlines directly with Public Works.

KennowTech provides Curbside free of charge and without obligation. The software is fully open source under the MIT license. Fork it for your own community. Ideas, corrections and improvements are welcome.

[KennowTech](https://kennowtech.com/) is a local small business in Greenville, Wisconsin. We offer computer repair, help and training, and we love simply geeking out over technology.

## See Curbside in action

**Curbside 0.1.10 screenshots** · Select any image to see it full size. These examples use Wednesday and Thursday routes.

| Android app | Home screen widget |
| --- | --- |
| ![Pixel app showing About, Thursday trash and an 11 PM reminder](docs/screenshots/android.png?v=0.1.10) | ![Tap the carts for About or the arrow to check for updates](docs/screenshots/widget.png?v=0.1.10) |

| Linux tray | KDE Plasma | Windows tray |
| --- | --- | --- |
| ![Wednesday trash and verified calendar revision 8](docs/screenshots/desktop.png?v=0.1.10) | ![Plasma showing Up to date and the refresh button](docs/screenshots/plasma.png?v=0.1.10) | ![Light theme in Windows 11](docs/screenshots/windows.png?v=0.1.10) |

The Windows screenshot was captured in Windows 11 using LSW. See the [website gallery](https://apps.kennowtech.com/curbside/#screenshots) or open a close-up of [Android About](docs/screenshots/android-about.png?v=0.1.10), [Android update results](docs/screenshots/updates.png?v=0.1.10), [desktop About](docs/screenshots/desktop-about.png?v=0.1.10) or [Plasma About](docs/screenshots/plasma-about.png?v=0.1.10).

## Try the Android preview

Install the signed [Android 13+ app](android/README.md), select your regular weekday or find it offline, then tap **Add to home screen**. Tap the widget to change routes, themes, alerts or update settings. Connect once for the signed 2027 calendar.

## Try the desktop preview

KDE users can install the [native Plasma 6 widget](plasma/README.md) for a panel popup that follows their shell theme. The cross-platform tray app below works independently.

Left-click the tray icon to toggle the collection popup. Click away or press Escape to dismiss it. Right-click for the tray menu. Use `--open` to show the popup on first start, or omit it for quiet login startup.

**Appearance** offers Follow system, Light and Dark. Follow system reads KDE window and selection colors locally and uses the desktop light/dark preference on other platforms. The translucent popup is part of the tray app and does not require a Plasma extension. On KDE Wayland with XWayland, run with `GTK_IM_MODULE=xim` scoped to Curbside and pass `--ozone-platform=x11` at startup for panel positioning.

- On Linux, make the AppImage executable and launch it on a desktop with a system tray. If FUSE is unavailable, use `./Curbside-0.1.10.AppImage --appimage-extract-and-run`. KDE Plasma is the tested desktop.
- On Windows, the preview installer is unsigned by Microsoft Authenticode. We tested installation and the tray panel in Windows 11 using LSW’s QEMU emulator. Verify the release checksum before use.
- Choose **Collection day** if you know your weekday. Otherwise, open **Help me find my day · offline**, pick your street and, when needed, your block and odd or even side. For example, W6100s covers W6100 through W6199. If unavailable or unclear, call Greenville Public Works at 920-757-7276.
- One cart means trash. Two carts mean trash and recycling. A question mark means to check your route or calendar. Read the status text for details. Collection stays visible through the end of the day in Central time.
- Bulk pickup normally runs Thursday for all routes. Buy a sticker for **each item** at Village Hall by **Wednesday noon**. Check the [Village's fees, rules and official calendar](https://www.greenvillewi.gov/department/garbage_and_recycling.php) for eligibility and holiday office hours. This independent reminder cannot book a pickup.
- In **Reminders and sound**, choose separate Central times for the day before cart collection and Tuesday bulk booking. Reminders start disabled and default to 6 PM. The desktop must be awake with Curbside running. A missed reminder can catch up later the same day.
- Select No sound, Soft chime, Sunrise, Twin bell or a local WAV, MP3, OGG, FLAC or M4A file. Use **Test** to preview. Audio plays for up to 30 seconds. Desktop files are limited to 25 MB. Keep the file in place because Curbside stores its path locally. If decoding fails, Curbside attempts the built-in chime. Audio follows system volume and output routing.

## About and updates

Open **About** beside the version to find KennowTech credits, the Curbside website and GitHub. On the Android widget, tap the carts or version for About and the circular arrow for updates. On Plasma, click the refresh icon beside About. In the desktop panel or Android app, select **Check for updates**.

A manual check runs immediately, even when scheduled checks are paused. It verifies and installs available software and calendar updates. Android may ask for confirmation. Plasma loads new interface code at your next login. Windows and Linux may restart Curbside.

| Edition | What happens after verification |
|---|---|
| Windows | Curbside runs the per-user installer and relaunches when the popup is closed. |
| Linux AppImage | Keep the AppImage in a writable folder. Curbside replaces the file at the same path and relaunches when the popup closes. |
| KDE Plasma | The package updates without restarting Plasma. The new interface loads at the next login. |
| Android | Open **Calendar and updates → Allow automatic app updates** and grant Curbside permission if prompted. Android may ask you to tap a notification. The widget updates with the app. |

## Roadmap to 1.0.0

Curbside stays in preview pending confirmation of the November 24 exception and completion of release testing.

1. **Confirm Thanksgiving week.** Curbside assumes recycling on Wednesday, November 24, 2027 based on the two-week cycle. The Village PDF leaves that cell blank. Thursday and Friday routes move to November 26 and 27 respectively, both with recycling. Bulk pickup moves to Friday, November 26, with a Wednesday noon deadline.
2. **Test the year change.** Check the last 2026 and first 2027 pickups on every edition, including an offline restart after the calendar has synced.
3. **Confirm reminders.** Check that an 11 PM Central alert sounds once, shows the right carts and leaves the next reminder scheduled.
4. **Verify upgrades.** Confirm the four editions keep route, theme and sound preferences through an update. Recheck public downloads and recovery after an interrupted download.

[Report a problem or suggest an improvement](https://github.com/seeknknow/curbside/issues) without sharing your street address.

## Privacy and coverage

The offline index contains streets and aggregated route labels. It uses the [Village route polygons](https://services1.arcgis.com/AK12XGOfzttnFFY1/arcgis/rest/services/RefuseCollection/FeatureServer/0) and [public street points](https://services.arcgis.com/VJeP6MUQzbTKwSpv/arcgis/rest/services/AddressPoints_OpenData/FeatureServer/0). Only the build tool contacts the GIS services. No GPS, address input, analytics, advertising or accounts. Choosing a street saves just the weekday. Preferences, reminder dates and verified calendars are held locally. Source links open in your browser.

The app checks KennowTech at startup and every 24 hours while open. Disable checks in **Calendar and updates**. Checks send ordinary network information such as your IP address. When a newer Windows version is available, Electron also sends a locally generated, persistent random installation ID to KennowTech for phased rollouts. It does not include your street, route or reminder settings. Signed calendar checks use the bundled public key. A failed check retains saved data. No invented dates after coverage ends.

Questions or feedback? Email [curbside@kennowtech.com](mailto:curbside@kennowtech.com). For private security concerns please use email and omit personal information. If you would like to chip in toward hosting, [support Curbside here](https://apps.kennowtech.com/curbside/donate/).

## Build and adapt

Install Bun, then run `bun install --frozen-lockfile`, `bun run build`, `bun test` and `bun run start`. Use `bun run pack --linux --win` for x64 packages on a suitable host. Electron supplies native menus without a remotely hosted interface.

For a fork, replace the source URLs, geography, timezone, weekly rules, contact details, branding, application ID, public verification key and both update endpoints. Review rights for your community's data separately. The MIT license covers our software. We do not redistribute the Village PDF. A macOS menu-bar edition remains a future target.

## Calendar maintenance

The [live feed](https://apps.kennowtech.com/curbside/feed.json) and [repository mirror](calendar/feed.json) contain signed calendar data. Published release assets remain snapshots. The watcher compares the official PDF with the latest signed revision. A changed PDF triggers a separate review of every page. For a 2027 calendar-only update, `bun tools/calendar-update.ts PRIVATE_KEY_PATH` compares the extracted candidate with an independently verified review in `scratch/2027.review.json` and checks the PDF hash. It stages a new signed feed without changing software versions. Keep keys outside the repository. Publish only after checking the source and tests, then verify both mirrors.

1. Run `bun tools/zones.ts` to regenerate the aggregate street index. Review changed routes and test ambiguous blocks before packaging.
2. Run `bun tools/watch.ts` daily with Poppler and Tesseract available. New PDF bytes, missing links, missing years or changed bulk wording require review. This checkout’s original layout reader expects the Greenville 2026 grid. The 2027 PDF uses a different single-page layout. It groups marked days by service week, checks cadence and compares holiday moves with the number of Friday bulk exceptions in the scanned text.
3. Review all pages against the generated candidate under `scratch/`. Check all three weekdays, New Year boundaries, bulk deadlines and missing colors. The inferred holiday rule needs review each year. Do not sign uncertain dates as definite. Update the bundled baseline in src/schedule.ts and tests when accepting a new year.
4. Build all four editions on a trusted host. Increase Android versionCode and align package, widget and Android versions. Run `bun tools/sign.ts REVISION PRIVATE_KEY_PATH [REVIEWED_JSON ...]` with an increasing integer and an Ed25519 private key stored outside the checkout. Keep the public key in release.pub. Before replacing the feed, keep the previous Plasma package in dist and run `bun tools/verify-release.ts` on Linux. Retain all supported years in each revision.
5. After release approval, serve the exact packages, block maps and latest YAML files under /curbside/releases/ on KennowTech.com. Publish dist/feed.json last at /curbside/feed.json. Calendar-only revisions can reference the existing packages. The app verifies the feed signature and checks downloaded installer bytes against its signed SHA-512 digest before installation. Test a complete upgrade on each supported system before public rollout.
