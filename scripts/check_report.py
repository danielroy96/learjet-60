"""Check whether extracted text of the eight-page preliminary report changed.

Pass a local PDF (requires pdftotext) or its UTF-8 text extraction. A mismatch
requires review. A match does not check captions embedded as pixels or figures.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re
import subprocess

REFERENCE = '99b4f29a1338447fcb65b1c1c5d9beb9f8099c19aee8cb9c53213a7a24af500c'


def normalized(text):
    pages = re.findall(r'Page\s+(\d+)\s+of\s+8\s+ERA27MA026', text)
    if pages != list('12345678'):
        raise ValueError('Expected eight preliminary report pages for ERA27MA026')
    text = re.sub(r'Page\s+[1-8]\s+of\s+8\s+ERA27MA026\s+This information is preliminary and subject to change\.', '', text)
    text = re.sub(r'(?<=[A-Za-z])-\s+(?=[A-Za-z])', '-', text.replace('\x02', '-'))
    # The second line of a table label may follow the value in layout order.
    return ' '.join(text.split()).replace('Certificate(s) On-demand air taxi (135) Held:',
                                          'Certificate(s) Held: On-demand air taxi (135)')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path, nargs='+')
    args = parser.parse_args()
    ok = True
    for path in args.file:
        raw = (subprocess.check_output(['pdftotext', '-layout', str(path), '-']).decode('utf-8')
               if path.suffix.lower() == '.pdf' else path.read_text(encoding='utf-8'))
        text = normalized(raw)
        digest = sha256(text.encode('utf-8')).hexdigest()
        print(path.name, len(text.split()), digest, 'match' if digest == REFERENCE else 'review required')
        ok &= digest == REFERENCE
    if not ok:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
