# Back up and restore

Adra keeps every ADR as a markdown file in its storage bucket. That bucket is the only
thing you need to back up. Adra's search index is built from it, and Adra rebuilds the
index when it starts.

This page assumes you run Adra with the [Quickstart](./getting-started) setup. Run every
command from the folder that holds its `docker-compose.yml`.

## What to back up

| Data | Where it lives | Back it up? |
|---|---|---|
| ADRs, drafts and settings | the MinIO bucket (`minio-data` volume) | **Yes**: the only copy |
| Search index | the `adra-data` volume | No: rebuilt from the bucket |

## Back up

This copies everything in the bucket into a `backup` folder next to your
`docker-compose.yml`, using the MinIO client from the Quickstart's `createbucket` service.

::: code-group

```bash [macOS / Linux]
docker compose run --rm --entrypoint sh -v "$(pwd)/backup:/backup" createbucket \
  -c 'mc alias set src http://minio:9000 "$BLOB_ACCESS_KEY" "$BLOB_SECRET_KEY" && mc mirror --overwrite src/"$BLOB_BUCKET" /backup'
```

```powershell [Windows (PowerShell)]
docker compose run --rm --entrypoint sh -v "${PWD}\backup:/backup" createbucket -c 'mc alias set src http://minio:9000 "$BLOB_ACCESS_KEY" "$BLOB_SECRET_KEY" && mc mirror --overwrite src/"$BLOB_BUCKET" /backup'
```

:::

`backup` then holds one markdown file per ADR, plus `drafts/` and `settings/` if you have
any. Open a file to check it's the full ADR.

A backup is a copy of the bucket at the moment you run the command. ADRs you add or edit
afterwards aren't in it until you run it again. Running it again into the same folder
copies only what changed; ADRs you've since deleted stay in the backup.

### Back up regularly

- **On a schedule.** Run the same command daily with cron or Windows Task Scheduler.
- **Versioning.** To also keep earlier versions of each ADR, turn on versioning for the
  bucket. MinIO then keeps every version of a file, so an ADR can be rolled back after a
  bad edit. This guards against mistakes, not against losing the server, so keep it
  alongside a backup, not in place of one.

::: tip Backing up somewhere else
`mc mirror` can copy to another S3-compatible bucket instead of a folder, including one
at a different provider. See the [MinIO client documentation](https://min.io/docs/minio/linux/reference/minio-mc/mc-mirror.html).
:::

## Restore

1. Start Adra if it isn't running. On a new machine, follow the [Quickstart](./getting-started)
   first, so there is an empty bucket to restore into.

   ```bash
   docker compose up -d
   ```

2. Copy the backup into the bucket. This is the backup command with the two locations
   after `mc mirror` swapped:

   ::: code-group

   ```bash [macOS / Linux]
   docker compose run --rm --entrypoint sh -v "$(pwd)/backup:/backup" createbucket \
     -c 'mc alias set src http://minio:9000 "$BLOB_ACCESS_KEY" "$BLOB_SECRET_KEY" && mc mirror --overwrite /backup src/"$BLOB_BUCKET"'
   ```

   ```powershell [Windows (PowerShell)]
   docker compose run --rm --entrypoint sh -v "${PWD}\backup:/backup" createbucket -c 'mc alias set src http://minio:9000 "$BLOB_ACCESS_KEY" "$BLOB_SECRET_KEY" && mc mirror --overwrite /backup src/"$BLOB_BUCKET"'
   ```

   :::

   The knowledge base still looks empty at this point: the ADRs are back in the bucket,
   but the search index doesn't have them yet.

3. Restart Adra:

   ```bash
   docker compose restart adra
   ```

   On start, Adra indexes every ADR in the bucket that its search index is missing. Check
   the log for the count:

   ```bash
   docker compose logs adra | grep adra.index
   ```

   ```
   INFO:     adra.index - indexed 4 ADRs
   ```

   Refresh the knowledge base and your ADRs are back.

## Reset the search index

If search results look wrong after moving or copying Adra's data, rebuild the index from
the bucket. Your ADRs are not affected.

```bash
docker compose down
docker volume rm <folder>_adra-data   # the volume name starts with your folder's name
docker compose up -d
```

`docker volume ls` lists the exact name. Adra rebuilds the index from the bucket as it
starts.

::: warning Don't use `docker compose down -v` for this
`-v` also deletes `minio-data`, the bucket holding your ADRs. Only remove `adra-data`.
:::
