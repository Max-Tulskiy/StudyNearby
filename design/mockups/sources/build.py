#!/usr/bin/env python3
"""Разворачивает макросы @ic(...), @nav(...), @side(...), @ch(...), @disc, @logo в src/*.html -> canvas/project/."""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).parent
SRC, OUT = ROOT, ROOT.parent

IC = {
    "compass": '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    "grid": '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    "map": '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    "scale": '<path d="m16 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1Z"/><path d="m2 16 3-8 3 8c-.9.7-1.9 1-3 1s-2.1-.3-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    "user": '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    "pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "back": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    "right": '<path d="m9 18 6-6-6-6"/>',
    "down": '<path d="m6 9 6 6 6-6"/>',
    "arrow": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    "sliders": '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    "x": '<path d="M18 6 6 18M6 6l12 12"/>',
    "plus": '<path d="M5 12h14M12 5v14"/>',
    "info": '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    "alert": '<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4M12 17h.01"/>',
    "alertc": '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    "lock": '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    "locate": '<path d="M2 12h3M19 12h3M12 2v3M12 19v3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/>',
    "help": '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    "shield": '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    "bot": '<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    "ext": '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    "trash": '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
    "book": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    "clock": '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    "cap": '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    "building": '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    "wrench": '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    "bed": '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
    "wallet": '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
    "list": '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
    "moon": '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    "monitor": '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    "refresh": '<path d="M3 12a9 9 0 0 1 15.7-6L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.7 6L3 16"/><path d="M8 16H3v5"/>',
    "wifioff": '<path d="M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.3-1.6M2 2l20 20"/>',
    "edit": '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
    "eye": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    "eyeoff": '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20M14.1 14.1a3 3 0 1 1-4.2-4.2"/>',
    "hard": '<path d="M22 12H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/><path d="M6 16h.01M10 16h.01"/>',
    "sparkle": '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    "heart": '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
    "people": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    "palette": '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7h2A5.6 5.6 0 0 0 22 10.6C22 5.8 17.5 2 12 2z"/>',
    "chart": '<path d="M3 3v18h18"/><path d="M8 17v-3"/>',
    "up": '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    "flat": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "downt": '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    "ban": '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    "neq": '<path d="M5 9h14M5 15h14"/><path d="m15 5-6 14"/>',
    "layers": '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    "share": '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    "bookmark": '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
}

ON = ' class="on" aria-current="page"'

def ic(name, cls=""):
    c = ("i " + cls).strip()
    return f'<svg class="{c}" viewBox="0 0 24 24" aria-hidden="true">{IC[name]}</svg>'

NAV = [("match", "Подбор", "compass", "M05-Results.dc.html"), ("catalog", "Каталог", "grid", "M08-Catalog.dc.html"),
       ("map", "Карта", "map", "M11-Map.dc.html"), ("compare", "Сравнение", "scale", "M10-Compare.dc.html"),
       ("profile", "Профиль", "user", "M12-Profile.dc.html")]

def nav(active):
    items = "".join(
        f'<a href="{h}"{ON if k == active else ""}><span class="pill">{ic(i)}</span>{t}</a>'
        for k, t, i, h in NAV)
    return f'<nav class="nav" aria-label="Основная навигация">{items}</nav>'

DNAV = [("match", "Подбор", "compass", "D02-Results.dc.html"), ("catalog", "Каталог", "grid", "D04-Catalog.dc.html"),
        ("map", "Карта", "map", "D06-Map.dc.html"), ("compare", "Сравнение", "scale", "D05-Compare.dc.html"),
        ("profile", "Профиль", "user", "M12-Profile.dc.html")]

LOGO = '<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" style="flex: none"><rect width="32" height="32" rx="10" class="f-ac"/><path d="M16 6.5c-4.4 0-8 3.4-8 7.7C8 19.9 16 26 16 26s8-6.1 8-11.8c0-4.3-3.6-7.7-8-7.7z" class="f-on"/><path d="M11.8 14.4 16 12.4l4.2 2-4.2 2z" class="f-ac"/></svg>'

