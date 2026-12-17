# Batch 1 of the "every screen" rework, executed at the end of build.py (shares its helpers).
# Dossiers, Consultation, dossier record, Rappels, chiffrage record + devis editor, Nouveau dossier.

XI = {
    'x': '<path d="M18 6L6 18M6 6l12 12"/>',
    'plus': '<path d="M12 5v14M5 12h14"/>',
    'more': '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    'lock': '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    'upload': '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
    'down': '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
    'cols': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
    'back': '<path d="M19 12H5M11 5l-7 7 7 7"/>',
    'msg': '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
    'file': '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    'dot': '<circle cx="12" cy="12" r="4"/>',
    'swap': '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    'refresh': '<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8M18 2v4h-4M6 22v-4h4"/>',
    'save': '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v6h8M7 21v-7h10v7"/>',
}


def ic(name, size=18):
    if name in XI:
        return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{XI[name]}</svg>'
    return icon(name, size)


CSS_B1 = """
.hbtns{display:flex;gap:10px;align-items:center}
.btn.ghost{background:transparent;color:var(--ink2);padding:0 10px}
.btn.sm{height:34px;padding:0 12px;font-size:13px}
.fchips span.red b{color:var(--red)}
.lt td .obs{display:block;max-width:210px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--ink3);font-size:13px}
.lt td.mut{color:var(--ink3)}
.lt .more{color:var(--ink4)}
.pager{display:flex;justify-content:space-between;align-items:center;padding:12px 20px;border-top:1px solid var(--line2);color:var(--ink3);font-size:13px}
/* stage chips */
.stg{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:500;padding:3px 9px;border-radius:7px;white-space:nowrap}
.stg::before{content:"";width:7px;height:7px;border-radius:2px;background:currentColor;opacity:.9}
.stg.s-cre{background:#efede8;color:#4d5661}.stg.s-pla{background:var(--bluebg);color:var(--blue)}.stg.s-chi{background:var(--amberbg);color:var(--amber)}
.stg.s-acc{background:var(--greenbg);color:var(--green)}.stg.s-ref{background:var(--redbg);color:var(--red)}
/* distribution bar */
.dist{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 20px;margin-bottom:16px}
.dist .bar{display:flex;height:14px;border-radius:99px;overflow:hidden;gap:2px;margin:10px 0 12px}
.dist .bar i{display:block;height:100%}
.dist .lg{display:flex;flex-wrap:wrap;gap:8px}
.dist .lg span{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);border-radius:99px;padding:4px 11px 4px 9px;font-size:13px;color:var(--ink2);background:#fff}
.dist .lg span b{font-weight:600;color:var(--ink)}
.dist .lg span i{width:9px;height:9px;border-radius:3px}
.dist .lg span.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.c-cre{background:#b9b4a9}.c-pla{background:#5b84c4}.c-chi{background:#d39a3a}.c-acc{background:#3f8f64}.c-ref{background:#b9473f}
/* phone cards */
.dcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}
.dcard .ctop{display:flex;justify-content:space-between;align-items:center;gap:8px}
.dcard .mono{font-size:13px;white-space:nowrap}
.dcard .nm{font-weight:600;font-size:16px;margin-top:3px}
.dcard .meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:13px;color:var(--ink3)}
.dcard .obs{font-size:13px;color:var(--ink3);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.psearch{height:42px;border:1px solid var(--line);border-radius:12px;background:#fff;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--ink3);font-size:14px;margin-bottom:10px}
.phone .fchips{margin:0 -16px 12px;padding:0 16px}
.fab{position:fixed;right:calc(100vw - 390px + 16px);bottom:88px;height:48px;padding:0 18px;border-radius:14px;background:var(--teal);color:#fff;display:flex;align-items:center;gap:8px;font-weight:600;box-shadow:0 6px 16px rgba(15,70,68,.3)}
/* record */
.crumb{font-size:13px;color:var(--ink3);margin-bottom:12px;display:flex;gap:8px;align-items:center}
.crumb b{color:var(--ink);font-weight:500}
.rhead{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:16px}
.rhead h1{font-size:30px;font-weight:600;line-height:1.15;margin-top:2px}
.rhead .sub{color:var(--ink2);margin-top:6px;display:flex;gap:6px 14px;flex-wrap:wrap;font-size:14px}
.rhead .sub span+span::before{content:"·";margin-right:14px;color:var(--ink4)}
.steps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px 10px;margin-bottom:16px}
.step{display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px;position:relative;padding:0 4px}
.step::after{content:"";position:absolute;top:13px;left:calc(50% + 18px);right:calc(-50% + 18px);height:2px;background:var(--line)}
.step:last-child::after{display:none}
.step.done::after{background:#9cc7b4}
.step .k{width:28px;height:28px;border-radius:99px;display:grid;place-items:center;font-size:12.5px;font-weight:600;background:#efede8;color:var(--ink3);position:relative;z-index:1}
.step.done .k{background:var(--greenbg);color:var(--green)}
.step.cur .k{background:var(--teal);color:#fff;box-shadow:0 0 0 4px var(--tint)}
.step.blk .k{background:#f3f1ec;color:var(--ink4)}
.step b{font-size:13px;font-weight:600;line-height:1.2}
.step.blk b,.step.todo b{color:var(--ink3);font-weight:500}
.step small{font-size:11.5px;color:var(--ink3);line-height:1.2}
.step.cur small{color:var(--teal);font-weight:600}
.next{background:#fff;border:1px solid #ead9b9;border-left:6px solid #c88a1b;border-radius:16px;padding:18px 22px;display:flex;gap:20px;align-items:center;margin-bottom:16px}
.next .grow{flex:1}
.next .k{font-size:12.5px;font-weight:600;color:var(--amber);text-transform:none}
.next h2{font-size:20px;font-weight:600;line-height:1.3;margin-top:2px}
.next p{color:var(--ink2);font-size:14px;margin-top:4px}
.chk{display:flex;align-items:center;gap:12px;padding:11px 20px;border-top:1px solid var(--line2)}
.chk .bx{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;flex:none}
.chk .bx.no{border:1.5px dashed #d7a59d;color:var(--red)}
.chk .bx.ok{background:var(--greenbg);color:var(--green)}
.chk .bx.wait{background:#f3f1ec;color:var(--ink4)}
.chk .t{flex:1;min-width:0}
.chk .t b{font-weight:500;display:block}
.chk .t span{font-size:12.5px;color:var(--ink3)}
.subh{padding:14px 20px 8px;font-size:12.5px;font-weight:600;color:var(--ink3);border-top:1px solid var(--line2)}
.ftabs{display:flex;gap:4px;padding:0 20px;border-bottom:1px solid var(--line2)}
.ftabs span{padding:12px 10px;font-size:14px;color:var(--ink3);font-weight:500;border-bottom:2px solid transparent;margin-bottom:-1px}
.ftabs span.on{color:var(--ink);border-color:var(--teal)}
.kv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 20px;padding:18px 20px 20px}
.kv div span{display:block;font-size:12.5px;color:var(--ink3)}
.kv div b{font-weight:500;font-size:14.5px}
.kv div b.mut{color:var(--ink4);font-weight:400}
.feed{padding:4px 0 8px}
.ev{display:grid;grid-template-columns:28px 1fr;gap:10px;padding:10px 20px}
.ev .d{width:28px;height:28px;border-radius:99px;display:grid;place-items:center;background:#f3f1ec;color:var(--ink3)}
.ev.o .d{background:var(--tint);color:var(--teal)}
.ev b{font-weight:500;display:block;font-size:14px;line-height:1.4}
.ev span{font-size:12.5px;color:var(--ink3)}
.compose{margin:6px 20px 12px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;color:var(--ink3);font-size:13.5px;display:flex;justify-content:space-between;align-items:center}
.srow{display:flex;align-items:center;gap:12px;padding:11px 20px;border-top:1px solid var(--line2);font-size:14px}
.srow .k{width:24px;height:24px;border-radius:99px;display:grid;place-items:center;font-size:12px;font-weight:600;flex:none}
.srow.done .k{background:var(--greenbg);color:var(--green)}.srow.cur .k{background:var(--teal);color:#fff}.srow.blk .k,.srow.todo .k{background:#f3f1ec;color:var(--ink3)}
.srow b{font-weight:500}.srow .m{color:var(--ink3);font-size:13px;flex:1}
.srow.blk b,.srow.todo b{color:var(--ink3)}
.pbar{display:flex;gap:4px;margin:10px 0 4px}.pbar i{flex:1;height:6px;border-radius:99px;background:#e4e0d7}.pbar i.d{background:#7fb89c}.pbar i.c{background:var(--teal)}
/* rappels */
.split{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:16px;align-items:start}
.rp{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:13px 20px;border-top:1px solid var(--line2)}
.rp.sel{background:#f2f8f6;box-shadow:inset 3px 0 0 var(--teal)}
.rp .l1{display:flex;gap:8px;align-items:center}
.rp b{font-weight:500;grid-column:1/2}
.rp b.mut{color:var(--ink4);font-weight:400;font-style:italic}
.rp .when{font-size:12.5px;color:var(--ink3);text-align:right}
.rp .from{font-size:12.5px;color:var(--ink3)}
.read{padding:22px 24px}
.read .q{font:500 20px/1.35 Outfit;margin:10px 0 16px}
.mini{border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.mini b{font-weight:600}.mini span{color:var(--ink3);font-size:13px}
.keys{margin-top:16px;font-size:12px;color:var(--ink3)}
.keys kbd{font:600 11px Inter;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:1px 5px;margin:0 3px;background:#fff;color:var(--ink2)}
/* editor */
.estrip{display:flex;gap:10px;align-items:center;background:var(--amberbg);color:var(--amber);border-radius:12px;padding:10px 14px;font-size:13.5px;font-weight:500;margin-bottom:14px}
.ecols{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:16px;align-items:start}
.et td{padding:8px 10px;font-size:13.5px;white-space:nowrap}.et th{padding:9px 10px;white-space:nowrap}
.et td:first-child,.et th:first-child{padding-left:16px}
.op{font-size:12px;font-weight:600;padding:2px 8px;border-radius:6px;background:#efede8;color:var(--ink2)}
.op.rep{background:var(--bluebg);color:var(--blue)}
.inp2{display:inline-block;min-width:54px;height:30px;line-height:28px;border:1px solid var(--line);border-radius:8px;padding:0 8px;text-align:right;background:#fff;color:var(--ink)}
.inp2.miss{border:1.5px solid #d9867a;background:#fff8f6;color:var(--red);font-size:12px;font-weight:600;text-align:center}
.inp2.empty{color:var(--ink4)}
.sum{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px}
.sum h3{font:600 16px Outfit;margin-bottom:10px}
.sum .ln{display:flex;justify-content:space-between;padding:6px 0;font-size:14px;color:var(--ink2)}
.sum .ln b{color:var(--ink);font-weight:600}
.sum .big{font:600 26px Outfit;color:var(--ink)}
.sum hr{border:0;border-top:1px solid var(--line2);margin:10px 0}
.tog{display:flex;align-items:center;gap:8px;font-size:13.5px;color:var(--ink2);margin-top:10px}
.tog i{width:34px;height:20px;border-radius:99px;background:#dcd8cf;position:relative;display:inline-block}
.tog i::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:99px;background:#fff}
.lcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}
.lcard .ctop{display:flex;justify-content:space-between;align-items:center}
.lcard .nm{font-weight:600;margin-top:4px}
.lcard .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.lcard .g span{display:block;font-size:11.5px;color:var(--ink3)}
.lcard .g b{font-weight:500;font-size:14px}
.sbar{position:fixed;left:0;bottom:72px;width:390px;background:#fff;border-top:1px solid var(--line);padding:10px 16px;display:flex;justify-content:space-between;align-items:center}
.sbar b{font:600 18px Outfit}.sbar span{display:block;font-size:12px;color:var(--ink3)}
/* dialog */
.dim{position:fixed;inset:0;background:rgba(24,34,45,.38)}
.dlg{position:relative;z-index:2;width:600px;margin:36px auto 0;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(20,20,20,.25);overflow:hidden}
.dlg .dh{padding:22px 24px 6px;display:flex;justify-content:space-between}
.dlg h2{font:600 22px Outfit}.dlg .dh p{color:var(--ink3);font-size:13.5px;margin-top:3px}
.dlg .db{padding:12px 24px 6px}
.fld{margin-bottom:14px}
.fld label{display:block;font-size:13px;font-weight:500;color:var(--ink2);margin-bottom:6px}
.fld label i{color:var(--red);font-style:normal}
.fld .in{height:42px;border:1px solid var(--line);border-radius:10px;padding:0 12px;display:flex;align-items:center;justify-content:space-between;color:var(--ink4);font-size:14px;background:#fff}
.fld .in.f{color:var(--ink)}
.fld .in.focus{border-color:var(--teal);box-shadow:0 0 0 3px var(--tint)}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
.seg.full{display:flex}.seg.full span{flex:1;text-align:center;padding:9px 6px}
.fold{border:1px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;color:var(--ink2);font-size:14px;margin:4px 0 14px}
.fold span{color:var(--ink3);font-size:12.5px;display:block}
.dlg .df{padding:14px 24px;border-top:1px solid var(--line2);display:flex;justify-content:flex-end;gap:10px;background:#fbfaf7}
.grp{font:600 15px Outfit;margin:6px 0 10px}
.phone .ev{padding:10px 16px}.phone .compose{margin:0 16px 8px}
"""


