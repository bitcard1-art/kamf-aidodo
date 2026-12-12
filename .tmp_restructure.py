# -*- coding: utf-8 -*-
import io, re

p = 'index.html'
src = io.open(p, encoding='utf-8').read()
lines = src.split('\n')

def block(a, b):
    """1-indexed inclusive a .. exclusive b"""
    return '\n'.join(lines[a-1:b-1])

head    = '\n'.join(lines[:83])        # 1..83
header  = '\n'.join(lines[83:114])     # 84..114 (header)
hero    = block(118, 177)
steps   = block(177, 234)
ver     = block(234, 314)
demo    = block(314, 448)
dirb    = block(448, 634)
apply_  = block(634, 755)
after   = '\n'.join(lines[754:])       # </main> ...

assert header.startswith('<header class="hdr">'), header[:40]
assert hero.startswith('<!--'), hero[:40]
assert demo.startswith('<!--'), demo[:40]
assert after.startswith('</main>'), after[:40]

# ---------------------------------------------------------------- header
header_new = '''<header class="hdr">
  <div class="hdr-in">
    <a class="brand" href="./" aria-label="KAMF AIDODO 홈" data-i18n-aria="ariaBrand">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.3 6.2 6.2 2.3-6.2 2.3L12 19.6l-2.3-6.2L3.5 11.1l6.2-2.3z"/></svg>
      </span>
      <span class="brand-name">KAMF</span>
      <span class="brand-sub">AIDODO</span>
    </a>
    <div class="hdr-right">
      <div class="lang" role="group" aria-label="Language / 언어" data-i18n-aria="ariaLang">
        <button type="button" class="lang-btn is-on" data-lang="ko" aria-pressed="true">KO</button>
        <button type="button" class="lang-btn" data-lang="en" aria-pressed="false">EN</button>
        <button type="button" class="lang-btn" data-lang="vi" aria-pressed="false">VI</button>
        <button type="button" class="lang-btn" data-lang="ja" aria-pressed="false">JA</button>
        <button type="button" class="lang-btn" data-lang="zh" aria-pressed="false">ZH</button>
      </div>
      <a class="btn btn-ghost btn-sm hdr-account" href="https://cloud.aidodo.kr/account/" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.2" r="3.4"/><path d="M5 20c0-3.5 3.1-5.6 7-5.6s7 2.1 7 5.6"/></svg>
        <span data-i18n="account">내 계정</span>
      </a>
      <button type="button" class="menu-btn" id="menuBtn" aria-controls="siteDrawer" aria-expanded="false" aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        <span data-i18n="menu">메뉴</span>
      </button>
    </div>
  </div>
</header>

<!-- 전체 메뉴 (사이드 드로어) -->
<div class="dw-veil" id="drawerVeil" hidden></div>
<aside class="site-drawer" id="siteDrawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" hidden>
  <div class="dw-head">
    <p class="dw-title" id="drawerTitle" data-i18n="menuTitle">전체 메뉴</p>
    <button type="button" class="dw-x" id="drawerClose" aria-label="닫기" data-i18n-aria="ariaClose">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>
  </div>
  <nav class="dw-nav" aria-label="화면 전환" data-i18n-aria="ariaMenu">
    <button type="button" class="dw-item is-on" data-view="ai" aria-current="page">
      <span class="dw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4.5 2.5V16A7.5 7.5 0 0 1 8 4h5a7.5 7.5 0 0 1 7.5 7.5z"/></svg></span>
      <span class="dw-txt"><b data-i18n="viewAi">매장 AI</b><em data-i18n="viewAiSub">체험존 · AI 매니저</em></span>
    </button>
    <button type="button" class="dw-item" data-view="dir">
      <span class="dw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5V20h16V9.5"/><path d="M3 9.5L5.2 4h13.6L21 9.5z"/><path d="M9.5 20v-5.5h5V20"/></svg></span>
      <span class="dw-txt"><b data-i18n="viewDir">매장 디렉토리</b><em data-i18n="viewDirSub">15곳 · 동의 1클릭</em></span>
    </button>
    <button type="button" class="dw-item" data-view="verified">
      <span class="dw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z"/><path d="M9.2 12l2 2 3.6-3.8"/></svg></span>
      <span class="dw-txt"><b data-i18n="viewVer">Verified 검증</b><em data-i18n="viewVerSub">실방문 기록만 남깁니다</em></span>
    </button>
    <button type="button" class="dw-item" data-view="about">
      <span class="dw-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 10.6V17M12 7.6v.2"/></svg></span>
      <span class="dw-txt"><b data-i18n="viewAbout">소개·도입</b><em data-i18n="viewAboutSub">개념 · 역할 · 신청</em></span>
    </button>
  </nav>
  <div class="dw-foot">
    <p class="dw-kicker" data-i18n="drawerQuick">바로가기</p>
    <button type="button" class="dw-link" data-view="about" data-scroll="apply">
      <span data-i18n="drawerApply">도입 신청</span><span aria-hidden="true">→</span>
    </button>
    <a class="dw-link" href="https://cloud.aidodo.kr/account/" target="_blank" rel="noopener"><span data-i18n="account">내 계정</span><span aria-hidden="true">↗</span></a>
    <a class="dw-link" href="mailto:cs@krsys.net"><span>cs@krsys.net</span><span aria-hidden="true">↗</span></a>
    <a class="dw-link" href="llms.txt"><span>llms.txt</span></a>
    <p class="dw-copy">© 2026 KRSYS Inc.</p>
  </div>
</aside>'''