def side(active):
    items = "".join(
        f'<a href="{h}"{ON if k == active else ""}>{ic(i)}{t}</a>'
        for k, t, i, h in DNAV)
    return (f'<nav class="side" aria-label="Основная навигация"><a href="D01-Home.dc.html" style="color: var(--tx); font-weight: 750; font-size: 16px; margin-bottom: 16px; padding: 0 8px">{LOGO}Поступай рядом</a>{items}'
            f'<div class="f1"></div><div class="card2 col g6" style="margin: 0 4px"><p class="ov">Твой город</p><p class="sm" style="font-weight: 650">Калуга, Калужская обл.</p><a class="lnk" href="M02-City.dc.html" style="font-size: 14px; min-height: 32px">Изменить</a></div></nav>')

CH = {
    "hi": ("ch-hi", "up", "Высокий шанс"), "md": ("ch-md", "flat", "Средний шанс"), "lo": ("ch-lo", "downt", "Низкий шанс"),
    "no": ("ch-no", "ban", "Не допускаешься к конкурсу"), "na": ("ch-na", "help", "Нет данных о прошлых годах"),
    "few": ("ch-few", "chart", "Мало данных"),
}

def ch(kind, label=None):
    cls, i, t = CH[kind]
    return f'<span class="ch {cls}" style="align-self: flex-start">{ic(i)}{label or t}</span>'

DISC = f'<p class="disc">{ic("info")}Оценка по данным прошлых лет, а не гарантия</p>'


P = {
  "kgu": dict(name="Прикладная информатика", code="09.03.03", inst="КГУ им. Циолковского", city="Калуга", near="в твоём городе", near_a=True,
              budget=25, scores=[196,203,207,212,215], you=234, ch="hi", why=["Есть все нужные экзамены", "Подходит к интересу: IT"]),
  "bmstu": dict(name="Информатика и вычислительная техника", code="09.03.01", inst="Калужский филиал МГТУ им. Баумана", city="Калуга", near="в твоём городе", near_a=True,
              budget=45, scores=[221,228,232,236,239], you=234, ch="md", why=["Есть все нужные экзамены", "Подходит к интересу: IT", "Много бюджетных мест"]),
  "iate": dict(name="Информационные системы и технологии", code="09.03.02", inst="ИАТЭ НИЯУ МИФИ", city="Обнинск", near="в твоём регионе", near_a=True,
              budget=30, scores=[228,236,241,247,251], you=234, ch="lo", why=["Есть все нужные экзамены", "Подходит к интересу: IT"]),
  "tsu": dict(name="Программная инженерия", code="09.03.04", inst="Тульский госуниверситет", city="Тула", near="в соседнем регионе", near_a=False,
              budget=35, scores=[None,None,None,None,226], you=234, ch="few", why=["Есть все нужные экзамены", "Подходит к интересу: IT"]),
  "ktep": dict(name="Информационные системы и программирование", code="09.02.07", inst="Калужский техникум электронных приборов", city="Калуга", near="в твоём городе", near_a=True,
              budget=50, scores=[4.21,4.3,4.38,4.45,4.5], you=4.6, ch="hi", gpa=True, why=["Поступление по среднему баллу аттестата", "Подходит к интересу: IT"]),
  "nuc": dict(name="Ядерная энергетика и теплофизика", code="14.03.01", inst="ИАТЭ НИЯУ МИФИ", city="Обнинск", near="в твоём регионе", near_a=True,
              budget=60, scores=[176,181,185,190,188], you=192, ch="no", why=["Подходит к интересу: инженерия"]),
}

def fmt(v, gpa):
    return (f"{v:.2f}".rstrip("0").rstrip(".").replace(".", ",")) if gpa else str(v)

