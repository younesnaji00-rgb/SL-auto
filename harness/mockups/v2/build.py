#!/usr/bin/env python3
"""Redesign mockups v2: dashboards + Suivi d'équipe, reworked for focus.

    python harness/mockups/v2/build.py      -> harness/mockups/v2/html/*.html
    node harness/mockups/v2/render.cjs      -> harness/mockups/v2/png/*.png

Static HTML, numbers taken from the harness seed as the app shows them
(17 Dec 2026). Mockups only: nothing here is used by the app.
"""
from pathlib import Path
from html import escape as E

OUT = Path(__file__).parent / 'html'
OUT.mkdir(exist_ok=True)

CSS = r"""
@font-face{font-family:Outfit;src:url(../fonts/outfit-latin.woff2) format('woff2');font-weight:400 700}
@font-face{font-family:Inter;src:url(../fonts/inter-latin.woff2) format('woff2');font-weight:400 600}
:root{--bg:#f5f3ee;--card:#fff;--line:#e6e1d6;--line2:#efebe3;--ink:#18222d;--ink2:#46525f;--ink3:#69737f;--ink4:#a3aab2;
--teal:#186260;--teal-d:#0f4644;--tint:#dcefea;--red:#9b2420;--redbg:#fbe8e5;--amber:#8a4b0c;--amberbg:#fcf1d9;
--green:#1d6a43;--greenbg:#e2f3e9;--blue:#22508f;--bluebg:#e4edf9}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);font:14px/1.5 Inter,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
h1,h2,h3,.num{font-family:Outfit,Inter,sans-serif;letter-spacing:-.01em}
a{color:var(--teal);text-decoration:none;font-weight:500}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;font-size:13px;letter-spacing:0}
/* list */
/* shell */
.app{display:flex;min-height:100vh}
.rail{width:64px;flex:none;background:#efece5;border-right:1px solid var(--line);display:flex;flex-direction:column;align-items:center;padding:16px 0;gap:4px}
.rail .logo{font:600 22px Outfit;color:var(--ink);margin-bottom:14px}
.rail i{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;color:var(--ink3)}
.rail i.on{background:#fff;color:var(--teal);box-shadow:0 0 0 1px var(--line)}
.main{flex:1;min-width:0}
.top{height:56px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:0 28px;background:var(--bg)}
.search{width:300px;height:36px;border:1px solid var(--line);border-radius:10px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--ink3);font-size:13px}
.me{display:flex;align-items:center;gap:8px;font-weight:500}
.av{width:30px;height:30px;border-radius:99px;background:var(--tint);color:var(--teal-d);display:grid;place-items:center;font:600 12px Inter}
.page{max-width:1240px;margin:0 auto;padding:28px 40px 48px}
/* header */
.head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:20px}
.head h1{font-size:30px;font-weight:600;line-height:1.15}
.head p{color:var(--ink3);margin-top:4px}
.seg{display:inline-flex;background:#ebe7de;border-radius:10px;padding:3px;gap:2px}
.seg span{padding:6px 12px;border-radius:8px;font-size:13px;color:var(--ink2);font-weight:500}
.seg span.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(40,30,10,.12)}
/* verdict */
.verdict{background:#fff;border:1px solid var(--line);border-radius:18px;padding:22px 26px;display:flex;align-items:center;gap:22px;margin-bottom:18px;position:relative;overflow:hidden}
.verdict::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--red)}
.verdict.ok::before{background:var(--green)}.verdict.warn::before{background:#c88a1b}
.verdict .ic{width:48px;height:48px;border-radius:14px;background:var(--redbg);color:var(--red);display:grid;place-items:center;flex:none}
.verdict.warn .ic{background:var(--amberbg);color:var(--amber)}
.verdict h2{font-size:22px;font-weight:600;line-height:1.25}
.verdict p{color:var(--ink2);margin-top:4px;font-size:15px}
.verdict .grow{flex:1}
.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:10px;font-weight:600;font-size:14px;white-space:nowrap}
.btn.pri{background:var(--teal);color:#fff}
.btn.sec{background:#fff;border:1px solid var(--line);color:var(--ink)}
/* kpis */
.kpis{display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:14px;margin-bottom:18px}
.kpi{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:2px}
.kpi .l{font-size:13px;color:var(--ink3);font-weight:500}
.kpi .v{font:600 38px/1.1 Outfit;margin-top:4px}
.kpi .v small{font-size:18px;font-weight:500;color:var(--ink3);margin-left:4px}
.kpi .s{font-size:13px;color:var(--ink2)}
.kpi .f{margin-top:10px;display:flex;justify-content:space-between;align-items:center}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:3px 9px;border-radius:99px;white-space:nowrap}
.tag::before{content:"";width:6px;height:6px;border-radius:9px;background:currentColor}
.tag.red{background:var(--redbg);color:var(--red)}.tag.amber{background:var(--amberbg);color:var(--amber)}
.tag.green{background:var(--greenbg);color:var(--green)}.tag.grey{background:#efede8;color:var(--ink2)}.tag.blue{background:var(--bluebg);color:var(--blue)}
.v.red{color:var(--red)}
/* panels */
.cols{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:18px;align-items:start}
.stack{display:flex;flex-direction:column;gap:18px}
.panel{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden}
.ph{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:18px 20px 12px}
.ph h3{font-size:18px;font-weight:600}
.ph p{color:var(--ink3);font-size:13px;margin-top:2px}
.ph .cnt{font:600 13px Inter;color:var(--ink3);margin-left:6px}
.row{display:flex;align-items:center;gap:14px;padding:12px 20px;border-top:1px solid var(--line2);min-height:58px}
.row .who{flex:1;min-width:0}
.row .who b{font-weight:500;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .who span{color:var(--ink3);font-size:13px}
.row .act{font-weight:500;color:var(--ink);font-size:14px}
.age{font-weight:600;text-align:right;min-width:64px;font-size:14px}
.age small{display:block;font-weight:400;font-size:12px;color:var(--ink3)}
.age.red{color:var(--red)}
.chev{color:var(--ink4)}
.pfoot{padding:12px 20px;border-top:1px solid var(--line2);display:flex;justify-content:space-between;color:var(--ink3);font-size:13px}
/* bars */
.brow{display:grid;grid-template-columns:200px 1fr 120px;align-items:center;gap:14px;padding:11px 20px;border-top:1px solid var(--line2)}
.brow .n{font-weight:500}
.track{height:10px;border-radius:99px;background:#efece5;overflow:hidden;display:flex}
.track i{display:block;height:100%}
.track .t{background:var(--teal)}.track .r{background:#b9473f}.track .g{background:#c9c4b8}
.brow .val{text-align:right;font-weight:600}
.brow .val small{display:block;font-weight:400;color:var(--ink3);font-size:12px}
/* accordion */
.acc{background:#fff;border:1px solid var(--line);border-radius:16px;margin-top:18px}
.acc .ah{padding:16px 20px;font:600 16px Outfit;display:flex;justify-content:space-between;align-items:center}
.acc .ah span{font:400 13px Inter;color:var(--ink3)}
.acc .ar{display:flex;align-items:center;gap:14px;padding:14px 20px;border-top:1px solid var(--line2)}
.acc .ar b{font-weight:500;flex:1}
.acc .ar span{color:var(--ink3);font-size:13px}
.note{font-size:13px;color:var(--ink3);padding:14px 20px;border-top:1px solid var(--line2)}
/* pipeline */
.pipe{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:8px;padding:6px 20px 20px}
.st{border:1px solid var(--line);border-radius:12px;padding:10px 10px 12px;background:#fff;position:relative}
.st .k{font-size:11.5px;color:var(--ink3);font-weight:600}
.st .nm{font-size:12.5px;font-weight:500;line-height:1.25;height:32px;margin-top:2px}
.st .big{font:600 26px/1 Outfit;margin-top:8px}
.st .big small{font:500 11.5px Inter;color:var(--ink3);display:block;margin-top:3px}
.st .track{height:6px;margin-top:10px}
.st.bad{border-color:#e7b9b3;background:#fff8f6}.st.bad .big{color:var(--red)}
.st.sel{outline:2px solid var(--red);outline-offset:1px}
.st.nod .big{color:var(--ink3)}
.detail{margin:0 20px 20px;border-radius:12px;background:#fbf7f3;border:1px solid #efd9d2;padding:16px 18px;display:grid;grid-template-columns:1.2fr repeat(4,minmax(0,1fr)) auto;gap:18px;align-items:center}
.detail h4{font:600 17px Outfit}
.detail .m b{display:block;font:600 22px Outfit}
.detail .m span{font-size:12.5px;color:var(--ink3)}
table{width:100%;border-collapse:collapse}
th{font-size:12.5px;color:var(--ink3);font-weight:500;text-align:left;padding:10px 20px;border-top:1px solid var(--line2)}
td{padding:12px 20px;border-top:1px solid var(--line2);font-size:14px}
td.r,th.r{text-align:right;white-space:nowrap}
.side .brow{grid-template-columns:1fr 110px;gap:6px 10px}.side .brow .track{grid-column:1/-1;order:3}
.chip{display:inline-block;font-size:12px;padding:2px 8px;border-radius:99px;background:#efede8;color:var(--ink2);font-weight:500}
.legend{display:flex;gap:16px;font-size:12.5px;color:var(--ink3);padding:0 20px 14px}
.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
/* phone */
.phone{width:390px;min-height:100vh;background:var(--bg);padding-bottom:84px}
.phone .ptop{height:56px;display:flex;align-items:center;gap:10px;padding:0 16px;border-bottom:1px solid var(--line);background:var(--bg);position:sticky;top:0}
.phone .ptop b{font:600 18px Outfit;flex:1}
.phone .pc{padding:16px}
.phone .head{display:block;margin-bottom:14px}.phone .head h1{font-size:24px}
.phone .verdict{display:block;padding:18px 18px 18px 22px;border-radius:16px}
.phone .verdict .ic{display:none}
.phone .verdict h2{font-size:19px}.phone .verdict p{font-size:14px}
.phone .verdict .btn{margin-top:14px;width:100%;justify-content:center;height:44px}
.phone .kpis{grid-template-columns:1fr 1fr;gap:10px}
.phone .kpi{padding:12px 14px;border-radius:14px}.phone .kpi .v{font-size:30px}
.phone .kpi .f{margin-top:6px}
.phone .row{padding:12px 16px;gap:10px}
.phone .ph{padding:16px 16px 10px}
.phone .brow{grid-template-columns:1fr 130px;gap:6px 10px;padding:12px 16px}
.phone .brow .track{grid-column:1/-1;order:3}
.phone .seg{display:flex;overflow:hidden}.phone .seg span{flex:1;text-align:center;padding:7px 4px}
.phone .acc .ar{display:grid;grid-template-columns:1fr 20px;row-gap:2px}.phone .acc .ar span:not(.chev){grid-row:2}.phone .acc .ar .chev{grid-column:2;grid-row:1/3}
.kstrip{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px}
.kstrip div{flex:none;background:#fff;border:1px solid var(--line);border-radius:8px;padding:2px 8px;font-size:12px;color:var(--ink2);white-space:nowrap;line-height:20px}
.kstrip b{font:600 15px Outfit;color:var(--ink);margin-right:4px}.kstrip .red b{color:var(--red)}.kstrip .red{border-color:#ecc7c1}
.tabbar{position:fixed;bottom:0;width:390px;height:72px;background:#fbfaf7;border-top:1px solid var(--line);display:flex;justify-content:space-around;align-items:flex-start;padding-top:10px}
.tabbar div{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;color:var(--ink3);font-weight:500}
.tabbar div.on{color:var(--teal)}
.vstep{display:grid;grid-template-columns:26px 1fr 64px;gap:4px 10px;align-items:center;padding:12px 16px;border-top:1px solid var(--line2)}
.vstep .k{width:24px;height:24px;border-radius:99px;background:#efede8;font-size:12px;font-weight:600;display:grid;place-items:center;color:var(--ink2)}
.vstep.bad{background:#fff8f6}.vstep.bad .k{background:var(--redbg);color:var(--red)}
.vstep .nm{font-weight:500}
.vstep .val{text-align:right;font:600 18px Outfit}.vstep.bad .val{color:var(--red)}
.vstep .val small{display:block;font:400 11.5px Inter;color:var(--ink3)}
.vstep .track{grid-column:2/3;height:6px}
.vstep .sub{grid-column:2/4;font-size:12.5px;color:var(--ink3)}
"""

