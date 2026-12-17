import datetime, html
E=html.escape
PEOPLE=[['Mohammed','Benjelloun'],['Fatima Zahra','El Idrissi'],['Abdelkader','Lahlou'],['Khadija','Sefrioui'],['Hicham','Ouazzani'],['Imane','Kettani'],['Said','Benkirane'],['Meryem','Squalli'],['Anas','El Fassi'],['Laila','Bennis'],['Rachid','Tahiri'],['Sanaa','Guessous'],['Yassine','Cherkaoui'],['Houda','Benabdallah'],['Mustapha','Amrani'],['Nawal','Belhaj'],['Driss','Lamrani'],['Zineb','Filali'],['Adil','Sqalli'],['Samira','Hajji'],['Othmane','Berrada'],['Ghita','Benmoussa'],['Tarik','Zniber'],['Asmae','Mernissi'],['Jamal','Naciri']]
VEH=[['Dacia','Logan'],['Renault','Clio 4'],['Peugeot','208'],['Hyundai','Accent'],['Volkswagen','Golf 7'],['Toyota','Corolla'],['Kia','Picanto'],['Dacia','Duster'],['Fiat','Tipo'],['Citroën','C-Elysée'],['Skoda','Octavia'],['Mercedes','Classe C']]
PLAN=[('Création dossier',0),('Création dossier',1),('Planification programmée avant',2),('Planification programmée avant',3),('Planification programmée avant',3),('Planification expertise avant',6),('Planification programmée en cours',9),('Planification expertise en cours',12),('Planification programmée après',20),('Planification expertise après',24),('Chiffrage en cours',7),('Chiffrage en cours',8),('Chiffrage en cours',10),('Chiffrage en cours',5),('Accord',14),('Accord',16),("Proposition d'accord",15),('2ème accord',21),("2ème proposition d'accord",19),('3ème accord',30),("3ème proposition d'accord",27),('Accord envoyé',33),('Accord envoyé',40),('Accord envoyé',45),('Réforme',26)]
OBS=['Assuré joint par téléphone, RDV confirmé.','Véhicule immobilisé au garage, photos avant à prendre.','Devis garage reçu, en attente du chiffrage.','Assuré injoignable, deuxième appel prévu demain matin.','Accord transmis à la compagnie pour validation.']
CIE=['Wafa Assurance','RMA','Sanlam']
today=datetime.date(2026,12,17)
rows=[]
for i,(st,age) in enumerate(PLAN):
    if i in (22,23): continue
    rows.append(dict(ref=f'SL-2026-{101+i:04d}',nom=f'{PEOPLE[i][1]} {PEOPLE[i][0]}',st=st,age=age,obs=OBS[i%5],cie=CIE[i%3],
      date=(today-datetime.timedelta(days=age)).strftime('%d/%m/%Y'),plate=f"{10000+((i*7919)%89999):05d}-{'ABDHWE'[i%6]}-{[6,1,26,33,41,7][i%6]}",veh=' '.join(VEH[i%12]),i=i))
rows.sort(key=lambda r:(r['age'],-r['i']))  # newest first like the app (ties: as shown)
# fix tie order to match screenshot: 105 before 104
FAM={'neutral':('#ece9e3','#3d4a5c'),'info':('#e2ebf7','#1d4b86'),'warn':('#fbefd3','#714800'),'ok':('#dcf0e3','#1a6338'),'bad':('#fae2de','#962a1d')}
def fam(st):
    if st.startswith('Planification'): return 'info'
    if st.startswith('Chiffrage'): return 'warn'
    if st=='Réforme': return 'bad'
    if 'proposition' in st.lower() or st=='Création dossier': return 'neutral'
    return 'ok'
