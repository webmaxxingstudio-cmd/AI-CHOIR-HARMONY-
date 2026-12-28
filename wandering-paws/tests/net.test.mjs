import test from 'node:test'; import assert from 'node:assert/strict';
import { cleanPlayer, cleanWorld } from '../js/net.js';
test('un joueur distant est borné et nettoyé', () => {
  const p = cleanPlayer({ n: '<img onerror=x>Léo de la route très longue', s: 'dragon', c: 99, w: '__proto__', h: 'inconnu', r: 'lune', x: 1e9, y: NaN, z: '3', v: Infinity, m: 'vol', g: 'rm', gn: -4 });
  assert.ok(p.n.length <= 14 && !/[<>=]/.test(p.n)); assert.equal(p.s, 'renard'); assert.equal(p.c, 5); assert.equal(p.w, null); assert.equal(p.h, null); assert.equal(p.r, null); assert.equal(p.x, 640); assert.equal(p.y, 0); assert.equal(p.z, 0); assert.equal(p.v, 0); assert.equal(p.m, 'foot'); assert.equal(p.g, null); assert.equal(p.gn, 0);
});
test('les messages absurdes sont refusés', () => { for (const v of [null, 3, 'x', undefined]) { assert.equal(cleanPlayer(v), null); assert.equal(cleanWorld(v), null); } });
test('le monde partagé est borné', () => {
  const w = cleanWorld({ hour: 99, w: 'toString', r: 'neige', van: [9999, 0, 0, 500, 9, 0] }); assert.ok(w.hour < 24); assert.equal(w.w, null); assert.deepEqual(w.van, [640, 0, 0, 62, 1, 0]); assert.equal(cleanWorld({ van: [1, 2, 3] }).van, undefined); assert.equal(cleanWorld({ van: [1, 2, 3, NaN, 0, 0] }).van, undefined);
});
