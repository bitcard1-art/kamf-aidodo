#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""캄프 공유 전용 입구(/start/) QR 코드 생성 (2026-12-31).

인코딩 주소: https://kamf.aidodo.kr/start/
출력 2곳:
  - work/kamf-aidodo/start/qr-kamf-start.png  (페이지 하단 노출 + 저장 버튼)
  - downloads/qr-kamf-start.png               (카톡·전단지·영상 엔딩용 원본)
오류정정 H(최대 30%) · 조용한 여백 4모듈 · 흰 바탕 · 짙은 청록(#0E332E).
"""
from pathlib import Path
import shutil

import qrcode
from qrcode.constants import ERROR_CORRECT_H

URL = "https://kamf.aidodo.kr/start/"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "start" / "qr-kamf-start.png"
DL = ROOT.parent.parent / "downloads" / "qr-kamf-start.png"
DARK = "#0E332E"
LIGHT = "#FFFFFF"


def build():
    probe = qrcode.QRCode(version=None, error_correction=ERROR_CORRECT_H, box_size=1, border=4)
    probe.add_data(URL)
    probe.make(fit=True)
    total_modules = probe.modules_count + 8  # + 양쪽 조용한 여백 4모듈씩
    box = max(4, 1024 // total_modules)

    qr = qrcode.QRCode(version=probe.version, error_correction=ERROR_CORRECT_H, box_size=box, border=4)
    qr.add_data(URL)
    qr.make(fit=False)
    img = qr.make_image(fill_color=DARK, back_color=LIGHT).convert("RGB")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT, optimize=True)
    DL.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(OUT, DL)
    print("url:", URL)
    print("version:", qr.version, "modules:", qr.modules_count, "box:", box, "size:", img.size)
    print("saved:", OUT)
    print("saved:", DL)


if __name__ == "__main__":
    build()
