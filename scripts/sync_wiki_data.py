"""Scrape Melvor Idle Wiki (Melvor Realm: Base + TotH + AoD) into src/data/wikiData.js."""
import html as html_lib
import json
import os
import re
import time
import requests

API_URL = 'https://wiki.melvoridle.com/api.php'
HEADERS = {'User-Agent': 'Melvor3D-WikiSync/1.0 (browser game project)'}
OUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'data', 'wikiData.js')

CACHE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.wiki_cache')
os.makedirs(CACHE_DIR, exist_ok=True)


def fetch_page_html(title):
    cache_file = os.path.join(CACHE_DIR, f'{title}.html')
    if os.path.exists(cache_file):
        with open(cache_file, 'r', encoding='utf-8') as f:
            return f.read()
    resp = requests.get(
        API_URL,
        params={'action': 'parse', 'page': title, 'prop': 'text', 'format': 'json'},
        headers=HEADERS,
        timeout=25,
    )
    resp.raise_for_status()
    data = resp.json()
    if 'error' in data:
        raise RuntimeError(f"Wiki API error for {title}: {data['error']}")
    page_html = data['parse']['text']['*']
    with open(cache_file, 'w', encoding='utf-8') as f:
        f.write(page_html)
    time.sleep(0.15)
    return page_html


def slugify(name):
    s = html_lib.unescape(name).lower().strip()
    s = re.sub(r'[^a-z0-9]+', '_', s)
    return s.strip('_')


def clean_text(raw):
    t = re.sub(r'<[^>]+>', ' ', raw)
    t = html_lib.unescape(t)
    return re.sub(r'\s+', ' ', t).strip()


def parse_num(text, default=0):
    m = re.search(r'-?[\d,]+(?:\.\d+)?', str(text))
    if not m:
        return default
    val = m.group(0).replace(',', '')
    return float(val) if '.' in val else int(val)


def parse_time_sec(text, default=3.0):
    m = re.search(r'([\d.]+)\s*s', str(text))
    if m:
        return float(m.group(1))
    val = parse_num(text, default)
    return float(val) if val else default


def detect_dlc(raw_html):
    if 'ItA.png' in raw_html or 'Into the Abyss' in raw_html:
        return 'ita'
    if 'AoD.png' in raw_html or 'Atlas of Discovery' in raw_html:
        return 'aod'
    if 'TotH.png' in raw_html or 'Throne of the Herald' in raw_html:
        return 'toth'
    return 'base'


def extract_tables(page_html):
    return re.findall(r'<table[^>]*class="[^"]*wikitable[^"]*"[^>]*>.*?</table>', page_html, re.S)


def extract_rows_cells(table_html):
    rows = re.findall(r'<tr[^>]*>.*?</tr>', table_html, re.S)
    parsed = []
    for r in rows:
        cells = re.findall(r'<t[hd][^>]*>.*?</t[hd]>', r, re.S)
        parsed.append((r, cells))
    return parsed


def cell_alts(cell_html):
    return [html_lib.unescape(a) for a in re.findall(r'alt="([^"]+)"', cell_html)]


def parse_materials_cell(cell_html):
    # Handle "1x 2x" paired with <img alt="Item">
    text = clean_text(cell_html)
    counts = [int(x.replace(',', '')) for x in re.findall(r'(\d[\d,]*)x', text)]
    alts = [a for a in cell_alts(cell_html) if a not in ('GP', 'Slayer Coins', 'AP', 'Melvor Logo.svg', 'TotH.png', 'AoD.png', 'ItA.png')]
    # Also check <a title="..."> if alt wasn't present
    if len(alts) < len(counts):
        titles = [html_lib.unescape(t) for t in re.findall(r'title="([^"]+)"', cell_html)]
        for t in titles:
            if t not in alts and t not in ('GP', 'Slayer Coins'):
                alts.append(t)
    mats = {}
    for qty, name in zip(counts, alts):
        item_id = slugify(name)
        mats[item_id] = mats.get(item_id, 0) + qty
    return mats, alts


def parse_output_name(raw_name):
    m = re.match(r'^(\d+)x\s+(.+)$', raw_name.strip())
    if m:
        return m.group(2).strip(), int(m.group(1))
    return raw_name.strip(), 1


