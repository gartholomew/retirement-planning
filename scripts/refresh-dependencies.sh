#!/bin/sh
# Installs node_modules in the current folder, unless the last install finished and package-lock.json hasn't changed
# since. npm writes node_modules/.package-lock.json once an install finishes, so an install cut short gets redone.
# `npm install` can write package-lock.json and node_modules/.package-lock.json at the same moment, so only a newer
# package-lock.json means that it has changed.
installed_package_lock=node_modules/.package-lock.json
[ -f "$installed_package_lock" ] && ! [ package-lock.json -nt "$installed_package_lock" ] && exit 0
npm ci --no-audit --no-fund
