// Run: npx tsx --test src/lib/__tests__/mission-photos.test.ts
//
// When a photo counts for a terrain visit, and which visits an upload stamps
// (QA bugs AT 008 / AT 010).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  currentMissionPhase,
  isValidPhotosSentAt,
  missionPhotoAnchor,
  photoStampTargets,
  photoTimesByPhase,
} from '../mission-photos';

const D = (month: number, day: number, h: number, min = 0) => new Date(2026, month - 1, day, h, min, 0);
const NOW = D(10, 1, 10, 30);

test('a photo counts from the start of the RDV day, else from the creation', () => {
  assert.deepEqual(missionPhotoAnchor(D(10, 7, 15), D(9, 30, 9)), D(10, 7, 0));
  assert.deepEqual(missionPhotoAnchor(null, D(9, 30, 9)), D(9, 30, 9));
  assert.equal(missionPhotoAnchor(null, null), null);
});

test('photo docs → the times of the SENT photos per phase, oldest first', () => {
  const times = photoTimesByPhase([
    { category: 'avant', url: 'u3', uploadedAt: D(9, 23, 15, 22) },
    { category: 'avant', url: 'u1', uploadedAt: D(9, 23, 15, 20) },
    { category: 'en_cours', url: 'u4', dateUpload: D(9, 23, 16, 10) },
    { category: 'apres', url: null, pendingUpload: true, uploadedAt: D(9, 23, 18) },
    { category: 'apres', url: 'u5', pendingUpload: true, uploadedAt: D(9, 23, 18) },
    { category: 'apres', url: 'u6' },
    { url: 'u7', uploadedAt: D(9, 22, 9) },
    { category: 'autre', url: 'u8', uploadedAt: D(9, 22, 9) },
  ]);
  assert.deepEqual(times.Avant, [D(9, 22, 9), D(9, 23, 15, 20), D(9, 23, 15, 22)], 'no category = avant, as in the queue');
  assert.deepEqual(times['En cours'], [D(9, 23, 16, 10)]);
  assert.equal(times['Après'], undefined, 'queued, still pending or undated: not sent');
});

test('a visit stamp counts from its RDV day on, or when flagged early', () => {
  const anchor = D(10, 7, 0);
  assert.equal(isValidPhotosSentAt(D(10, 7, 11), anchor, false), true);
  assert.equal(isValidPhotosSentAt(D(10, 1, 10), anchor, false), false, 'the old stamp-every-visit write');
  assert.equal(isValidPhotosSentAt(D(10, 1, 10), anchor, true), true);
  assert.equal(isValidPhotosSentAt(null, anchor, true), false);
});

test('an upload stamps the due visits of the phase, never a future one', () => {
  const plans = [
    { id: 'missed', dateRDV: D(9, 25, 12), createdAt: D(9, 24, 10) },
    { id: 'today', dateRDV: D(10, 1, 15), createdAt: D(9, 30, 9) },
    { id: 'oct7', dateRDV: D(10, 7, 10), createdAt: D(9, 30, 9) },
    { id: 'off', dateRDV: D(10, 1, 9), active: false },
    { id: 'stamped', dateRDV: D(9, 29, 10), photosSentAt: D(9, 29, 10, 30) },
    { id: 'legacy', dateRDV: D(9, 30, 10), photosSentAt: D(9, 28, 10) },
    { id: 'undated', createdAt: D(9, 30, 9) },
  ];
  assert.deepEqual(photoStampTargets(plans, NOW), { ids: ['missed', 'today', 'legacy', 'undated'], early: false });
});

test('with no visit due yet, only the nearest upcoming one is stamped, flagged early', () => {
  const plans = [
    { id: 'oct9', dateRDV: D(10, 9, 10) },
    { id: 'oct5', dateRDV: D(10, 5, 10) },
  ];
  assert.deepEqual(photoStampTargets(plans, NOW), { ids: ['oct5'], early: true });
  assert.deepEqual(
    photoStampTargets([{ id: 'oct5', dateRDV: D(10, 5, 10), photosSentAt: D(10, 1, 9), photosSentEarly: true }], NOW),
    { ids: [], early: true },
    'already stamped by an earlier batch',
  );
  assert.deepEqual(photoStampTargets([], NOW), { ids: [], early: true });
});

test('the visit the agent is checked into today owns the photos, even with missed visits (QA 008 retest)', () => {
  // Dossier 999 on 20/11: two missed visits, arrival recorded today on the visit of tomorrow.
  const at = D(11, 20, 12, 40);
  const plans = [
    { id: 'oct26', dateRDV: D(10, 26, 21) },
    { id: 'oct27', dateRDV: D(10, 27, 8) },
    { id: 'tomorrow', dateRDV: D(11, 21, 9), checkinAt: D(11, 20, 11, 53) },
    { id: 'later', dateRDV: D(11, 30, 21) },
  ];
  assert.deepEqual(photoStampTargets(plans, at), { ids: ['tomorrow'], early: true });
  assert.deepEqual(
    photoStampTargets([{ ...plans[2], photosSentAt: D(11, 20, 12, 41), photosSentEarly: true }, plans[0]], at),
    { ids: ['oct26'], early: false },
    'once stamped, the next batch falls back to the due visits',
  );
  assert.deepEqual(
    photoStampTargets([{ id: 'old', dateRDV: D(11, 21, 9), checkinAt: D(11, 19, 10) }, plans[0]], at),
    { ids: ['oct26'], early: false },
    'an arrival recorded on another day does not count',
  );
});

test('a mission screen opens on the phase of the visit that matters now', () => {
  const now = D(11, 24, 12);
  assert.equal(currentMissionPhase([
    { typeMission: 'Avant', dateRDV: D(11, 20, 9) },
    { typeMission: 'En cours', dateRDV: D(11, 24, 10), checkinAt: D(11, 24, 9, 50) },
  ], now), 'En cours', 'checked in today');
  assert.equal(currentMissionPhase([
    { typeMission: 'Avant', dateRDV: D(11, 26, 9) },
    { typeMission: 'Après', dateRDV: D(11, 24, 16) },
  ], now), 'Après', 'planned today');
  assert.equal(currentMissionPhase([
    { typeMission: 'Après', dateRDV: D(12, 2, 9) },
    { typeMission: 'En cours', dateRDV: D(11, 27, 9) },
    { typeMission: 'Avant', dateRDV: D(11, 10, 9) },
  ], now), 'En cours', 'nearest upcoming');
  assert.equal(currentMissionPhase([
    { typeMission: 'Avant', dateRDV: D(11, 10, 9) },
    { typeMission: 'En cours', dateRDV: D(11, 15, 9) },
  ], now), 'En cours', 'latest past');
  assert.equal(currentMissionPhase([{ typeMission: 'Mission en cours', dateRDV: D(11, 24, 15) }], now), 'En cours', 'legacy label');
  assert.equal(currentMissionPhase([{ typeMission: 'Avant', active: false, dateRDV: D(11, 24, 15) }], now), null);
  assert.equal(currentMissionPhase([], now), null);
});