# ---------------------------------------------------------------- AI view bar
AIBAR = '''    <div class="ai-bar">
      <div class="ai-bar-l">
        <p class="ai-kicker"><span class="live-dot" aria-hidden="true"></span><span data-i18n="aiViewKicker">매장 AI · 체험존</span></p>
        <h1 class="ai-h1" data-i18n="aiViewH1">매장 AI 매니저, 지금 눌러 보세요</h1>
      </div>
      <p class="ai-hint">
        <span data-i18n="aiViewHint">예시 칩을 누르면 대화와 결과가 함께 바뀝니다. 고객 요청·예약·검증·사업장 정보는 워크스페이스의 ☰ 업무 메뉴에서 엽니다.</span>
        <button type="button" class="ai-apply" data-view="about" data-scroll="apply" data-i18n="aiViewApply">도입 문의 →</button>
      </p>
    </div>'''

i1 = demo.index('<div class="sec-head rv">')
i2 = demo.index('</ul>', demo.index('<ul class="demo-note">')) + len('</ul>')
demo_new = demo[:i1] + AIBAR + '\n' + demo[i2:]

# ---------------------------------------------------------------- fix internal anchors
hero = hero.replace('<section class="hero" id="concept">', '<section class="hero" id="concept" data-about-lead>')
hero = hero.replace('<h1 data-i18n-html="heroH1">', '<h2 class="hero-h1" data-i18n-html="heroH1">')
hero = hero.replace('AI가 먼저 찾아옵니다.</h1>', 'AI가 먼저 찾아옵니다.</h2>')
hero = hero.replace('<a class="btn btn-primary" href="#demo">', '<a class="btn btn-primary" href="#ai" data-view="ai">')
hero = hero.replace('<a class="btn btn-ghost" href="#apply" data-i18n="ctaApply">', '<a class="btn btn-ghost" href="#about" data-view="about" data-scroll="apply" data-i18n="ctaApply">')
ver = ver.replace('<a class="btn btn-primary" href="#demo" id="verCta">', '<a class="btn btn-primary" href="#ai" id="verCta">')
ver = ver.replace('<section class="ver" id="verified">', '<section class="ver" id="verified" data-about="verified">')

# ---------------------------------------------------------------- assemble
out = []
out.append(head)
out.append(header_new)
out.append('')
out.append('<main id="main">')
out.append('')
out.append('<!-- ═══════════ 뷰 1. 매장 AI (첫 화면) ═══════════ -->')
out.append('<section class="view view-ai" id="view-ai" data-view="ai">')
out.append(demo_new)
out.append('</section>')
out.append('')
out.append('<!-- ═══════════ 뷰 2. Verified 검증 ═══════════ -->')
out.append('<section class="view" id="view-verified" data-view="verified" hidden>')
out.append(ver)
out.append('</section>')
out.append('')
out.append('<!-- ═══════════ 뷰 3. 매장 디렉토리 ═══════════ -->')
out.append('<section class="view" id="view-dir" data-view="dir" hidden>')
out.append(dirb)
out.append('</section>')
out.append('')
out.append('<!-- ═══════════ 뷰 4. 소개·도입 ═══════════ -->')
out.append('<section class="view" id="view-about" data-view="about" hidden>')
out.append(hero)
out.append('')
out.append(steps)
out.append('')
out.append(apply_)
out.append('</section>')
out.append('')
out.append(after)

io.open(p, 'w', encoding='utf-8').write('\n'.join(out))
print('ok', len(out))
