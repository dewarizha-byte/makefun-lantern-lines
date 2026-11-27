# capture_jpg.py — capture the four shots straight into screenshots/ as JPEG (jpg, 1280x720, <256KiB).
import sys, json
from playwright.sync_api import sync_playwright

EXE = '/home/agentuser/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell'
URL = 'http://localhost:8090/'
OUT = '/home/agentuser/flight/screenshots/'

shots = {
    'cover': '1-cover.jpg',
    'instruments': '2-instruments.jpg',
    'mission': '3-mission.jpg',
    'landscape': '4-landscape.jpg',
}
sel = sys.argv[1:] or list(shots)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for s in sel:
        pg = b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?shot=' + s)
        pg.wait_for_timeout(4000)
        pg.screenshot(path=OUT + shots[s], type='jpeg', quality=92)
        print(s, 'errors:', json.dumps(errs[:5]))
        pg.close()
    b.close()
print('done')
