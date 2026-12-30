#!/bin/sh
set -eu
here=$(CDPATH='' cd -P "$(dirname "$0")" && pwd)
exec /bin/sh "$here/Open Project Tree.command" "$@"
