# blank
#
# @file        deploy/upload.sh
# @description Copies the encrypted dumps to a bucket of their own, so that a lost server does not take its backups with it (DEP-07).
# @author      Example Author <example@example.com>
# @copyright   Copyright (c) 2026 Example Author
# @license     UNLICENSED

set -eu
while true; do
  if [ -n "${BACKUP_S3_ENDPOINT:-}" ]; then
    # sync, so that a dump that the retention removed is removed from the bucket too. The bucket may keep its own versions (DEP-08).
    rclone sync /backups ":s3,provider=Other,endpoint=$BACKUP_S3_ENDPOINT,access_key_id=$BACKUP_S3_ACCESS_KEY_ID,secret_access_key=$BACKUP_S3_SECRET_ACCESS_KEY:$BACKUP_BUCKET" --include '*.dump.enc'
    echo "backup upload done"
  fi
  sleep "${BACKUP_INTERVAL_SECONDS:-86400}"
done
