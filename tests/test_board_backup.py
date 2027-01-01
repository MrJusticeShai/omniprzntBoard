import importlib.util
import json
import sqlite3
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('board_backup', Path(__file__).resolve().parents[1] / 'board-backup.py')
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)

class BackupTests(unittest.TestCase):
    def test_empty_live_moments_preserve_recovered_entries(self):
        old = {'f_moments': [{'title':'A','date':'2026-01-01','body':'one'}], 'ideas':['old']}
        live = {'f_moments': [], 'ideas':['new']}
        result = backup.protected_state(old, live)
        self.assertEqual(result['f_moments'], old['f_moments'])
        self.assertEqual(result['ideas'], ['new'])

    def test_edited_legacy_moment_is_not_duplicated(self):
        old = {'title':'A','date':'2026-01-01','body':'one'}
        edited = dict(old, id=backup.moment_key(old), body='edited')
        self.assertEqual(backup.protected_state({'f_moments':[old]}, {'f_moments':[edited]})['f_moments'], [edited])

    def test_snapshots_are_versioned_and_deduplicated(self):
        c = sqlite3.connect(':memory:')
        c.execute('CREATE TABLE snapshots(id INTEGER PRIMARY KEY, source TEXT, digest TEXT, payload TEXT)')
        backup.put_snapshot(c, 'live', {'a':1})
        backup.put_snapshot(c, 'live', {'a':1})
        backup.put_snapshot(c, 'live', {'a':2})
        self.assertEqual(c.execute('SELECT count(*) FROM snapshots').fetchone()[0], 2)
        self.assertEqual(json.loads(c.execute('SELECT payload FROM snapshots ORDER BY id LIMIT 1').fetchone()[0]), {'a':1})
        c.close()

    def test_firestore_decoding(self):
        value = {'mapValue':{'fields':{'n':{'integerValue':'13'}, 'a':{'arrayValue':{'values':[{'stringValue':'x'}]}}}}}
        self.assertEqual(backup.decode(value), {'n':13,'a':['x']})

if __name__ == '__main__':
    unittest.main()
