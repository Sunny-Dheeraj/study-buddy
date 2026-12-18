"""Install small local-only extras inside the project before starting."""

import site
import subprocess
import sys
from pathlib import Path


vendor = Path(__file__).resolve().parent / '.study-buddy' / 'vendor'
site.addsitedir(str(vendor))

try:
    import pypdf  # noqa: F401
except ImportError:
    vendor.mkdir(parents=True, exist_ok=True)
    print('Installing the PDF reader for Study Buddy...', flush=True)
    result = subprocess.run([
        sys.executable, '-m', 'pip', 'install', '--disable-pip-version-check',
        '--target', str(vendor), 'pypdf>=6,<7',
    ], check=False)
    if result.returncode:
        print('PDF setup failed. Check your internet connection and try again.', file=sys.stderr)
        raise SystemExit(result.returncode)

print('Study Buddy local setup is ready.', flush=True)
