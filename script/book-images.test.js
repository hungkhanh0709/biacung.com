const { test } = require('node:test');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

// Pillow lives in the project .venv (README); use system python3 only when there is no .venv.
const VENV_PYTHON = path.join(__dirname, '../.venv/bin/python3');
const PYTHON = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : 'python3';

test('image preview/apply supports new editions without writing official metadata', () => {
    execFileSync(PYTHON, ['-c', `
import importlib.util
import json
import tempfile
from pathlib import Path
from PIL import Image
import sys

spec = importlib.util.spec_from_file_location('book_images', sys.argv[1])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
for existing in (False, True):
    with tempfile.TemporaryDirectory(prefix='book-images-test-') as temp:
        root = Path(temp)
        raw = root / 'data/_raw'
        raw.mkdir(parents=True)
        official = root / 'data/book/test-book.json'
        old = {'id': 'test-book', 'editions': [{'id': 'old', 'thumbnail': '/old.jpg', 'gellery_imgs': []}]}
        if existing:
            official.parent.mkdir(parents=True)
            official.write_text(json.dumps(old))
        before = official.read_bytes() if existing else None
        draft = {'id': 'test-book', 'editions': [*old['editions'], {'id': 'new', 'thumbnail': '', 'gellery_imgs': []}]}
        (raw / 'book.json').write_text(json.dumps(draft))
        (raw / 'evidence.json').write_text(json.dumps({'images': []}))
        Image.new('RGB', (1800, 2400), 'ivory').save(raw / 'source.jpg')
        plan = {'book_id': 'test-book', 'images': [{'source': 'source.jpg', 'name': 'new-cover.jpg',
                'edition_id': 'new', 'role': 'thumbnail', 'reason': 'New edition cover'}]}
        (raw / 'image-plan.json').write_text(json.dumps(plan))
        report = module.preview(root)
        assert report['images'][0]['bytes_after'] < report['images'][0]['bytes_before']
        module.apply(root)
        saved = json.loads((raw / 'book.json').read_text())
        assert saved['editions'][0] == old['editions'][0]
        assert saved['editions'][1]['thumbnail'] == '/assets/img/books/test-book/new-cover.jpg'
        assert saved['editions'][1]['gellery_imgs'] == []
        assert len(list((root / 'assets/img/books/test-book').iterdir())) == 1
        assert official.read_bytes() == before if existing else not official.exists()
        evidence = json.loads((raw / 'evidence.json').read_text())
        assert evidence['images'][0]['edition_id'] == 'new'
        assert evidence['images'][0]['asset_sha256'] == module.digest(root / evidence['images'][0]['asset'])
`, path.join(__dirname, 'book-images.py')], { encoding: 'utf8' });
});

test('optimize thu nhỏ ảnh đã có tại cùng đường dẫn, dry-run không ghi', () => {
    execFileSync(PYTHON, ['-c', `
import importlib.util
import tempfile
from pathlib import Path
from PIL import Image
import sys

spec = importlib.util.spec_from_file_location('book_images', sys.argv[1])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
with tempfile.TemporaryDirectory(prefix='book-images-optimize-') as temp:
    root = Path(temp)
    folder = root / 'assets/img/books/test-book'
    folder.mkdir(parents=True)
    big = folder / 'big-cover.jpg'
    Image.effect_noise((2000, 2400), 64).convert('RGB').save(big, quality=98)
    small = folder / 'small.png'
    Image.new('RGB', (40, 40), 'ivory').save(small, optimize=True)
    before = big.read_bytes()

    dry = module.optimize(root, ['assets/img/books'], dry_run=True)
    assert big.read_bytes() == before
    entry = next(item for item in dry['images'] if item['path'].endswith('big-cover.jpg'))
    assert entry['action'] == 'resized' and entry['size_after'] == [1200, 1440]

    result = module.optimize(root, ['assets/img/books'])
    with Image.open(big) as image:
        assert image.size == (1200, 1440) and image.format == 'JPEG'
    assert big.stat().st_size < len(before)
    kept = next(item for item in result['images'] if item['path'].endswith('small.png'))
    assert kept['action'] == 'kept' and kept['bytes_after'] == kept['bytes_before']
    assert sorted(p.name for p in folder.iterdir()) == ['big-cover.jpg', 'small.png']
    assert result['bytes_saved'] > 0
`, path.join(__dirname, 'book-images.py')], { encoding: 'utf8' });
});