def D(title, user, role, active, body):
    return desktop(title, user, role, active, body).replace(CSS_LIST_MARK, CSS_LIST + CSS_B1)


def PH(title, user, tab, body):
    return phone(title, user, tab, body).replace(CSS_LIST_MARK, CSS_LIST + CSS_B1)


def stage(st):
    s = st.lower()
    c = 's-cre' if 'création' in s else 's-pla' if 'planification' in s else 's-chi' if 'chiffrage' in s else 's-ref' if 'réforme' in s else 's-acc'
    return f'<span class="stg {c}">{E(st)}</span>'


def fchips(items):
    return '<div class="fchips">' + ''.join(
        f'<span class="{"on" if on else ""}{" red" if red else ""}">{E(l)}<b>{v}</b></span>' for l, v, on, red in items) + '</div>'


def sel(label, w=None):
    st = f' style="width:{w}px"' if w else ''
    return f'<div class="inp"{st}>{E(label)} {ic("chevd", 16)}</div>'


def search(ph, w=260):
    return f'<div class="inp" style="width:{w}px">{ic("search", 16)} {E(ph)}</div>'


# ───────────────────────── Dossiers ─────────────────────────
DOSS = [  # ref, assuré, statut, observation, ancienneté (j), créé le, compagnie, nature, plaque, créé par
    ('SL-2026-0101', 'Benjelloun Mohammed', 'Création dossier', 'Assuré joint par téléphone, RDV confirmé.', 0, '17/12', 'Wafa Assurance', 'Classique', '10000-A-6', 'Karim Tazi'),
    ('SL-2026-0102', 'El Idrissi Fatima Zahra', 'Création dossier', 'Véhicule immobilisé au garage, photos avant à prendre.', 1, '16/12', 'RMA', 'Contradictoire 1er', '17919-B-1', 'Salma Bennani'),
    ('SL-2026-0103', 'Lahlou Abdelkader', 'Planification programmée avant', 'Devis garage reçu, en attente du chiffrage.', 2, '15/12', 'Sanlam', 'Classique', '25838-D-26', 'Salma Bennani'),
    ('SL-2026-0105', 'Ouazzani Hicham', 'Planification programmée avant', 'Accord transmis à la compagnie pour validation.', 3, '14/12', 'RMA', 'Classique', '41676-W-41', 'Salma Bennani'),
    ('SL-2026-0104', 'Sefrioui Khadija', 'Planification programmée avant', 'Assuré injoignable, deuxième appel prévu demain matin.', 3, '14/12', 'Wafa Assurance', 'Arbitrage', '33757-H-33', 'Karim Tazi'),
    ('SL-2026-0114', 'Benabdallah Houda', 'Chiffrage en cours', 'Assuré injoignable, deuxième appel prévu demain matin.', 5, '12/12', 'RMA', 'Collégiale', '22948-B-1', 'Salma Bennani'),
    ('SL-2026-0106', 'Kettani Imane', 'Planification expertise avant', 'Assuré joint par téléphone, RDV confirmé.', 6, '11/12', 'Sanlam', 'Collégiale', '49595-E-7', 'Salma Bennani'),
    ('SL-2026-0111', 'Tahiri Rachid', 'Chiffrage en cours', 'Assuré joint par téléphone, RDV confirmé.', 7, '10/12', 'RMA', 'Classique', '89190-W-41', 'Salma Bennani'),
    ('SL-2026-0112', 'Guessous Sanaa', 'Chiffrage en cours', 'Véhicule immobilisé au garage, photos avant à prendre.', 8, '09/12', 'Sanlam', 'Arbitrage', '97109-E-7', 'Salma Bennani'),
    ('SL-2026-0107', 'Benkirane Said', 'Planification programmée en cours', 'Véhicule immobilisé au garage, photos avant à prendre.', 9, '08/12', 'Wafa Assurance', 'Contradictoire 2ème', '57514-A-6', 'Karim Tazi'),
    ('SL-2026-0113', 'Cherkaoui Yassine', 'Chiffrage en cours', 'Devis garage reçu, en attente du chiffrage.', 10, '07/12', 'Wafa Assurance', 'Classique', '15029-A-6', 'Karim Tazi'),
    ('SL-2026-0108', 'Squalli Meryem', 'Planification expertise en cours', 'Devis garage reçu, en attente du chiffrage.', 12, '05/12', 'RMA', 'Forfait', '65433-B-1', 'Salma Bennani'),
    ('SL-2026-0115', 'Amrani Mustapha', 'Accord', 'Accord transmis à la compagnie pour validation.', 14, '03/12', 'Sanlam', 'Contradictoire 2ème', '30867-D-26', 'Salma Bennani'),
    ('SL-2026-0117', 'Lamrani Driss', 'Proposition d’accord', 'Véhicule immobilisé au garage, photos avant à prendre.', 15, '02/12', 'RMA', 'Classique', '46705-W-41', 'Salma Bennani'),
    ('SL-2026-0116', 'Belhaj Nawal', 'Accord', 'Assuré joint par téléphone, RDV confirmé.', 16, '01/12', 'Wafa Assurance', 'Forfait', '38786-H-33', 'Karim Tazi'),
    ('SL-2026-0119', 'Sqalli Adil', '2ème proposition d’accord', 'Assuré injoignable, deuxième appel prévu demain matin.', 19, '28/11', 'Wafa Assurance', 'Classique', '62543-A-6', 'Karim Tazi'),
    ('SL-2026-0109', 'El Fassi Anas', 'Planification programmée après', 'Assuré injoignable, deuxième appel prévu demain matin.', 20, '27/11', 'Sanlam', 'Classique', '73352-D-26', 'Salma Bennani'),
    ('SL-2026-0118', 'Filali Zineb', '2ème accord', 'Devis garage reçu, en attente du chiffrage.', 21, '26/11', 'Sanlam', 'Contradictoire 1er', '54624-E-7', 'Salma Bennani'),
    ('SL-2026-0110', 'Bennis Laila', 'Planification expertise après', 'Accord transmis à la compagnie pour validation.', 24, '23/11', 'Wafa Assurance', 'Contradictoire 1er', '81271-H-33', 'Karim Tazi'),
    ('SL-2026-0125', 'Naciri Jamal', 'Réforme', 'Accord transmis à la compagnie pour validation.', 26, '21/11', 'Wafa Assurance', 'Classique', '20058-A-6', 'Karim Tazi'),
    ('SL-2026-0121', 'Berrada Othmane', '3ème proposition d’accord', 'Assuré joint par téléphone, RDV confirmé.', 27, '20/11', 'Sanlam', 'Classique', '78381-D-26', 'Salma Bennani'),
    ('SL-2026-0120', 'Hajji Samira', '3ème accord', 'Accord transmis à la compagnie pour validation.', 30, '17/11', 'RMA', 'Arbitrage', '70462-B-1', 'Salma Bennani'),
    ('SL-2026-0122', 'Benmoussa Ghita', 'Accord envoyé', 'Véhicule immobilisé au garage, photos avant à prendre.', 33, '14/11', 'Wafa Assurance', 'Collégiale', '86300-H-33', 'Karim Tazi'),
]
BY_AGE = sorted(DOSS, key=lambda r: -r[4])


