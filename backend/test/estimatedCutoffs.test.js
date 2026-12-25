import assert from 'node:assert/strict';
import test from 'node:test';
import { runEstimatedCutoffs, runStreamChoiceCounts } from '../src/main.js';

async function calculate(documents) {
  const cutoffs = {};
  const database = {
    async updateDocument(db, collection, id, data) {
      cutoffs[id] = { ...cutoffs[id], ...data };
    },
  };
  const log = () => {};
  await runStreamChoiceCounts(database, documents, 26, log);
  await runEstimatedCutoffs(database, documents, 26, log);
  return cutoffs;
}

test('free-choice counts include only graded students placed in their first choice', async () => {
  const cutoffs = await calculate([
    { $id: 'a', streams: 'Mech,soft', freechoice: true, gpa: 8 },
    { $id: 'b', streams: 'mech,soft', freechoice: true, gpa: 0 },
    { $id: 'c', streams: 'mech', freechoice: true, gpa: null },
    { $id: 'd', streams: 'mech', freechoice: true },
    { $id: 'e', streams: 'mech', freechoice: false, gpa: 10 },
    { $id: 'f', streams: 'soft,mech', freechoice: true, gpa: 9 },
    { $id: 'g', streams: 'chem', freechoice: false, gpa: 7 },
    { $id: 'h', streams: 'civ', freechoice: false, gpa: 6 },
    { $id: 'i', streams: 'elec', freechoice: false, gpa: 8 },
    { $id: 'j', streams: 'null', freechoice: true, gpa: 10 },
    { $id: 'k', streams: 'unknown,mech', freechoice: true, gpa: 11 },
  ]);

  assert.equal(cutoffs['26_mech'].firstChoice, 5);
  assert.equal(cutoffs['26_mech'].streamCount, 2);
  assert.equal(cutoffs['26_mech'].freeChoice, 1);
  assert.equal(cutoffs['26_soft'].freeChoice, 1);
  assert.equal(cutoffs['26_chem'].freeChoice, 0);
  assert.equal(cutoffs['26_total'].freeChoice, 2);
});

test('preferences without grades still count toward demand but yield zero free-choice placements', async () => {
  const cutoffs = await calculate([
    { $id: 'a', streams: 'soft,comp', freechoice: true, gpa: 0 },
  ]);

  assert.equal(cutoffs['26_soft'].firstChoice, 1);
  assert.equal(cutoffs['26_comp'].secondChoice, 1);
  assert.equal(cutoffs['26_total'].streamCount, 1);
  assert.equal(cutoffs['26_soft'].streamCount, 0);
  assert.equal(cutoffs['26_soft'].freeChoice, 0);
  assert.equal(cutoffs['26_total'].freeChoice, 0);
});