def icon(name, size=20):
    P = {
        'grid': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        'gauge': '<path d="M12 14l4-4"/><path d="M3.3 19a9 9 0 1 1 17.4 0"/>',
        'folder': '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        'bell': '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
        'book': '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
        'building': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
        'calc': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
        'usercheck': '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M16 11l2 2 4-4"/>',
        'users': '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9"/>',
        'pin': '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
        'search': '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
        'chev': '<path d="M9 18l6-6-6-6"/>',
        'chevd': '<path d="M6 9l6 6 6-6"/>',
        'arrow': '<path d="M5 12h14M13 5l7 7-7 7"/>',
        'alert': '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
        'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        'stamp': '<path d="M5 22h14M19.3 14H4.7a1 1 0 0 0-.7 1.7l1 1V18h14v-1.3l1-1a1 1 0 0 0-.7-1.7zM9 14V9a3 3 0 1 1 6 0v5"/>',
        'home': '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        'briefcase': '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
        'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        'check': '<path d="M20 6L9 17l-5-5"/>',
    }
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[name]}</svg>'


RAIL = {
    'directeur': ['grid', 'gauge', 'folder', 'bell', 'book', 'building', 'calc', 'usercheck', 'users', 'stamp', 'calendar', 'pin'],
    'gestionnaire': ['grid', 'folder', 'bell', 'book'],
    'chiffreur': ['grid', 'calc', 'bell'],
}


def desktop(title, user, role, active, body):
    rail = ''.join(f'<i class="{"on" if n == active else ""}">{icon(n)}</i>' for n in RAIL[role])
    ini = ''.join(w[0] for w in user.split()[:2])
    return f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>{E(title)}</title><style>{CSS}</style></head>
<body><div class="app"><nav class="rail" aria-label="Navigation"><div class="logo">SL</div>{rail}</nav>
<div class="main"><div class="top"><div class="search">{icon("search",16)} Réf., plaque, assuré, page…</div><i class="chev">{icon("bell")}</i><div class="me"><span class="av">{ini}</span>{E(user)}</div></div>
<main class="page">{body}</main></div></div></body></html>'''


def phone(title, user, tabs_on, body):
    tabs = [('home', 'Pilotage'), ('briefcase', 'Travail'), ('calc', 'Chiffrage'), ('pin', 'Terrain'), ('settings', 'Admin')]
    tb = ''.join(f'<div class="{"on" if l == tabs_on else ""}">{icon(i, 22)}{l}</div>' for i, l in tabs)
    ini = ''.join(w[0] for w in user.split()[:2])
    return f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>{E(title)}</title><style>{CSS}</style></head>
<body><div class="phone"><div class="ptop"><b>{E(title)}</b><i class="chev">{icon("search")}</i><span class="av">{ini}</span></div>
<div class="pc">{body}</div><nav class="tabbar">{tb}</nav></div></body></html>'''


def kpi(label, value, sub, tag=None, red=False, unit=''):
    t = f'<span class="tag {tag[0]}">{E(tag[1])}</span>' if tag else '<span></span>'
    u = f'<small>{E(unit)}</small>' if unit else ''
    return f'<div class="kpi"><div class="l">{E(label)}</div><div class="v{" red" if red else ""}">{E(value)}{u}</div><div class="s">{E(sub)}</div><div class="f">{t}</div></div>'


def kstrip(items):
    return '<div class="kstrip">' + ''.join(f'<div class="{"red" if r else ""}"><b>{E(v)}</b>{E(l)}</div>' for v, l, r in items) + '</div>'


def verdict(title, text, btn=None, kind='', ic='alert'):
    return ''  # summary cards removed everywhere (user feedback, 17/12)
    b = f'<a class="btn pri" href="#">{E(btn)} {icon("arrow",16)}</a>' if btn else ''
    return f'<section class="verdict {kind}"><div class="ic">{icon(ic,24)}</div><div class="grow"><h2>{title}</h2><p>{text}</p></div>{b}</section>'


def head(title, sub, seg=None, on=None):
    s = ''
    if seg:
        s = '<div class="seg">' + ''.join(f'<span class="{"on" if x == on else ""}">{E(x)}</span>' for x in seg) + '</div>'
    return f'<header class="head"><div><h1>{title}</h1><p>{sub}</p></div>{s}</header>'


