// Run: npx tsx --test src/lib/__tests__/permissions.test.ts
//
// « Créer une compagnie » follows the role by default and the account's switch
// on /utilisateurs/[uid] overrides it (QA Responsable des gestionnaires #001).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compagnieCreationRoleDefault, hasPermission, SUB_PERMISSIONS } from '../permissions';
import { resolveRoleAccess } from '../role-access';

const CREATE = SUB_PERMISSIONS.COMPAGNIES_CREATION;
const byRole = (label: string) => {
  const a = resolveRoleAccess(label);
  return compagnieCreationRoleDefault(a.role === 'Admin', a.scope);
};

test('role default: Admin, Directeurs and Responsable des gestionnaires create compagnies', () => {
  assert.equal(byRole('Admin'), true);
  assert.equal(byRole('Directeur des opérations'), true);
  assert.equal(byRole('Responsable des gestionnaires'), true);
  assert.equal(byRole('Responsable des chiffreurs'), false);
  assert.equal(byRole('Responsable des agents de terrain'), false);
  assert.equal(byRole('Gestionnaire'), false);
  assert.equal(byRole('Chiffreur'), false);
});

test('the account switch overrides the role default both ways', () => {
  const rg = byRole('Responsable des gestionnaires');
  assert.equal(hasPermission({ deniedNavItems: [CREATE] }, CREATE, rg), false, 'switched off for a Responsable');
  assert.equal(hasPermission({}, CREATE, rg), true);
  const gest = byRole('Gestionnaire');
  assert.equal(hasPermission({ grantedNavItems: [CREATE] }, CREATE, gest), true, 'switched on for a Gestionnaire');
  assert.equal(hasPermission({ grantedNavItems: ['/compagnies'] }, CREATE, gest), false, 'opening the page alone does not give creation');
});

test('the creation id cannot collide with a compagnie id switch', () => {
  assert.equal(CREATE, '/compagnies#creation');
  assert.equal(hasPermission({ deniedNavItems: ['/compagnies#AbC123xyz'] }, CREATE, true), true);
});
