# Batch 2 of the "every screen" rework (runs after b1.py inside build.py).
# Utilisateurs, fiche utilisateur, Compagnies, Jours fériés, Tampons, Login, menu, mission terrain (phone).

CSS_B2 = """
.ucell{display:flex;align-items:center;gap:12px}
.ucell .av{width:34px;height:34px;font-size:12.5px}
.ucell b{font-weight:500;display:block}.ucell span{font-size:12.5px;color:var(--ink3)}
.role{font-size:12.5px;font-weight:500;padding:3px 9px;border-radius:7px;background:#efede8;color:var(--ink2);white-space:nowrap}
.role.r-dir{background:#e8e4f4;color:#4a3d84}.role.r-ges{background:var(--bluebg);color:var(--blue)}.role.r-chi{background:var(--amberbg);color:var(--amber)}.role.r-ter{background:var(--tint);color:var(--teal-d)}
.cies{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.cie{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px}
.cie .t{display:flex;align-items:center;gap:12px}
.cie .lg{width:44px;height:44px;border-radius:12px;background:#f1eee7;display:grid;place-items:center;font:600 15px Outfit;color:var(--ink2)}
.cie h3{font:600 19px Outfit}
.cie .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:18px 0 16px}
.cie .nums b{display:block;font:600 26px Outfit}.cie .nums span{font-size:12.5px;color:var(--ink3)}
.cie .nums .red b{color:var(--red)}
.cie .acts{display:flex;gap:8px;border-top:1px solid var(--line2);padding-top:14px}
.uhead{display:flex;align-items:center;gap:16px;margin-bottom:18px}
.uhead .av{width:56px;height:56px;font-size:19px}
.uhead h1{font:600 28px Outfit}
.uhead .sub{color:var(--ink3);font-size:13.5px;margin-top:3px}
.form{padding:6px 20px 18px}
.sites{display:flex;gap:8px;flex-wrap:wrap}
.sites span{border:1px solid var(--line);border-radius:99px;padding:6px 12px;font-size:13.5px;color:var(--ink2);background:#fff}
.sites span.on{border-color:var(--teal);color:var(--teal-d);background:var(--tint);font-weight:500}
.danger{border:1px solid #ecc7c1;border-radius:16px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:16px;background:#fff;margin-top:16px}
.danger b{font-weight:600}.danger p{font-size:13px;color:var(--ink3)}
.btn.red{background:#fff;border:1px solid #e2a59c;color:var(--red)}
.hol{display:grid;grid-template-columns:64px 1fr auto;align-items:center;gap:12px;padding:10px 20px;border-top:1px solid var(--line2)}
.hol .dt{font:600 15px Outfit;text-align:center;line-height:1.1}.hol .dt small{display:block;font:500 11.5px Inter;color:var(--ink3)}
.hol b{font-weight:500}
.cal{padding:4px 20px 18px}
.cal .mh{display:flex;justify-content:space-between;align-items:center;font:600 15px Outfit;margin-bottom:8px}
.cal .gr{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:13px}
.cal .gr span{padding:6px 0;border-radius:8px}
.cal .gr .h{color:var(--ink3);font-size:11.5px}
.cal .gr .o{color:var(--ink4)}
.cal .gr .t{outline:1.5px solid var(--teal);font-weight:600}
.cal .gr .f{background:var(--amberbg);color:var(--amber);font-weight:600}
.empty{margin:0 20px 20px;border:1.5px dashed var(--line);border-radius:14px;padding:28px;text-align:center;color:var(--ink3);font-size:13.5px}
.empty b{display:block;color:var(--ink);font:600 16px Outfit;margin:8px 0 4px}
.login{min-height:100vh;display:grid;grid-template-columns:1fr 1fr}
.login .brand{background:var(--teal-d);color:#fff;padding:56px;display:flex;flex-direction:column;justify-content:space-between}
.login .brand .lg{font:600 30px Outfit;letter-spacing:.02em}
.login .brand h2{font:600 40px/1.15 Outfit;max-width:440px}
.login .brand p{color:#bfe0da;margin-top:14px;font-size:15px}
.login .brand small{color:#8fc4bb;font-size:13px}
.login .formw{display:grid;place-items:center;background:var(--bg)}
.login .card{width:400px}
.login h1{font:600 30px Outfit}
.login .card>p{color:var(--ink3);margin:6px 0 26px}
.login .fld .in{height:48px}
.pwd{display:flex;justify-content:space-between;align-items:center}
.menu{position:absolute;right:28px;top:60px;width:280px;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px rgba(20,20,20,.16);overflow:hidden;z-index:5}
.menu .mh{display:flex;gap:12px;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line2)}
.menu .mh b{font-weight:600;display:block}.menu .mh span{font-size:12.5px;color:var(--ink3)}
.menu .mi{display:flex;align-items:center;gap:12px;padding:11px 16px;font-size:14px;color:var(--ink)}
.menu .mi.sep{border-top:1px solid var(--line2)}
.menu .mi.out{color:var(--red)}
.menu .theme{display:flex;background:#f1eee7;border-radius:9px;padding:3px;margin-left:auto}
.menu .theme span{padding:3px 9px;border-radius:7px;font-size:12.5px;color:var(--ink3)}
.menu .theme span.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(40,30,10,.12)}
.sheet{position:fixed;bottom:0;width:390px;background:#fff;border-radius:20px 20px 0 0;padding:8px 0 28px;z-index:5;box-shadow:0 -10px 30px rgba(0,0,0,.12)}
.sheet .grab{width:40px;height:4px;border-radius:9px;background:#d9d5cc;margin:4px auto 10px}
.sheet .menu{position:static;width:auto;border:0;box-shadow:none;border-radius:0}
.sheet .menu .mi{padding:14px 20px;font-size:15px}.sheet .menu .mh{padding:12px 20px 14px}
.mhero{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px}
.mhero .row1{display:flex;gap:14px;align-items:flex-start}
.mhero .tbox{background:var(--teal);color:#fff;border-radius:12px;text-align:center;padding:8px 10px;min-width:64px}
.mhero .tbox b{display:block;font:600 20px Outfit}.mhero .tbox span{font-size:11.5px;opacity:.85}
.mhero .acts{display:grid;grid-template-columns:1fr 1fr 48px;gap:8px;margin-top:14px}
.mhero .acts .btn{justify-content:center;height:44px;padding:0 10px}
.vsteps{background:#fff;border:1px solid var(--line);border-radius:16px;margin-top:14px;overflow:hidden}
.vs{display:grid;grid-template-columns:30px 1fr auto;gap:2px 12px;align-items:center;padding:14px 16px;border-top:1px solid var(--line2)}
.vs:first-child{border-top:0}
.vs .k{width:28px;height:28px;border-radius:99px;display:grid;place-items:center;font-weight:600;font-size:13px;background:#f1eee7;color:var(--ink3)}
.vs.cur .k{background:var(--teal);color:#fff}
.vs b{font-weight:600}.vs .d{grid-column:2/4;font-size:13px;color:var(--ink3)}
.loginm .card>p{color:var(--ink3);margin:6px 0 22px}.loginm h1{font:600 28px Outfit}
.slots{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:0 16px 16px}
.slots i{aspect-ratio:1;border:1.5px dashed #d9d4c9;border-radius:10px;display:grid;place-items:center;color:var(--ink4);font-style:normal;font-size:11px;text-align:center;line-height:1.2;padding:4px}
.bigcta{position:fixed;left:0;bottom:72px;width:390px;padding:10px 16px;background:linear-gradient(to top,var(--bg) 70%,transparent)}
.bigcta .btn{width:100%;justify-content:center;height:52px;font-size:16px;border-radius:14px}
"""