def worklist(rows, phone_=False):
    out = ''
    for ref, who, act, tag, age, red in rows:
        t = f' <span class="tag {tag[0]}" style="margin-left:6px">{E(tag[1])}</span>' if tag and not phone_ else ''
        if phone_:
            out += f'<div class="row"><div class="who"><span class="mono">{ref}</span><b>{E(act)}</b><span>{E(who)}</span></div><div class="age{" red" if red else ""}">{age}<small>sans mvt</small></div><span class="chev">{icon("chev",18)}</span></div>'
        else:
            out += f'<div class="row"><span class="mono" style="width:112px">{ref}</span><div class="who"><b><span class="act">{E(act)}</span>{t}</b><span>{E(who)}</span></div><div class="age{" red" if red else ""}">{age}<small>sans mouvement</small></div><a class="btn sec" href="#" style="height:34px">Ouvrir</a></div>'
    return out


def bars(rows):
    out = ''
    for name, parts, val, sub in rows:
        tr = ''.join(f'<i class="{c}" style="width:{w}%"></i>' for c, w in parts)
        out += f'<div class="brow"><div class="n">{E(name)}</div><div class="track">{tr}</div><div class="val">{val}<small>{E(sub)}</small></div></div>'
    return out


def accordion(title, sub, rows):
    r = ''.join(f'<div class="ar"><b>{E(a)}</b><span>{E(b)}</span><span class="chev">{icon("chevd",18)}</span></div>' for a, b in rows)
    return f'<section class="acc"><div class="ah">{E(title)}<span>{E(sub)}</span></div>{r}</section>'


SKIP = {'dashboard-gestionnaire__1366', 'dashboard-gestionnaire__390', 'dashboard-chiffreur__1366', 'dashboard-chiffreur__390'}


def write(name, html):
    if name in SKIP:
        (OUT / f'{name}.html').unlink(missing_ok=True)
        return
    (OUT / f'{name}.html').write_text(html, encoding='utf-8')


# ───────────────────────── Direction ─────────────────────────
dir_verdict = verdict(
    'Les retards sont surtout chez les gestionnaires : 16 dossiers.',
    '8 missions terrain et 4 chiffrages sont aussi en retard. Le stock monte : 20 dossiers entrés pour 2 clôturés en 12 semaines.',
    'Voir les 16 dossiers')
dir_kpis = ('<div class="kpis">'
            + kpi('Dossiers en cours', '23', 'sans note d’honoraire', ('red', 'Le stock monte'))
            + kpi('En retard maintenant', '9', 'assignations au-delà de 24 h ouvrées', ('red', '41 en retard au total'), red=True)
            + kpi('Traités en 24 h ouvrées', '54', '48 dans le délai sur 89', ('amber', 'À surveiller'), unit='%')
            + kpi('Délai requête → rapport', '9,1', 'la moitié des dossiers en moins de 9,1 j', ('grey', 'mesuré sur 4 dossiers'), unit='j')
            + '</div>')
dir_where = ('<section class="panel"><div class="ph"><div><h3>Où sont les retards</h3><p>En retard sur en cours, par équipe · cliquez une équipe pour voir ses dossiers</p></div></div>'
             + bars([('Gestionnaires', [('r', 70), ('t', 30)], '16', 'sur 23 en cours'),
                     ('Agents de terrain', [('r', 100)], '8', 'sur 8 en cours'),
                     ('Chiffreurs', [('r', 100)], '4', 'sur 4 en cours')])
             + '<div class="legend" style="padding-top:12px"><span><i style="background:#b9473f"></i>En retard</span><span><i style="background:var(--teal)"></i>Dans les temps</span></div></section>')
dir_slow = ('<section class="panel"><div class="ph"><div><h3>Ce qui prend le plus de temps</h3><p>Les 3 étapes les plus longues · temps médian</p></div><a href="#">Les 8 étapes</a></div>'
            + bars([('Dépôt → note d’honoraire', [('g', 100)], '3,0 j', '22 % du délai'),
                    ('Rapport validé → déposé', [('g', 93)], '2,8 j', '20 %'),
                    ('1er accord → facture', [('g', 93)], '2,8 j', '20 %')])
            + '</section>')
dir_cie = ('<section class="panel"><div class="ph"><div><h3>Par compagnie</h3><p>Dossiers rendus dans les délais</p></div><a href="#">Détail</a></div>'
           + bars([('Wafa Assurance', [('t', 41)], '41 %', '9 en cours'),
                   ('RMA', [('t', 63)], '63 %', '7 en cours'),
                   ('Sanlam', [('t', 60)], '60 %', '7 en cours')])
           + '<div class="note">Facture → rapport en 48 h : <b style="color:var(--green)">100 %</b> (4 sur 4)</div></section>')

PIE_DATA = [('Dépôt → note d’honoraire', 3.0, 22), ('Rapport validé → déposé', 2.8, 20), ('1er accord → facture validée', 2.8, 20),
            ('Chiffrage → 1er accord', 2.1, 15), ('Photos avant → envoi au chiffrage', 1.1, 8), ('Planification → photos avant', 1.1, 8),
            ('Création → 1ère planification', 0.8, 6), ('Requête → création', 0.3, 2)]
# muted categorical palette (distinct hues, low chroma); order checked for colour-blind separation, wrap included
PIE_COLORS = ['#3f6d94', '#d6a467', '#4e8a6c', '#8eb2cf', '#5d5a8a', '#9a8fbf', '#8e6c3e', '#a9b56e']


def pie_svg(size=230):
    import math
    tot = sum(v for _, v, _ in PIE_DATA); a0 = -math.pi / 2; r = size / 2 - 4; c = size / 2; out = ''
    for (n, v, pc), col in zip(PIE_DATA, PIE_COLORS):
        a1 = a0 + 2 * math.pi * v / tot
        x0, y0, x1, y1 = c + r * math.cos(a0), c + r * math.sin(a0), c + r * math.cos(a1), c + r * math.sin(a1)
        big = 1 if a1 - a0 > math.pi else 0
        out += f'<path d="M{c},{c} L{x0:.1f},{y0:.1f} A{r},{r} 0 {big} 1 {x1:.1f},{y1:.1f} Z" fill="{col}" stroke="#fff" stroke-width="2" stroke-linejoin="round"><title>{n} : {str(v).replace(".", ",")} j, {pc} %</title></path>'
        a0 = a1
    return f'<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" role="img" aria-label="Part de chaque étape dans le délai médian">{out}</svg>'


def pie_panel(phone_=False):
    leg = ''.join(f'<div class="pl"><i style="background:{col}"></i><span class="pn">{E(n)}</span><b>{str(v).replace(".", ",")} j</b><span class="pp">{pc} %</span></div>'
                  for (n, v, pc), col in zip(PIE_DATA, PIE_COLORS))
    return (f'<section class="panel"><div class="ph"><div><h3>Où le temps passe</h3><p>Part de chaque étape dans le délai médian · somme 13,9 j</p></div><a href="#">Tableau</a></div>'
            f'<div class="piew{" pv" if phone_ else ""}"><div class="pie">{pie_svg(200 if phone_ else 230)}</div><div class="plg">{leg}</div></div></section>')


CIE_DATA = [('Wafa Assurance', 9, 7), ('RMA', 7, 4), ('Sanlam', 7, 5)]


def cie_panel():
    rows = ''
    for n, c, r in CIE_DATA:
        rows += (f'<div class="brow"><div class="n">{n}</div><div class="track" style="width:{c / 9 * 100:.0f}%"><i class="r" style="width:{r / c * 100:.0f}%"></i><i class="t" style="width:{(c - r) / c * 100:.0f}%;margin-left:2px"></i></div>'
                 f'<div class="val">{c} <small>{round(c / 23 * 100)} % · {r} en retard</small></div></div>')
    return ('<section class="panel"><div class="ph"><div><h3>Répartition par compagnie</h3><p>23 dossiers en cours</p></div><a href="#">Détail</a></div>' + rows
            + '<div class="legend" style="padding-top:12px"><span><i style="background:#b9473f"></i>En retard</span><span><i style="background:var(--teal)"></i>Dans les délais</span></div></section>')


