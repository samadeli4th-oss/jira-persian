#!/usr/bin/env bash
# Copies the Jira API jars needed to compile this app from a local Jira Data Center 11.x installation into ./lib.
# Atlassian's jars are not redistributed in this repository.
#   usage: sudo tools/collect-jira-api.sh [/opt/atlassian/jira]
set -euo pipefail
J="${1:-/opt/atlassian/jira}"
O="$(cd "$(dirname "$0")/.." && pwd)/lib"
mkdir -p "$O"
for p in sal-api atlassian-annotations atlassian-plugins-webresource-api atlassian-plugins-webresource-spi \
         atlassian-json-api jira-api atlassian-plugins-api atlassian-plugins-core jsr305; do
  set -- "$J"/atlassian-jira/WEB-INF/lib/${p}-[0-9]*.jar
  [ -e "$1" ] || { echo "missing: ${p}-*.jar in $J/atlassian-jira/WEB-INF/lib" >&2; exit 1; }
  cp "$@" "$O"/
done
cp "$J"/lib/servlet-api*.jar "$O"/ 2>/dev/null || cp "$J"/lib/jakarta.servlet*.jar "$O"/
# optional: not used by the Java code, and its name may differ in Jira 11
set -- "$J"/atlassian-jira/WEB-INF/atlassian-bundled-plugins/atlassian-rest-v2-plugin-*.jar
if [ -e "$1" ]; then cp "$@" "$O"/; else echo "warning: atlassian-rest-v2-plugin-*.jar not found (optional), continuing" >&2; fi
ls -1 "$O"