def spark(p):
    pts = [(i, v) for i, v in enumerate(p["scores"]) if v is not None]
    if len(pts) < 2:
        return ('<svg width="104" height="40" viewBox="0 0 104 40" role="img" aria-label="Данные только за 2026 год" style="flex: none">'
                '<line x1="2" x2="102" y1="20" y2="20" class="c-grid" stroke-dasharray="3 4"/><circle cx="94" cy="20" r="3.5" class="c-dot" stroke-width="2"/></svg>')
    vals = [v for _, v in pts] + [p["you"]]
    pad = 0.04 if p.get("gpa") else 4
    lo, hi = min(vals) - pad, max(vals) + pad
    y = lambda v: 4 + 32 * (1 - (v - lo) / (hi - lo))
    x = lambda i: 6 + i * 22
    poly = " ".join(f"{x(i):.0f},{y(v):.1f}" for i, v in pts)
    li, lv = pts[-1]
    g = p.get("gpa")
    aria = f'Проходной по годам: {", ".join(fmt(v, g) for _, v in pts)}. Твой: {fmt(p["you"], g)}'
    return (f'<svg width="104" height="40" viewBox="0 0 104 40" role="img" aria-label="{aria}" style="flex: none">'
            f'<line x1="2" x2="102" y1="{y(p["you"]):.1f}" y2="{y(p["you"]):.1f}" class="c-you" stroke-width="1"/>'
            f'<polyline points="{poly}" class="spark"/><circle cx="{x(li):.0f}" cy="{y(lv):.1f}" r="3.5" class="c-dot" stroke-width="2"/></svg>')

CHLBL = {"hi": None, "md": None, "lo": None, "few": "Мало данных: выше прошлого года", "no": None, "na": None}

def pcard(pid, flags=""):
    p = P[pid]; g = p.get("gpa")
    last = [v for v in p["scores"] if v is not None]
    if len(last) >= 2:
        line = f'Проходной 2026: {fmt(last[-1], g)} (2025: {fmt(last[-2], g)})'
    else:
        line = f'Есть только 2026 год: {fmt(last[-1], g)}'
    you = f'{"Твой аттестат" if g else "Твоя сумма"}: <b style="color: var(--tx)">{fmt(p["you"], g)}</b>'
    near = f'<span class="tag{" tag-a" if p["near_a"] else ""}">{ic("pin")}{p["city"]} · {p["near"]}</span>'
    why = "".join(f'<p class="why">{ic("check")}{w}</p>' for w in p["why"])
    extra = ""
    if p["ch"] == "no":
        extra = f'<p class="hint err" style="font-size: 13px">{ic("alertc","i16")}Физика: у тебя 36, нужно минимум 39</p>'
    cmp = ('<a class="btn btn-p btn-sm f1" href="M10-Compare.dc.html" aria-pressed="true">' + ic("check") + 'В сравнении</a>') if "in" in flags \
        else ('<a class="btn btn-s btn-sm f1" href="#">' + ic("plus") + 'В сравнение</a>')
    return (f'<article class="card col g12">'
            f'<div class="col g4"><a class="t3" href="M07-Program.dc.html" style="color: inherit; text-decoration: none">{p["name"]}</a>'
            f'<p class="xs mu num">{p["code"]} · {p["inst"]}</p></div>'
            f'<div class="rw g6 wrap">{near}<span class="tag num">{p["budget"]} бюджетных</span></div>'
            f'<div class="rw g12">{spark(p)}<p class="xs mu num f1">{line}<br>{you}</p></div>'
            f'<div class="col g6">{why}</div>'
            f'<div class="col g6">{ch(p["ch"], CHLBL.get(p["ch"]))}{extra}{DISC}</div>'
            f'<div class="rw g8"><a class="btn btn-o btn-sm f1" href="M07-Program.dc.html">Подробнее</a>{cmp}</div>'
            f'</article>')


PLACES = {"bmstu": [40,42,45,45,45], "kgu": [22,25,25,25,25], "iate": [28,30,30,32,30]}

