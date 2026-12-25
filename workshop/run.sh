#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
IDE="${IDEA_HOME:-/Applications/IntelliJ IDEA.app/Contents}"
if [ -x "$IDE/plugins/Kotlin/kotlinc/bin/kotlinc" ]; then
  KOTLIN="$IDE/plugins/Kotlin/kotlinc/bin/kotlinc"
  if [ -z "${JAVA_HOME:-}" ] && [ -x "$IDE/jbr/Contents/Home/bin/java" ]; then
    export JAVA_HOME="$IDE/jbr/Contents/Home"
  fi
else
  KOTLIN=kotlinc
fi
JAR="$(mktemp -d)"
trap 'rm -f "$JAR/course.jar"; rmdir "$JAR"' EXIT
"$KOTLIN" workshop/Course.kt -include-runtime -d "$JAR/course.jar"
"${JAVA_HOME:+$JAVA_HOME/bin/}java" -jar "$JAR/course.jar" "$@"