ICONS=['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z','M12 20a8 8 0 1 0-8-8M12 12l4-4','M3 7h7l2 2h9v10H3z','M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4','M4 5h7v14H4zM13 5h7v14h-7z','M5 21V5l7-2 7 2v16M9 9h6M9 13h6M9 17h6','M7 3h10v18H7zM10 7h4M10 11h4M10 15h4','M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M16 11l2 2 4-4']
def svg(d,c,s=20): return f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="{d}"></path></svg>'
INK='#16202f';INK2='#415064';INK3='#566275';PRI='#186260';HAIR='#e3ded5'
def page(v):
    dense=v=='C'; white=v=='B'
    bg='#ffffff' if white else '#f4f1ea'
    card='#ffffff' if white else '#fefdfb'
    rim='none' if white else 'inset 0 1px 0 rgba(255,255,255,.9), 0 1px 2px rgba(22,32,47,.06), 0 6px 20px rgba(22,32,47,.05)'
    cardbord=f'1px solid {HAIR}'
    rowh=36 if dense else (52 if white else 48)
    fs=13 if dense else 14
    n=18 if dense else (10 if white else 12)
    cols=[('Réf. expert','13%'),('Assuré','17%'),('Statut','19%'),('Observation','27%'),('Ancienneté','9%'),('Création','9%'),('Compagnie','6%')]
    if dense: cols=[('Réf. expert','11%'),('Assuré','15%'),('Matricule','10%'),('Véhicule','11%'),('Statut','17%'),('Observation','17%'),('Ancienneté','7%'),('Création','7%'),('Compagnie','5%')]
    def chip(st):
        b,f=FAM[fam(st)]
        if white:
            return f'<span style="display:inline-flex;align-items:center;gap:7px;font-size:{fs}px;color:{INK}"><span style="width:8px;height:8px;border-radius:99px;background:{f};flex:none"></span>{E(st)}</span>'
        return f'<span style="display:inline-block;padding:3px 9px;border-radius:99px;background:{b};color:{f};font-size:{fs-1}px;font-weight:500;white-space:nowrap">{E(st)}</span>'
    def age(a):
        late=a>=7
        col='#a3271b' if late else INK2
        w=600 if late else 400
        lab='<span style="display:block;font-size:11.5px;color:#a3271b;font-weight:500">en retard</span>' if late and not dense else ''
        return f'<span style="color:{col};font-weight:{w};font-variant-numeric:tabular-nums">{a} j</span>{lab}'
    td=lambda x,extra='':f'<td style="height:{rowh}px;padding:0 {10 if dense else 14}px;border-bottom:1px solid {HAIR};font-size:{fs}px;color:{INK};white-space:nowrap;{extra}">{x}</td>'
    head=''.join(f'<th scope="col" style="width:{w};text-align:{"right" if h in ("Ancienneté",) else "left"};padding:0 {10 if dense else 14}px;height:{40 if dense else 44}px;font-size:12px;font-weight:500;color:{INK3};border-bottom:1px solid {HAIR};white-space:nowrap">{h}{" ↓" if h=="Création" else ""}</th>' for h,w in cols)
    body=''
    for r in rows[:n]:
        cells=[td(f'<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;font-size:{fs-1}px">{r["ref"]}</span>'),td(E(r['nom']))]
        if dense: cells+=[td(f'<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;color:{INK2}">{r["plate"]}</span>'),td(E(r['veh']),f'color:{INK2}')]
        cells+=[td(chip(r['st'])),td(f'<span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:{160 if dense else (300 if white else 330)}px">{E(r["obs"])}</span>',f'color:{INK2}'),td(age(r['age']),'text-align:right;line-height:1.2'),td(r['date'],f'color:{INK2};font-variant-numeric:tabular-nums'),td(E(r['cie'].replace(' Assurance','')),f'color:{INK2}')]
        body+='<tr>'+''.join(cells)+'</tr>\n'
    side=''.join(f'<a href="#" aria-label="Section {k+1}" style="display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:10px;{"background:#d4ede8;" if k==2 and not white else ("background:#e9e5dd;" if k==2 else "")}">{svg(d,PRI if k==2 else INK3)}</a>' for k,d in enumerate(ICONS))
    kpis=[('À traiter','23','sans note d’honoraire',INK),('En retard','16','à traiter depuis ≥ 7 j','#a3271b'),('Créés aujourd’hui','1','17 déc.',INK),('Total','25','tous statuts',INK)]
    if white:
        kp=''.join(f'<div style="padding:4px 28px 4px {0 if k==0 else 28}px;{"border-left:1px solid "+HAIR+";" if k else ""}"><div style="font-size:13px;color:{INK3}">{a}</div><div style="font-size:40px;font-weight:600;color:{c};line-height:1.1;margin-top:6px;font-variant-numeric:tabular-nums">{b}</div><div style="font-size:13px;color:{INK3};margin-top:2px">{d}</div></div>' for k,(a,b,d,c) in enumerate(kpis))
        kblock=f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:20px 0;border-top:1px solid {HAIR};border-bottom:1px solid {HAIR}">{kp}</div>'
    elif dense:
        kp=''.join(f'<div style="background:{card};border:{cardbord};border-radius:12px;box-shadow:{rim};padding:12px 16px;display:flex;align-items:baseline;gap:10px"><span style="font-size:24px;font-weight:600;color:{c};font-variant-numeric:tabular-nums">{b}</span><span style="font-size:13px;color:{INK2}">{a} <span style="color:{INK3}">· {d}</span></span></div>' for a,b,d,c in kpis)
        kblock=f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px">{kp}</div>'
    else:
        kp=''.join(f'<div style="background:{card};border:{cardbord};border-radius:14px;box-shadow:{rim};padding:16px 18px"><div style="font-size:13px;color:{INK3}">{a}</div><div style="font-size:36px;font-weight:600;color:{c};line-height:1.1;margin-top:8px;font-variant-numeric:tabular-nums">{b}</div><div style="font-size:12.5px;color:{INK3};margin-top:4px">{d}</div></div>' for a,b,d,c in kpis)
        kblock=f'<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px">{kp}</div>'
    btn=lambda t,prim:f'<button type="button" style="height:40px;padding:0 16px;border-radius:10px;font:{"600" if prim else "500"} 14px Inter,sans-serif;{"background:"+PRI+";color:#fefdfb;border:1px solid "+PRI+";box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 2px rgba(22,32,47,.12)" if prim else "background:"+card+";color:"+INK+";border:1px solid "+HAIR+";box-shadow:"+("none" if white else "inset 0 1px 0 #fff,0 1px 2px rgba(22,32,47,.06)")}">{t}</button>'
    seg=''.join(f'<button type="button" style="height:{32 if dense else 36}px;padding:0 14px;border-radius:8px;border:0;font:500 {13 if dense else 14}px Inter,sans-serif;color:{INK if k==0 else INK2};background:{(card if k==0 else "transparent")};box-shadow:{"0 1px 2px rgba(22,32,47,.12)" if k==0 else "none"}">{t} <span style="color:{INK3};font-weight:500">{c}</span></button>' for k,(t,c) in enumerate([('À traiter',23),('Tous',25)]))
    segtrack=f'<div style="display:inline-flex;gap:2px;padding:3px;border-radius:11px;background:{"#f1eee8" if white else "#e9e5dd"}">{seg}</div>'
    per=''.join(f'<button type="button" style="height:36px;padding:0 12px;border:0;border-radius:8px;background:transparent;font:500 13px Inter,sans-serif;color:{INK2}">{t}</button>' for t in ['Jour','Semaine','Mois','Personnalisé'])
    inp=lambda ph,w:f'<label style="display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:10px;border:1px solid {HAIR};background:{card};width:{w};box-sizing:border-box">{svg("M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",INK3,16)}<input aria-label="{ph}" placeholder="{ph}" style="border:0;outline:0;background:transparent;font:14px Inter,sans-serif;color:{INK};width:100%"></label>'
    filt=f'<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">{inp("Rechercher (réf., assuré, plaque…)","300px")}{btn("Vues",False)}<div style="display:inline-flex;padding:2px;border-radius:10px;background:{"#f1eee8" if white else "#e9e5dd"}">{per}</div><span style="font-size:13px;color:{INK3}">Du</span>{btn("Début",False)}<span style="font-size:13px;color:{INK3}">au</span>{btn("Fin",False)}<span style="flex:1"></span>{btn("Affichage",False)}</div>'
    tbl=f'<table class="t" style="width:100%;font-family:Inter,sans-serif"><thead><tr>{head}</tr></thead><tbody>\n{body}</tbody></table>'
    tablebox=(f'<div style="overflow-x:auto">{tbl}</div>' if white else f'<div style="background:{card};border:{cardbord};border-radius:14px;box-shadow:{rim};overflow-x:auto">{tbl}</div>')
    foot=f'<div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:{INK3};padding:4px 2px">{"Lignes affichées : "+str(n)+" sur 23" } <span>Page 1 / {2 if dense else 2}</span></div>'
    title=('<h1 style="margin:0;font:600 %spx/1.05 Outfit,Inter,sans-serif;color:%s">Dossiers</h1>'%(36 if white else (26 if dense else 32),INK))
    sub=f'<p style="margin:6px 0 0;font-size:{13 if dense else 14}px;color:{INK3}">Gérer et suivre tous les dossiers de sinistres</p>'
    gap=16 if dense else 24
    return f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Dossiers — direction {v}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Outfit:wght@600&amp;display=swap">
