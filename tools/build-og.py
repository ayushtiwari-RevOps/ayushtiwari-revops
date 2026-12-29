"""Render 1200x627 LinkedIn/Open Graph preview images into assets/og/.
Run from the repo root while serving it: python3 -m http.server 8766 & python3 tools/build-og.py"""
import asyncio
from playwright.async_api import async_playwright
IDS = ['home', 'command-deck', 'sales-brain', 'revenue-arena', 'talent-radar', 'delivery-desk']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1200, 'height': 627}, device_scale_factor=1)
        for i in IDS:
            await pg.goto(f'http://localhost:8766/tools/og-card.html?id={i}')
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'assets/og/{i}.png')
            print('wrote', i)
        await b.close()
asyncio.run(main())
