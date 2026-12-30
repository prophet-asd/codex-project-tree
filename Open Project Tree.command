#!/bin/sh
set -eu
here=$(CDPATH='' cd -P "$(dirname "$0")" && pwd)
start="$here/plugins/project-tree/server/start"
if [ "${1-}" = "--check" ]; then
  /bin/sh "$start" --tree list >/dev/null
  printf '%s\n' 'Project Tree is ready. 项目树已就绪。'
  exit 0
fi
exec /bin/sh "$start" --tree open
