#!/bin/sh
# Compatibility only. Both independent builds also accept a project cwd.
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENGINE=$(node --input-type=module -e 'import {pathToFileURL} from "node:url"; console.log((await import(pathToFileURL(process.argv[1]))).resolveEngine())' "$ROOT/kit/resolve.mjs")
exec sh "$ROOT/$ENGINE/kit/build.sh" "$@"