def age_cell(d):
    if d >= 7:
        return f'<span class="ech"><span class="tag red">En retard</span><small>{d} j sans note d’honoraire</small></span>'
    return f'<span class="ech"><span class="tag grey">{d} j</span><small>{"créé aujourd’hui" if d == 0 else "dans les délais"}</small></span>'


def doss_table(rows, n=None):
    body = ''
    for ref, nm, st, obs, d, cre, cie, nat, pl, by in rows[:n]:
        body += (f'<tr><td><span class="mono">{ref}</span><span class="sub2 mono" style="font-weight:500">{pl}</span></td>'
                 f'<td><b style="font-weight:500">{E(nm)}</b><span class="sub2">{E(cie)} · {E(nat)}</span></td>'
                 f'<td>{stage(st)}</td><td>{age_cell(d)}</td><td><span class="obs">{E(obs)}</span></td>'
                 f'<td>{E(by)}<span class="sub2">créé le {cre}</span></td><td class="more">{ic("more")}</td></tr>')
    return ('<section class="panel"><table class="lt"><thead><tr><th>Dossier</th><th>Assuré</th><th>Statut</th>'
            '<th class="th-sort">Ancienneté ↓</th><th>Dernière observation</th><th>Gestionnaire</th><th></th></tr></thead>'
            f'<tbody>{body}</tbody></table><div class="pager"><span>23 dossiers à traiter</span><span>Colonnes masquées : réf. compagnie, matricule antérieur, dates sinistre et requête · {ic("cols", 14)} Colonnes</span></div></section>')


