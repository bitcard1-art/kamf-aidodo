#!/usr/bin/env python3
"""KAMF 세부 업종 썸네일 생성 — skills/media-generation `images` 명령으로 에디토리얼/실사 이미지를 만든다.
   결과: tools/_thumbs_src/<key>.png (1024×1024 등) → _thumbs_convert.py 가 240×240 WebP 로 변환."""
import subprocess, sys, os, time, concurrent.futures

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', '_thumbs_src')
os.makedirs(SRC, exist_ok=True)

STYLE = ("Editorial photorealistic photography, natural window light, shallow depth of field, "
         "premium magazine quality, square 1:1 composition, no text, no logo, no watermark. ")

PROMPTS = {
    'butcher': 'A butcher shop display case with fresh cuts of beef and pork neatly arranged on trays with white paper and herbs, clean bright modern butcher counter, ',
    'photo': 'A bright photo studio, professional camera on a tripod with softbox lights and a seamless paper backdrop, natural light, ',
    'print': 'A print shop, a large-format printer printing colorful signage posters, stacks of business cards and paper samples on the counter, bright workspace, ',
    'travel': 'A bright travel agency desk with a globe, a world map on the wall, passport, boarding passes and a small suitcase, natural light, ',
    'chicken': "Korean fried chicken, golden crispy glazed pieces piled high on a plate with pickled radish and a cold glass of beer, warm pub table, ",
    'burger': "A gourmet double cheeseburger with melted cheese, crisp lettuce and toasted brioche bun on a wooden board with golden french fries, modern diner softly blurred behind, ",
    'japanese': "An assorted sushi and sashimi platter, fresh nigiri, salmon and tuna slices on crushed ice with chopsticks, wasabi and pickled ginger in a dark ceramic dish, minimal Japanese counter behind, ",
    'chinese': "Korean-style Chinese cuisine, glossy jajangmyeon black bean noodles in a white bowl beside crispy tangsuyuk sweet-and-sour pork on a plate, chopsticks, warm restaurant table, ",
    'vietnamese': "A steaming bowl of Vietnamese pho with rare beef slices, rice noodles, fresh herbs, lime and chili on a rustic wooden table, ",
    'korean_bbq': "Korean barbecue, marbled beef galbi and pork belly sizzling on a tabletop charcoal grill, lettuce wrap, garlic and ssamjang in small ceramic dishes around, warm restaurant table, ",
    'korean_baekban': "Overhead shot of a Korean home-style meal table (baekban) with a bowl of steamed rice, soup, and many small banchan side dishes in white ceramic bowls on a wooden table, ",
    'korean_soup': "A bubbling Korean kimchi jjigae stew in a black stone pot with tofu and green onions, steam rising, a bowl of rice and side dishes beside it, rustic wooden table, ",
    'jokbal': "Korean jokbal braised pork trotters, glossy thin slices neatly arranged on a platter with fresh lettuce, garlic, chili and ssamjang, warm restaurant table, ",
    'bunsik': "Korean snack food (bunsik), spicy tteokbokki rice cakes with fish cakes in a bowl, sliced gimbap rolls on a plate and glass noodle sundae, wooden table, ",
    'noodles': "A bowl of Korean kalguksu, handmade knife-cut noodles in clear anchovy broth with zucchini and clams, wooden chopsticks lifting noodles, steam, rustic table, ",
    'seafood': "A fresh Korean seafood platter, sashimi slices, whole grilled fish, shrimp and octopus on ice with lemon and perilla leaves, wooden table, ",
    'bar': "A Korean pub table with two frosty glasses of draft beer, plates of dried snacks and grilled skewers, warm dim pub interior with bokeh lights, ",
    'western': "A plated western dinner, grilled steak with herb butter and a side of pasta on a white ceramic plate, a glass of red wine blurred in the background, restaurant table, ",
    'bakery': "An artisan bakery display, rustic sourdough loaves, baguettes, croissants and pastries on wooden shelves, warm morning light, ",
    'hair': "Interior of a stylish hair salon, modern styling chair facing a large round mirror, warm pendant lights, plants and hair products on shelves, clean bright boutique interior, ",
    'nail': "Close-up manicure, elegant hands with glossy pastel pink nail polish resting on a soft towel, small bottles of nail polish and a cuticle tool blurred behind, soft natural light, ",
    'skincare': "Interior of a bright skincare clinic treatment room, white treatment bed with soft towels, facial steamer and skincare products on a trolley, plants, calm beige tones, ",
    'dental': "Interior of a modern dental clinic, dental chair with overhead light and monitor, clean white and mint interior, bright natural light from the window, ",
    'pharmacy': "Interior of a tidy modern pharmacy, white shelves filled with medicine boxes and bottles, a counter with glass jars, clean bright light, ",
    'fitness': "Interior of a modern gym, a row of dumbbells, treadmills and weight machines in a bright spacious studio with large windows, sunlight, ",
    'realestate': "Real estate concept, a small wooden model house with house keys on a table in front of a bright modern apartment interior with large windows and blurred city view, ",
    'grocery': "Interior of a fresh grocery market, colorful fruits and vegetables displayed in wooden crates, neatly stocked supermarket shelves blurred behind, bright natural light, ",
    'convenience': "Interior of a clean modern convenience store, neatly stocked shelves of snacks and drinks, a refrigerated drink display and a checkout counter, bright light, ",
    'fashion': "Interior of a clothing boutique, a rack of stylish neutral-toned garments on wooden hangers, shelves with handbags and shoes, warm minimal interior, ",
    'cosmetics': "Flat-lay of elegant cosmetics, perfume bottles, lipsticks and compact powder on a soft pastel surface with gentle shadows, ",
    'florist': "Interior of a flower shop, fresh bouquets of pastel flowers in buckets and wrapped in kraft paper at the entrance, green plants around, warm natural light, ",
    'auto': "An auto repair shop, a mechanic's hands working under the open hood of a car in a clean modern garage, tools on a workbench, ",
    'laundry': "Interior of a clean laundromat, a row of front-loading washing machines with folded towels in a basket and detergent bottles, bright minimal interior, ",
    'interior': "Interior design of a renovated modern living room, sofa, coffee table and wooden floor with a mood board of fabric samples and color swatches on the table, warm natural light, ",
    'karaoke': "Interior of a karaoke room, colorful neon lighting, a screen on the wall, sofa and microphones on the table, cozy dark ambiance with vibrant glow, ",
    'resort': "Luxury resort pool villa, infinity pool with lounge chairs, palm trees and ocean view at golden hour, travel photography, ",
    'cleaning': "Professional cleaning, gloved hands wiping a bright modern surface with a spray bottle and microfiber cloth, cleaning supplies in a tidy room, ",
}

def gen(key, force=False):
    out = os.path.join(SRC, key + '.png')
    if os.path.exists(out) and not force and os.path.getsize(out) > 50000:
        return key, 'skip'
    prompt = (PROMPTS[key] + STYLE).strip()
    t0 = time.time()
    p = subprocess.run(['images', prompt, '--out', os.path.relpath(out, '/workspace')],
                       cwd='/workspace', capture_output=True, text=True, timeout=240)
    ok = p.returncode == 0 and os.path.exists(out) and os.path.getsize(out) > 50000
    return key, ('ok %.1fs' % (time.time() - t0)) if ok else ('FAIL ' + (p.stderr or p.stdout)[:200])

if __name__ == '__main__':
    keys = sys.argv[1:] or list(PROMPTS.keys())
    force = False
    if keys and keys[0] == '--force':
        force = True; keys = keys[1:] or list(PROMPTS.keys())
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        futs = [ex.submit(gen, k, force) for k in keys]
        for f in concurrent.futures.as_completed(futs):
            k, st = f.result()
            print(k, st, flush=True)