CSS_PIE = """
.piew{display:grid;grid-template-columns:240px 1fr;gap:22px;align-items:center;padding:4px 20px 20px}
.piew.pv{grid-template-columns:1fr;justify-items:center;padding:4px 16px 16px}
.plg{display:flex;flex-direction:column;gap:2px;width:100%}
.pl{display:grid;grid-template-columns:12px 1fr auto 44px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line2);font-size:13.5px}
.pl:first-child{border-top:0}
.pl i{width:12px;height:12px;border-radius:3px}
.pl b{font-weight:600}.pl .pp{color:var(--ink3);text-align:right}
"""

dir_acc = accordion('Analyse détaillée', 'fermée par défaut', [
        ('Charge par personne', '2 gestionnaires · 23 dossiers chacun'),
    ('Entrées et sorties par semaine', '25 entrées · 2 clôtures · 13 semaines'),
    ('Par compagnie, tableau complet', 'entrées, délais, rendus dans les délais')])
dir_head = head('Bonjour Youssef', 'Jeudi 17 décembre · vue Direction', ['Direction', 'Gestionnaires', 'Chiffreurs', 'Terrain'], 'Direction')
write('dashboard-direction__1366', desktop('Tableau de bord', 'Youssef El Amrani', 'directeur', 'grid',
      dir_head + dir_kpis + f'<div class="cols" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)"><div class="stack">{pie_panel()}</div><div class="stack side">{dir_where}{cie_panel()}</div></div>' + dir_acc).replace('/* list */', CSS_PIE + '/* list */'))
write('dashboard-direction__390', phone('Tableau de bord', 'Youssef El Amrani', 'Pilotage',
      head('Bonjour Youssef', 'Jeudi 17 décembre', ['Direction', 'Gest.', 'Chiffr.', 'Terrain'], 'Direction') + kstrip([('23','en cours',False),('9','en retard',True),('54 %','en 24 h',False),('9,1 j','délai médian',False)])
      + f'<div class="stack">{pie_panel(True)}{dir_where}{cie_panel()}</div>' + dir_acc).replace('/* list */', CSS_PIE + '/* list */'))

# ───────────────────────── Gestionnaire ─────────────────────────
gest_rows = [
    ('SL-2026-0122', 'Ghita Benmoussa · Wafa Assurance', 'Déposer la note d’honoraire', ('red', 'En retard'), '18,2 j', True),
    ('SL-2026-0120', 'Samira Hajji · RMA', 'Générer le rapport', ('red', 'En retard'), '18,2 j', True),
    ('SL-2026-0121', 'Othmane Berrada · Sanlam', 'Générer le rapport', ('red', 'En retard'), '15,2 j', True),
    ('SL-2026-0110', 'Laila Bennis · Wafa Assurance', 'Envoyer au chiffrage', ('blue', 'Photos reçues'), '13,7 j', True),
    ('SL-2026-0125', 'Jamal Naciri · Wafa Assurance', 'Déposer la note d’honoraire', ('red', 'En retard'), '13,2 j', True),
    ('SL-2026-0118', 'Zineb Filali · Sanlam', 'Compléter 1 champ manquant', ('amber', 'Incomplet'), '11,2 j', True),
]
gest_list = ('<section class="panel"><div class="ph"><div><h3>Ma liste du jour<span class="cnt">14</span></h3><p>Une seule liste, la plus ancienne en premier · chaque ligne dit quoi faire</p></div><a href="#">Voir les 14</a></div>'
             + worklist(gest_rows) + '<div class="pfoot"><span>Remplace « À traiter », « Sans mouvement » et « Photos reçues » : les mêmes dossiers y apparaissaient trois fois.</span></div></section>')
gest_others = ('<section class="panel"><div class="ph"><div><h3>Chez les autres<span class="cnt">9</span></h3><p>Rien à faire de votre côté pour l’instant</p></div></div>'
               + bars([('Chez le chiffreur', [('t', 44)], '4', 'plus ancien 3,7 j'), ('Chez l’agent de terrain', [('r', 56)], '5', 'plus ancien 12,2 j')])
               + '<div style="height:8px"></div></section>')
gest_rappels = ('<section class="panel"><div class="ph"><div><h3>Rappels non lus<span class="cnt">4</span></h3></div><a href="#">Tout lire</a></div>'
                '<div class="row"><div class="who"><b>Karim Tazi vous a laissé un rappel</b><span class="mono" style="font-size:12px">SL-2026-0105</span></div><span class="chev">' + icon('chev', 18) + '</span></div></section>')
gest_acc = accordion('Pour aller plus loin', 'fermé par défaut', [
    ('Mes dossiers par étape', '23 ouverts · 1er accord : 7'), ('Âge des dossiers', '8 de moins de 7 j · 1 de plus de 30 j'), ('Facture → dépôt en 48 h', '100 % · 2 sur 2')])
gest_verdict = verdict('14 dossiers attendent une action de votre part.', 'Les 6 plus anciens n’ont pas bougé depuis plus de 11 jours. Commencez par la note d’honoraire de SL-2026-0122.', 'Ouvrir le plus ancien')
write('dashboard-gestionnaire__1366', desktop('Tableau de bord', 'Salma Bennani', 'gestionnaire', 'grid',
      head('Bonjour Salma', 'Jeudi 17 décembre · en direct') + gest_verdict
      + '<div class="kpis">' + kpi('À faire par vous', '14', 'la prochaine étape vous revient', ('red', '16 sans mouvement'))
      + kpi('Chez les autres', '9', '4 au chiffrage · 5 sur le terrain', ('grey', 'en attente'))
      + kpi('Rappels non lus', '4', 'dernier : Karim Tazi', ('blue', 'à lire'))
      + kpi('Terminés cette semaine', '0', 'note d’honoraire déposée', ('grey', '0 la semaine dernière')) + '</div>'
      + f'<div class="cols">{gest_list}<div class="stack side">{gest_others}{gest_rappels}</div></div>' + gest_acc))
write('dashboard-gestionnaire__390', phone('Tableau de bord', 'Salma Bennani', 'Pilotage',
      head('Bonjour Salma', 'Jeudi 17 décembre · en direct') + kstrip([('14','à faire',True),('9','chez les autres',False),('4','rappels',False),('0','terminés · 7 j',False)])
      + gest_verdict
      + '<section class="panel"><div class="ph"><div><h3>Ma liste du jour<span class="cnt">14</span></h3></div><a href="#">Tout</a></div>' + worklist(gest_rows[:5], True) + '</section>'
      + '<div style="height:14px"></div>' + gest_others + gest_acc))

# ───────────────────────── Chiffreur ─────────────────────────
chif_rows = [
    ('SL-2026-0113', 'Garage Al Amal · Dacia Logan', '1er accord', '4,1 j'),
    ('SL-2026-0111', 'Carrosserie Ennasr · Skoda Octavia', '1er accord', '2,7 j'),
    ('SL-2026-0114', 'Carrosserie Moderne Maârif · Renault Clio 4', '1er accord', '1,1 j'),
]
def chif_list(ph=False):
    out = ''
    for i, (ref, who, kind, late) in enumerate(chif_rows):
        if ph:
            out += f'<div class="row"><span class="num" style="font-size:18px;width:20px;color:var(--ink3)">{i+1}</span><div class="who"><span class="mono">{ref}</span><b>{E(who)}</b><span>{kind}</span></div><div class="age red">+{late}<small>dépassé</small></div></div>'
        else:
            out += f'<div class="row"><span class="num" style="font-size:20px;width:24px;color:var(--ink3)">{i+1}</span><span class="mono" style="width:112px">{ref}</span><div class="who"><b>{E(who)}</b><span>{kind}</span></div><div class="age red">+{late}<small>délai dépassé</small></div><a class="btn {"pri" if i == 0 else "sec"}" href="#" style="height:34px">Chiffrer</a></div>'
    return out
chif_verdict = verdict('Vos 3 chiffrages ont dépassé leur délai.', 'Le plus urgent : SL-2026-0113 · Garage Al Amal, en retard de 4,1 jours. Un chiffrage est attendu sous 24 h ouvrées.', 'Chiffrer SL-2026-0113')
chif_kpis = ('<div class="kpis" style="--n:3">' + kpi('Ma file', '3', 'chiffrages à rendre', ('red', '3 dépassés'))
             + kpi('Rendus cette semaine', '0', 'aucun chiffrage rendu', ('amber', '3 la semaine dernière'))
             + kpi('Dans les délais', '14', '1 sur 7 · 30 derniers jours', ('red', 'Sous la médiane équipe (57 %)'), unit='%') + '</div>')