doss_filters = ('<div class="filters">' + fchips([('À traiter', '23', True, False), ('En retard', '16', False, True), ('Créés aujourd’hui', '1', False, False), ('Tous', '25', False, False)])
                + '<div style="flex:1"></div>' + search('Réf., assuré, plaque…', 240) + sel('Compagnie') + sel('Statut') + sel('Période') + '</div>')
write('dossiers__1366', D('Dossiers', 'Youssef El Amrani', 'directeur', 'folder',
      '<header class="head"><div><h1>Dossiers</h1><p>23 à traiter · les plus anciens en premier</p></div>'
      f'<div class="hbtns"><a class="btn sec" href="#">{ic("bell", 16)} Rappeler</a><a class="btn pri" href="#">{ic("plus", 16)} Nouveau dossier</a></div></header>'
      + doss_filters + doss_table(BY_AGE)))


def doss_cards(rows):
    out = ''
    for ref, nm, st, obs, d, cre, cie, nat, pl, by in rows:
        lab = f'<span class="tag red">En retard · {d} j</span>' if d >= 7 else f'<span class="tag grey">{d} j</span>'
        out += (f'<div class="dcard"><div class="ctop"><span class="mono">{ref}</span>{lab}</div><div class="nm">{E(nm)}</div>'
                f'<div class="meta">{stage(st)}<span>{E(cie)} · {pl}</span></div><div class="obs">{E(obs)}</div></div>')
    return out


write('dossiers__390', PH('Dossiers', 'Youssef El Amrani', 'Travail',
      '<div class="psearch">' + ic('search', 18) + ' Réf., assuré, plaque…</div>'
      + fchips([('À traiter', '23', True, False), ('En retard', '16', False, True), ('Aujourd’hui', '1', False, False), ('Tous', '25', False, False)])
      + doss_cards(BY_AGE) + f'<a class="fab" href="#">{ic("plus", 18)} Nouveau</a>'))

# ───────────────────────── Consultation ─────────────────────────
CONS_DIST = [('Création', 2, 'cre'), ('Planification', 8, 'pla'), ('Chiffrage', 4, 'chi'), ('Accords', 10, 'acc'), ('Réforme', 1, 'ref')]


def dist(on=None, phone_=False):
    bar = ''.join(f'<i class="c-{c}" style="flex:{n}"></i>' for _, n, c in CONS_DIST)
    lg = ''.join(f'<span class="{"on" if l == on else ""}"><i class="c-{c}"></i>{l} <b>{n}</b></span>' for l, n, c in CONS_DIST)
    t = '<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font:600 16px Outfit">25 dossiers, par étape</b><span style="font-size:13px;color:var(--ink3)">Cliquez une étape pour filtrer</span></div>'
    if phone_:
        t = '<b style="font:600 15px Outfit">25 dossiers, par étape</b>'
    return f'<section class="dist">{t}<div class="bar">{bar}</div><div class="lg">{lg}</div></section>'


CONS_ROWS = sorted(DOSS, key=lambda r: r[4])


def cons_table():
    body = ''.join(f'<tr><td><span class="mono">{ref}</span></td><td>{E(nm)}</td><td><span class="mono" style="font-weight:500">{pl}</span></td><td>{stage(st)}</td>'
                   f'<td>{E(cie)}</td><td>{E(nat)}</td><td>{cre}/2026</td></tr>' for ref, nm, st, obs, d, cre, cie, nat, pl, by in CONS_ROWS[:14])
    return ('<section class="panel"><table class="lt"><thead><tr><th>Dossier</th><th>Assuré</th><th>Matricule</th><th>Statut</th><th>Compagnie</th><th>Nature</th>'
            f'<th class="th-sort">Date de requête ↓</th></tr></thead><tbody>{body}</tbody></table><div class="pager"><span>14 sur 25</span><span>Afficher plus</span></div></section>')


write('consultation__1366', D('Consultation', 'Youssef El Amrani', 'directeur', 'book',
      '<header class="head"><div><h1>Consultation</h1><p>Tous les dossiers, en lecture seule</p></div>'
      f'<div class="hbtns"><span class="tag grey">{ic("lock", 13)} Lecture seule</span><a class="btn sec" href="#">{ic("down", 16)} Exporter</a></div></header>'
      + dist() + '<div class="filters">' + search('Réf., assuré, matricule…', 300) + sel('Compagnie') + sel('Nature') + sel('Période')
      + '<div style="flex:1"></div>' + f'<div class="inp">{ic("cols", 16)} Colonnes</div></div>' + cons_table()))
write('consultation__390', PH('Consultation', 'Youssef El Amrani', 'Travail',
      '<div class="psearch">' + ic('search', 18) + ' Réf., assuré, matricule…</div>' + dist(phone_=True)
      + ''.join(f'<div class="dcard"><div class="ctop"><span class="mono">{ref}</span><span style="font-size:12.5px;color:var(--ink3)">{cre}/2026</span></div><div class="nm">{E(nm)}</div>'
                f'<div class="meta">{stage(st)}<span>{E(cie)} · {pl}</span></div></div>' for ref, nm, st, obs, d, cre, cie, nat, pl, by in CONS_ROWS[:10])))

# ───────────────────────── Dossier record ─────────────────────────
STEPS = [('done', 'Mission', '03/12'), ('done', 'Visite avant', '04/12'), ('cur', '1er accord', 'en cours'), ('done', 'Visite en cours', '06/12'),
         ('blk', '2ᵉ accord', 'après le 1er'), ('done', 'Visite après', '08/12'), ('todo', 'Rapport', 'à faire'), ('todo', 'Honoraires', 'à faire')]


