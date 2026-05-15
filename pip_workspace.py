#!/usr/bin/env python3
"""Run pip with workspace-friendly temporary directories on this Windows setup."""

from __future__ import annotations

import os
import sys
import tempfile
import uuid


def workspace_mkdtemp(suffix=None, prefix=None, dir=None):
    suffix = "" if suffix is None else suffix
    prefix = tempfile.gettempprefix() if prefix is None else prefix
    root = dir or tempfile.gettempdir()

    for _ in range(100):
        path = os.path.join(root, f"{prefix}{uuid.uuid4().hex}{suffix}")
        try:
            os.makedirs(path)
            return path
        except FileExistsError:
            continue

    raise FileExistsError("could not create a unique temporary directory")


tempfile.mkdtemp = workspace_mkdtemp

from pip._internal.cli.main import main  # noqa: E402

raise SystemExit(main(sys.argv[1:]))
