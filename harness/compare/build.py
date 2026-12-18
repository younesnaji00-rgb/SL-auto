#!/usr/bin/env python3
"""Build the before/after comparison site from two harness shot folders.

usage: python3 harness/compare/build.py <before_dir> <after_dir> <out_dir> [--inline] [--app NAME]

Writes out_dir/index.html + out_dir/img/{avant,apres}/<name>.jpg, or with
--inline a single self-contained index.html (images as data: URIs).
"""
import base64, io, json, os, sys
from PIL import Image

before, after, out = sys.argv[1:4]
inline = '--inline' in sys.argv
app = sys.argv[sys.argv.index('--app') + 1] if '--app' in sys.argv else 'SL Auto'

PAGES = [
    ('login', 'Connexion'), ('dashboard', 'Tableau de bord'), ('dossiers', 'Dossiers'),
    ('nouveau-dossier', 'Nouveau dossier'), ('dossier-top', 'Dossier · haut'),
    ('dossier-scroll1', 'Dossier · milieu'), ('dossier-scroll2', 'Dossier · bas'),
    ('consultation', 'Consultation'), ('rappels', 'Mes rappels'),
    ('chiffrage-queue', 'Chiffrage · file'), ('chiffrage-detail', 'Chiffrage · dossier'),
    ('chiffrage-editor', 'Éditeur de devis'), ('assignations-atg', 'Missions terrain'),
    ('assignation-atg-detail', 'Mission · détail'), ('suivi-equipe', "Suivi d'équipe"),
    ('utilisateurs', 'Utilisateurs'), ('nouvel-utilisateur', 'Nouvel utilisateur'),
    ('profil', 'Fiche utilisateur'), ('compagnies', 'Compagnies'), ('tampons', 'Tampons'),
    ('jours-feries', 'Jours fériés'), ('jours-feries-ajout', 'Ajouter des jours fériés'),
    ('menu-utilisateur', 'Menu du compte'),
]
ROLES = {'directeur': 'Direction', 'gestionnaire': 'Gestionnaire', 'chiffreur': 'Chiffreur',
         'terrain': 'Agent de terrain', 'anon': 'Non connecté'}
# Screens that did not exist before: compare with the page they came from.
BEFORE_ALIAS = {'nouvel-utilisateur': 'utilisateurs', 'jours-feries-ajout': 'jours-feries'}
NOTES = {
    ('dashboard', 'chiffreur'): "Le chiffreur n'a plus de tableau de bord : il arrive sur sa file Chiffrage.",
    ('dashboard', 'terrain'): "L'agent de terrain n'a plus de tableau de bord : il arrive sur ses missions.",
    ('menu-utilisateur', None): "Sur ordinateur, le menu du compte n'existe plus : ses actions sont en bas de la barre latérale.",
    ('nouvel-utilisateur', None): "Avant, le formulaire était toujours affiché à gauche de la liste.",
    ('jours-feries-ajout', None): "Avant, les trois blocs d'ajout étaient toujours affichés au-dessus de la liste.",
}
MAX_H = {1366: 2600, 390: 4200}
OUT_W = {1366: 1366, 390: 585}

def names(d):
    return {f[:-4] for f in os.listdir(d) if f.endswith('.png') and not f.startswith('_') and '__dark' not in f}

bn, an = names(before), names(after)
os.makedirs(out, exist_ok=True)

def enc(src, width):
    im = Image.open(src).convert('RGB')
    w = OUT_W[width]
    if im.width != w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    cap = round(MAX_H[width] * w / width)
    if im.height > cap:
        im = im.crop((0, 0, w, cap))
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=72 if inline else 80, optimize=True, progressive=True)
    return buf.getvalue(), im.size

screens = []
for key, label in PAGES:
    for role in ROLES:
        for width in (1366, 390):
            n = f'{key}__{role}__{width}'
            bkey = BEFORE_ALIAS.get(key, key)
            b = f'{bkey}__{role}__{width}'
            if n not in an and b not in bn:
                continue
            item = {'id': f'{key}-{role}-{width}', 'page': key, 'label': label, 'role': role,
                    'roleLabel': ROLES[role], 'width': width,
                    'note': NOTES.get((key, role)) or NOTES.get((key, None)) or ''}
            for side, d, nm, have in (('avant', before, b, bn), ('apres', after, n, an)):
                if nm not in have:
                    item[side] = None
                    continue
                data, size = enc(os.path.join(d, nm + '.png'), width)
                if inline:
                    item[side] = {'src': 'data:image/jpeg;base64,' + base64.b64encode(data).decode(), 'w': size[0], 'h': size[1]}
                else:
                    rel = f'img/{side}/{item["id"]}.jpg'
                    os.makedirs(os.path.join(out, 'img', side), exist_ok=True)
                    open(os.path.join(out, rel), 'wb').write(data)
                    item[side] = {'src': rel, 'w': size[0], 'h': size[1]}
            screens.append(item)

tpl = open(os.path.join(os.path.dirname(__file__), 'template.html'), encoding='utf-8').read()
html = tpl.replace('/*SCREENS*/[]', json.dumps(screens, ensure_ascii=False)).replace('SL Auto', app)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(html)
print(len(screens), 'screens', 'inline' if inline else 'files')
