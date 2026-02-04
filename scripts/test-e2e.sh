#!/bin/bash

find_available_port() {
  local port=5173
  while lsof -i:$port > /dev/null 2>&1; do
    port=$((port + 1))
  done
  echo $port
}

PORT=$(find_available_port)
echo "Using port: $PORT"

export VITE_PORT=$PORT

npx playwright test "$@"
