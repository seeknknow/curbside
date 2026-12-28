# Getting started with Curbside 0.1.10

[Get the free public preview](https://apps.kennowtech.com/curbside/) for Greenville, Wisconsin. Choose one desktop edition to avoid duplicate reminders. There is no macOS build yet. The installer includes 2026. Use **Check for updates** online once for coverage through December 31, 2027. Recycling on November 24, 2027 follows the two-week cycle pending Village confirmation. Check the [official calendar](https://www.greenvillewi.gov/department/garbage_and_recycling.php) whenever a date is missing or uncertain.

## Upgrading from an earlier preview

Open **About** beside the version to find KennowTech credits, the Curbside website and GitHub. On the Android widget, tap the carts or version for About and the circular arrow for updates. On Plasma, click the refresh icon beside About. In the desktop panel or Android app, select **Check for updates**.

A manual check runs immediately, even when scheduled checks are paused. It verifies and installs available software and calendar updates. Android may ask for confirmation. Plasma loads new interface code at your next login. Windows and Linux may restart Curbside.

- **Android** — Open the new APK and choose **Update**. Under **Calendar and updates**, leave automatic updates enabled. If shown, use **Allow automatic app updates** to authorize Curbside itself. This is separate from allowing your browser to install the first APK. Tap **Check for updates** after returning. Android may still ask for confirmation in a notification.
- **KDE Plasma** — From your downloads directory run `kpackagetool6 -t Plasma/Applet -u "$PWD/com.kennowtech.curbside-0.1.10.plasmoid"`. Leave **Update widget and calendar automatically** enabled. The new interface loads at your next login without restarting Plasma.
- **Windows** — Use **Restart to install verified update** if the tray offers it, or run the new installer. Future versions install and relaunch when the popup is closed.
- **Linux AppImage** — Use the tray update if offered, or quit Curbside and replace the old AppImage. Make the new file executable, keep it in a folder you can write to and point any startup shortcut to that file.

Desktop checks run at startup and daily while running. In the tray menu, use **Calendar and updates → Check now**. Android schedules daily checks subject to Android’s background limits. Plasma checks daily while loaded. Signed calendar updates arrive independently of new software. With automatic checks off, the desktop panel starts with **Automatic checks paused**. You can run a manual check without changing that preference.

## Check your download

Use the release files from KennowTech or [seeknknow/curbside](https://github.com/seeknknow/curbside/releases). Compare the entire result with [SHA256SUMS](https://apps.kennowtech.com/curbside/releases/SHA256SUMS), preferably from the other host. A match checks the bytes and does not certify safety. Stop on any mismatch or unexpected publisher. Keep system protections enabled.

- GitHub names the Windows file `Curbside.Setup.0.1.10.exe`. KennowTech uses spaces instead of the first two dots. Both have the same SHA-256. Use the name you downloaded in the command below.
- In Windows PowerShell in Downloads, run `Get-FileHash -Algorithm SHA256 -LiteralPath '.\Curbside Setup 0.1.10.exe'`.
- On Linux, run `sha256sum Curbside-0.1.10.AppImage` or substitute the downloaded filename. An APK can also be checked on a computer before transfer.

## Android 13 or later

1. Download **Curbside-0.1.10.apk**. This is a directly distributed, developer-signed app outside Google Play. If you trust the source, allow your browser or file manager to install this app when prompted. Turn that permission back off afterward. If Android blocks it, stop and ask for help.
2. Open Curbside, choose a weekday and tap **Add to home screen**. Approve placement, or long-press an empty home screen area and choose **Widgets → Curbside**. Tap the widget to return to settings.
3. Enable notifications for alerts and allow alarms and reminders for precise timing. Sound follows notification volume and Do Not Disturb. In **Calendar and updates**, keep automatic checks on. Use **Allow automatic app updates** if shown and tap **Check for updates** when you return. Android can ask you to confirm installation. To remove it, uninstall Curbside in Android settings.

## Windows x64

This installer is **unsigned** and was tested in a Windows 11 virtual machine. Windows may show an unknown publisher warning. If you are uncomfortable with the warning, wait for a publisher-signed release.

1. Verify **Curbside Setup 0.1.10.exe**, run the installer and launch Curbside from Start.
2. Look in the taskbar notification area, including hidden icons. Click the cart to open it. Right-click for settings and updates. Remove through Settings → Apps → Installed apps.

## Linux x64 with a system tray

In the download directory, run

```sh
chmod +x Curbside-0.1.10.AppImage
./Curbside-0.1.10.AppImage --open
```

If FUSE is unavailable, run `./Curbside-0.1.10.AppImage --appimage-extract-and-run --open`. Use the tray icon as described above. Keep the file in a permanent location if adding it to Startup Applications. Quit, remove any startup entry and delete the AppImage to uninstall.

## KDE Plasma 6

Install Node.js 22 or newer, plasma5support, KDE Notifications, `notify-send` (libnotify), Qt Multimedia and Qt Quick Dialogs through your distribution. Use the standard per-user Plasma data location. From the download directory run

```sh
kpackagetool6 -t Plasma/Applet -i "$PWD/com.kennowtech.curbside-0.1.10.plasmoid"
```

Choose **Add Widgets**, search for Curbside and drag it to the panel or desktop. Open the wrench for settings. For a one-time upgrade from an earlier preview use `-u` instead of `-i`. Log out and back in if Plasma still displays the previous version. Remove the widget and run `kpackagetool6 -t Plasma/Applet -r com.kennowtech.curbside` to uninstall.

## Your first pickup

Pick your normal weekday even on a holiday week. The offline finder can use a street, block and odd or even side. Confirm ambiguous results with the Village. A green cart means trash and a second blue cart adds recycling. Check the text for shifts. Bulk dates are separate and require advance stickers. Curbside cannot book a pickup.

Turn on cart or bulk reminders, choose Central time and select silence, a built-in tone or a local audio file. For example, choose **11 PM** for a reminder the night before pickup. Keep the desktop app running or the Plasma widget loaded. Sleep, permission and power settings can delay alerts.

Signed daily checks cover both calendar and software. Windows and Linux restart Curbside after the popup closes. Keep your AppImage in a writable directory. Plasma loads the new interface at the next login. On Android use **Allow automatic app updates** in Curbside and approve any system confirmation. Disable automatic checks in settings to stop future downloads. Questions? [Email KennowTech](mailto:curbside@kennowtech.com).