write('dashboard-chiffreur__1366', desktop('Tableau de bord', 'Hamza Alaoui', 'chiffreur', 'grid',
      head('Bonjour Hamza', 'Jeudi 17 décembre · en direct') + chif_verdict + chif_kpis
      + '<section class="panel"><div class="ph"><div><h3>Ma file, dans l’ordre</h3><p>Le premier est le prochain à chiffrer · échéance la plus dépassée en premier</p></div><a href="#">Ouvrir la file</a></div>' + chif_list()
      + '<div class="pfoot"><span>Retirés : le camembert « Par urgence » (une seule part, 100 %) et le graphique vide « Terminés par jour ».</span></div></section>'))
write('dashboard-chiffreur__390', phone('Tableau de bord', 'Hamza Alaoui', 'Chiffrage',
      head('Bonjour Hamza', 'Jeudi 17 décembre') + kstrip([('3','en file',False),('3','dépassés',True),('0','rendus · 7 j',False),('14 %','dans les délais',False)])
      + chif_verdict
      + '<section class="panel"><div class="ph"><div><h3>Ma file, dans l’ordre</h3></div></div>' + chif_list(True) + '</section>'))

# ───────────────────────── Terrain (Direction, onglet Terrain) ─────────────────────────
ter_agents = [('Omar Idrissi', 'Casablanca', 4, 4, '13,2 j', 32), ('Rachid Fassi Fihri', 'Fès', 2, 2, '15,2 j', 36), ('Mehdi Berrada', 'Rabat', 2, 2, '8,2 j', 43)]
def ter_table():
    r = ''.join(f'<tr><td><b style="font-weight:500">{n}</b><br><span style="color:var(--ink3);font-size:13px">{c}</span></td><td class="r"><b>{o}</b></td><td class="r" style="color:var(--red);font-weight:600">{l}</td><td class="r">{old}</td><td style="width:220px"><div class="track" style="height:8px"><i class="t" style="width:{p}%"></i></div></td><td class="r"><b>{p} %</b></td></tr>' for n, c, o, l, old, p in ter_agents)
    return f'<table><thead><tr><th>Agent</th><th class="r">Ouvertes</th><th class="r">En retard</th><th class="r">Plus ancienne</th><th colspan="2">Dans les délais · 30 j</th></tr></thead><tbody>{r}</tbody></table>'
ter_exc = [('SL-2026-0110', 'Rachid Fassi Fihri', 'RDV passé sans photos', '15,2 j'), ('SL-2026-0109', 'Omar Idrissi', 'Mission hors délai', '13,2 j'),
           ('SL-2026-0108', 'Mehdi Berrada', 'RDV passé sans photos', '8,2 j'), ('SL-2026-0107', 'Omar Idrissi', 'Mission hors délai', '5,2 j'),
           ('SL-2026-0106', 'Omar Idrissi', 'RDV passé sans photos', '3,7 j')]
def ter_list(ph=False):
    return ''.join(f'<div class="row"><span class="mono" style="width:{104 if ph else 112}px;white-space:nowrap;flex:none">{r}</span><div class="who"><b>{E(w)}</b><span>{E(a)}</span></div><div class="age red">{d}</div></div>' for r, a, w, d in ter_exc)
ter_verdict = verdict('Les 8 missions terrain ouvertes sont toutes en retard.', 'Dont 3 RDV passés sans photos. Omar Idrissi porte la moitié des missions (4).', 'Voir les 8 missions')
write('dashboard-terrain__1366', desktop('Tableau de bord', 'Youssef El Amrani', 'directeur', 'grid',
      head('Terrain', 'Jeudi 17 décembre · vue Direction', ['Direction', 'Gestionnaires', 'Chiffreurs', 'Terrain'], 'Terrain') + ter_verdict
      + '<div class="kpis">' + kpi('Missions ouvertes', '8', 'sans photos envoyées', ('red', '8 en retard'))
      + kpi('Non assignées', '0', 'chaque mission a un agent', ('green', 'OK'))
      + kpi('Faites cette semaine', '10', 'photos envoyées', ('amber', '−17 % vs 12'))
      + kpi('Visite le jour du RDV', '0', '0 sur 53 visites', ('red', 'À vérifier'), unit='%') + '</div>'
      + '<div class="cols"><section class="panel"><div class="ph"><div><h3>Par agent</h3><p>Jamais un classement : la ligne aide à répartir la charge</p></div></div>' + ter_table() + '</section>'
      + '<section class="panel"><div class="ph"><div><h3>À régler d’abord<span class="cnt">8</span></h3></div><a href="#">Toutes</a></div>' + ter_list() + '</section></div>'
      + accordion('Qualité de la visite', 'fermé par défaut', [('Pointage GPS présent', '100 % · 53 sur 53'), ('Missions replanifiées', '0 % · 0 sur 59'), ('Préavis médian', '1,2 j · planification → RDV'), ('Planification → photos', '1,1 j médiane')])))
write('dashboard-terrain__390', phone('Terrain', 'Youssef El Amrani', 'Terrain',
      head('Terrain', 'Jeudi 17 décembre') + kstrip([('8','ouvertes',False),('8','en retard',True),('0','non assignées',False),('10','faites · 7 j',False)])
      + ter_verdict
      + '<section class="panel"><div class="ph"><div><h3>Par agent</h3></div></div>'
      + bars([(n, [('r', 100)], str(o), f'en retard · {p} % à l’heure') for n, c, o, l, old, p in ter_agents]) + '</section><div style="height:14px"></div>'
      + '<section class="panel"><div class="ph"><div><h3>À régler d’abord<span class="cnt">8</span></h3></div></div>' + ter_list(True) + '</section>'))

# ───────────────────────── Suivi d'équipe ─────────────────────────
STEPS = [  # name, en délai, hors délai (None = pas de délai), en attente, médiane
    ('Missions créées', 25, 0, None, '2 h'), ('Expertise avant', 13, 10, 5, '13 h'), ('1er accord', 4, 11, 14, '1,7 j'),
    ('Expertise en cours', 5, 14, 7, '1,6 j'), ('2ème accord et +', 8, 0, 17, '—'), ('Expertise après', 1, 16, 9, '2,3 j'),
    ('Facture validée', 4, None, 21, '—'), ('Rapport validé', 4, None, 21, '—'), ('Rapport déposé', 4, None, 21, '—'), ('Note d’honoraire', 2, None, 23, '—')]
def pipe():
    out = ''
    for i, (n, ok, late, wait, med) in enumerate(STEPS):
        if late is None:
            out += f'<div class="st nod"><div class="k">{i+1}</div><div class="nm">{E(n)}</div><div class="big">{wait}<small>en attente</small></div><div class="track"><i class="g" style="width:100%"></i></div></div>'
            continue
        tot = ok + late
        bad = late > ok
        out += (f'<div class="st{" bad" if bad else ""}{" sel" if i == 5 else ""}"><div class="k">{i+1}</div><div class="nm">{E(n)}</div>'
                f'<div class="big">{late}<small>hors délai · {ok} à l’heure</small></div><div class="track"><i class="t" style="width:{ok/tot*100:.0f}%"></i><i class="r" style="width:{late/tot*100:.0f}%"></i></div></div>')
    return out
def vpipe():
    out = ''
    for i, (n, ok, late, wait, med) in enumerate(STEPS):
        if late is None:
            out += f'<div class="vstep"><span class="k">{i+1}</span><span class="nm">{E(n)}</span><span class="val">{wait}<small>en attente</small></span><span class="sub">pas de délai défini · {ok} franchies</span></div>'
            continue
        tot = ok + late
        bad = late > ok
        out += (f'<div class="vstep{" bad" if bad else ""}"><span class="k">{i+1}</span><span class="nm">{E(n)}</span><span class="val">{late}<small>hors délai</small></span>'
                f'<div class="track"><i class="t" style="width:{ok/tot*100:.0f}%"></i><i class="r" style="width:{late/tot*100:.0f}%"></i></div><span class="sub">{ok} à l’heure{f" · {wait} en attente" if wait else ""} · médiane {med}</span></div>')
    return out
