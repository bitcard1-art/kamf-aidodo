import os
os.environ["LD_LIBRARY_PATH"]="/workspace/.libs/ext/usr/lib/x86_64-linux-gnu"
from playwright.sync_api import sync_playwright
CHROME="/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    pg=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True).new_page()
    pg.goto("https://kamf.aidodo.kr/?lang=ko",wait_until="networkidle"); pg.wait_for_timeout(4500)
    print("widget", pg.evaluate("() => ({ api: !!(window.AIDODOCS && window.AIDODOCS.open), host: !!document.querySelector('[data-aidodo-cs]') })"))
    pg.evaluate("() => document.querySelector('#placeMenuBtn').click()"); pg.wait_for_timeout(500)
    pg.click('#placeDrawerNav [data-help]'); pg.wait_for_timeout(600)
    pg.fill("#helpInput","주차장 있는 데 알려줘")
    pg.click('#helpBody .help-form button'); pg.wait_for_timeout(2500)
    print("after ask", pg.evaluate("""() => {
      const host=document.querySelector('[data-aidodo-cs]');
      const panel = host && host.shadowRoot ? host.shadowRoot.querySelector('.panel') : null;
      const log = host && host.shadowRoot ? host.shadowRoot.querySelector('.log') : null;
      return { helpOpen: !document.getElementById('helpModal').hidden, panelOpen: panel? panel.classList.contains('open'):null,
               msg: log? log.innerText.slice(0,160):null }; }"""))
    pg.screenshot(path="/workspace/work/kamf-aidodo/screenshots/qa-simple/cs-from-help.png")
    b.close()
