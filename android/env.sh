# Points the shell at the tools in kid/tools. Use from Git Bash:  source android/env.sh
K="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export JAVA_HOME="$(cygpath -w "$K/tools/jdk")" ANDROID_HOME="$(cygpath -w "$K/tools/sdk")" GRADLE_USER_HOME="$(cygpath -w "$K/tools/gradle-home")"
export ANDROID_USER_HOME="$(cygpath -w "$K/tools/android-home")" ANDROID_AVD_HOME="$(cygpath -w "$K/tools/android-home/avd")"
# Java's local sockets fail in this computer's usual temp folder.
export TMP="$(cygpath -w "$K/tools/tmp")" TEMP="$(cygpath -w "$K/tools/tmp")"
export PATH="$K/tools/sdk/platform-tools:$K/tools/sdk/emulator:$K/tools/sdk/cmdline-tools/latest/bin:$PATH"
mkdir -p "$K/tools/tmp" "$K/tools/android-home/avd"
