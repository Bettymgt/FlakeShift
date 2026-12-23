"""Safety boundaries for the independent, local evidence reader."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from docs.audit import select_run


class AuditPathTests(unittest.TestCase):
    def setUp(self):
        sandbox = TemporaryDirectory()
        self.addCleanup(sandbox.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(sandbox.name)
        self.root = Path('runs')
        self.job = self.root / 'shift-1'
        self.job.mkdir(parents=True)
        self.other = Path('outside')
        self.other.mkdir()

    def test_selects_existing_local_run(self):
        self.assertEqual(select_run('runs/shift-1'), self.job)

    def test_refuses_untrusted_paths(self):
        (self.root / 'invalid.name').mkdir()
        for value in (str(self.job.resolve()), 'runs/../outside', 'runs/invalid.name',
                      'runs/shift-1/subdirectory', 'outside', 'runs/missing'):
            with self.subTest(value=value), self.assertRaises(ValueError):
                select_run(value)

    def test_refuses_nested_links(self):
        folder = self.job / '1'
        folder.mkdir()
        (folder / 'external').symlink_to(self.other.resolve())
        with self.assertRaisesRegex(ValueError, 'Linked evidence'):
            select_run(str(self.job))

    def test_refuses_linked_job(self):
        (self.root / 'other').symlink_to(self.other.resolve())
        with self.assertRaisesRegex(ValueError, 'Invalid campaign'):
            select_run('runs/other')

    def test_refuses_linked_base(self):
        self.root.rename('original')
        self.root.symlink_to(Path('original'))
        with self.assertRaisesRegex(ValueError, 'linked runs'):
            select_run(str(self.job))