def D2(title, user, role, active, body):
    return desktop(title, user, role, active, body).replace(CSS_LIST_MARK, CSS_LIST + CSS_B1 + CSS_B2)


def PH2(title, user, tab, body):
    return phone(title, user, tab, body).replace(CSS_LIST_MARK, CSS_LIST + CSS_B1 + CSS_B2)


def ini(n):
    return ''.join(w[0] for w in n.split()[:2])


# ───────────────────────── Utilisateurs ─────────────────────────
USERS = [('Youssef El Amrani', 'youssef.el.amrani@sl-auto.app', 'Directeur', 'r-dir', '—', 'aujourd’hui 18:23'),
         ('Salma Bennani', 'salma.bennani@sl-auto.app', 'Gestionnaire', 'r-ges', '—', ''),
         ('Karim Tazi', 'karim.tazi@sl-auto.app', 'Gestionnaire', 'r-ges', '—', ''),
         ('Hamza Alaoui', 'hamza.alaoui@sl-auto.app', 'Chiffreur', 'r-chi', '—', ''),
         ('Nadia Chraibi', 'nadia.chraibi@sl-auto.app', 'Chiffreur', 'r-chi', '—', ''),
         ('Omar Idrissi', 'omar.idrissi@sl-auto.app', 'Agent de terrain', 'r-ter', 'Casablanca', ''),
         ('Mehdi Berrada', 'mehdi.berrada@sl-auto.app', 'Agent de terrain', 'r-ter', 'Rabat', ''),
         ('Rachid Fassi Fihri', 'rachid.fassi.fihri@sl-auto.app', 'Agent de terrain', 'r-ter', 'Fès', '')]
