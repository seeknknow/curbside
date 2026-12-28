# Curbside for Android 13+

[Install or repair Android 1.0.2](../INSTALL.md#android-13-or-later). If the previous build crashes on startup, update it directly from Downloads.

The APK includes a 4×2 home screen widget. Select your route using the local street list or weekday buttons. Only the weekday is saved from the lookup. No location or contacts permission is needed.

Cart alerts run the evening or day before pickup at your selected Central time. Optional bulk reminders run the day before the Wednesday noon booking deadline. Enable notifications and exact alarms for precise scheduling. Android notification volume and Do Not Disturb apply. Select silence, one of three tones or a file through the system picker.

The APK includes 2026 and 2027 for offline use. See the Thanksgiving week note in the [README](../README.md). Daily checks can be turned off. Checks contact KennowTech for a signed feed. The server sees normal connection metadata. From 1.0.1, calendar updates default on. Software releases trigger a notice and a link to GitHub. The widget arrow checks dates and releases without installing software. Only enable **Install app updates automatically** if you want Curbside to download verified APKs. Android may require installation permission and confirmation. Turn both switches off for manual checks only.

## Build from the repository root

Run `bun install --frozen-lockfile`. Use JDK 21 (JAVA_HOME), Kotlin 2.0.21 (KOTLIN_HOME), Android 35 android.jar (ANDROID_JAR), Android build tools (BUILD_TOOLS directory containing aapt2, d8, zipalign and apksigner) and zip on PATH. Set ANDROID_KEYSTORE to a dedicated single-key keystore and ANDROID_PASS_FILE to a restricted password file. Keep both outside the checkout. Run `bun run android` for the signed and verified APK in dist.

## Compare with the desktop schedule

With JDK 21 on PATH, run

```sh
mkdir -p scratch
"$KOTLIN_HOME/bin/kotlinc" android/src/Schedule.kt android/src/UpdatePolicy.kt android/test/Parity.kt -include-runtime -d scratch/parity.jar && bun tools/android-check.ts | java -jar scratch/parity.jar
```

The comparison covers pickup dates, recycling uncertainty, bulk deadlines, calendar expiry and a late Central time reminder.

Use `bun tools/android.ts --unsigned` for a local build check without signing keys. The unsigned APK is for inspection only.

The APK filename follows the manifest version. For an Android-only release, use the existing desktop binaries and `bun tools/sign.ts REVISION PRIVATE_KEY_PATH --android-only`. On an unlocked Android 17 test device with calendar sync enabled, run `bun tools/android-startup.ts SERIAL` after installation. It stops and starts Curbside seven times and checks window focus and the scheduled job.
