import assert from 'node:assert/strict';
import {events} from './events.js';
import {duelPool, gapFor, pickPair, isEarlier, cleanIds, cleanDuel, regionOf, coverage, percent} from './game.js';

const pool = duelPool(events);
assert(pool.length > 300, 'enough events to play');
assert(pool.every(e => !e.unmapped && e.start >= -3000));

// Difficulty narrows as the streak grows, but never below 3 years.
assert.equal(gapFor(0), 300);
assert(gapFor(5) < gapFor(1));
assert.equal(gapFor(1000), 3);

// Every pair is answerable (different years), and harder streaks bring the years closer.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const streak of [0, 3, 8, 20]) {
  const gaps = [];
  for (let i = 0; i < 60; i++) {
    const [a, b] = pickPair(pool, streak, random);
    assert.notEqual(a.id, b.id);
    assert.notEqual(a.start, b.start);
    assert.equal(isEarlier(a, b), a.start < b.start);
    gaps.push(Math.abs(a.start - b.start));
  }
  gaps.sort((x, y) => x - y);
  const median = gaps[30];
  assert(median >= gapFor(streak) && median <= gapFor(streak) * 4, `median gap ${median} fits streak ${streak}`);
}
// Recently shown events are avoided when there are plenty of others.
const recent = pool.slice(0, 50).map(e => e.id);
for (let i = 0; i < 30; i++) assert(pickPair(pool, 2, random, recent).every(e => !recent.includes(e.id)));

// Stored data is cleaned before use.
const valid = new Set(events.map(e => e.id));
assert.deepEqual(cleanIds([events[0].id, events[0].id, 'nope', 4], valid), [events[0].id]);
assert.deepEqual(cleanIds('broken', valid), []);
assert.deepEqual(cleanDuel({best: 7, played: -1, correct: 'x'}), {best: 7, played: 0, correct: 0});

// Regions and coverage.
assert.equal(regionOf(126.98, 37.57), 'asia');
assert.equal(regionOf(2.35, 48.86), 'europe');
assert.equal(regionOf(-77, 38.9), 'americas');
assert.equal(regionOf(31.2, 30), 'africa');
assert.equal(regionOf(46.7, 24.7), 'asia');
assert.equal(regionOf(151.2, -33.9), 'oceania');
const cov = coverage(Float32Array.from([540, 540, 900]), Float32Array.from([100, 100, 120]), Float32Array.from([.5, 0, .2]));
assert.equal(cov.lit, 2);
assert.equal(cov.total, 3);
assert.equal(percent(1, 3), 33.3);
assert.equal(percent(0, 0), 0);
console.log('PASS: duel pairs, difficulty, storage cleaning, regions and map coverage');