ROLE_CHIPS = [('Tous', '8', True, False), ('Direction', '1', False, False), ('Gestionnaires', '2', False, False), ('Chiffreurs', '2', False, False), ('Agents de terrain', '3', False, False)]
utab = ''.join(f'<tr><td><div class="ucell"><span class="av">{ini(n)}</span><div><b>{E(n)}</b><span>{E(m)}</span></div></div></td>'
               f'<td><span class="role {c}">{E(r)}</span></td><td class="{"mut" if z == "—" else ""}">{E(z)}</td><td>Toutes</td>'
               f'<td><span class="tag green">Actif</span></td><td class="more">{ic("more")}</td></tr>' for n, m, r, c, z, l in USERS)
write('utilisateurs__1366', D2('Utilisateurs', 'Youssef El Amrani', 'directeur', 'users',
      '<header class="head"><div><h1>Utilisateurs</h1><p>8 comptes actifs · cliquez un nom pour ses accès et son activité</p></div>'
      f'<a class="btn pri" href="#">{ic("plus", 16)} Ajouter un utilisateur</a></header>'
      '<div class="filters">' + fchips(ROLE_CHIPS) + '<div style="flex:1"></div>' + search('Nom ou email', 260) + '</div>'
      '<section class="panel"><table class="lt"><thead><tr><th>Nom</th><th>Rôle</th><th>Site</th><th>Compagnies</th><th>Statut</th><th></th></tr></thead>'
      f'<tbody>{utab}</tbody></table><div class="pager"><span>Le formulaire d’ajout s’ouvre dans un panneau, la liste reste visible</span><span></span></div></section>'))
write('utilisateurs__390', PH2('Utilisateurs', 'Youssef El Amrani', 'Admin',
      '<div class="psearch">' + ic('search', 18) + ' Nom ou email</div>' + fchips(ROLE_CHIPS)
      + '<section class="panel">' + ''.join(f'<div class="row"><span class="av">{ini(n)}</span><div class="who"><b>{E(n)}</b><span>{E(r)}{" · " + z if z != "—" else ""}</span></div>'
                                           f'<span class="chev">{ic("chev", 18)}</span></div>' for n, m, r, c, z, l in USERS) + '</section>'
      + f'<a class="fab" href="#">{ic("plus", 18)} Ajouter</a>'))

# ───────────────────────── Fiche utilisateur ─────────────────────────
fld = lambda l, v, f=True: f'<div class="fld"><label>{l}</label><div class="in{" f" if f else ""}">{v}</div></div>'
prof_main = ('<section class="panel"><div class="ftabs"><span class="on">Profil</span><span>Accès aux pages</span><span>Dossiers</span><span>Activité</span></div><div class="form" style="padding-top:18px">'
             '<div class="g2">' + fld('Prénom', 'Youssef') + fld('Nom', 'El Amrani') + fld('Email', 'youssef.el.amrani@sl-auto.app') + fld('Téléphone', '+212 6 00 00 00 00', False)
             + fld('Rôle', f'Directeur {ic("chevd", 16)}') + fld('Statut', f'Actif {ic("chevd", 16)}') + '</div>'
             '<div class="fld"><label>Compagnies</label><div class="sites"><span class="on">Toutes les compagnies</span><span>Wafa Assurance</span><span>RMA</span><span>Sanlam</span></div></div>'
             '<div class="fld"><label>Sites (facultatif)</label><div class="sites"><span>Casablanca</span><span>Rabat</span><span>Fès</span></div></div>'
             '</div><div class="pfoot"><span>Aucune modification</span><a class="btn pri sm" href="#" style="opacity:.45">Enregistrer</a></div></section>')
