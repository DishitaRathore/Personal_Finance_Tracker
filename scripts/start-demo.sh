#!/bin/sh
set -eu
npm run migrate
if [ "${SEED_DEMO:-0}" = 1 ]; then
  node backend/scripts/seedUsers.js
  node backend/scripts/seedTransactions.js
fi
exec node backend/src/server.js