<style>
body{{margin:0}}
a{{color:{PRI}}}a:hover{{color:#0f4442}}
.t{{border-collapse:separate;border-spacing:0;overflow:clip}}
.t tbody tr:last-child td{{border-bottom:0}}
.t tbody tr:hover td{{background:{"#f7f5f0" if not white else "#faf8f4"}}}
</style>
</helmet>
<div style="min-height:1160px;background:{bg};font-family:Inter,system-ui,sans-serif;color:{INK};display:flex;flex-wrap:wrap">
<nav aria-label="Navigation principale" style="flex:0 0 72px;background:{"#f4f1ea" if white else bg};{"border-right:1px solid "+HAIR+";" if white else "border-right:1px solid "+HAIR+";"}display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 0">
<div style="font:600 24px Outfit,serif;color:{INK};height:44px;display:flex;align-items:center">SL</div>
{side}
</nav>
<div style="flex:999 1 560px;min-width:0;display:flex;flex-direction:column">
<header style="height:{52 if dense else 60}px;display:flex;align-items:center;justify-content:flex-end;gap:12px;padding:0 24px;border-bottom:1px solid {HAIR};background:{"#ffffff" if white else bg}">
{inp("Réf., plaque, assuré, page…","280px")}
<button type="button" aria-label="Notifications" style="width:40px;height:40px;border-radius:10px;border:1px solid {HAIR};background:{card};display:flex;align-items:center;justify-content:center">{svg(ICONS[3],INK2,18)}</button>
<button type="button" style="display:flex;align-items:center;gap:8px;height:40px;padding:0 12px 0 6px;border-radius:99px;border:1px solid {HAIR};background:{card};font:500 14px Inter,sans-serif;color:{INK}"><span style="width:28px;height:28px;border-radius:99px;background:#e9e5dd;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600">YE</span>Youssef El Amrani</button>
</header>
<main style="padding:{20 if dense else 32}px {24 if dense else 32}px 32px;display:flex;flex-direction:column;gap:{gap}px;max-width:1300px;box-sizing:border-box;width:100%">
<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;justify-content:space-between">
<div>{title}{sub}</div>
<div style="display:flex;gap:10px">{btn("Rappeler",False)}{btn("Nouveau dossier",True)}</div>
</div>
<div>{segtrack}</div>
{kblock}
{filt}
{tablebox}
{foot}
</main>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1366,"height":1160}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
import sys
names={'A':'A-Calme','B':'B-Blanc','C':'C-Dense'}
for v in sys.argv[1:]:
    open(f''+__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'project')+'/{names[v]}.dc.html','w').write(page(v))
    print(v, len(page(v)))
print([ (r['ref'],r['age']) for r in rows[:6]])