def bigchart(pid, W=296):
    p = P[pid]; W = int(W); H = 196
    sc = p["scores"]; pl = PLACES[pid]; you = p["you"]
    lo = min(sc + [you]) - 12; hi = max(sc + [you]) + 6
    top, bot = 30, 108
    sy = lambda v: top + (bot - top) * (1 - (v - lo) / (hi - lo))
    base = 164; step = (W - 118) / 4; xs = [18 + i * step for i in range(5)]
    bw = min(44, step * 0.55)
    out = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Проходные баллы 2022–2026: {", ".join(map(str, sc))}. Бюджетных мест: {", ".join(map(str, pl))}. Твоя сумма {you}." style="display: block; overflow: visible">']
    for t in (0.25, 0.5, 0.75):
        out.append(f'<line x1="0" x2="{W}" y1="{top + (bot-top)*t:.0f}" y2="{top + (bot-top)*t:.0f}" class="c-grid" stroke-dasharray="2 4" opacity=".7"/>')
    out.append(f'<line x1="0" x2="{W}" y1="{base}" y2="{base}" class="c-grid"/>')
    for x, n in zip(xs, pl):
        h = round(n / 50 * 40)
        out.append(f'<rect x="{x - bw/2:.1f}" y="{base - h}" width="{bw:.1f}" height="{h}" rx="6" class="c-bar grow"/>')
        out.append(f'<text x="{x:.1f}" y="{base - 6}" text-anchor="middle" class="c-t" style="font-weight: 600">{n}</text>')
    yu = sy(you)
    out.append(f'<line x1="0" x2="{W}" y1="{yu:.1f}" y2="{yu:.1f}" class="c-you"/>')
    out.append(f'<rect x="{W-84}" y="{yu-20:.1f}" width="84" height="40" rx="12" class="f-tx"/>')
    out.append(f'<text x="{W-42}" y="{yu-4:.1f}" text-anchor="middle" class="c-tb f-bg" style="font-size: 11.5px">Ты здесь</text>')
    out.append(f'<text x="{W-42}" y="{yu+12:.1f}" text-anchor="middle" class="c-tb f-bg" style="font-size: 13px">{you}</text>')
    pts = " ".join(f"{x:.1f},{sy(v):.1f}" for x, v in zip(xs, sc))
    out.append(f'<polyline points="{pts}" class="c-line draw"/>')
    for x, v in zip(xs, sc):
        out.append(f'<circle cx="{x:.1f}" cy="{sy(v):.1f}" r="4.5" class="c-dot"/>')
        out.append(f'<text x="{x:.1f}" y="{sy(v) - 10:.1f}" text-anchor="middle" class="c-tb">{v}</text>')
    for x, yr in zip(xs, range(2022, 2027)):
        out.append(f'<text x="{x:.1f}" y="{base + 20}" text-anchor="middle" class="c-t">{yr}</text>')
    out.append('</svg>')
    out.append('<div class="rw g16 wrap xs mu"><span class="rw g6"><svg width="18" height="10" aria-hidden="true"><line x1="1" x2="17" y1="5" y2="5" class="c-line"/></svg>Проходной балл (сумма 3 ЕГЭ)</span>'
               '<span class="rw g6"><svg width="12" height="12" aria-hidden="true"><rect width="12" height="12" rx="3" class="c-bar"/></svg>Бюджетные места</span>'
               '<span class="rw g6"><svg width="18" height="10" aria-hidden="true"><line x1="0" x2="18" y1="5" y2="5" class="c-you"/></svg>Твоя сумма</span></div>')
    return "".join(out)


INST = {
  "kgu": ("Калужский государственный университет им. К. Э. Циолковского", "Вуз", "cap", "Калуга", "в твоём городе", True, "62 программы", True),
  "bmstu": ("Калужский филиал МГТУ им. Н. Э. Баумана", "Филиал вуза", "layers", "Калуга", "в твоём городе", True, "18 программ", True),
  "iate": ("Обнинский институт атомной энергетики — филиал НИЯУ МИФИ", "Филиал вуза", "layers", "Обнинск", "в твоём регионе", True, "24 программы", True),
  "ktep": ("Калужский техникум электронных приборов", "Колледж", "building", "Калуга", "в твоём городе", True, "9 программ", False),
  "kbmk": ("Калужский базовый медицинский колледж", "Колледж", "building", "Калуга", "в твоём городе", True, "6 программ", True),
  "oktu": ("Обнинский колледж технологий и услуг", "Колледж", "building", "Обнинск", "в твоём регионе", True, "11 программ", False),
  "tsu": ("Тульский государственный университет", "Вуз", "cap", "Тула", "в соседнем регионе", False, "90+ программ", True),
}

def icard(key):
    n, t, i, city, near, na, progs, dorm = INST[key]
    dormtag = f'<span class="tag">{ic("bed")}общежитие</span>' if dorm else ''
    return (f'<a class="card col g10" href="M09-Institution.dc.html" style="text-decoration: none; color: inherit; gap: 10px">'
            f'<div class="rw g12" style="align-items: flex-start"><span class="oic">{ic(i)}</span>'
            f'<div class="col g4 f1"><p class="t3" style="font-size: 16px">{n}</p><p class="xs mu">{t} · {city}</p></div></div>'
            f'<div class="rw g6 wrap"><span class="tag{" tag-a" if na else ""}">{ic("pin")}{near}</span><span class="tag num">{progs}</span>{dormtag}</div></a>')


