// Run: npx tsx --test src/lib/__tests__/example-similarity.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mostSimilar } from '../example-similarity';

const examples = [
  { id: 'facture', text: 'Facture numéro 2214 du garage Atlas, TVA acquittée' },
  { id: 'devis', text: 'Devis de réparation carrosserie, Garage Al Amal Casablanca, tableau de pièces' },
  { id: 'constat', text: 'Constat amiable d’accident automobile, croquis, deux conducteurs' },
];
const ids = (q: string, k = 3) => mostSimilar(q, examples, (e) => e.text, k).map((e) => e.id);

test('the closest example comes first, accents and case ignored', () => {
  assert.equal(ids('DEVIS DE REPARATION — garage AL AMAL, pieces de carrosserie')[0], 'devis');
  assert.equal(ids('constat amiable signé par les deux conducteurs')[0], 'constat');
});

test('unrelated examples are left out, and k is respected', () => {
  assert.deepEqual(ids('photo floue compteur kilométrique'), []);
  assert.equal(ids('garage devis facture', 1).length, 1);
  assert.deepEqual(ids(''), []);
});
