# Getting started with Curbside

[Download Curbside](https://apps.kennowtech.com/curbside/) for Greenville, Wisconsin. Choose one desktop edition to avoid duplicate reminders. There is no macOS build yet. All four installers include both 2026 and 2027. You can choose a route and see pickups offline. Connect for future updates.

## Update preferences in 1.0.1

**Upgrading from 1.0.0 or earlier?** The old combined setting can install updates automatically. To upgrade by hand, turn it off and download the installer directly. A manual check in the old version can also install software. Once upgraded, automatic software installation is off.

Open **About** beside the version to find KennowTech credits, the Curbside website and GitHub. On the Android widget, tap the carts or version for About and the circular arrow for updates. On Plasma, click the refresh icon beside About. In the desktop panel or Android app, select **Check for updates**.

**Starting with 1.0.1**, calendar updates are on by default. Curbside announces new versions and links to [official GitHub releases](https://github.com/seeknknow/curbside/releases). It downloads and installs software only if you turn on the separate installation switch. Earlier combined settings carry over for calendars only. Previously paused checks stay paused.

**Check for updates** refreshes signed dates and checks for releases without downloading software. For manual checks only, turn both switches off. If you enable software installation alone, background checks leave saved pickup dates alone. If system notifications are blocked, open Curbside to see the release link.

In Windows and Linux, open **Update settings** in the panel or **Calendar and updates** in the tray menu. In Plasma, open the settings icon. On Android, open **Calendar and updates**.

- **Android** — Open the new APK and choose **Update**. Only grant Curbside permission to install apps if you want automatic software installation.
- **KDE Plasma** — From your downloads directory run `kpackagetool6 -t Plasma/Applet -u "$PWD/com.kennowtech.curbside-1.0.1.plasmoid"`. The new interface loads at your next login without restarting Plasma.
- **Windows** — Use **Restart to install verified update** if the tray offers it, or run the new installer. If enabled, future versions install and relaunch when the popup is closed.
- **Linux AppImage** — Use the tray update if offered, or quit Curbside and replace the old AppImage. Make the new file executable, keep it in a folder you can write to and point any startup shortcut to that file.

Desktop checks run at startup and daily while running. In the tray menu, use **Calendar and updates → Check now**. Android schedules daily checks subject to Android’s background limits. Plasma checks daily while loaded. Signed calendar updates arrive independently of new software. With automatic checks off, the desktop panel starts with **Automatic checks paused**. You can run a manual check without changing that preference.

## Check your download

Use the release files from KennowTech or [seeknknow/curbside](https://github.com/seeknknow/curbside/releases). Compare the entire result with [SHA256SUMS](https://apps.kennowtech.com/curbside/releases/SHA256SUMS), preferably from the other host. A match checks the bytes and does not certify safety. Stop on any mismatch or unexpected publisher. Keep system protections enabled.

- GitHub names the Windows file `Curbside.Setup.1.0.1.exe`. KennowTech uses spaces instead of the first two dots. Both have the same SHA-256. Use the name you downloaded in the command below.
- In Windows PowerShell in Downloads, run `Get-FileHash -Algorithm SHA256 -LiteralPath '.\Curbside Setup 1.0.1.exe'`.
- On Linux, run `sha256sum Curbside-1.0.1.AppImage` or substitute the downloaded filename. An APK can also be checked on a computer before transfer.

## Android 13 or later

**Android 1.0.2** fixes a crash on launch. If 1.0.1 closes immediately, you can update without opening it. Leave Curbside installed to keep your settings.

1. Download [Curbside-1.0.2.apk](https://apps.kennowtech.com/curbside/releases/Curbside-1.0.2.apk) from KennowTech or the [GitHub release](https://github.com/seeknknow/curbside/releases/tag/v1.0.2). Verify the file as described above. This developer-signed APK is distributed outside Google Play.
2. Open the file in Downloads. If prompted, tap **Settings** and enable **Allow from this source** only for the browser or file manager opening the APK. Go back and choose **Update** or **Install**.
3. If you enabled that permission, search Android Settings for **Install unknown apps**, select the same browser or file manager and switch **Allow from this source** off again. On Pixel, use **Settings → Apps → Special app access → Install unknown apps**. Menu names vary. Keep Play Protect enabled. If blocked, stop and contact curbside@kennowtech.com. [Google’s installation guide](https://support.google.com/pixelphone/answer/7391672).
4. Open Curbside, choose a weekday and tap **Add to home screen**. Approve placement, or long-press an empty home screen area and choose **Widgets → Curbside**. Tap the widget to return to settings.
5. Enable notifications for alerts and allow alarms and reminders for precise timing. Sound follows notification volume and Do Not Disturb. If you enable automatic software installs, Android may require permission and ask for confirmation. To remove it, uninstall Curbside in Android settings.

## Windows x64

This installer is **unsigned** and was tested in a Windows 11 virtual machine. Windows may show an unknown publisher warning. If you are uncomfortable with the warning, wait for a publisher-signed release.

1. Verify **Curbside Setup 1.0.1.exe**, run the installer and launch Curbside from Start.
2. Look in the taskbar notification area, including hidden icons. Click the cart to open it. Right-click for settings and updates. Remove through Settings → Apps → Installed apps.

## Linux x64 with a system tray

In the download directory, run

```sh
chmod +x Curbside-1.0.1.AppImage
./Curbside-1.0.1.AppImage --open
```

If FUSE is unavailable, run `./Curbside-1.0.1.AppImage --appimage-extract-and-run --open`. Use the tray icon as described above. Keep the file in a permanent location if adding it to Startup Applications. Quit, remove any startup entry and delete the AppImage to uninstall.

## KDE Plasma 6

Install Node.js 22 or newer, plasma5support, KDE Notifications, `notify-send` (libnotify), Qt Multimedia and Qt Quick Dialogs through your distribution. Use the standard per-user Plasma data location. From the download directory run

```sh
kpackagetool6 -t Plasma/Applet -i "$PWD/com.kennowtech.curbside-1.0.1.plasmoid"
```

Choose **Add Widgets**, search for Curbside and drag it to the panel or desktop. Open the wrench for settings. For a one-time upgrade from an earlier preview use `-u` instead of `-i`. Log out and back in if Plasma still displays the previous version. Remove the widget and run `kpackagetool6 -t Plasma/Applet -r com.kennowtech.curbside` to uninstall.

## Your first pickup

Pick your normal weekday even on a holiday week. The offline finder can use a street, block and odd or even side. Confirm ambiguous results with the Village. A green cart means trash and a second blue cart adds recycling. Check the text for shifts. Bulk dates are separate and require advance stickers. Curbside cannot book a pickup.

Turn on cart or bulk reminders, choose Central time and select silence, a built-in tone or a local audio file. For example, choose **11 PM** for a reminder the night before pickup. Keep the desktop app running or the Plasma widget loaded. Sleep, permission and power settings can delay alerts.

With automatic software installation enabled, Windows and Linux restart Curbside after the popup closes. Keep the AppImage in a writable directory. Plasma loads the new interface at the next login. Android may require confirmation. Questions? [Email KennowTech](mailto:curbside@kennowtech.com).