def infer_equip_meta(name, category_hint=''):
    low = name.lower()
    slot = None
    if any(w in low for w in ('helmet', 'helm', 'hat', 'hood', 'coif', 'cowl', 'crown', 'mask', 'circlet', 'headgear')):
        slot = 'helmet'
    elif any(w in low for w in ('platebody', 'body', 'robe top', 'robes', 'chestplate', 'leather body', 'd-hide body', 'shirt', 'tunic')):
        slot = 'body'
    elif any(w in low for w in ('platelegs', 'legs', 'chaps', 'bottoms', 'trousers', 'skirt')):
        slot = 'legs'
    elif any(w in low for w in ('boots', 'shoes', 'sandals')):
        slot = 'boots'
    elif any(w in low for w in ('gloves', 'vambraces', 'gauntlets')):
        slot = 'gloves'
    elif any(w in low for w in ('cape', 'cloak', 'skillcape')):
        slot = 'cape'
    elif any(w in low for w in ('amulet', 'necklace', 'pendant')):
        slot = 'amulet'
    elif 'ring' in low:
        slot = 'ring'
    elif any(w in low for w in ('shield', 'defender', 'buckler', 'book of', 'tome')):
        slot = 'shield'
    elif any(w in low for w in ('arrows', 'bolts', 'javelin', 'quiver', 'throwing')):
        slot = 'quiver'
    elif any(w in low for w in ('sword', 'scimitar', 'dagger', 'battleaxe', '2h sword', 'halberd', 'spear', 'mace', 'claw', 'shortbow', 'longbow', 'crossbow', 'staff', 'wand', 'sceptre', 'rapier', 'godsword', 'axe')):
        if '(u)' not in low and 'unstrung' not in low and 'head' not in low and 'tips' not in low:
            slot = 'weapon'
    return slot


def infer_tier_info(name, level=1):
    low = name.lower()
    tiers = [
        ('bronze', 1, '#cd7f32'),
        ('iron', 10, '#9ca3af'),
        ('steel', 25, '#cbd5e1'),
        ('silver', 25, '#e2e8f0'),
        ('gold', 35, '#fbbf24'),
        ('mithril', 40, '#3b82f6'),
        ('adamant', 60, '#10b981'),
        ('rune', 80, '#06b6d4'),
        ('dragon', 90, '#dc2626'),
        ('ancient', 95, '#a855f7'),
        ('corundum', 100, '#ec4899'),
        ('augite', 105, '#22d3ee'),
        ('divine', 110, '#fde047'),
        ('meteorite', 115, '#f97316'),
    ]
    for key, req, col in tiers:
        if key in low:
            return key, req, col
    if 'oak' in low:
        return 'oak', 20, '#85582f'
    if 'willow' in low:
        return 'willow', 30, '#6ba34a'
    if 'maple' in low:
        return 'maple', 45, '#d96b27'
    if 'yew' in low:
        return 'yew', 60, '#1f4f32'
    if 'magic' in low:
        return 'magic', 75, '#7e3af2'
    if 'redwood' in low:
        return 'redwood', 90, '#991b1b'
    if 'green d-hide' in low or 'green dragon' in low:
        return 'green_dhide', 57, '#22c55e'
    if 'blue d-hide' in low:
        return 'blue_dhide', 63, '#3b82f6'
    if 'red d-hide' in low:
        return 'red_dhide', 71, '#ef4444'
    if 'black d-hide' in low:
        return 'black_dhide', 77, '#334155'
    return 'basic', max(1, min(99, int(level * 0.85))), '#94a3b8'


def ensure_item(items, name, category='misc', value=10, extra=None):
    item_id = slugify(name)
    if not item_id:
        return None
    if item_id not in items:
        slot = infer_equip_meta(name, category)
        tier, req, col = infer_tier_info(name, extra.get('reqLevel', 1) if extra else 1)
        obj = {
            'id': item_id,
            'name': html_lib.unescape(name).strip(),
            'category': 'equipment' if slot else category,
            'value': max(1, int(value or 1)),
        }
        if slot:
            obj['slot'] = slot
            obj['tier'] = tier
            obj['tierColor'] = col
            obj['reqLevel'] = max(1, min(120, req))
            low = name.lower()
            scale = max(1, req)
            if slot == 'weapon':
                if any(b in low for b in ('bow', 'crossbow', 'javelin')):
                    obj['combatType'] = 'ranged'
                    obj['attackSpeed'] = 2.6 if 'longbow' in low else 2.2
                    obj['rangedBonus'] = round(4 + scale * 1.15)
                    obj['strengthBonus'] = round(4 + scale * 1.1)
                elif any(m in low for m in ('staff', 'wand', 'sceptre')):
                    obj['combatType'] = 'magic'
                    obj['attackSpeed'] = 2.4
                    obj['magicBonus'] = round(5 + scale * 1.2)
                    obj['strengthBonus'] = round(3 + scale * 0.9)
                else:
                    obj['combatType'] = 'melee'
                    obj['attackSpeed'] = 2.8 if ('2h' in low or 'battleaxe' in low or 'halberd' in low) else 2.2
                    obj['attackBonus'] = round(4 + scale * 1.1)
                    obj['strengthBonus'] = round(5 + scale * 1.25)
            elif slot == 'quiver':
                obj['rangedBonus'] = round(2 + scale * 0.4)
                obj['strengthBonus'] = round(3 + scale * 0.5)
            else:
                mult = 1.4 if slot == 'body' else (1.1 if slot in ('legs', 'shield') else 0.75)
                obj['defenceBonus'] = round((3 + scale * 0.85) * mult)
                obj['damageReduction'] = round(min(0.14, (0.005 + scale * 0.0008) * mult), 3)
                if any(m in low for m in ('wizard', 'mystic', 'acolyte', 'master', 'scholar', 'elementalist')):
                    obj['magicBonus'] = round(2 + scale * 0.5)
                elif any(r in low for r in ('leather', 'd-hide', 'chaps', 'cowl', 'vambraces')):
                    obj['rangedBonus'] = round(2 + scale * 0.5)
        if extra:
            obj.update(extra)
        items[item_id] = obj
    elif extra:
        for k, v in extra.items():
            if k not in items[item_id] or items[item_id][k] in (None, 0, 'misc'):
                items[item_id][k] = v
    return item_id