prof_side = ('<div class="stack"><section class="panel"><div class="ph"><div><h3>Mot de passe</h3><p>Le mot de passe n’est jamais affiché</p></div></div>'
             '<div style="padding:0 20px 18px"><a class="btn sec" href="#">Définir un nouveau mot de passe</a></div></section>'
             '<section class="panel"><div class="ph"><div><h3>Accès aux pages</h3><p>Ceux du rôle Directeur · 12 pages · aucune exception</p></div></div>'
             '<div style="padding:0 20px 18px"><a href="#">Ajouter une exception</a></div></section>'
             '<section class="panel"><div class="ph"><div><h3>Compte</h3></div></div><div class="kv" style="grid-template-columns:1fr 1fr;padding-top:0">'
             '<div><span>Créé le</span><b>19 août 2026</b></div><div><span>Dernière connexion</span><b>aujourd’hui 18:23</b></div></div></section></div>')
write('profil__1366', D2('Youssef El Amrani', 'Youssef El Amrani', 'directeur', 'users',
      '<div class="crumb"><span>Utilisateurs</span>' + ic('chev', 14) + '<b>Youssef El Amrani</b></div>'
      '<div class="uhead"><span class="av">YE</span><div><h1>Youssef El Amrani</h1><div class="sub"><span class="role r-dir">Directeur</span> &nbsp;<span class="tag green">Actif</span> &nbsp;mêmes droits que l’Admin</div></div></div>'
      f'<div class="cols">{prof_main}{prof_side}</div>'
      '<div class="danger"><div><b>Supprimer cet utilisateur</b><p>Le compte est retiré ; son historique et ses étapes de dossier restent.</p></div><a class="btn red" href="#">Supprimer…</a></div>'))
write('profil__390', PH2('Utilisateur', 'Youssef El Amrani', 'Admin',
      '<div class="uhead"><span class="av">YE</span><div><h1 style="font-size:22px">Youssef El Amrani</h1><div class="sub"><span class="role r-dir">Directeur</span> &nbsp;<span class="tag green">Actif</span></div></div></div>'
      '<div class="seg" style="margin-bottom:14px"><span class="on">Profil</span><span>Accès</span><span>Activité</span></div>'
      + fld('Prénom', 'Youssef') + fld('Nom', 'El Amrani') + fld('Email', 'youssef.el.amrani@sl-auto.app') + fld('Rôle', f'Directeur {ic("chevd", 16)}')
      + '<div class="fld"><label>Compagnies</label><div class="sites"><span class="on">Toutes</span><span>Wafa</span><span>RMA</span><span>Sanlam</span></div></div>'
      + '<div class="fld"><label>Sites</label><div class="sites"><span>Casablanca</span><span>Rabat</span><span>Fès</span></div></div>'
      + accordion('Mot de passe et compte', 'créé le 19 août 2026', [('Définir un nouveau mot de passe', ''), ('Supprimer l’utilisateur', '')])))

# ───────────────────────── Compagnies ─────────────────────────
CIES = [('Wafa Assurance', 'WA', 9, 7, 3), ('RMA', 'R', 7, 4, 2), ('Sanlam', 'S', 7, 5, 3)]
cards = ''.join(f'<article class="cie"><div class="t"><span class="lg">{lg}</span><div><h3>{n}</h3><span style="font-size:13px;color:var(--ink3)">toutes natures · Automobile</span></div></div>'
                f'<div class="nums"><div><b>{c}</b><span>en cours</span></div><div class="red"><b>{r}</b><span>en retard</span></div><div><b>{a}</b><span>en accord</span></div></div>'
                f'<div class="acts"><a class="btn sec sm" href="#">Voir les dossiers</a><a class="btn ghost sm" href="#">Attribuer</a><span style="flex:1"></span><span class="more" style="align-self:center">{ic("more")}</span></div></article>'
                for n, lg, c, r, a in CIES)
