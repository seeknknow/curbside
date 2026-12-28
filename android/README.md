# Curbside for Android 13+

The APK includes a 4×2 home screen widget. Select your route using the local street list or weekday buttons. Only the weekday is saved from the lookup. No location or contacts permission is needed.

Cart alerts run the evening or day before pickup at your selected Central time. Optional bulk reminders run the day before the Wednesday noon booking deadline. Enable notifications and exact alarms for precise scheduling. Android notification volume and Do Not Disturb apply. Select silence, one of three tones or a file through the system picker.

The installer includes 2026. Connect once and tap **Check for updates** to cache 2027 dates offline. See the Thanksgiving week note in the [README](../README.md). Daily checks can be turned off. Checks contact KennowTech for a signed feed. The server sees normal connection metadata. Open **Calendar and updates → Allow automatic app updates** and grant Android's install permission to Curbside only if you trust it. Curbside verifies the signed SHA-512 digest, package name, higher version code and installed signing certificate before requesting a self-update. Android may require a confirmation notification. If notifications are disabled, enable them and use **Check for updates** to retry. Turning off scheduled checks still allows manual checks. Tap the circular arrow on the widget to check and install updates. Tap the carts or version for About. The launcher widget updates with the app.

## Build from the repository root

Run `bun install --frozen-lockfile`. Use JDK 21 (JAVA_HOME), Kotlin 2.0.21 (KOTLIN_HOME), Android 35 android.jar (ANDROID_JAR), Android build tools (BUILD_TOOLS directory containing aapt2, d8, zipalign and apksigner) and zip on PATH. Set ANDROID_KEYSTORE to a dedicated single-key keystore and ANDROID_PASS_FILE to a restricted password file. Keep both outside the checkout. Run `bun run android` for the signed and verified APK in dist.

## Compare with the desktop schedule

With JDK 21 on PATH, run

```sh
mkdir -p scratch
"$KOTLIN_HOME/bin/kotlinc" android/src/Schedule.kt android/test/Parity.kt -include-runtime -d scratch/parity.jar && bun tools/android-check.ts | java -jar scratch/parity.jar
```

The comparison covers pickup dates, recycling uncertainty, bulk deadlines, calendar expiry and a late Central time reminder.