def steps_bar():
    out = ''
    for k, (s, n, sub) in enumerate(STEPS, 1):
        mark = ic('check', 15) if s == 'done' else ic('lock', 13) if s == 'blk' else str(k)
        out += f'<div class="step {s}"><span class="k">{mark}</span><b>{E(n)}</b><small>{E(sub)}</small></div>'
    return f'<nav class="steps" aria-label="Étapes du dossier">{out}</nav>'


MISSING = [('PV-Constat / Récépissé de police', 'Pièce du dossier'), ('Carte grise', 'Pièce du dossier'), ('Attestation d’assurance', 'Pièce du dossier'),
           ('Kilométrage', 'Pièce du dossier'), ('Numéro de châssis', 'Pièce du dossier')]


def chk(state, title, sub, btn=None):
    m = {'no': ic('x', 13), 'ok': ic('check', 14), 'wait': ic('clock', 14)}[state]
    b = f'<a class="btn sec sm" href="#">{E(btn)}</a>' if btn else ''
    return f'<div class="chk"><span class="bx {state}">{m}</span><div class="t"><b>{E(title)}</b><span>{E(sub)}</span></div>{b}</div>'


cur_step = ('<section class="panel"><div class="ph"><div><h3>Étape 3 · 1er accord</h3><p>Ce qu’il faut pour passer à l’étape suivante</p></div><span class="tag amber">En cours</span></div>'
            '<div class="subh">À recevoir · 6 manquants</div>'
            + ''.join(chk('no', t, s, 'Déposer') for t, s in MISSING)
            + chk('no', 'Devis Garage ou Facture Garage', 'au moins un des deux · 0/2 reçu', 'Déposer')
            + '<div class="subh">Retour du chiffrage · Hamza Alaoui</div>'
            + chk('wait', 'Devis accordé et 1ère proposition d’accord', 'en attente de chiffrage')
            + chk('wait', 'Facture accordée et 1ère proposition d’accord', 'en attente de chiffrage')
            + chk('wait', 'Réforme technique ou économique', 'seulement si le véhicule est réformé')
            + '</section>')

FICHE = {
    'Dossier': [('Compagnie', 'Sanlam'), ('Réf. compagnie', 'SIN/2026/020954'), ('N° de police', 'SAN-4443918'), ('Nature', 'Contradictoire 2ème'),
                ('Type', 'Automobile'), ('Rôle', '1er expert'), ('Date sinistre', '28/11/2026'), ('Date requête', '03/12/2026')],
}


def fiche(phone_=False):
    tabs = ['Dossier', 'Assuré', 'Véhicule', 'Partie adverse', 'Experts']
    t = ''.join(f'<span class="{"on" if x == "Dossier" else ""}">{x}</span>' for x in tabs)
    kv = ''.join(f'<div><span>{E(a)}</span><b>{E(b)}</b></div>' for a, b in FICHE['Dossier'])
    return (f'<section class="panel" style="margin-top:16px"><div class="ph"><div><h3>Fiche du dossier</h3><p>Lecture seule tant que la fiche « Création de mission » n’est pas importée</p></div>'
            f'<a class="btn sec sm" href="#">{ic("swap", 15)} Comparer</a></div><div class="ftabs">{t}</div><div class="kv">{kv}</div></section>')


FEED = [('s', 'Statut : Accord', '08/12/2026 12:10 · Salma Bennani'), ('s', 'Statut : Chiffrage en cours', '06/12/2026 11:10 · Salma Bennani'),
        ('o', 'Accord transmis à la compagnie pour validation.', 'Observation · 04/12/2026'), ('o', 'Mission confiée à l’agent de terrain.', 'Observation · 04/12/2026'),
        ('s', 'Statut : Planification programmée avant', '04/12/2026 10:10 · Salma Bennani'), ('s', 'Création du dossier', '03/12/2026 09:10 · Salma Bennani')]


def feed(n=None):
    return ''.join(f'<div class="ev {k}"><span class="d">{ic("msg", 14) if k == "o" else ic("dot", 12)}</span><div><b>{E(t)}</b><span>{E(s)}</span></div></div>' for k, t, s in FEED[:n])


activity = ('<section class="panel"><div class="ph"><div><h3>Activité</h3><p>Observations, statuts et rappels au même endroit</p></div></div>'
            + fchips([('Tout', '6', True, False), ('Observations', '2', False, False), ('Statuts', '4', False, False)]).replace('class="fchips"', 'class="fchips" style="padding:0 20px 6px"')
            + f'<div class="compose">Écrire une observation… <span style="display:flex;gap:8px">{ic("bell", 16)} Rappeler</span></div>'
            + f'<div class="feed">{feed()}</div><div class="pfoot"><span>Aucun rappel actif sur ce dossier</span><a href="#">Tout l’historique</a></div></section>')

past = ('<section class="panel" style="margin-top:16px"><div class="ph"><div><h3>Toutes les étapes</h3><p>Une ligne par étape · cliquez pour ouvrir le détail</p></div></div>'
        + ''.join(f'<div class="srow {s}"><span class="k">{ic("check", 13) if s == "done" else ic("lock", 12) if s == "blk" else k}</span><b>{E(n)}</b><span class="m">{E(m)}</span><span class="chev">{ic("chev", 16)}</span></div>'
                  for k, (s, n, m) in enumerate([('done', 'Création de mission', 'terminé le 03/12 · Salma Bennani · pièces 0/6'),
                                                 ('done', 'Visite avant', 'ven. 4 déc. 15:30 · Rachid Fassi Fihri · Fès'),
                                                 ('cur', '1er accord', 'en cours · détail ci-dessus'),
                                                 ('done', 'Visite en cours', 'dim. 6 déc. 16:30 · Rachid Fassi Fihri'),
                                                 ('blk', '2ème accord et +', 'nécessite le 1er accord'),
                                                 ('done', 'Visite après', 'mar. 8 déc. 09:30 · Rachid Fassi Fihri'),
                                                 ('todo', 'Rapport', 'points de choc et PDF final'),
                                                 ('todo', 'Note d’honoraire', 'à déposer')], 1)) + '</section>')

rec_head = ('<div class="crumb"><span>Dossiers</span>' + ic('chev', 14) + '<b>SL-2026-0115</b></div>'
            '<div class="rhead"><div><span class="mono" style="color:var(--ink3)">SL-2026-0115</span><h1>Amrani Mustapha</h1>'
            '<div class="sub"><span>Sanlam</span><span>Peugeot 208 · <span class="mono" style="font-weight:500">30867-D-26</span></span><span>Contradictoire 2ème</span><span>Gestionnaire : Salma Bennani</span></div></div>'
            f'<div class="hbtns">{stage("Accord")}<a class="btn sec" href="#">Envoyer au chiffrage</a><a class="btn pri" href="#">{ic("upload", 16)} Déposer les pièces</a><a class="btn sec" href="#">{ic("more", 18)}</a></div></div>')