write('compagnies__1366', D2('Compagnies', 'Youssef El Amrani', 'directeur', 'building',
      '<header class="head"><div><h1>Compagnies</h1><p>3 partenaires · 23 dossiers en cours, dont 16 en retard</p></div>'
      f'<a class="btn pri" href="#">{ic("plus", 16)} Nouvelle compagnie</a></header><div class="cies">{cards}</div>'))
write('compagnies__390', PH2('Compagnies', 'Youssef El Amrani', 'Admin',
      '<div class="seg" style="margin-bottom:14px;overflow:auto"><span>Utilisateurs</span><span class="on">Compagnies</span><span>Tampons</span><span>Fériés</span></div>'
      + '<section class="panel">' + ''.join(f'<div class="row"><span class="av" style="border-radius:10px;background:#f1eee7;color:var(--ink2)">{lg}</span><div class="who"><b>{n}</b><span>{c} en cours</span></div>'
                                           f'<div class="age red">{r}<small>en retard</small></div><span class="chev">{ic("chev", 18)}</span></div>' for n, lg, c, r, a in CIES) + '</section>'))

# ───────────────────────── Jours fériés ─────────────────────────
HOL = [('1', 'janv.', 'Jeudi', 'Nouvel An'), ('11', 'janv.', 'Dimanche', ''), ('1', 'mai', 'Vendredi', ''), ('30', 'juil.', 'Jeudi', ''), ('14', 'août', 'Vendredi', ''),
       ('20', 'août', 'Jeudi', ''), ('21', 'août', 'Vendredi', ''), ('6', 'nov.', 'Vendredi', ''), ('18', 'nov.', 'Mercredi', '')]
hol_rows = ''.join(f'<div class="hol"><div class="dt">{d}<small>{m}</small></div><div><b>{j} {d} {m} 2026</b></div><span class="tag grey">Passé</span></div>' for d, m, j, _ in HOL)
days = ''.join(f'<span class="h">{x}</span>' for x in ['L', 'M', 'M', 'J', 'V', 'S', 'D']) + '<span class="o">30</span>' + ''.join(
    f'<span class="{"t" if k == 17 else ""}">{k}</span>' for k in range(1, 32)) + ''.join(f'<span class="o">{k}</span>' for k in (1, 2, 3))
jf_verdict = verdict('Aucun jour férié n’est saisi pour 2027.', 'Sans eux, les délais de janvier compteront les jours fériés comme des jours ouvrés. Les 9 dates de 2026 sont passées.',
                     'Importer les jours fériés du Maroc', kind='warn', ic='calendar')
write('jours-feries__1366', D2('Jours fériés', 'Youssef El Amrani', 'directeur', 'calendar',
      '<header class="head"><div><h1>Jours fériés</h1><p>Les délais ne sont pas comptés ces jours-là</p></div><div class="seg"><span>2026 · 9</span><span class="on">2027 · 0</span></div></header>'
      + jf_verdict + '<div class="cols"><section class="panel"><div class="ph"><div><h3>2026</h3><p>9 dates · toutes passées</p></div></div>' + hol_rows + '</section>'
      '<div class="stack"><section class="panel"><div class="ph"><div><h3>Ajouter</h3><p>Une date, une liste ou une capture d’écran</p></div></div>'
      '<div class="seg full" style="margin:0 20px 14px;display:flex"><span class="on">Une date</span><span>Une liste</span><span>Une image</span></div>'
      f'<div class="cal"><div class="mh">{ic("back", 16)} Décembre 2026 {ic("arrow", 16)}</div><div class="gr">{days}</div></div>'
      '<div class="pfoot"><span>Cliquez un jour pour l’ajouter</span><span></span></div></section></div></div>'))
write('jours-feries__390', PH2('Jours fériés', 'Youssef El Amrani', 'Admin',
      '<div class="seg" style="margin-bottom:14px"><span>2026 · 9</span><span class="on">2027 · 0</span></div>' + jf_verdict
      + '<section class="panel"><div class="ph"><h3>2026 · passées</h3></div>' + hol_rows.replace('padding:10px 20px', '') + '</section>'
      + f'<a class="fab" href="#">{ic("plus", 18)} Ajouter</a>'))

