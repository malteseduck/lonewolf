"""Stands in for agy: fake_claude.py, speaking agy's stream-json."""
import os
import runpy

os.environ['FAKE_AS_AGY'] = '1'
runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fake_claude.py'), run_name='__main__')