def parse_woodcutting(items):
    html = fetch_page_html('Woodcutting')
    trees = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Tree' in hdr and 'Cut Time' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 8:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                log_name = clean_text(cells[3])
                lvl = parse_num(clean_text(cells[4]), 1)
                xp = parse_num(clean_text(cells[6]), 10)
                cut_time = parse_time_sec(clean_text(cells[7]), 3.0)
                price_s = parse_num(clean_text(cells[9]), 1) if len(cells) > 9 else 1
                val = max(1, round(price_s * cut_time))
                log_id = ensure_item(items, log_name, 'logs', val)
                trees.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'xp': int(xp),
                    'interval': cut_time,
                    'itemId': log_id,
                })
            break
    return trees


def parse_mining(items):
    html = fetch_page_html('Mining')
    ores = []
    gems = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Rock' in hdr and 'Respawn Time' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 10:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                ore_raw = clean_text(cells[3])
                ore_name, out_qty = parse_output_name(ore_raw)
                rock_type = clean_text(cells[4])
                lvl = parse_num(clean_text(cells[5]), 1)
                xp = parse_num(clean_text(cells[7]), 7)
                respawn = parse_time_sec(clean_text(cells[8]), 5)
                val = parse_num(clean_text(cells[9]), 2)
                ore_id = ensure_item(items, ore_name, 'ore', max(1, val))
                ores.append({
                    'id': slugify(name),
                    'name': f'{name} Rock' if 'Rock' not in name and 'Essence' not in name else name,
                    'dlc': dlc,
                    'rockType': rock_type,
                    'level': int(lvl),
                    'xp': int(xp),
                    'interval': 3.0 if lvl < 50 else (3.5 if lvl < 85 else 4.0),
                    'rockHp': 5 + min(10, int(lvl // 10)),
                    'respawnSec': respawn,
                    'itemId': ore_id,
                    'qty': out_qty,
                })
        elif 'Gem' in hdr and 'Gem Chance' in hdr and not gems:
            for row_html, cells in rows[1:]:
                if len(cells) < 4:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                chance = parse_num(clean_text(cells[3]), 10) / 100.0
                val = parse_num(clean_text(cells[4]), 100) if len(cells) > 4 else 100
                gem_id = ensure_item(items, name, 'gem', val)
                gems.append({'itemId': gem_id, 'name': name, 'chance': chance})
    return ores, gems


def parse_fishing(items):
    html = fetch_page_html('Fishing')
    areas = []
    fish = []
    seen_fish = set()
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Fish Chance' in hdr and 'Junk Chance' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 6:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[0])
                fish_alts = [slugify(a) for a in cell_alts(cells[1]) if a.startswith('Raw ') or 'Fish' in a or 'Chest' in a or 'Eel' in a or 'Ray' in a or 'Shark' in a or 'Whale' in a or 'Octopus' in a or 'Seahorse' in a]
                if not fish_alts:
                    fish_alts = [slugify(a) for a in cell_alts(cells[1])]
                areas.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': dlc,
                    'fishIds': fish_alts,
                    'fishChance': parse_num(clean_text(cells[3]), 80) / 100.0,
                    'junkChance': parse_num(clean_text(cells[4]), 15) / 100.0,
                    'specialChance': parse_num(clean_text(cells[5]), 5) / 100.0,
                })
        elif 'Catch Time' in hdr and 'XP' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 10:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name or name == 'Min':
                    continue
                lvl = parse_num(clean_text(cells[2]), 1)
                min_t = parse_time_sec(clean_text(cells[4]), 4.0)
                max_t = parse_time_sec(clean_text(cells[5]), 8.0)
                avg_t = parse_time_sec(clean_text(cells[6]), (min_t + max_t) / 2)
                xp = parse_num(clean_text(cells[7]), 10)
                val = parse_num(clean_text(cells[9]), 5)
                fid = ensure_item(items, name, 'raw_fish', max(1, val))
                if fid in seen_fish:
                    continue
                seen_fish.add(fid)
                fish.append({
                    'id': fid,
                    'name': name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'interval': round(avg_t, 2),
                    'xp': int(xp),
                    'itemId': fid,
                })
    return areas, fish


