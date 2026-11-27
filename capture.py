# capture.py — load the game, capture console errors + a screenshot per shot.
import sys, time, json
from playwright.sync_api import sync_playwright

EXE = '/home/agentuser/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell'
URL = 'http://localhost:8090/'

shots = sys.argv[1:] or ['cover', 'instruments', 'mission', 'landscape']

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=EXE, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    for s in shots:
        pg = b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?shot=' + s)
        pg.wait_for_timeout(4000)
        pg.screenshot(path=f'/home/agentuser/flight/preview/{s}.png')
        # dump a bit of state
        st = pg.evaluate('window.__state ? window.__state() : null')
        print(s, 'errors:', json.dumps(errs[:5]))
        pg.close()
    b.close()
print('done')
