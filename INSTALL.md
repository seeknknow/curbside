# Getting started with Curbside 0.1.5

[Get the free public preview](https://kennowtech.com/curbside/) for Greenville, Wisconsin. Choose one desktop edition to avoid duplicate reminders. There is no macOS build yet. Bundled coverage ends December 31, 2026. Check the [official calendar](https://www.greenvillewi.gov/department/garbage_and_recycling.php) whenever a date is missing or uncertain.

## Check your download

Use the release files from KennowTech or [seeknknow/curbside](https://github.com/seeknknow/curbside/releases/tag/v0.1.5). Compare the entire result with [SHA256SUMS](https://kennowtech.com/curbside/releases/SHA256SUMS), preferably from the other host. A match checks the bytes and does not certify safety. Stop on any mismatch or unexpected publisher. Keep system protections enabled.

- GitHub names the Windows file `Curbside.Setup.0.1.5.exe`. KennowTech uses spaces instead of the first two dots. Both have the same SHA-256. Use the name you downloaded in the command below.
- In Windows PowerShell in Downloads, run `Get-FileHash -Algorithm SHA256 -LiteralPath '.\Curbside Setup 0.1.5.exe'`.
- On Linux, run `sha256sum Curbside-0.1.5.AppImage` or substitute the downloaded filename. An APK can also be checked on a computer before transfer.

## Android 13 or later

1. Download **Curbside-0.1.5.apk**. This is a directly distributed, developer-signed app outside Google Play. If you trust the source, allow your browser or file manager to install this app when prompted. Turn that permission back off afterward. If Android blocks it, stop and ask for help.
2. Open Curbside, choose a weekday and tap **Add to home screen**. Approve placement, or long-press an empty home screen area and choose **Widgets → Curbside**. Tap the widget to return to settings.
3. Enable notifications for alerts and allow alarms and reminders for precise timing. Sound follows notification volume and Do Not Disturb. Calendar checks can run daily. Install newer signed APKs over the existing app. To remove it, uninstall Curbside in Android settings.

## Windows x64

This installer is **unsigned** and has not been tested on a native Windows system. Windows may show an unknown publisher warning. If you are uncomfortable with the warning, wait for a tested release.

1. Verify **Curbside Setup 0.1.5.exe**, run the installer and launch Curbside from Start.
2. Look in the taskbar notification area, including hidden icons. Click the cart to open it. Right-click for settings and updates. Remove through Settings → Apps → Installed apps.

## Linux x64 with a system tray

In the download directory, run

```sh
chmod +x Curbside-0.1.5.AppImage
./Curbside-0.1.5.AppImage --open
```

If FUSE is unavailable, run `./Curbside-0.1.5.AppImage --appimage-extract-and-run --open`. Use the tray icon as described above. Keep the file in a permanent location if adding it to Startup Applications. Quit, remove any startup entry and delete the AppImage to uninstall.

## KDE Plasma 6

Install Node.js 22 or newer, plasma5support, KDE Notifications, Qt Multimedia and Qt Quick Dialogs through your distribution. Use the standard per-user Plasma data location. From the download directory run

```sh
kpackagetool6 -t Plasma/Applet -i "$PWD/com.kennowtech.curbside-0.1.5.plasmoid"
```

Choose **Add Widgets**, search for Curbside and drag it to the panel or desktop. Open the wrench for settings. For updates replace `-i` with `-u` and use the new file. Log out and back in if Plasma still displays the previous version. Remove the widget and run `kpackagetool6 -t Plasma/Applet -r com.kennowtech.curbside` to uninstall.

## Your first pickup

Pick your normal weekday even on a holiday week. The offline finder can use a street, block and odd or even side. Confirm ambiguous results with the Village. A green cart means trash and a second blue cart adds recycling. Check the text for shifts. Bulk dates are separate and require advance stickers. Curbside cannot book a pickup.

Turn on cart or bulk reminders, choose Central time and select silence, a built-in tone or a local audio file. For example, choose **11 PM** for a reminder the night before pickup. Keep the desktop app running or the Plasma widget loaded. Sleep, permission and power settings can delay alerts.

Signed calendar checks are optional. Desktop installers may download when a new version is available, with installation offered separately. Plasma and Android app upgrades are manual. You can disable network checks in settings. Questions? [Email KennowTech](mailto:curbside@kennowtech.com).