def parse_firemaking(items):
    html = fetch_page_html('Firemaking')
    logs = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Burn Time' in hdr and 'Without Bonfire' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 11:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name or name == 'XP':
                    continue
                lvl = parse_num(clean_text(cells[2]), 1)
                burn_t = parse_time_sec(clean_text(cells[4]), 2.0)
                xp = parse_num(clean_text(cells[5]), 19)
                bonfire_pct = parse_num(clean_text(cells[9]), 5) / 100.0
                bonfire_dur = parse_time_sec(clean_text(cells[10]), 20)
                log_id = ensure_item(items, name, 'logs', max(1, int(lvl * 1.5)))
                logs.append({
                    'id': log_id,
                    'name': name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'interval': burn_t,
                    'xp': int(xp),
                    'itemId': log_id,
                    'bonfireBonus': bonfire_pct,
                    'bonfireDuration': bonfire_dur,
                })
            break
    return logs


def parse_cooking(items):
    html = fetch_page_html('Cooking')
    recipes = []
    seen = set()
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Cooked Item' in hdr and 'Total Healing' in hdr:
            has_time = 'Cook Time (s)' in hdr
            for row_html, cells in rows[1:]:
                if len(cells) < 10:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[2])
                if not name or name in ('Normal', 'Perfect'):
                    continue
                lvl = parse_num(clean_text(cells[3]), 1)
                offset = 0 if has_time else -1
                cook_t = parse_time_sec(clean_text(cells[5]), 3.0) if has_time else 3.0
                xp = parse_num(clean_text(cells[6 + offset]), 10)
                heal = parse_num(clean_text(cells[8 + offset]), 20)
                ing_cell = cells[10 + offset]
                val = parse_num(clean_text(cells[11 + offset]), 5)
                mats, alts = parse_materials_cell(ing_cell)
                if not mats and alts:
                    mats = {slugify(alts[0]): 1}
                for m_name in alts:
                    ensure_item(items, m_name, 'raw_fish' if 'Raw' in m_name else 'ingredient', 4)
                out_id = ensure_item(items, name, 'food', max(2, val), {'heal': int(heal)})
                rid = f'cook_{out_id}'
                if rid in seen:
                    continue
                seen.add(rid)
                recipes.append({
                    'id': rid,
                    'name': name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'interval': cook_t,
                    'xp': int(xp),
                    'heal': int(heal),
                    'ingredients': mats,
                    'itemId': out_id,
                    'baseBurn': max(0.05, min(0.35, 0.15 + lvl * 0.002)),
                })
    return recipes


def parse_artisan_page(page_title, items, category_hint=''):
    html = fetch_page_html(page_title)
    recipes = []
    seen = set()
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Item' in hdr and 'Materials' in hdr and 'Value' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 7:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                raw_name = clean_text(cells[1])
                if not raw_name:
                    continue
                item_name, out_qty = parse_output_name(raw_name)
                lvl = parse_num(clean_text(cells[3]), 1)
                xp = parse_num(clean_text(cells[4]), 10)
                mats, mat_names = parse_materials_cell(cells[5])
                val = parse_num(clean_text(cells[6]), 10)

                for m_name in mat_names:
                    m_cat = 'bar' if 'Bar' in m_name else ('logs' if 'Logs' in m_name else ('rune' if 'Rune' in m_name else 'ingredient'))
                    ensure_item(items, m_name, m_cat, 5)

                cat = category_hint
                low = item_name.lower()
                if 'bar' in low and 'barrier' not in low:
                    cat = 'bar'
                elif 'rune' in low:
                    cat = 'rune'
                elif 'potion' in low:
                    cat = 'potion'
                elif '(u)' in low or 'shaft' in low or 'head' in low or 'tips' in low:
                    cat = 'ingredient'

                out_id = ensure_item(items, item_name, cat, max(1, val), {'reqLevel': max(1, int(lvl * 0.85))})
                rid = slugify(item_name)
                if rid in seen:
                    continue
                seen.add(rid)
                recipes.append({
                    'id': rid,
                    'name': item_name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'xp': int(xp),
                    'interval': 2.0 if 'bar' in low else 2.6,
                    'ingredients': mats,
                    'itemId': out_id,
                    'qty': out_qty,
                })
    return recipes


def parse_herblore(items):
    html = fetch_page_html('Herblore')
    potions = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Potion' in hdr and 'Herb' in hdr and 'Secondary' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 7:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name:
                    continue
                lvl = parse_num(clean_text(cells[3]), 1)
                xp = parse_num(clean_text(cells[4]), 10)
                herb_txt = clean_text(cells[5])
                sec_txt = clean_text(cells[6])

                mats = {}
                for chunk in (herb_txt, sec_txt):
                    m = re.match(r'^(\d[\d,]*)\s+(.+)$', chunk)
                    if m:
                        q = int(m.group(1).replace(',', ''))
                        iname = m.group(2).strip()
                        iid = ensure_item(items, iname, 'herb' if 'Herb' in iname else 'ingredient', 12)
                        mats[iid] = mats.get(iid, 0) + q

                pid = ensure_item(items, f'{name} I', 'potion', max(25, int(lvl * 5)), {'charges': 20})
                potions.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': dlc,
                    'level': int(lvl),
                    'xp': int(xp),
                    'interval': 2.4,
                    'ingredients': mats,
                    'itemId': pid,
                })
    return potions