people = [('Karim Tazi', 'Gestionnaire', 23, 16, '—'), ('Salma Bennani', 'Gestionnaire', 23, 16, '—'), ('Hamza Alaoui', 'Chiffreur', 3, 3, '14 %'),
          ('Nadia Chraibi', 'Chiffreur', 1, 1, '100 %'), ('Omar Idrissi', 'Agent de terrain', 4, 4, '32 %'), ('Rachid Fassi Fihri', 'Agent de terrain', 2, 2, '36 %'), ('Mehdi Berrada', 'Agent de terrain', 2, 2, '43 %')]
ptable = '<table><thead><tr><th>Personne</th><th>Rôle</th><th class="r">En cours</th><th class="r">En retard</th><th class="r">Dans les délais · 30 j</th></tr></thead><tbody>' + ''.join(
    f'<tr><td><b style="font-weight:500">{n}</b></td><td><span class="chip">{r}</span></td><td class="r">{a}</td><td class="r" style="color:var(--red);font-weight:600">{b}</td><td class="r">{c}</td></tr>' for n, r, a, b, c in people) + '</tbody></table>'
suivi_verdict = verdict('48 % des étapes sont franchies dans les délais.',
                        'Le plus gros blocage est l’<b>Expertise après</b> : 16 hors délai pour 1 à l’heure. Viennent ensuite l’Expertise en cours (14) et le 1er accord (11).',
                        'Voir les 16 dossiers', kind='warn')
detail = ('<div class="detail"><div><h4>6 · Expertise après</h4><span style="font-size:13px;color:var(--ink3)">Agents de terrain · délai 24 h ouvrées</span></div>'
          '<div class="m"><b style="color:var(--red)">16</b><span>hors délai</span></div><div class="m"><b>1</b><span>à l’heure</span></div><div class="m"><b>9</b><span>en attente</span></div>'
          '<div class="m"><b>2,3 j</b><span>temps médian</span></div><a class="btn sec" href="#">Voir les dossiers</a></div>')
write('suivi-equipe__1366', desktop('Suivi d’équipe', 'Youssef El Amrani', 'directeur', 'gauge',
      head('Suivi d’équipe', 'Les étapes franchies et les délais tenus', ['Tout', 'Jour', 'Semaine', 'Mois', 'Personnalisé'], 'Tout') + suivi_verdict
      + '<div class="kpis" style="--n:3">' + kpi('En retard aujourd’hui', '9', 'assignations au-delà de 24 h ouvrées', ('red', 'à traiter'), red=True)
      + kpi('En attente', '23', 'dossiers sans note d’honoraire', ('grey', 'aujourd’hui'))
      + kpi('Dossiers terminés', '2', 'note d’honoraire déposée', ('grey', 'création → rapport : 5,5 j')) + '</div>'
      + '<section class="panel"><div class="ph"><div><h3>Le parcours d’un dossier</h3><p>Un chiffre par étape : combien sont passées hors délai · en rouge, les étapes où le retard domine · cliquez une étape pour le détail</p></div>'
      + '<div class="seg"><span class="on">Global</span><span>Par compagnie</span><span>Par personne</span></div></div>'
      + f'<div class="pipe">{pipe()}</div>{detail}'
      + '<div class="legend"><span><i style="background:var(--teal)"></i>À l’heure</span><span><i style="background:#b9473f"></i>Hors délai</span><span><i style="background:#c9c4b8"></i>Pas de délai défini (étapes 7 à 10)</span></div></section>'
      + '<div style="height:18px"></div><section class="panel"><div class="ph"><div><h3>Par personne</h3><p>Pour répartir la charge, jamais un classement</p></div></div>' + ptable + '</section>'))
write('suivi-equipe__390', phone('Suivi d’équipe', 'Youssef El Amrani', 'Pilotage',
      head('Suivi d’équipe', 'Les étapes et les délais tenus', ['Tout', 'Jour', 'Sem.', 'Mois', '…'], 'Tout') + kstrip([('9','en retard',True),('23','en attente',False),('2','terminés',False),('48 %','dans les délais',False)])
      + suivi_verdict
      + '<section class="panel"><div class="ph"><div><h3>Le parcours d’un dossier</h3><p>Hors délai par étape</p></div></div>' + vpipe() + '</section>'))

# ───────────────────────── Listes sans regroupement : Missions terrain, Assignations au chiffrage ─────────────────────────
import datetime as _dt
_J = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']
_M = {'nov.': 11, 'déc.': 12}
def _day(d, mo):
    return _J[_dt.date(2026, _M[mo], d).weekday()]

def ech(kind, detail):
    cls, lab = {'late': ('red', 'En retard'), 'today': ('tday', 'Aujourd’hui'), 'soon': ('grey', 'À venir'), 'done': ('green', 'Terminé')}[kind]
    return f'<span class="ech"><span class="tag {cls}">{lab}</span><small>{E(detail)}</small></span>'

CSS_LIST = """
.tag.tday{background:#f8e6dd;color:#8a3b22}
.ech{display:inline-flex;flex-direction:column;gap:3px;align-items:flex-start}
.ech small{font-size:12.5px;color:var(--ink3);white-space:nowrap}
.filters{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
.inp{height:38px;border:1px solid var(--line);border-radius:10px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--ink3);font-size:13.5px}
.fchips{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.fchips span{flex:none;font-size:13px;font-weight:500;padding:6px 12px;border-radius:99px;border:1px solid var(--line);background:#fff;color:var(--ink2);white-space:nowrap}
.fchips span.on{background:var(--ink);border-color:var(--ink);color:#fff}
.fchips span b{font-weight:600;margin-left:4px}
.lt td{padding:10px 14px;vertical-align:middle;white-space:nowrap}
.lt th{padding:10px 14px;white-space:nowrap}
.lt td.wrap{white-space:normal}
.lt .sub2{display:block;font-size:12.5px;color:var(--ink3)}
.lt tr:hover td{background:#faf8f4}
.th-sort{color:var(--ink);font-weight:600}
.mcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;display:grid;grid-template-columns:54px 1fr auto;gap:2px 12px;margin-bottom:10px}
.mcard .time{grid-row:1/4;background:#f3f0ea;border-radius:10px;text-align:center;padding:6px 0;align-self:start}
.mcard .time b{display:block;font:600 16px Outfit}.mcard .time span{font-size:11.5px;color:var(--ink3)}
.mcard .ctop{display:flex;justify-content:space-between;align-items:center;gap:8px;grid-column:2/4}
.mcard .mono,.ccard .mono{white-space:nowrap;font-size:13px}
.mcard .nm{font-weight:600;font-size:16px;grid-column:2/4}
.mcard .ad{font-size:13px;color:var(--ink3);grid-column:2/4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcard .meta{grid-column:2/4;display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--ink3);margin-top:4px}
.mcard .tag{font-size:12px}
.ccard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}
.ccard .ctop{display:flex;justify-content:space-between;align-items:center;gap:8px}
.ccard .nm{font-weight:600;font-size:16px;margin-top:2px}
.ccard .meta{display:flex;justify-content:space-between;font-size:13px;color:var(--ink3);margin-top:4px}
.ccard .amt{font-weight:600;color:var(--ink)}
"""
CSS_LIST_MARK = '/* list */'