rec_next = ('<section class="next"><div class="grow"><div class="k">Prochaine étape</div><h2>Il manque 5 pièces et le devis garage pour le 1er accord.</h2>'
            '<p>Le chiffrage est en cours chez Hamza Alaoui. Le dossier a 14 jours.</p></div>'
            f'<a class="btn sec" href="#">Envoyer au chiffrage</a><a class="btn pri" href="#">{ic("upload", 16)} Déposer les pièces</a></section>')
write('dossier__1366', D('Dossier SL-2026-0115', 'Youssef El Amrani', 'directeur', 'folder',
      rec_head + steps_bar() + f'<div class="cols"><div>{cur_step}{fiche()}{past}</div><div class="stack">{activity}</div></div>'))

ph_steps = ''.join(f'<i class="{"d" if s == "done" else "c" if s == "cur" else ""}"></i>' for s, n, sub in STEPS)
write('dossier__390', PH('SL-2026-0115', 'Youssef El Amrani', 'Travail',
      '<div><span class="mono" style="color:var(--ink3)">SL-2026-0115</span><h1 style="font:600 24px Outfit;margin-top:2px">Amrani Mustapha</h1>'
      '<div style="color:var(--ink2);font-size:13.5px;margin-top:4px">Sanlam · Peugeot 208 · 30867-D-26</div>'
      f'<div style="display:flex;gap:8px;align-items:center;margin-top:10px">{stage("Accord")}<span style="font-size:13px;color:var(--ink3)">Contradictoire 2ème · 14 j</span></div></div>'
      f'<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;font-size:13px"><b style="font-weight:600">Étape 3 sur 8 · 1er accord</b><span style="color:var(--ink3)">5 faites</span></div><div class="pbar">{ph_steps}</div></div>'
      f'<a class="btn pri" href="#" style="width:100%;justify-content:center;margin:14px 0">{ic("upload", 16)} Déposer les pièces</a>'
      + '<section class="panel">' + ''.join(chk('no', t, s) for t, s in MISSING) + chk('no', 'Devis Garage ou Facture Garage', 'au moins un · 0/2 reçu') + '</section>'
      + accordion('Fiche du dossier', 'Dossier, assuré, véhicule…', [('Dossier', 'Sanlam · SIN/2026/020954'), ('Assuré', '+212 683 42 94 58'), ('Véhicule', 'Peugeot 208 · 144 354 km'), ('Partie adverse', 'Ghita Benmoussa · Wafa'), ('Experts', 'Cabinet SL Auto Expertise')])
      + accordion('Toutes les étapes', '5 sur 8 faites', [('✓ Visite avant', '4 déc. 15:30'), ('✓ Visite en cours', '6 déc. 16:30'), ('✓ Visite après', '8 déc. 09:30'), ('Rapport', 'à faire')])
      + '<section class="panel" style="margin-top:18px"><div class="ph"><h3>Activité</h3></div>' + f'<div class="compose" style="margin:0 16px 8px">Écrire une observation… {ic("bell", 16)}</div>' + feed(4).replace('padding:10px 20px', '') + '</section>'))

# ───────────────────────── Rappels ─────────────────────────
RAPP = [('SL-2026-0123', 'Nouveau', 'Merci de relancer l’assuré pour les photos.', 'Karim Tazi', 'Aujourd’hui'),
        ('SL-2026-0111', 'Nouveau', 'Merci de relancer l’assuré pour les photos.', 'Karim Tazi', 'Aujourd’hui'),
        ('SL-2026-0114', 'Nouveau', 'Le garage attend la validation du devis.', 'Karim Tazi', 'Hier'),
        ('SL-2026-0102', 'Nouveau', 'Le garage attend la validation du devis.', 'Karim Tazi', 'Hier'),
        ('SL-2026-0105', 'Nouveau', '', 'Karim Tazi', '15/12'),
        ('SL-2026-0120', 'Lu', 'Vérifier la police avant l’envoi de l’accord.', 'Karim Tazi', '14/12')]


def rp_rows(sel_first=True):
    out = ''
    for k, (ref, st, msg, fr, when) in enumerate(RAPP):
        tag = '<span class="tag blue">Nouveau</span>' if st == 'Nouveau' else '<span class="tag grey">Lu</span>'
        m = f'<b>{E(msg)}</b>' if msg else '<b class="mut">Sans message</b>'
        out += (f'<div class="rp{" sel" if k == 0 and sel_first else ""}"><div class="l1"><span class="mono">{ref}</span>{tag}</div><span class="when">{when}</span>'
                f'{m}<span></span><span class="from">de {E(fr)}</span></div>')
    return out


write('rappels__1366', D('Mes rappels', 'Salma Bennani', 'gestionnaire', 'bell',
      '<header class="head"><div><h1>Mes rappels</h1><p>6 à traiter · les plus récents en premier</p></div><div class="seg"><span class="on">Reçus · 6</span><span>Envoyés</span></div></header>'
      + '<div class="filters">' + fchips([('À traiter', '6', True, False), ('Nouveaux', '5', False, False), ('Traités', '', False, False)]) + '</div>'
      + '<div class="split"><section class="panel">' + rp_rows() + '</section>'
      '<section class="panel read"><div style="display:flex;justify-content:space-between;align-items:center"><span class="mono">SL-2026-0123</span><span class="tag blue">Nouveau</span></div>'
      '<div class="q">« Merci de relancer l’assuré pour les photos. »</div><div style="font-size:13px;color:var(--ink3);margin-bottom:14px">Envoyé par Karim Tazi · aujourd’hui</div>'
      f'<div class="mini"><div><b>Zniber Tarik</b><br><span>RMA · 94219-W-41 · Accord envoyé</span></div>{ic("chev", 18)}</div>'
      f'<div class="hbtns" style="margin-top:16px"><a class="btn pri" href="#">Ouvrir le dossier</a><a class="btn sec" href="#">{ic("check", 16)} Marquer traité</a></div>'
      '<div class="keys"><kbd>↑</kbd><kbd>↓</kbd> naviguer · <kbd>↵</kbd> ouvrir le dossier · <kbd>T</kbd> marquer traité</div></section></div>'))
write('rappels__390', PH('Mes rappels', 'Salma Bennani', 'Travail',
      '<div class="seg" style="margin-bottom:12px"><span class="on">Reçus · 6</span><span>Envoyés</span></div>'
      + fchips([('À traiter', '6', True, False), ('Nouveaux', '5', False, False), ('Traités', '', False, False)])
      + ''.join(f'<div class="dcard"><div class="ctop"><span class="mono">{ref}</span><span style="font-size:12.5px;color:var(--ink3)">{when}</span></div>'
                f'<div class="nm" style="font-size:15px;font-weight:{500 if msg else 400};{"" if msg else "color:var(--ink4);font-style:italic"}">{E(msg or "Sans message")}</div>'
                f'<div class="meta" style="justify-content:space-between"><span>{"<span class=\"tag blue\">Nouveau</span>" if st == "Nouveau" else "<span class=\"tag grey\">Lu</span>"} de {E(fr)}</span>'
                f'<a class="btn sec sm" href="#">{ic("check", 15)} Traité</a></div></div>' for ref, st, msg, fr, when in RAPP)))