def parse_thieving(items):
    html = fetch_page_html('Thieving')
    npcs = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Perception' in hdr and 'Max Hit' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 9:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                name = clean_text(cells[1])
                area = clean_text(cells[2])
                lvl = parse_num(clean_text(cells[3]), 1)
                xp = parse_num(clean_text(cells[5]), 5)
                max_hit = parse_num(clean_text(cells[6]), 20)
                perception = parse_num(clean_text(cells[7]), 100)
                gp_txt = clean_text(cells[8])
                gp_nums = [int(x.replace(',', '')) for x in re.findall(r'\d[\d,]*', gp_txt)]
                gp_min = gp_nums[0] if gp_nums else 1
                gp_max = gp_nums[1] if len(gp_nums) > 1 else gp_min
                unique_drop = clean_text(cells[9]) if len(cells) > 9 else ''
                drop_id = ensure_item(items, unique_drop, 'loot', max(80, lvl * 35)) if unique_drop else None
                npcs.append({
                    'id': slugify(name),
                    'name': name,
                    'area': area,
                    'dlc': dlc,
                    'level': int(lvl),
                    'xp': int(xp),
                    'maxHit': int(max_hit),
                    'perception': int(perception),
                    'gpMin': gp_min,
                    'gpMax': gp_max,
                    'interval': 3.0,
                    'uniqueDrop': drop_id,
                })
            break
    return npcs


def parse_farming(items):
    html = fetch_page_html('Farming')
    crops = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Seeds' in hdr and 'Produce' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 5:
                    continue
                dlc = detect_dlc(row_html)
                if dlc == 'ita':
                    continue
                lvl = parse_num(clean_text(cells[0]), 1)
                seed_name = clean_text(cells[2])
                prod_name = clean_text(cells[4])
                if not seed_name or not prod_name:
                    continue
                if 'herb' in prod_name.lower():
                    plot_type = 'herb'
                elif 'logs' in prod_name.lower() or 'tree' in seed_name.lower():
                    plot_type = 'tree'
                else:
                    plot_type = 'allotment'

                seed_id = ensure_item(items, seed_name, 'seed', max(5, lvl * 4))
                prod_cat = 'herb' if plot_type == 'herb' else ('logs' if plot_type == 'tree' else 'food')
                extra = {'heal': max(10, lvl * 2)} if prod_cat == 'food' else None
                prod_id = ensure_item(items, prod_name, prod_cat, max(6, lvl * 5), extra)
                grow_sec = 25 + lvl * 2 if plot_type == 'allotment' else (35 + lvl * 2 if plot_type == 'herb' else 60 + lvl * 3)
                crops.append({
                    'id': slugify(prod_name),
                    'name': prod_name,
                    'seedId': seed_id,
                    'seedName': seed_name,
                    'produceId': prod_id,
                    'plotType': plot_type,
                    'dlc': dlc,
                    'level': int(lvl),
                    'growSec': min(240, grow_sec),
                    'xp': max(15, int(lvl * 8)),
                })
    return crops


def parse_agility():
    html = fetch_page_html('Agility')
    obstacles = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Slot' in hdr and 'Bonuses' in hdr and 'GP' in hdr:
            cur_slot = 1
            for row_html, cells in rows[1:]:
                if detect_dlc(row_html) == 'ita':
                    continue
                offset = 0
                if len(cells) >= 10 and clean_text(cells[0]).isdigit():
                    cur_slot = int(clean_text(cells[0]))
                    offset = 0
                elif len(cells) == 9:
                    offset = -1
                else:
                    continue
                name = clean_text(cells[1 + offset])
                xp = parse_num(clean_text(cells[2 + offset]), 8)
                gp = parse_num(clean_text(cells[3 + offset]), 6)
                t_sec = parse_time_sec(clean_text(cells[4 + offset]), 4.0)
                bonuses = clean_text(cells[7 + offset])
                req = parse_num(clean_text(cells[8 + offset]), (cur_slot - 1) * 10 + 1)
                cost = parse_num(clean_text(cells[9 + offset]), 10000)
                obstacles.append({
                    'id': slugify(name),
                    'slot': cur_slot,
                    'name': name,
                    'xp': int(xp),
                    'gp': int(gp),
                    'interval': t_sec,
                    'bonuses': bonuses,
                    'level': int(req),
                    'cost': int(cost),
                })
            break
    return obstacles