DET = {
  "kgu": {"Заведение": "КГУ им. Циолковского", "Город": "Калуга", "Проходной 2026": "215", "Бюджетных мест": "25", "Стоимость": "168 000 ₽/год", "Форма": "Очная", "Срок": "4 года", "Общежитие": "Есть", "Экзамены": "Русский, математика, информатика или физика"},
  "bmstu": {"Заведение": "КФ МГТУ им. Баумана", "Город": "Калуга", "Проходной 2026": "239", "Бюджетных мест": "45", "Стоимость": "245 000 ₽/год", "Форма": "Очная", "Срок": "4 года", "Общежитие": "Есть", "Экзамены": "Русский, математика, физика или информатика"},
  "iate": {"Заведение": "ИАТЭ НИЯУ МИФИ", "Город": "Обнинск", "Проходной 2026": "251", "Бюджетных мест": "30", "Стоимость": "230 000 ₽/год", "Форма": "Очная", "Срок": "4 года", "Общежитие": "Есть", "Экзамены": "Русский, математика, информатика или физика"},
}
DMK = lambda: f'<span class="dmk">{ic("neq")}отличается</span>'
CHSHORT = {"hi": "Высокий", "md": "Средний", "lo": "Низкий", "few": "Мало данных"}

def cmptable(ids, wide=False):
    ids = ids.split("+")
    cw = ' style="width: 220px"' if wide else ''
    h = ['<div class="cg" role="region" aria-label="Таблица сравнения, листается вбок" tabindex="0">']
    h.append('<div class="cr"><div class="c0">Программа</div>' + "".join(
        f'<div class="cc col g4"{cw}><a href="M07-Program.dc.html" style="color: inherit; font-weight: 650; text-decoration: none">{P[i]["name"]}</a><span class="xs mu num">{P[i]["code"]}</span>'
        f'<button class="lnk" style="font-size: 13px; color: var(--mu); min-height: 36px">{ic("x","i16")}Убрать</button></div>' for i in ids) + '</div>')
    h.append(f'<div class="cr"><div class="c0">Шанс{DMK()}</div>' + "".join(
        f'<div class="cc col g6"{cw}>{ch(P[i]["ch"], CHSHORT[P[i]["ch"]])}</div>' for i in ids) + '</div>')
    for key in ["Заведение", "Город", "Проходной 2026", "Бюджетных мест", "Стоимость", "Форма", "Срок", "Общежитие", "Экзамены"]:
        vals = [DET[i][key] for i in ids]
        diff = len(set(vals)) > 1
        h.append(f'<div class="cr"><div class="c0">{key}{DMK() if diff else ""}</div>' + "".join(
            f'<div class="cc num{" df" if diff else ""}"{cw}>{v}</div>' for v in vals) + '</div>')
    h.append('</div>')
    return "".join(h)


def mapbase():
    return ('<svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%">'
            '<path d="M-10 90C40 70 90 110 120 80S190 40 220 70 250 140 210 160 140 150 100 170 20 150-10 160Z" class="m-park"/>'
            '<path d="M250 470c30-20 80-10 100 20s0 70-40 70-90-20-80-50 0-30 20-40Z" class="m-park"/>'
            '<path d="M30 520c20-10 50 0 60 20s-10 40-40 40-40-20-20-60Z" class="m-park"/>'
            '<path d="M-30 440C40 400 100 480 180 440S300 360 400 410" class="m-water" style="fill: none; stroke: var(--m-water); stroke-width: 30; stroke-linecap: round"/>'
            '<path d="M120 640C140 560 170 520 180 445" style="fill: none; stroke: var(--m-water); stroke-width: 10; stroke-linecap: round"/>'
            '<path d="M-10 250H370M-10 340C100 330 200 360 370 320M60 -10 90 640M200 -10C190 120 230 260 220 640M300 -10 280 460" class="m-road" stroke-width="9"/>'
            '<path d="M-10 190H370M-10 290C120 300 240 280 370 270M140 -10 150 420M250 -10 260 420M30 380 340 390M-10 560C100 540 250 590 370 560M340 -10 330 320" class="m-road2" stroke-width="5"/>'
            '<text x="168" y="226" class="m-t" style="font-size: 13px; letter-spacing: .3em">КАЛУГА</text>'
            '<text x="40" y="470" class="m-t" style="font-style: italic; font-weight: 500; letter-spacing: 0">р. Ока</text>'
            '</svg>')