ATG = [  # ref, assuré, plaque, (jour, mois, heure), kind, detail, compagnie, agent, ville, adresse
    ('SL-2026-0124', 'Mernissi Asmae', '12139-E-7', (3, 'nov.', '16:45'), 'late', 'depuis 29 j 3 h', 'Sanlam', 'Omar Idrissi', 'Casablanca', 'Résidence Al Andalous, Ain Sebaâ'),
    ('SL-2026-0123', 'Zniber Tarik', '94219-W-41', (8, 'nov.', '15:30'), 'late', 'depuis 26 j 13 h', 'RMA', 'Mehdi Berrada', 'Rabat', '3 Rue Oued Ziz, Hay Riad'),
    ('SL-2026-0122', 'Benmoussa Ghita', '86300-H-33', (15, 'nov.', '14:15'), 'late', 'depuis 21 j 13 h', 'Wafa Assurance', 'Omar Idrissi', 'Casablanca', '45 Boulevard Zerktouni'),
    ('SL-2026-0120', 'Hajji Samira', '70462-B-1', (18, 'nov.', '12:45'), 'late', 'depuis 19 j 13 h', 'RMA', 'Rachid Fassi Fihri', 'Fès', '9 Rue Ibn Khaldoun'),
    ('SL-2026-0121', 'Berrada Othmane', '78381-D-26', (21, 'nov.', '13:00'), 'late', 'depuis 17 j 13 h', 'Sanlam', 'Omar Idrissi', 'Casablanca', '12 Rue Ibnou Mounir, Maârif'),
    ('SL-2026-0125', 'Naciri Jamal', '20058-A-6', (22, 'nov.', '09:00'), 'late', 'depuis 17 j 13 h', 'Wafa Assurance', 'Rachid Fassi Fihri', 'Fès', '22 Avenue Hassan II, Ville Nouvelle'),
    ('SL-2026-0110', 'Bennis Laila', '81271-H-33', (24, 'nov.', '10:15'), 'late', 'depuis 16 j 3 h', 'Wafa Assurance', 'Rachid Fassi Fihri', 'Fès', '22 Avenue Hassan II, Ville Nouvelle'),
    ('SL-2026-0118', 'Filali Zineb', '54624-E-7', (27, 'nov.', '10:15'), 'late', 'depuis 13 j 3 h', 'Sanlam', 'Mehdi Berrada', 'Rabat', '56 Avenue Mohammed V'),
    ('SL-2026-0109', 'El Fassi Anas', '73352-D-26', (28, 'nov.', '09:00'), 'late', 'depuis 12 j 13 h', 'Sanlam', 'Omar Idrissi', 'Casablanca', 'Résidence Al Andalous, Ain Sebaâ'),
    ('SL-2026-0119', 'Sqalli Adil', '62543-A-6', (29, 'nov.', '11:30'), 'late', 'depuis 12 j 13 h', 'Wafa Assurance', 'Omar Idrissi', 'Casablanca', 'Résidence Al Andalous, Ain Sebaâ'),
    ('SL-2026-0116', 'Belhaj Nawal', '38786-H-33', (2, 'déc.', '16:45'), 'late', 'depuis 10 j 3 h', 'Wafa Assurance', 'Omar Idrissi', 'Casablanca', '12 Rue Ibnou Mounir, Maârif'),
    ('SL-2026-0117', 'Lamrani Driss', '46705-W-41', (3, 'déc.', '09:00'), 'late', 'depuis 9 j 3 h', 'RMA', 'Omar Idrissi', 'Casablanca', '45 Boulevard Zerktouni'),
    ('SL-2026-0115', 'Amrani Mustapha', '30867-D-26', (4, 'déc.', '15:30'), 'late', 'depuis 8 j 3 h', 'Sanlam', 'Rachid Fassi Fihri', 'Fès', 'Lotissement Narjiss, Route d’Immouzzer'),
    ('SL-2026-0108', 'Squalli Meryem', '65433-B-1', (6, 'déc.', '16:45'), 'late', 'depuis 7 j 13 h', 'RMA', 'Mehdi Berrada', 'Rabat', '3 Rue Oued Ziz, Hay Riad'),
    ('SL-2026-0113', 'Cherkaoui Yassine', '15029-A-6', (8, 'déc.', '13:00'), 'late', 'depuis 6 j 3 h', 'Wafa Assurance', 'Mehdi Berrada', 'Rabat', '14 Avenue Fal Ould Oumeir, Agdal'),
    ('SL-2026-0107', 'Benkirane Said', '57514-A-6', (9, 'déc.', '15:30'), 'late', 'depuis 5 j 3 h', 'Wafa Assurance', 'Omar Idrissi', 'Casablanca', '45 Boulevard Zerktouni'),
    ('SL-2026-0112', 'Guessous Sanaa', '97109-E-7', (10, 'déc.', '12:45'), 'late', 'depuis 4 j 3 h', 'Sanlam', 'Omar Idrissi', 'Casablanca', '45 Boulevard Zerktouni'),
    ('SL-2026-0111', 'Tahiri Rachid', '89190-W-41', (11, 'déc.', '11:30'), 'late', 'depuis 3 j 3 h', 'RMA', 'Omar Idrissi', 'Casablanca', '12 Rue Ibnou Mounir, Maârif'),
    ('SL-2026-0106', 'Kettani Imane', '49595-E-7', (16, 'déc.', '14:15'), 'late', 'depuis 2 j 13 h', 'Sanlam', 'Omar Idrissi', 'Casablanca', '12 Rue Ibnou Mounir, Maârif'),
    ('SL-2026-0114', 'Benabdallah Houda', '22948-B-1', (13, 'déc.', '14:15'), 'late', 'depuis 2 j 13 h', 'RMA', 'Omar Idrissi', 'Casablanca', 'Résidence Al Andalous, Ain Sebaâ'),
    ('SL-2026-0103', 'Lahlou Abdelkader', '25838-D-26', (17, 'déc.', '11:30'), 'today', 'RDV 11:30 · délai dépassé de 3 h', 'Sanlam', 'Mehdi Berrada', 'Rabat', '56 Avenue Mohammed V'),
    ('SL-2026-0104', 'Sefrioui Khadija', '33757-H-33', (18, 'déc.', '12:45'), 'soon', 'demain 12:45 · délai dépassé de 1 j 3 h', 'Wafa Assurance', 'Omar Idrissi', 'Casablanca', 'Résidence Al Andalous, Ain Sebaâ'),
    ('SL-2026-0105', 'Ouazzani Hicham', '41676-W-41', (19, 'déc.', '13:00'), 'soon', 'sam. 19 · délai dépassé de 1 j 3 h', 'RMA', 'Rachid Fassi Fihri', 'Fès', '9 Rue Ibn Khaldoun'),
]

def atg_table():
    rows = ''
    for ref, nm, pl, (d, mo, h), k, det, cie, ag, ville, adr in ATG:
        rows += (f'<tr><td><span class="mono">{ref}</span></td><td><b style="font-weight:500">{E(nm)}</b><span class="sub2 mono" style="font-weight:500">{pl}</span></td>'
                 f'<td>{ech(k, det)}</td><td>{_day(d, mo)} {d} {mo}<span class="sub2">{h}</span></td><td class="r">0</td>'
                 f'<td>{E(cie)}</td><td>{E(ag.split()[0])}</td><td>{E(ville)}<span class="sub2" style="max-width:190px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{E(adr)}</span></td></tr>')
    head_ = ('<tr><th>Dossier</th><th>Assuré</th><th class="th-sort">Échéance ↓</th><th>RDV</th><th class="r">Photos</th><th>Compagnie</th><th>Agent</th><th>Lieu</th></tr>')
    return f'<section class="panel"><table class="lt"><thead>{head_}</thead><tbody>{rows}</tbody></table></section>'

atg_filters = ('<div class="filters"><div class="seg"><span class="on">Avant · 23</span><span>En cours · 19</span><span>Après · 17</span></div>'
               '<div class="inp" style="width:260px">' + icon('search', 16) + ' Réf., assuré, adresse, plaque…</div>'
               '<div class="inp">Toutes les compagnies ' + icon('chevd', 16) + '</div><div class="inp">Tous les agents ' + icon('chevd', 16) + '</div>'
               '<div style="flex:1"></div><div class="seg"><span class="on">Liste</span><span>Carte</span></div></div>'
               '<div class="filters"><span style="font-size:13px;color:var(--ink3)">Échéance</span><div class="fchips"><span class="on">Toutes<b>23</b></span><span>En retard<b>20</b></span><span>Aujourd’hui<b>1</b></span><span>À venir<b>2</b></span></div>'
               '</div>')
write('missions-terrain__1366', desktop('Missions terrain', 'Youssef El Amrani', 'directeur', 'usercheck',
      '<header class="head"><div><h1>Missions terrain</h1><p>23 missions avant visite · la plus en retard en premier</p></div><a class="btn pri" href="#">Scanner la plaque</a></header>'
      + atg_filters + atg_table()).replace(CSS_LIST_MARK, CSS_LIST))

