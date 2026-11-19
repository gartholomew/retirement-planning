#!/bin/sh
# Build the production image from this checkout and serve it at http://localhost:8080 until stopped.
# Needs Docker. `npm run e2e` runs the journeys against it, and CI publishes the image it builds.
set -e
docker build --platform linux/amd64 --build-arg REVISION="$(git rev-parse HEAD)" -t retirement-planning .
exec docker run --rm -p 127.0.0.1:8080:80 retirement-planning