# ───────────────────────── Chiffrage record ─────────────────────────
chd_head = ('<div class="crumb"><span>Chiffrage</span>' + ic('chev', 14) + '<b>SL-2026-0111</b><span style="margin-left:auto;display:flex;gap:8px;align-items:center">'
            f'{ic("back", 14)} 3 sur 4 {ic("arrow", 14)}</span></div>'
            '<div class="rhead"><div><span class="mono" style="color:var(--ink3)">SL-2026-0111 · chiffrage</span><h1>Tahiri Rachid</h1>'
            '<div class="sub"><span>RMA</span><span>Skoda Octavia · <span class="mono" style="font-weight:500">89190-W-41</span></span><span>Classique</span><span>Chiffreur : Hamza Alaoui</span></div></div>'
            f'<div class="hbtns"><span class="tag red">En retard · 2 j 17 h</span>{stage("Chiffrage en cours")}<a class="btn sec" href="#">Réforme</a><a class="btn pri" href="#">Éditer le devis</a></div></div>')
chd_next = ('<section class="next" style="border-left-color:var(--red);border-color:#ecc7c1"><div class="grow"><div class="k" style="color:var(--red)">En retard · depuis 2 j 17 h</div>'
            '<h2>À rendre : le devis accordé et la 1ère proposition d’accord.</h2><p>Reçu le 13/12 · 2 nouvelles observations du gestionnaire.</p></div>'
            '<a class="btn sec" href="#">Lire les observations</a><a class="btn pri" href="#">Éditer le devis</a></section>')
chd_left = ('<section class="panel"><div class="ph"><div><h3>À produire</h3><p>Chaque document passe à « Rendu » quand il est déposé</p></div></div>'
            '<div class="subh">Devis</div>' + chk('wait', 'Devis accordé', 'en attente de chiffrage') + chk('wait', '1ère proposition d’accord (devis)', 'en attente de chiffrage')
            + '<div class="subh">Facture</div>' + chk('wait', 'Facture accordée', 'en attente de chiffrage') + chk('wait', '1ère proposition d’accord (facture)', 'en attente de chiffrage')
            + '<div class="subh">Réforme · si le véhicule est réformé</div>' + chk('wait', 'Réforme technique', '0/2 reçues') + chk('wait', 'Réforme économique', '0/2 reçues')
            + '</section>')
chd_right = ('<div class="stack"><section class="panel"><div class="ph"><div><h3>Reçu du garage</h3><p>Ce que le gestionnaire a transmis</p></div></div>'
             + chk('no', 'Devis Garage', '0/2 reçu', 'Importer') + chk('no', 'Facture Garage', '0/2 reçu', 'Importer')
             + '</section><section class="panel"><div class="ph"><div><h3>Observations</h3><p>2 nouvelles</p></div><span class="tag blue">2 nouvelles</span></div>'
             f'<div class="compose">Répondre au gestionnaire… {ic("msg", 16)}</div></section>'
             '<section class="panel"><div class="ph"><div><h3>Tous les documents</h3><p>0 document</p></div></div>'
             f'<div style="margin:0 20px 20px;border:1.5px dashed var(--line);border-radius:12px;padding:22px;text-align:center;color:var(--ink3);font-size:13.5px">{ic("upload", 20)}<br>Glissez des fichiers ici ou <a href="#">importez</a></div></section></div>')
write('chiffrage-detail__1366', D('Chiffrage SL-2026-0111', 'Youssef El Amrani', 'directeur', 'calc',
      chd_head + f'<div class="cols">{chd_left}{chd_right}</div>'))
write('chiffrage-detail__390', PH('Chiffrage', 'Hamza Alaoui', 'Chiffrage',
      '<div><span class="mono" style="color:var(--ink3)">SL-2026-0111</span><h1 style="font:600 24px Outfit;margin-top:2px">Tahiri Rachid</h1>'
      '<div style="color:var(--ink2);font-size:13.5px;margin-top:4px">RMA · Skoda Octavia · 89190-W-41</div></div>'
      '<div style="display:flex;gap:8px;align-items:center;margin:10px 0 12px"><span class="tag red">En retard · 2 j 17 h</span>' + stage("Chiffrage en cours") + '</div>'
      '<a class="btn pri" href="#" style="width:100%;justify-content:center;margin-bottom:14px">Éditer le devis</a>'
      + '<section class="panel">' + chk('wait', 'Devis accordé', 'en attente') + chk('wait', '1ère proposition (devis)', 'en attente')
      + chk('wait', 'Facture accordée', 'en attente') + chk('wait', '1ère proposition (facture)', 'en attente') + '</section>'
      + accordion('Reçu du garage', '0 document', [('Devis Garage', '0/2'), ('Facture Garage', '0/2')])
      + accordion('Observations', '2 nouvelles', [('Lire et répondre', '')])))

# ───────────────────────── Devis editor ─────────────────────────
LINES = [('Remplacement', 'Pare-chocs avant', 'Originale', 1, 2450, None), ('Remplacement', 'Optique avant gauche', 'Adaptable', 1, 1380, None),
         ('Remplacement', 'Calandre', 'Originale', 1, 690, None), ('Réparation', 'Aile avant gauche', 'Originale', 1, 850, None),
         ('Remplacement', 'Support pare-chocs', 'Occasion', 2, 145, 30), ('Réparation', 'Peinture élément (x3)', 'Originale', 3, 600, None),
         ('Réparation', 'Main d’oeuvre tôlerie', 'Originale', None, 1200, None)]


def money(v):
    return f'{v:,.2f}'.replace(',', ' ').replace('.', ',')


def ed_rows():
    out = ''
    for op, des, typ, q, pu, vet in LINES:
        tot = (q or 0) * pu
        qc = f'{q}' if q else '<span class="inp2 miss">à saisir</span>'
        tva = '20 %' if q else '<span class="inp2 miss">TVA</span>'
        vc = f'<span class="inp2">{vet} %</span>' if vet else '<span class="inp2 miss">à saisir</span>'
        out += (f'<tr><td><span class="op{" rep" if op == "Réparation" else ""}">{op}</span></td><td><b style="font-weight:500">{E(des)}</b><span class="sub2">{typ}</span></td>'
                f'<td class="r">{qc}</td><td class="r">{money(pu)}</td><td class="r">{money(tot)}</td><td class="r">{tva}</td><td class="r">{vc}</td>'
                f'<td class="r"><b style="font-weight:600">{money(tot * 1.2)}</b></td><td class="r"><span class="inp2 empty">—</span></td></tr>')
    return out


ed_table = ('<section class="panel"><table class="lt et"><thead><tr><th>Opération</th><th>Désignation</th><th class="r">Qté</th><th class="r">P.U. HT</th><th class="r">Total HT</th>'
            '<th class="r">TVA</th><th class="r">Vétusté</th><th class="r">TTC</th><th class="r">P.U. accordé</th></tr></thead>'
            f'<tbody>{ed_rows()}</tbody></table><div class="pfoot"><a href="#">{ic("plus", 14)} Ajouter une ligne</a><span>7 lignes · colonnes « Total accordé » dans le récapitulatif</span></div></section>')