def parse_summoning(items):
    html = fetch_page_html('Summoning')
    familiars = []
    mark_skills = {}
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Mark' in hdr and 'Discovered in' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 6 or detect_dlc(row_html) == 'ita':
                    continue
                mark_name = clean_text(cells[1]).replace('Mark of the ', '').replace('Mark of ', '')
                disc = clean_text(cells[5])
                mark_skills[slugify(mark_name)] = disc
        elif 'Shards' in hdr and 'Creation XP' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 7 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                lvl = parse_num(clean_text(cells[3]), 1)
                tier = parse_num(clean_text(cells[4]), 1)
                xp = parse_num(clean_text(cells[5]), 5)
                mats, mat_names = parse_materials_cell(cells[6])
                for mn in mat_names:
                    ensure_item(items, mn, 'shard', 20)
                tid = ensure_item(items, f'{name} Tablet', 'familiar', max(15, lvl * 4))
                fid = slugify(name)
                familiars.append({
                    'id': fid,
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'level': int(lvl),
                    'tier': int(tier),
                    'xp': int(xp),
                    'interval': 4.0,
                    'ingredients': mats,
                    'itemId': tid,
                    'discoveredIn': mark_skills.get(fid, 'All Skills'),
                })
            break
    return familiars


def parse_astrology():
    html = fetch_page_html('Astrology')
    consts = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Constellation' in hdr and 'Standard Stars' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 9 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name:
                    continue
                lvl = parse_num(clean_text(cells[2]), 1)
                xp = parse_num(clean_text(cells[4]), 5)
                skills = clean_text(cells[5])
                std_mod = clean_text(cells[7])
                uni_mod = clean_text(cells[9]) if len(cells) > 9 else ''
                consts.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'level': int(lvl),
                    'xp': int(xp),
                    'interval': 3.0,
                    'skills': skills,
                    'standardMod': std_mod,
                    'uniqueMod': uni_mod,
                })
            break
    return consts


def parse_prayer(items):
    html = fetch_page_html('Prayer')
    prayers = []
    bones = []
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Prayer' in hdr and 'Point Cost' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 6 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                lvl = parse_num(clean_text(cells[3]), 1)
                eff = clean_text(cells[4])
                cost = parse_num(clean_text(cells[5]), 1)
                prayers.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'level': int(lvl),
                    'effects': eff,
                    'pointCost': int(cost),
                })
        elif 'Bone' in hdr and 'Points' in str(hdr):
            for row_html, cells in rows[1:]:
                if len(cells) < 3 or detect_dlc(row_html) == 'ita':
                    continue
                bname = clean_text(cells[0])
                pts = parse_num(clean_text(cells[2]), 1)
                bid = ensure_item(items, bname, 'bone', max(5, pts * 4), {'prayerPoints': int(pts)})
                bones.append({'itemId': bid, 'name': bname, 'points': int(pts)})
    return prayers, bones


def parse_spells(items):
    spells = []
    for page, book in [('Standard_Magic', 'standard'), ('Ancient_Magicks', 'ancient')]:
        html = fetch_page_html(page)
        for tb in extract_tables(html):
            rows = extract_rows_cells(tb)
            hdr = [clean_text(c) for c in rows[0][1]] if rows else []
            if 'Spell' in hdr and 'Runes' in hdr:
                for row_html, cells in rows[1:]:
                    if len(cells) < 6 or detect_dlc(row_html) == 'ita':
                        continue
                    name = clean_text(cells[1])
                    req_txt = clean_text(cells[2])
                    lvl = parse_num(req_txt, 1)
                    if book == 'standard':
                        dmg = parse_num(clean_text(cells[4]), 20)
                        desc = clean_text(cells[5])
                        runes_cell = cells[6]
                    else:
                        desc = clean_text(cells[4])
                        m_dmg = re.search(r'(\d+)\s*(?:damage|times)', desc)
                        dmg = int(m_dmg.group(1)) * 3 if m_dmg else 220
                        runes_cell = cells[5]
                    # Split on OR to get primary rune requirement
                    primary_html = runes_cell.split('OR')[0]
                    counts = [int(x) for x in re.findall(r'\b(\d+)\b', clean_text(primary_html))]
                    rune_names = [a for a in cell_alts(primary_html) if 'Rune' in a]
                    runes = {}
                    for q, rn in zip(counts, rune_names):
                        rid = ensure_item(items, rn, 'rune', 4)
                        runes[rid] = runes.get(rid, 0) + q
                    spells.append({
                        'id': slugify(name),
                        'name': name,
                        'book': book,
                        'dlc': detect_dlc(row_html),
                        'level': int(lvl),
                        'maxHit': int(dmg),
                        'description': desc,
                        'runes': runes,
                    })
                break
    return spells


