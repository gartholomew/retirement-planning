#!/bin/sh
# Installs node_modules in the current folder, unless the last install finished and package-lock.json hasn't changed
# since. npm writes node_modules/.package-lock.json once an install finishes.
# Run by hand, `npm install` can write package-lock.json and node_modules/.package-lock.json at the same moment, so only
# a newer package-lock.json means that package-lock.json has changed.
installed_package_lock=node_modules/.package-lock.json
# `npm install` doesn't put back a file missing from a package, so an install cut short starts again from nothing.
[ -f "$installed_package_lock" ] || exec npm ci --no-audit --no-fund
[ package-lock.json -nt "$installed_package_lock" ] || exit 0
# An `npm install` that is killed leaves the last install's .package-lock.json, which would make it look finished.
rm "$installed_package_lock"
# `npm install` changes only the packages that package-lock.json changed: about 1 second for a small change, where
# `npm ci` takes about 25. Without --no-save, `npm install` would also rewrite a package-lock.json that disagrees with
# package.json.
npm install --no-save --no-audit --no-fund
