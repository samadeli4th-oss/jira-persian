#!/usr/bin/env bash
# Runs the checks that need no Jira: the rules for administrators' wording (MarkupGuard) and the JSON reader.
#   usage: tools/test.sh        (tools/build.sh runs it first)
# Needs: JDK 21+ (javac, java).
set -euo pipefail
JAVA_RELEASE="${JAVA_RELEASE:-21}"
B="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$B/build/test"
S="$B/java/src/ir/arasstech/persian"
rm -rf "$OUT"; mkdir -p "$OUT"
javac --release "$JAVA_RELEASE" -encoding UTF-8 -Xlint:all -Werror -d "$OUT" \
  "$S/MarkupGuard.java" "$S/Json.java" "$B/java/test/ir/arasstech/persian/SelfTest.java"
java -cp "$OUT" ir.arasstech.persian.SelfTest