def parse_combat_world(items):
    # 1. Monsters
    m_html = fetch_page_html('Monsters')
    monsters = []
    for tb in extract_tables(m_html):
        rows = extract_rows_cells(tb)
        if len(rows) < 5:
            continue
        hdr2 = [clean_text(c) for c in rows[1][1]] if len(rows) > 1 else []
        if 'Combat Level' in hdr2 and 'Hitpoints' in hdr2:
            for row_html, cells in rows[2:]:
                if len(cells) < 11 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name:
                    continue
                cb_lvl = parse_num(clean_text(cells[2]), 1)
                hp = parse_num(clean_text(cells[3]), 50)
                spd = parse_num(clean_text(cells[4]), 2.6)
                style_alts = cell_alts(cells[5])
                style = 'melee'
                if style_alts:
                    s0 = style_alts[0].lower()
                    if 'ranged' in s0:
                        style = 'ranged'
                    elif 'magic' in s0:
                        style = 'magic'
                max_hit = parse_num(clean_text(cells[6]), 5)
                dr = parse_num(clean_text(cells[7]), 0) / 100.0
                coin_txt = clean_text(cells[8])
                cnums = [int(x.replace(',', '')) for x in re.findall(r'\d[\d,]*', coin_txt)]
                gp_min = cnums[0] if cnums else 0
                gp_max = cnums[1] if len(cnums) > 1 else gp_min
                bone_alts = cell_alts(cells[9])
                bone_id = slugify(bone_alts[0]) if bone_alts else None
                locs = [x.strip() for x in re.split(r',|\n', clean_text(cells[10])) if x.strip()]
                # Link locations cleanly via <a> titles in cells[10]
                loc_titles = [html_lib.unescape(t).strip() for t in re.findall(r'title="([^"]+)"', cells[10])]
                monsters.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'level': int(cb_lvl),
                    'maxHp': int(hp),
                    'attackSpeed': float(spd) if spd else 2.6,
                    'attackStyle': style,
                    'maxHit': int(max_hit),
                    'damageReduction': round(min(0.75, dr), 2),
                    'gpMin': gp_min,
                    'gpMax': gp_max,
                    'boneId': bone_id,
                    'locations': loc_titles or locs,
                })
            break

    # Build lookup by normalized location name
    def norm_loc(s):
        s = re.sub(r'\s*\([^)]*\)', '', s or '')
        return re.sub(r'[^a-z0-9]+', '', s.lower())

    by_loc = {}
    for m in monsters:
        for loc in m['locations']:
            key = norm_loc(loc)
            lst = by_loc.setdefault(key, [])
            if m['id'] not in lst:
                lst.append(m['id'])

    # 2. Combat Areas
    ca_html = fetch_page_html('Combat_Areas')
    combat_areas = []
    for tb in extract_tables(ca_html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Zone' in hdr and 'Lowest Monster Level' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 5 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name:
                    continue
                min_l = parse_num(clean_text(cells[3]), 1)
                max_l = parse_num(clean_text(cells[4]), 10)
                m_ids = list(by_loc.get(norm_loc(name), []))
                if not m_ids:
                    m_ids = [m['id'] for m in monsters if min_l <= m['level'] <= max_l][:5]
                if not m_ids:
                    m_ids = [m['id'] for m in sorted(monsters, key=lambda x: abs(x['level'] - max_l))[:4]]
                combat_areas.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'difficulty': clean_text(cells[2]),
                    'minLevel': min_l,
                    'maxLevel': max_l,
                    'monsterIds': m_ids,
                })
            break

    # 3. Slayer Areas
    sa_html = fetch_page_html('Slayer_Areas')
    slayer_areas = []
    for tb in extract_tables(sa_html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Zone' in hdr and 'Area Effect' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 6 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                high_lvl = parse_num(clean_text(cells[3]), 100)
                req_txt = clean_text(cells[4])
                req_lvl = parse_num(req_txt, 1)
                m_ids = list(by_loc.get(norm_loc(name), []))
                if not m_ids:
                    m_ids = [m['id'] for m in sorted(monsters, key=lambda x: abs(x['level'] - high_lvl * 0.7))[:4]]
                slayer_areas.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'difficulty': clean_text(cells[2]),
                    'reqLevel': int(req_lvl),
                    'requirements': req_txt,
                    'areaEffect': clean_text(cells[5]),
                    'monsterIds': m_ids,
                })
            break

    # 4. Dungeons
    dg_html = fetch_page_html('Dungeons')
    dungeons = []
    for tb in extract_tables(dg_html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Dungeon' in hdr and 'Boss Level' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 7 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                diff = clean_text(cells[2])
                count = parse_num(clean_text(cells[3]), 6)
                boss_lvl = parse_num(clean_text(cells[4]), 39)
                rewards_txt = clean_text(cells[6])
                chest_titles = [t for t in re.findall(r'title="([^"]+)"', cells[6]) if 'Chest' in t or 'Cache' in t or 'Scroll' in t or 'Bag' in t]
                chest_id = ensure_item(items, chest_titles[0], 'chest', max(150, boss_lvl * 12)) if chest_titles else None
                m_ids = list(by_loc.get(norm_loc(name), []))
                if not m_ids:
                    # Pick escalating wave monsters near boss_lvl
                    pool = sorted(monsters, key=lambda x: abs(x['level'] - boss_lvl * 0.55))[:3]
                    boss = min(monsters, key=lambda x: abs(x['level'] - boss_lvl))
                    m_ids = [x['id'] for x in pool]
                    if boss['id'] not in m_ids:
                        m_ids.append(boss['id'])
                dungeons.append({
                    'id': slugify(name),
                    'name': name,
                    'dlc': detect_dlc(row_html),
                    'difficulty': diff,
                    'monsterCount': int(count),
                    'bossLevel': int(boss_lvl),
                    'rewardsText': rewards_txt,
                    'rewardItemId': chest_id,
                    'monsterIds': sorted(m_ids, key=lambda mid: next((x['level'] for x in monsters if x['id'] == mid), 0)),
                })
            break

    return monsters, combat_areas, slayer_areas, dungeons


def parse_township():
    html = fetch_page_html('Township')
    buildings = []
    seen = set()
    for tb in extract_tables(html):
        rows = extract_rows_cells(tb)
        hdr = [clean_text(c) for c in rows[0][1]] if rows else []
        if 'Building' in hdr and 'Max Built' in hdr:
            for row_html, cells in rows[1:]:
                if len(cells) < 7 or detect_dlc(row_html) == 'ita':
                    continue
                name = clean_text(cells[1])
                if not name:
                    continue
                bid = slugify(name)
                if bid in seen:
                    continue
                seen.add(bid)
                req_txt = clean_text(cells[2])
                lvl = parse_num(req_txt, 1)
                max_built = parse_num(clean_text(cells[3]), 10)
                biome = clean_text(cells[4])
                prov_alts = cell_alts(cells[6])
                prov_nums = re.findall(r'[+-]?\d[\d,.]*%?', clean_text(cells[6]))
                if prov_alts and prov_nums:
                    provides = ', '.join(f'{n} {a}' for n, a in zip(prov_nums, prov_alts))
                else:
                    provides = clean_text(cells[6])
                buildings.append({
                    'id': bid,
                    'name': name,
                    'level': int(lvl),
                    'maxBuilt': max(1, int(max_built)),
                    'biome': biome,
                    'costGp': max(100, int(lvl * 150)),
                    'provides': provides,
                })
            break
    return buildings


def main():
    items = {}
    print('Fetching and parsing Melvor Idle Wiki pages...')
    trees = parse_woodcutting(items)
    ores, gems = parse_mining(items)
    fishing_areas, fish = parse_fishing(items)
    firemaking_logs = parse_firemaking(items)
    cooking_recipes = parse_cooking(items)
    smithing_recipes = parse_artisan_page('Smithing', items, 'equipment')
    fletching_recipes = parse_artisan_page('Fletching', items, 'equipment')
    crafting_recipes = parse_artisan_page('Crafting', items, 'equipment')
    runecrafting_recipes = parse_artisan_page('Runecrafting', items, 'equipment')
    herblore_potions = parse_herblore(items)
    thieving_npcs = parse_thieving(items)
    farming_crops = parse_farming(items)
    agility_obstacles = parse_agility()
    summoning_familiars = parse_summoning(items)
    astrology_constellations = parse_astrology()
    prayers, bones = parse_prayer(items)
    spells = parse_spells(items)
    monsters, combat_areas, slayer_areas, dungeons = parse_combat_world(items)
    township_buildings = parse_township()

    data = {
        'trees': trees,
        'ores': ores,
        'gems': gems,
        'fishingAreas': fishing_areas,
        'fish': fish,
        'firemakingLogs': firemaking_logs,
        'cookingRecipes': cooking_recipes,
        'smithingRecipes': smithing_recipes,
        'fletchingRecipes': fletching_recipes,
        'craftingRecipes': crafting_recipes,
        'runecraftingRecipes': runecrafting_recipes,
        'herblorePotions': herblore_potions,
        'thievingNpcs': thieving_npcs,
        'farmingCrops': farming_crops,
        'agilityObstacles': agility_obstacles,
        'summoningFamiliars': summoning_familiars,
        'astrologyConstellations': astrology_constellations,
        'prayers': prayers,
        'bones': bones,
        'spells': spells,
        'monsters': monsters,
        'combatAreas': combat_areas,
        'slayerAreas': slayer_areas,
        'dungeons': dungeons,
        'townshipBuildings': township_buildings,
        'items': items,
    }

    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        f.write('// Auto-generated from wiki.melvoridle.com via scripts/sync_wiki_data.py\n')
        f.write('export const WIKI_DATA = ')
        json.dump(data, f, separators=(',', ':'))
        f.write(';\n')

    size_kb = os.path.getsize(OUT_PATH) / 1024.0
    print(f'\nGenerated {OUT_PATH} ({size_kb:.1f} KB)')
    for k, v in data.items():
        print(f'  {k:24s}: {len(v)}')


if __name__ == '__main__':
    main()