def wizhead(n):
    n = int(n)
    return (f'<header class="col g8" style="padding: 4px 8px 8px; flex: none"><div class="rw g4">'
            f'<a class="ib" href="M01-Home.dc.html" aria-label="Закрыть анкету">{ic("x","i24")}</a>'
            f'<span class="f1 sm mu num" style="text-align: center">Шаг {n} из 8</span>'
            f'<a class="btn btn-g btn-sm" href="#">Пропустить</a></div>'
            f'<div class="prog" role="progressbar" aria-label="Прогресс анкеты" aria-valuemin="0" aria-valuemax="8" aria-valuenow="{n}" style="margin: 0 8px"><div style="width: {n*100/8:.1f}%"></div></div></header>')

def wizfoot(label):
    return (f'<footer class="foot"><a class="btn btn-o" href="#" style="flex: 1">Назад</a>'
            f'<a class="btn btn-p" href="#" style="flex: 1.6">{label}</a></footer>')

def expand(s):
    s = re.sub(r"@bigchart\((\w+)(?:,(\d+))?\)", lambda m: bigchart(m.group(1), m.group(2) or 296), s)
    s = re.sub(r"@icard\((\w+)\)", lambda m: icard(m.group(1)), s)
    s = re.sub(r"@cmptable\(([\w+]+)(,wide)?\)", lambda m: cmptable(m.group(1), bool(m.group(2))), s)
    s = s.replace("@mapbase", mapbase())
    s = re.sub(r"@pcard\((\w+)(?:,(\w+))?\)", lambda m: pcard(m.group(1), m.group(2) or ""), s)
    s = re.sub(r"@wizhead\((\d+)\)", lambda m: wizhead(m.group(1)), s)
    s = re.sub(r"@wizfoot\(([^)]*)\)", lambda m: wizfoot(m.group(1)), s)
    s = re.sub(r"@ic\((\w+)(?:,([^)]*))?\)", lambda m: ic(m.group(1), m.group(2) or ""), s)
    s = re.sub(r"@nav\((\w+)\)", lambda m: nav(m.group(1)), s)
    s = re.sub(r"@side\((\w+)\)", lambda m: side(m.group(1)), s)
    s = re.sub(r"@ch\((\w+)(?:,([^)]*))?\)", lambda m: ch(m.group(1), m.group(2)), s)
    s = s.replace("@disc", DISC).replace("@logo", LOGO)
    return s

HEAD = """<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="pr.css">
</head>
<body>
<x-dc>
<helmet>
<style>
body{{margin:0}}
</style>
</helmet>
<div class="board" style="width: {w}px">
<sc-for list="{{{{themes}}}}" as="t" hint-placeholder-count="2">
<div class="{rowcls} {{{{t.cls}}}}">
"""
TAIL = """
</div>
</sc-for>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{ themes: [{{ cls: 'th-l' }}, {{ cls: 'th-d' }}] }}; }}
}}
</script>
</body>
</html>
"""

def build(name):
    src = (SRC / name).read_text()
    m = re.match(r"<!--\s*title=(.*?);\s*w=(\d+);\s*h=(\d+)(?:;\s*row=(\w+))?\s*-->\n", src)
    title, w, h, row = m.group(1), m.group(2), m.group(3), m.group(4) or "row"
    body = expand(src[m.end():])
    out = HEAD.format(title=title, w=w, rowcls=row) + body + TAIL.format(w=w, h=h)
    (OUT / name).write_text(out)
    left = re.findall(r"@(ic|nav|ch|side)\(", out)
    print(name, len(out), "unexpanded:" if left else "", left or "")

if __name__ == "__main__":
    for n in sys.argv[1:]:
        build(n)