# ───────────────────────── Tampons ─────────────────────────
tamp_assign = ''.join(f'<div class="row"><span class="av">{ini(n)}</span><div class="who"><b>{n}</b><span>Chiffreur</span></div><span class="tag amber">Aucun tampon</span>'
                      f'<div class="inp" style="opacity:.5">Choisir un tampon {ic("chevd", 16)}</div></div>' for n in ('Hamza Alaoui', 'Nadia Chraibi'))
write('tampons__1366', D2('Tampons', 'Youssef El Amrani', 'directeur', 'stamp',
      '<header class="head"><div><h1>Tampons</h1><p>Utilisés pour signer les devis et documents générés</p></div>'
      f'<a class="btn pri" href="#">{ic("upload", 16)} Importer des tampons</a></header>'
      + verdict('Les 2 chiffreurs n’ont pas de tampon.', 'Leurs devis générés ne seront pas tamponnés. Importez un tampon par chiffreur, puis assignez-le ci-dessous.', None, kind='warn', ic='stamp')
      + '<div class="cols" style="grid-template-columns:1fr 1fr"><section class="panel"><div class="ph"><div><h3>Tampons enregistrés</h3><p>0 tampon</p></div></div>'
      f'<div class="empty">{ic("stamp", 26)}<b>Aucun tampon</b>Glissez des images ici (PNG, JPG). Le nom du fichier devient le nom du tampon.</div></section>'
      '<section class="panel"><div class="ph"><div><h3>Par chiffreur</h3><p>Disponible après l’import d’un tampon</p></div></div>' + tamp_assign + '</section></div>'))
write('tampons__390', PH2('Tampons', 'Youssef El Amrani', 'Admin',
      verdict('Les 2 chiffreurs n’ont pas de tampon.', 'Leurs devis générés ne seront pas tamponnés.', 'Importer des tampons', kind='warn', ic='stamp')
      + '<section class="panel"><div class="ph"><h3>Par chiffreur</h3></div>' + ''.join(
          f'<div class="row"><span class="av">{ini(n)}</span><div class="who"><b>{n}</b><span>Aucun tampon</span></div><span class="chev">{ic("chev", 18)}</span></div>' for n in ('Hamza Alaoui', 'Nadia Chraibi')) + '</section>'))

# ───────────────────────── Login ─────────────────────────
login_form = ('<div class="card"><h1>Connexion</h1><p>Entrez vos identifiants pour accéder au système.</p>'
              '<div class="fld"><label>Nom complet</label><div class="in focus">Prénom Nom</div></div>'
              f'<div class="fld"><label class="pwd">Mot de passe</label><div class="in">•••••••• <span style="color:var(--ink3)">Afficher</span></div></div>'
              '<a class="btn pri" href="#" style="width:100%;justify-content:center;height:48px;margin-top:6px">Se connecter</a>'
              '<p style="font-size:12.5px;color:var(--ink3);margin-top:16px">Gestionnaires, chiffreurs et agents : un seul appareil connecté à la fois. Les agents de terrain se connectent depuis leur téléphone.</p></div>')
(OUT / 'login__1366.html').write_text(
    f'<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Connexion</title><style>{CSS.replace(CSS_LIST_MARK, CSS_LIST + CSS_B1 + CSS_B2)}</style></head><body>'
    '<div class="login"><section class="brand"><div class="lg">SL <span style="font-weight:400;font-size:15px;letter-spacing:.18em;margin-left:10px">AUTO EXPERTISE</span></div>'
    '<div><h2>Les dossiers d’expertise, du sinistre à la note d’honoraire.</h2><p>Casablanca · Rabat · Fès</p></div><small>Accès réservé à l’équipe du cabinet</small></section>'
    f'<section class="formw">{login_form}</section></div></body></html>', encoding='utf-8')