ed_sum = ('<aside class="sum"><h3>Récapitulatif</h3><div class="ln"><span>Garage HT</span><b>7 460,00</b></div><div class="ln"><span>TVA 20 %</span><b>1 492,00</b></div>'
          '<div class="ln"><span>Garage TTC</span><b class="big">8 952,00</b></div><hr><div class="ln"><span>Accordé HT</span><b>0,00</b></div><div class="ln"><span>Accordé TTC expert</span><b>0,00</b></div>'
          '<div class="tog"><i></i> Sans TVA</div><hr><div style="font-size:13px;color:var(--amber);font-weight:500;margin-bottom:12px">8 champs à compléter avant d’enregistrer</div>'
          f'<a class="btn pri" href="#" style="width:100%;justify-content:center">{ic("save", 16)} Enregistrer</a></aside>')
write('chiffrage-editor__1366', D('Éditeur de devis', 'Youssef El Amrani', 'directeur', 'calc',
      '<div class="crumb"><span>Chiffrage</span>' + ic('chev', 14) + '<span>SL-2026-0111</span>' + ic('chev', 14) + '<b>Devis Garage</b></div>'
      '<div class="rhead"><div><h1 style="font-size:26px">Devis garage · DV-0111</h1><div class="sub"><span>Skoda Octavia · 89190-W-41 · 115 110 km</span><span>Tahiri Rachid · RMA</span><span>12/12/2026</span><span><a href="#">Toutes les informations ▾</a></span></div></div>'
      f'<div class="hbtns"><a class="btn sec" href="#">{ic("swap", 16)} Comparer</a><a class="btn sec" href="#">{ic("refresh", 16)} Ré-extraire</a></div></div>'
      f'<div class="estrip">{ic("alert", 16)} À compléter : 6 vétustés, 1 quantité et 1 TVA (cases en rouge).</div>'
      f'<div class="ecols">{ed_table}{ed_sum}</div>'))


def lcard(op, des, typ, q, pu, vet):
    tot = (q or 0) * pu
    v = f'{vet} %' if vet else '<span class="inp2 miss" style="min-width:0">à saisir</span>'
    qv = q if q else '<span class="inp2 miss" style="min-width:0">à saisir</span>'
    return (f'<div class="lcard"><div class="ctop"><span class="op{" rep" if op == "Réparation" else ""}">{op}</span><span style="font-size:12.5px;color:var(--ink3)">{typ}</span></div>'
            f'<div class="nm">{E(des)}</div><div class="g"><div><span>Qté × P.U. HT</span><b>{qv} × {money(pu)}</b></div><div><span>Vétusté</span><b>{v}</b></div><div><span>TTC</span><b>{money(tot * 1.2)}</b></div></div></div>')


write('chiffrage-editor__390', PH('Devis garage', 'Hamza Alaoui', 'Chiffrage',
      '<div style="color:var(--ink2);font-size:13.5px;margin-bottom:10px"><span class="mono">SL-2026-0111</span> · DV-0111 · Skoda Octavia · 89190-W-41</div>'
      f'<div class="estrip">{ic("alert", 16)} 8 champs à compléter</div>' + ''.join(lcard(*l) for l in LINES)
      + f'<a class="btn sec" href="#" style="width:100%;justify-content:center;margin-bottom:70px">{ic("plus", 16)} Ajouter une ligne</a>'
      '<div class="sbar"><div><span>Garage TTC · accordé 0,00</span><b>8 952,00 DHS</b></div><a class="btn pri" href="#">Enregistrer</a></div>'))

# ───────────────────────── Nouveau dossier ─────────────────────────
dlg = ('<div class="dlg" role="dialog" aria-label="Nouveau dossier"><div class="dh"><div><h2>Nouveau dossier</h2><p>Trois champs suffisent pour créer le dossier ; le reste se complète dans le dossier.</p></div>'
       f'<span style="color:var(--ink3)">{ic("x", 20)}</span></div><div class="db">'
       '<div class="g2"><div class="fld"><label>Réf. dossier <i>*</i></label><div class="in focus f">SL-2026-0126</div></div>'
       f'<div class="fld"><label>Compagnie <i>*</i></label><div class="in">Choisir une compagnie {ic("chevd", 16)}</div></div></div>'
       '<div class="fld"><label>Le cabinet intervient comme</label><div class="seg full"><span class="on">1er expert</span><span>2ème expert</span><span>Arbitre</span></div></div>'
       '<div class="grp">1er expert</div><div class="g2"><div class="fld"><label>Nom complet <i>*</i></label><div class="in">Nom de l’expert</div></div>'
       '<div class="fld"><label>Téléphone</label><div class="in">+212 6XX XX XX XX</div></div><div class="fld"><label>Email</label><div class="in">nom@exemple.ma</div></div>'
       f'<div class="fld"><label>Compagnie</label><div class="in">— {ic("chevd", 16)}</div></div></div>'
       f'<div class="fold"><div>Autres experts<span>Facultatif · peut se faire plus tard dans le dossier</span></div>{ic("chevd", 18)}</div></div>'
       '<div class="df"><a class="btn sec" href="#">Annuler</a><a class="btn pri" href="#">Créer le dossier</a></div></div>')
write('nouveau-dossier__1366', D('Nouveau dossier', 'Youssef El Amrani', 'directeur', 'folder',
      '<div style="filter:blur(1.5px);opacity:.6"><header class="head"><div><h1>Dossiers</h1><p>23 à traiter</p></div></header>' + doss_table(BY_AGE, 6) + '</div>'
      '<div class="dim"></div><div style="position:absolute;inset:0;z-index:3">' + dlg + '</div>'))
write('nouveau-dossier__390', PH('Nouveau dossier', 'Youssef El Amrani', 'Travail',
      '<div class="fld"><label>Réf. dossier <i>*</i></label><div class="in focus f">SL-2026-0126</div></div>'
      f'<div class="fld"><label>Compagnie <i>*</i></label><div class="in">Choisir une compagnie {ic("chevd", 16)}</div></div>'
      '<div class="fld"><label>Le cabinet intervient comme</label><div class="seg full"><span class="on">1er expert</span><span>2ème</span><span>Arbitre</span></div></div>'
      '<div class="grp">1er expert</div><div class="fld"><label>Nom complet <i>*</i></label><div class="in">Nom de l’expert</div></div>'
      '<div class="fld"><label>Téléphone</label><div class="in">+212 6XX XX XX XX</div></div>'
      f'<div class="fold"><div>Plus de champs<span>Email, compagnie, autres experts · facultatif</span></div>{ic("chevd", 18)}</div>'
      '<div style="display:flex;gap:10px;margin-top:6px"><a class="btn sec" href="#" style="flex:1;justify-content:center">Annuler</a><a class="btn pri" href="#" style="flex:2;justify-content:center">Créer le dossier</a></div>'))
