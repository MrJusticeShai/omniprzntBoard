import importlib.util
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('board_backup', Path(__file__).resolve().parents[1] / 'board-backup.py')
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)

class BackupTests(unittest.TestCase):
    def test_manuscript_text_survives_an_incomplete_live_view(self):
        old = {'f_manuscript':[{'id':'one', 'body':'First'}, {'id':'two', 'body':'Second'}]}
        live = {'f_manuscript':[{'id':'one', 'body':''}]}
        self.assertEqual(backup.protected_state(old, live)['f_manuscript'], old['f_manuscript'])

    def test_discovery_and_read_capsules_survive_empty_live_state(self):
        old = {'f_dnotes':['first', 'second'], 'f_open_later':[{'id':'a', 'readAt':'yesterday'}]}
        live = {'f_dnotes':['', 'updated'], 'f_open_later':[{'id':'a', 'title':'A'}]}
        result = backup.protected_state(old, live)
        self.assertEqual(result['f_dnotes'], ['first', 'updated'])
        self.assertEqual(result['f_open_later'][0]['readAt'], 'yesterday')

    def test_exports_keep_the_same_files_when_unchanged(self):
        c = sqlite3.connect(':memory:')
        c.executescript('CREATE TABLE documents(path TEXT, payload TEXT); CREATE TABLE assets(public_id TEXT, digest TEXT, content_type TEXT);')
        c.execute('INSERT INTO documents VALUES(?,?)', ('usapp/state', json.dumps({'f_dnotes':['Answer'], 'f_questions':['Question']})))
        original = backup.DATA
        try:
            with tempfile.TemporaryDirectory() as directory:
                backup.DATA = Path(directory)
                self.assertIn('daily-discovery-latest.md', backup.exports(c))
                target = backup.DATA / 'daily-discovery-latest.md'
                modified = target.stat().st_mtime_ns
                self.assertEqual(backup.exports(c), [])
                self.assertEqual(target.stat().st_mtime_ns, modified)
        finally:
            backup.DATA = original
            c.close()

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
