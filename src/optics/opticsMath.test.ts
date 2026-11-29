import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOptics, getPresetDistance } from './opticsMath';

test('Concave mirror: object beyond C forms real, inverted, diminished image between F and C', () => {
  const res = calculateOptics({
    elementType: 'concave-mirror',
    objectDistance: 60,
    focalLength: 20,
    objectHeight: 8,
  });

  assert.equal(res.isMirror, true);
  assert.equal(res.isAtInfinity, false);
  assert.equal(res.nature, 'real');
  assert.equal(res.orientation, 'inverted');
  assert.equal(res.sizeCategory, 'diminished');
  assert.equal(res.caseId, 'beyond-2f');
  assert.equal(res.locationKey, 'between-f-and-c');
  assert.ok(Math.abs((res.signedV ?? 0) - -30) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - -0.5) < 1e-6);
  assert.ok(Math.abs((res.imageHeight ?? 0) - -4) < 1e-6);
});

test('Concave mirror: object at C forms real, inverted, same-size image at C', () => {
  const res = calculateOptics({
    elementType: 'concave-mirror',
    objectDistance: 40,
    focalLength: 20,
    objectHeight: 6,
  });

  assert.equal(res.nature, 'real');
  assert.equal(res.orientation, 'inverted');
  assert.equal(res.sizeCategory, 'same-size');
  assert.equal(res.caseId, 'at-2f');
  assert.equal(res.locationKey, 'at-c');
  assert.ok(Math.abs((res.signedV ?? 0) - -40) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - -1) < 1e-6);
});

test('Concave mirror: object at F forms image at infinity', () => {
  const res = calculateOptics({
    elementType: 'concave-mirror',
    objectDistance: 20,
    focalLength: 20,
    objectHeight: 6,
  });

  assert.equal(res.isAtInfinity, true);
  assert.equal(res.nature, 'at-infinity');
  assert.equal(res.signedV, null);
  assert.equal(res.caseId, 'at-f');
  assert.equal(res.rays.length, 3);
});

test('Concave mirror: object inside F forms virtual, erect, magnified image behind mirror', () => {
  const res = calculateOptics({
    elementType: 'concave-mirror',
    objectDistance: 10,
    focalLength: 20,
    objectHeight: 5,
  });

  assert.equal(res.nature, 'virtual');
  assert.equal(res.orientation, 'erect');
  assert.equal(res.sizeCategory, 'magnified');
  assert.equal(res.caseId, 'inside-f');
  assert.equal(res.locationKey, 'behind-mirror');
  assert.ok(Math.abs((res.signedV ?? 0) - 20) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - 2) < 1e-6);
  assert.ok(res.rays[0].virtualExtension !== null);
});

test('Convex mirror: always forms virtual, erect, diminished image behind mirror', () => {
  const res = calculateOptics({
    elementType: 'convex-mirror',
    objectDistance: 30,
    focalLength: 15,
    objectHeight: 9,
  });

  assert.equal(res.isMirror, true);
  assert.equal(res.isConverging, false);
  assert.equal(res.nature, 'virtual');
  assert.equal(res.orientation, 'erect');
  assert.equal(res.sizeCategory, 'diminished');
  assert.ok(Math.abs((res.signedV ?? 0) - 10) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - 1 / 3) < 1e-6);
});

test('Convex lens: object between F and 2F forms real, inverted, magnified image beyond 2F2', () => {
  const res = calculateOptics({
    elementType: 'convex-lens',
    objectDistance: 30,
    focalLength: 20,
    objectHeight: 5,
  });

  assert.equal(res.isMirror, false);
  assert.equal(res.nature, 'real');
  assert.equal(res.orientation, 'inverted');
  assert.equal(res.sizeCategory, 'magnified');
  assert.equal(res.caseId, 'between-f-2f');
  assert.equal(res.locationKey, 'beyond-2f2');
  assert.ok(Math.abs((res.signedV ?? 0) - 60) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - -2) < 1e-6);
});

test('Convex lens: object inside F forms virtual, erect, magnified image on same side', () => {
  const res = calculateOptics({
    elementType: 'convex-lens',
    objectDistance: 10,
    focalLength: 20,
    objectHeight: 4,
  });

  assert.equal(res.nature, 'virtual');
  assert.equal(res.orientation, 'erect');
  assert.equal(res.sizeCategory, 'magnified');
  assert.equal(res.locationKey, 'same-side-lens');
  assert.ok(Math.abs((res.signedV ?? 0) - -20) < 1e-6);
  assert.ok(Math.abs((res.magnification ?? 0) - 2) < 1e-6);
});

test('Concave lens: always forms virtual, erect, diminished image between O and F1', () => {
  const res = calculateOptics({
    elementType: 'concave-lens',
    objectDistance: 40,
    focalLength: 20,
    objectHeight: 6,
  });

  assert.equal(res.isMirror, false);
  assert.equal(res.isConverging, false);
  assert.equal(res.nature, 'virtual');
  assert.equal(res.orientation, 'erect');
  assert.equal(res.sizeCategory, 'diminished');
  assert.equal(res.locationKey, 'between-o-and-f1');
  assert.ok(Math.abs((res.signedV ?? 0) - -(40 / 3)) < 1e-5);
  assert.ok(Math.abs((res.magnification ?? 0) - 1 / 3) < 1e-5);
});

test('Preset distances map monotonically for converging elements', () => {
  const f = 20;
  assert.ok(getPresetDistance('beyond-2f', f) > getPresetDistance('at-2f', f));
  assert.ok(getPresetDistance('at-2f', f) > getPresetDistance('between-f-2f', f));
  assert.ok(getPresetDistance('between-f-2f', f) > getPresetDistance('at-f', f));
  assert.ok(getPresetDistance('at-f', f) > getPresetDistance('inside-f', f));
});
