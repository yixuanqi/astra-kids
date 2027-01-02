"""Run after node mobile/build.cjs with Playwright Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

def explore(browser, width, height):
    page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True,reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(20000)
    page.goto((Path(__file__).parent/'out/index.html').resolve().as_uri())
    for n,answer in enumerate(['Blue','The Moon','Rust','A storm','Ice']):
        page.tap('#map')
        page.locator('#nav button').nth(n).tap()
        page.tap('#target')
        expect(page.locator('#entries article')).to_have_count(5)
        page.locator('#entries article').first.locator('button').last.tap()
        def act(s):
            page.locator('#labControls').get_by_text(s,exact=True).tap()
        if n==0:
            page.locator('#labControls input').press('End')
        elif n==1: act('一起跳！')
        elif n==2:
            for _ in range(5): act('→')
            act('采样')
        elif n==3:
            for _ in range(9): act('移动一步')
            page.wait_for_timeout(450)
            act('拍照')
        else: act('时间 ×4')
        page.tap('#labNext')
        act(answer)
        expect(page.locator('#count')).to_contain_text('3 / 3')
        print(width, page.inner_text('#planet'),answer,flush=True)
    page.tap('#mic')
    page.tap('#start')
    assert page.inner_text('#warn')
    assert not errors,errors
    page.close()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader'])
    for size in [(844,390),(768,1100)]: explore(browser,*size)
    browser.close()