(OUT / 'login__390.html').write_text(
    f'<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Connexion</title><style>{CSS.replace(CSS_LIST_MARK, CSS_LIST + CSS_B1 + CSS_B2)}</style></head><body>'
    '<div class="phone" style="padding:0"><div style="background:var(--teal-d);color:#fff;padding:48px 24px 28px"><div style="font:600 26px Outfit">SL <span style="font-weight:400;font-size:12px;letter-spacing:.18em;margin-left:6px">AUTO EXPERTISE</span></div>'
    '<div style="font:600 24px/1.2 Outfit;margin-top:28px">Les dossiers d’expertise, du sinistre à la note d’honoraire.</div></div>'
    f'<div style="padding:24px 20px" class="login">{login_form.replace("width:400px", "")}</div></div></body></html>'.replace('class="login"', 'class="loginm"'), encoding='utf-8')

# ───────────────────────── Menu utilisateur ─────────────────────────
menu = ('<div class="menu"><div class="mh"><span class="av">YE</span><div><b>Youssef El Amrani</b><span>Directeur</span></div></div>'
        f'<div class="mi">{ic("users", 18)} Mon compte</div>'
        f'<div class="mi">{ic("dot", 18)} Thème <span class="theme"><span class="on">Clair</span><span>Sombre</span></span></div>'
        f'<div class="mi">{ic("alert", 18)} Signaler un bug</div>'
        f'<div class="mi sep out">{ic("back", 18)} Se déconnecter</div></div>')
write('menu-utilisateur__1366', D2('Menu', 'Youssef El Amrani', 'directeur', 'grid',
      '<div style="opacity:.55">' + head('Bonjour Youssef', 'Jeudi 17 décembre', ['Direction', 'Gestionnaires', 'Chiffreurs', 'Terrain'], 'Direction') + dir_verdict + '</div>' + menu))
write('menu-utilisateur__390', PH2('Tableau de bord', 'Youssef El Amrani', 'Pilotage',
      head('Bonjour Youssef', 'Jeudi 17 décembre') + dir_verdict + '<div class="dim" style="z-index:4"></div>'
      f'<div class="sheet"><div class="grab"></div>{menu}</div>'))

# ───────────────────────── Mission terrain (phone) ─────────────────────────
slots = ''.join(f'<i>{ic("plus", 16)}<br>{s}</i>' for s in ['Avant', 'Arrière', 'Côté G', 'Côté D', 'Chocs', 'Compteur', 'Châssis', '+ autres'])
write('mission-terrain-detail__390', PH2('SL-2026-0104', 'Omar Idrissi', 'Terrain',
      '<div style="margin-bottom:12px"><span class="mono" style="color:var(--ink3)">SL-2026-0104 · visite avant</span><h1 style="font:600 24px Outfit;margin-top:2px">Sefrioui Khadija</h1>'
      '<div style="color:var(--ink2);font-size:13.5px">Wafa Assurance · 33757-H-33</div></div>'
      '<section class="mhero"><div class="row1"><div class="tbox"><b>12:45</b><span>demain</span></div><div><b style="font-weight:600">Casablanca</b>'
      '<div style="font-size:14px;color:var(--ink2)">Résidence Al Andalous, Ain Sebaâ</div><span class="tag grey" style="margin-top:6px">À venir · ven. 18 déc.</span></div></div>'
      f'<div class="acts"><a class="btn sec" href="#">{ic("pin", 16)} Itinéraire</a><a class="btn sec" href="#">Appeler</a><a class="btn sec" href="#">{ic("msg", 16)}</a></div></section>'
      '<div class="vsteps"><div class="vs cur"><span class="k">1</span><b>Arriver sur place</b><span class="tag grey">à faire</span><span class="d">Pointage automatique près de l’adresse, le jour de la visite</span></div>'
      '<div class="vs"><span class="k">2</span><b>Photos</b><span style="grid-column:3;font-weight:600;color:var(--ink)">0 / 30</span><span class="d">Commencez par les vues d’ensemble</span></div>'
      f'<div class="slots">{slots}</div>'
      '<div class="vs"><span class="k">3</span><b>Envoyer</b><span class="tag grey">après les photos</span><span class="d">Les photos partent même sans réseau, dès qu’il revient</span></div></div>'
      + accordion('Pour cette visite', '2 observations nouvelles', [('Observations du gestionnaire', '2 nouvelles'), ('Documents', '0'), ('Réforme', '')])
      + f'<div class="bigcta"><a class="btn pri" href="#">{ic("plus", 18)} Prendre des photos</a></div><div style="height:70px"></div>'))
