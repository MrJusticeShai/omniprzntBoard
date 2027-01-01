# Private local board backups

Run `npm start` in this folder, then open http://127.0.0.1:3000/.
The local board shows **Sync**. It reads the live Firestore
board, compares documents with the local database, and keeps changed versions.
It does not write changes back to Firestore. The server also syncs on startup
and every five minutes while it is running.

The hosted GitHub Pages board cannot write directly to this PC. Its **Open local
backup board** link opens the local server. Python 3 is required for SQLite.

Private files live in `.board-recovery/`, which is excluded from Git.

- `board.sqlite3` contains document versions and the latest locally protected view.
- `moments-latest.md` and `moments-latest.json` are readable Moments exports.
- `daily-discovery-latest.md` and `daily-discovery-latest.json` contain saved
  Discovery answers with their questions. `open-later-latest.json` includes
  capsules and their read dates.
- `photos/` contains original image files. The local board uses these copies
  when available. The database records their public IDs and content hashes.
- `database-latest.sqlite3` and a daily SQLite copy provide additional
  recovery copies after a successful sync. Copy the whole directory to a
  separate drive for protection against disk loss.

Use `python3 board-backup.py status` for counts, `python3 board-backup.py list`
for version IDs, and `python3 board-backup.py export ID` to export a saved
version as private JSON. Replace ID with a number from the list.

The sync retains old snapshots and preserves locally saved moments, Discovery
answers and Open Later read dates when the live view is incomplete. Other fields can change in the latest view,
but their earlier versions remain in snapshots. Photo downloads are retried
on later syncs. Review the photo count until it matches the expected count.
No backup can recover changes made and removed between syncs, or protect
against loss of every copy. Keep an independent copy on another drive.

The Sync control compares content first. Unchanged exports keep their existing
filenames, locations, and modification times. Changed exports replace the same
latest files while earlier database versions remain available.
