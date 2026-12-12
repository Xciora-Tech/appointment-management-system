#!/bin/sh
# Daily database backup. Needs mongodump (MongoDB Database Tools).
# Cron example (02:30 every day):  30 2 * * * cd /path/to/app && sh scripts/backup.sh >> backups/backup.log 2>&1
set -eu
cd "$(dirname "$0")/.."
[ -f .env ] && { set -a; . ./.env; set +a; }
command -v mongodump >/dev/null || { echo "mongodump not found: install MongoDB Database Tools" >&2; exit 1; }
DIR="${BACKUP_DIR:-backups}"
mkdir -p "$DIR"
umask 077
# The database to dump is the one named by MONGODB_URI's path (e.g. ...mongodb.net/salonbook).
path="${MONGODB_URI%%\?*}"
db=""
case "${path#*://}" in */*) db="${path##*/}" ;; esac
FILE="$DIR/${db:-all}-$(date +%F-%H%M).gz"
mongodump --uri="$MONGODB_URI" --archive="$FILE" --gzip
find "$DIR" -name '*.gz' -mtime "+${BACKUP_KEEP_DAYS:-14}" -delete
echo "Saved $FILE"
