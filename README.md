# Curbside

**Is it just trash, or does recycling go out too?**

I have the Village calendar stuck to my refrigerator with a magnet. At 11 PM, my smart lights even change color in the hallway to remind me to take the trash out. Somehow I still miss the cue. And when I do notice, I still have to go back to the fridge to figure out which carts to roll out.

I spend most of my time on my PC or my phone, so I put the answer there. I built Curbside for my own household in Greenville, Wisconsin. I hope you find it useful too.

**[Download Curbside](https://kennowtech.com/curbside/) · [Installation guide](INSTALL.md) · [Contribute](CONTRIBUTING.md) · [Questions](mailto:curbside@kennowtech.com)**

> **Public preview 0.1.5.** Bundled dates end December 31, 2026. No verified 2027 calendar is included. If dates run out, use the [Village’s official page](https://www.greenvillewi.gov/department/garbage_and_recycling.php) until an updated calendar arrives. Independent of the Village and provided as is without warranty. Alerts may be late or missed. Confirm your route, holiday changes, fees and booking deadlines directly with Public Works.

KennowTech provides Curbside free of charge and without obligation. The software is fully open source under the MIT license. Fork it for your own community. Ideas, corrections and improvements are welcome.

[KennowTech](https://kennowtech.com/) is a local small business in Greenville, Wisconsin. We offer computer repair, help and training, and we love simply geeking out over technology.

## Try the Android preview

Install the signed [Android 13+ app](android/README.md), select your regular weekday or find it offline, then tap **Add to home screen**. Tap the widget to change routes, themes, alerts or update settings. Calendar coverage currently ends in 2026.

## Try the desktop preview

KDE users can install the [native Plasma 6 widget](plasma/README.md) for a panel popup that follows their shell theme. The cross-platform tray app below works independently.

Left-click the tray icon to toggle the collection popup. Click away or press Escape to dismiss it. Right-click for the tray menu. Use `--open` to show the popup on first start, or omit it for quiet login startup.

**Appearance** offers Follow system, Light and Dark. Follow system reads KDE window and selection colors locally and uses the desktop light/dark preference on other platforms. The translucent popup is part of the tray app and does not require a Plasma extension. On KDE Wayland with XWayland, run with `GTK_IM_MODULE=xim` scoped to Curbside and pass `--ozone-platform=x11` at startup for panel positioning.

- On Linux, make the AppImage executable and launch it on a desktop with a system tray. If FUSE is unavailable, use `./Curbside-0.1.5.AppImage --appimage-extract-and-run`. KDE Plasma is the tested desktop.
- On Windows, the preview installer is unsigned by Microsoft Authenticode. Native Windows testing is pending. Verify the release checksum before use.
- Choose **Collection day** if you know your weekday. Otherwise, open **Help me find my day · offline**, pick your street and, when needed, your block and odd or even side. For example, W6100s covers W6100 through W6199. If unavailable or unclear, call Greenville Public Works at 920-757-7276.
- One cart means trash. Two carts mean trash and recycling. A question mark means to check your route or calendar. Read the status text for details. Collection stays visible through the end of the day in Central time.
- Bulk pickup normally runs Thursday for all routes. Buy a sticker for **each item** at Village Hall by **Wednesday noon**. Check the [Village's fees, rules and official calendar](https://www.greenvillewi.gov/department/garbage_and_recycling.php) for eligibility and holiday office hours. This independent reminder cannot book a pickup.
- In **Reminders and sound**, choose separate Central times for the day before cart collection and Tuesday bulk booking. Reminders start disabled and default to 6 PM. The desktop must be awake with Curbside running. A missed reminder can catch up later the same day.
- Select No sound, Soft chime, Sunrise, Twin bell or a local WAV, MP3, OGG, FLAC or M4A file. Use **Test** to preview. Audio plays for up to 30 seconds. Desktop files are limited to 25 MB. Keep the file in place because Curbside stores its path locally. If decoding fails, Curbside attempts the built-in chime. Audio follows system volume and output routing.

## Privacy and coverage

The offline index contains streets and aggregated route labels. It uses the [Village route polygons](https://services1.arcgis.com/AK12XGOfzttnFFY1/arcgis/rest/services/RefuseCollection/FeatureServer/0) and [public street points](https://services.arcgis.com/VJeP6MUQzbTKwSpv/arcgis/rest/services/AddressPoints_OpenData/FeatureServer/0). Only the build tool contacts the GIS services. No GPS, address input, analytics, advertising or accounts. Choosing a street saves just the weekday. Preferences, reminder dates and verified calendars are held locally. Source links open in your browser.

The app checks KennowTech at startup and every 24 hours while open. Disable checks in **Calendar and updates**. Requests expose ordinary network metadata such as your IP address, never your route. Signed calendar checks use the bundled public key. A failed check retains saved data. No invented dates after coverage ends.

Questions or feedback? Email [curbside@kennowtech.com](mailto:curbside@kennowtech.com). For private security concerns please use email and omit personal information. If you would like to chip in toward hosting, [ask about optional support](mailto:curbside@kennowtech.com?subject=Optional%20support%20for%20Curbside).

## Build and adapt

Install Bun, then run `bun install --frozen-lockfile`, `bun run build`, `bun test` and `bun run start`. Use `bun run pack --linux --win` for x64 packages on a suitable host. Electron supplies native menus without a remotely hosted interface.

For a fork, replace the source URLs, geography, timezone, weekly rules, contact details, branding, application ID, public verification key and both update endpoints. Review rights for your community's data separately. The MIT license covers our software. We do not redistribute the Village PDF. A macOS menu-bar edition remains a future target.

## Calendar maintenance

1. Run `bun tools/zones.ts` to regenerate the aggregate street index. Review changed routes and test ambiguous blocks before packaging.
2. Run `bun tools/watch.ts` daily with Poppler and Tesseract available. New PDF bytes, missing links, missing years or changed bulk wording require review. The layout reader expects the Greenville 2026 grid. It groups marked days by service week, checks cadence and compares holiday moves with the number of Friday bulk exceptions in the scanned text.
3. Review both pages against the generated candidate under `scratch/`. Check all three weekdays, New Year boundaries, bulk deadlines and missing colors. The inferred holiday rule needs review each year. Do not sign uncertain dates as definite. Update the bundled baseline in src/schedule.ts and tests when accepting a new year.
4. Build on a trusted host. Run `bun tools/sign.ts REVISION PRIVATE_KEY_PATH [REVIEWED_JSON ...]` with an increasing integer and an Ed25519 private key stored outside the checkout. Keep the public key in release.pub. Retain all supported years in each revision.
5. After release approval, serve the exact packages, block maps and latest YAML files under /curbside/releases/ on KennowTech.com. Publish dist/feed.json last at /curbside/feed.json. Calendar-only revisions can reference the existing packages. The app verifies the feed signature and checks downloaded installer bytes against its signed SHA-512 digest before offering a restart. Test a complete upgrade on each supported system before public rollout.