def atg_cards(agent):
    out = ''
    for ref, nm, pl, (d, mo, h), k, det, cie, ag, ville, adr in ATG:
        if ag != agent:
            continue
        short = det.replace('depuis ', '').split(' · ')[0] if k == 'late' else ('demain' if d == 18 else f'{_day(d, mo)} {d}') if k == 'soon' else h
        cls, lab = {'late': ('red', 'En retard'), 'today': ('tday', 'Aujourd’hui'), 'soon': ('grey', 'À venir')}[k]
        out += (f'<div class="mcard"><div class="time"><b>{h}</b><span>{_day(d, mo)} {d}</span></div>'
                f'<div class="ctop"><span class="mono">{ref}</span><span class="tag {cls}">{lab} · {E(short)}</span></div>'
                f'<div class="nm">{E(nm)}</div><div class="ad">{E(ville)} · {E(adr)}</div>'
                f'<div class="meta"><span>0 photo · {E(cie)}</span><span class="chev">{icon("chev", 18)}</span></div></div>')
    return out
write('missions-terrain__390', phone('Missions', 'Omar Idrissi', 'Terrain',
      '<div class="seg" style="margin-bottom:12px"><span class="on">Avant · 13</span><span>En cours · 11</span><span>Après · 10</span></div>'
      + atg_cards('Omar Idrissi')).replace(CSS_LIST_MARK, CSS_LIST))

CHIF = [  # ref, kind, detail, statut, assuré, plaque, chiffreur, nature, reçu, compagnie
    ('SL-2026-0113', 'late', 'depuis 4 j 3 h', 'Chiffrage en cours', 'Cherkaoui Yassine', '15029-A-6', 'Hamza Alaoui', 'Classique', '10 déc.', 'Wafa Assurance'),
    ('SL-2026-0112', 'late', 'depuis 2 j 17 h', 'Chiffrage en cours', 'Guessous Sanaa', '97109-E-7', 'Nadia Chraibi', 'Arbitrage', '12 déc.', 'Sanlam'),
    ('SL-2026-0111', 'late', 'depuis 2 j 17 h', 'Chiffrage en cours', 'Tahiri Rachid', '89190-W-41', 'Hamza Alaoui', 'Classique', '13 déc.', 'RMA'),
    ('SL-2026-0114', 'late', 'depuis 1 j 3 h', 'Chiffrage en cours', 'Benabdallah Houda', '22948-B-1', 'Hamza Alaoui', 'Collégiale', '15 déc.', 'RMA'),
    ('SL-2026-0115', 'done', 'chiffré le 08/12', 'Accord', 'Amrani Mustapha', '30867-D-26', 'Hamza Alaoui', 'Contradictoire 2ème', '6 déc.', 'Sanlam'),
    ('SL-2026-0117', 'done', 'chiffré le 07/12', 'Proposition d’accord', 'Lamrani Driss', '46705-W-41', 'Hamza Alaoui', 'Classique', '5 déc.', 'RMA'),
    ('SL-2026-0116', 'done', 'chiffré le 06/12', 'Accord', 'Belhaj Nawal', '38786-H-33', 'Nadia Chraibi', 'Forfait', '4 déc.', 'Wafa Assurance'),
    ('SL-2026-0119', 'done', 'chiffré le 03/12', '2ème proposition d’accord', 'Sqalli Adil', '62543-A-6', 'Hamza Alaoui', 'Classique', '1 déc.', 'Wafa Assurance'),
    ('SL-2026-0118', 'done', 'chiffré le 01/12', '2ème accord', 'Filali Zineb', '54624-E-7', 'Hamza Alaoui', 'Contradictoire 1er', '29 nov.', 'Sanlam'),
    ('SL-2026-0125', 'done', 'chiffré le 26/11', 'Réforme', 'Naciri Jamal', '20058-A-6', 'Hamza Alaoui', 'Classique', '24 nov.', 'Wafa Assurance'),
    ('SL-2026-0121', 'done', 'chiffré le 25/11', '3ème proposition d’accord', 'Berrada Othmane', '78381-D-26', 'Hamza Alaoui', 'Classique', '23 nov.', 'Sanlam'),
    ('SL-2026-0120', 'done', 'chiffré le 22/11', '3ème accord', 'Hajji Samira', '70462-B-1', 'Nadia Chraibi', 'Arbitrage', '20 nov.', 'RMA'),
    ('SL-2026-0122', 'done', 'chiffré le 19/11', 'Accord envoyé', 'Benmoussa Ghita', '86300-H-33', 'Hamza Alaoui', 'Collégiale', '17 nov.', 'Wafa Assurance'),
    ('SL-2026-0123', 'done', 'chiffré le 12/11', 'Accord envoyé', 'Zniber Tarik', '94219-W-41', 'Hamza Alaoui', 'Contradictoire 2ème', '10 nov.', 'RMA'),
    ('SL-2026-0124', 'done', 'chiffré le 07/11', 'Accord envoyé', 'Mernissi Asmae', '12139-E-7', 'Nadia Chraibi', 'Forfait', '5 nov.', 'Sanlam'),
]
def stat_chip(st):
    tone = 'amber' if 'Chiffrage' in st else ('red' if st == 'Réforme' else ('green' if 'ccord' in st and 'roposition' not in st else 'grey'))
    return f'<span class="tag {tone}" style="font-weight:500">{E(st)}</span>'
def chif_table():
    rows = ''.join(f'<tr><td><span class="mono">{r}</span></td><td>{ech(k, det)}</td><td>{stat_chip(st)}</td><td>{E(nm)}</td><td><span class="mono" style="font-weight:500">{pl}</span></td>'
                   f'<td>{E(ch)}</td><td>{E(nat)}</td><td class="r">2</td><td>{rec}</td></tr>' for r, k, det, st, nm, pl, ch, nat, rec, cie in CHIF)
    return ('<section class="panel"><table class="lt"><thead><tr><th>Dossier</th><th class="th-sort">Échéance ↓</th><th>Statut</th><th>Assuré</th><th>Immatriculation</th>'
            f'<th>Chiffreur</th><th>Nature</th><th class="r">Obs.</th><th>Reçu le</th></tr></thead><tbody>{rows}</tbody></table></section>')
write('chiffrage-file__1366', desktop('Assignations au chiffrage', 'Youssef El Amrani', 'directeur', 'calc',
      '<header class="head"><div><h1>Assignations au chiffrage</h1><p>15 chiffrages · 4 en retard · les plus en retard en premier</p></div></header>'
      '<div class="filters"><div class="seg"><span>À traiter · 4</span><span class="on">Tous · 15</span></div><div class="inp" style="width:240px">' + icon('search', 16) + ' Réf., assuré, plaque…</div>'
      '<div class="inp">Toutes les compagnies ' + icon('chevd', 16) + '</div><div class="inp">Tous les chiffreurs ' + icon('chevd', 16) + '</div><div class="inp">Tous les types ' + icon('chevd', 16) + '</div></div>'
      '<div class="filters"><span style="font-size:13px;color:var(--ink3)">Échéance</span><div class="fchips"><span class="on">Toutes<b>15</b></span><span>En retard<b>4</b></span><span>Moins de 6 h<b>0</b></span><span>Aujourd’hui<b>0</b></span><span>À venir<b>0</b></span><span>Terminés<b>11</b></span></div></div>'
      + chif_table()).replace(CSS_LIST_MARK, CSS_LIST))
def chif_cards():
    out = ''
    for r, k, det, st, nm, pl, ch, nat, rec, cie in CHIF:
        if ch != 'Hamza Alaoui':
            continue
        lab = f'En retard · {det.replace("depuis ", "")}' if k == 'late' else f'Terminé · {det.replace("chiffré le ", "")}'
        out += (f'<div class="ccard"><div class="ctop"><span class="mono">{r}</span><span class="tag {"red" if k == "late" else "green"}">{E(lab)}</span></div>'
                f'<div class="nm">{E(nm)}</div><div class="meta"><span>{E(cie)} · {E(st)}</span><span class="amt">8 952,00 DHS</span></div></div>')
    return out
write('chiffrage-file__390', phone('Chiffrage', 'Hamza Alaoui', 'Chiffrage',
      '<div class="seg" style="margin-bottom:12px"><span>À traiter · 3</span><span class="on">Tous · 11</span></div>'
      + chif_cards()).replace(CSS_LIST_MARK, CSS_LIST))

exec((Path(__file__).parent / 'b1.py').read_text(encoding='utf-8'))
exec((Path(__file__).parent / 'b2.py').read_text(encoding='utf-8'))

print('ok', sorted(p.name for p in OUT.glob('*.html')))
