#!/usr/bin/env bash
# Sets up everything needed to build the Android app, inside tools/ next to this file. Nothing is installed into the system.
# Run from Git Bash on Windows:   ./setup_tools.sh              Java, Gradle, Android SDK (about 0.6 GB to download)
#                                 ./setup_tools.sh --emulator   the same and a virtual phone (about 2.3 GB more)
# Google's Android SDK license is shown during the run and has to be accepted by a person: https://developer.android.com/studio/terms
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p tools/dl tools/sdk/cmdline-tools
jdk=https://aka.ms/download-jdk/microsoft-jdk-21-windows-x64.zip
gradle=9.9.4 gradle_sum=b2e9488498a2495d12f499d55c9a16fc48b1961ef051d384e13276e333de9f9b
sdk=commandlinetools-win-17093898_latest.zip sdk_sum=967ec3b35648fec8bb5720e2745b04073767a1ce

if [ ! -d tools/jdk ]; then
  echo 'Java...'; curl -sfL "$jdk" -o tools/dl/jdk.zip
  sum=$(curl -sfL "$jdk.sha256sum.txt" | grep -oiE '[0-9a-f]{64}' | head -1)
  echo "$sum  tools/dl/jdk.zip" | sha256sum -c --quiet
  unzip -q tools/dl/jdk.zip -d tools/dl/jdk && mv tools/dl/jdk/jdk-* tools/jdk
fi
if [ ! -d tools/gradle ]; then
  echo 'Gradle...'; curl -sfL "https://services.gradle.org/distributions/gradle-$gradle-bin.zip" -o tools/dl/gradle.zip
  echo "$gradle_sum  tools/dl/gradle.zip" | sha256sum -c --quiet
  unzip -q tools/dl/gradle.zip -d tools/dl && mv "tools/dl/gradle-$gradle" tools/gradle
fi
if [ ! -d tools/sdk/cmdline-tools/latest ]; then
  echo 'Android SDK tools...'; curl -sfL "https://dl.google.com/android/repository/$sdk" -o tools/dl/sdk.zip
  echo "$sdk_sum  tools/dl/sdk.zip" | sha1sum -c --quiet
  unzip -q tools/dl/sdk.zip -d tools/dl/sdk && mv tools/dl/sdk/cmdline-tools tools/sdk/cmdline-tools/latest
fi
rm -rf tools/dl
source android/env.sh
# The list goes through a file: Windows cuts package names at the semicolon on a command line.
printf '%s\n' 'platform-tools' 'platforms;android-36' 'build-tools;36.1.0' > tools/packages.txt
[ "${1:-}" = --emulator ] && printf '%s\n' 'emulator' 'system-images;android-36;google_apis;x86_64' >> tools/packages.txt
sdkmanager.bat --sdk_root="$ANDROID_HOME" --package_file="$(cygpath -w "$PWD/tools/packages.txt")"
if [ "${1:-}" = --emulator ] && [ ! -d tools/android-home/avd/melt.avd ]; then
  echo no | avdmanager.bat create avd -n melt -k 'system-images;android-36;google_apis;x86_64' -d pixel_7
fi
echo 'Ready. Next: source android/env.sh && cd android && ./gradlew assembleDebug'
