import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const context = vm.createContext({ window: {} });
for (const file of ['../data/smiprog-data.js', '../js/core.js']) {
  vm.runInContext(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), context);
}
const { SmiProgCore: core, SmiProgData: data } = context.window;

const base = {
  processId: 'lathe-live-tool', controlSystemId: 'fanuc', materialId: 'material-6',
  threadProfileId: 'm', diameter: 42, pitch: 1.5, threadLength: 30, safetyDistance: 2
};

// Execute the emitted G91 Z increments and WHILE loops in integer micrometres.
// Capture the depth at every pass. A final correction alone cannot satisfy this test.
function trace(result, id) {
  assert.equal(result.canGenerateCncProgram, true, id + ': ' + result.errors.join(' '));
  const lines = result.cncProgram;
  assert.match(lines[1], /G91/);
  const passes = [];
  let z = 2000, first, counter, limit, loop, steps = 0;
  for (let pc = 0; pc < lines.length; pc++) {
    assert.ok(++steps < 10000, id);
    const block = lines[pc];
    if (block.startsWith('#1=')) limit = Number(block.slice(3));
    if (block === '#2=0') counter = 0;
    if (block === '#2=#2+1') counter++;
    if (block.startsWith('WHILE')) loop = pc;
    if (block.startsWith('END') && counter < limit) pc = loop;
    if (/G01 G41/.test(block)) first = z;
    const dz = block.match(/\bZ([+-]?[\d.]+)/);
    if (dz) z += Math.round(Number(dz[1]) * 1000);
    if (/G01 G40/.test(block)) passes.push([first, z]);
  }
  assert.equal(z, 2000, id + ': final Z');
  return passes;
}

test('three-pass Fanuc lathe moves each flank separately, matching milling at both ends of every pass', () => {
  for (const threadHand of ['right', 'left']) {
    const input = { ...base, threadHand, overrides: { radialPasses: 3 } };
    const passes = trace(core.calculate(input, data), threadHand);
    // M42 × 1.5 has a total flank offset of 234 µm, split into 141 and 93 µm.
    const expected = [[-29766, -27890], [-29907, -28031], [-30000, -28124]];
    if (threadHand === 'left') expected.forEach(pass => pass.reverse());
    assert.deepEqual(passes, expected);
    const milling = core.calculate({ ...input, processId: 'machining-center' }, data);
    assert.deepEqual(trace(milling, threadHand), passes);
  }
});

test('axial lathe loops advance by one tooth group with the selected template pass count', () => {
  for (const threadHand of ['right', 'left']) for (const count of [1, 2, 3]) {
    const input = { ...base, threadHand, diameter: 16, pitch: 4, threadLength: 100,
      programVariant: 'lathe-axial-' + count + '-pass',
      overrides: { cutterDiameter: 11, cuttingEdgeLength: 8, flutes: 3, radialPasses: 2 } };
    const passes = trace(core.calculate(input, data), threadHand + count);
    assert.equal(passes.length, 10 * count);
    for (let i = 0; i < passes.length; i++) {
      const [start, end] = passes[i];
      if (i >= count) assert.equal(start - passes[i - count][0], 8000);
      if (i % count === count - 1) {
        assert.equal(Math.min(start, end), -100000 + Math.floor(i / count) * 8000);
      }
    }
  }
});

test('micro loops return to the same pass depth using the actual rounded pitch in every turn', () => {
  for (const threadHand of ['right', 'left']) for (const radialPasses of [1, 2, 3]) {
    const passes = trace(core.calculate({ ...base, threadHand, diameter: 16, pitch: 1.4567,
      threadLength: 35, overrides: { cutterDiameter: 11, cuttingEdgeLength: 1.4567, flutes: 3, radialPasses }
    }, data), threadHand + radialPasses);
    assert.equal(passes.length, radialPasses);
    for (const [start, end] of passes) {
      assert.equal(start, passes[0][0]);
      assert.equal(Math.abs(end - start), 25 * 1457 + 2 * 182);
    }
  }
});

// Keep the original selection keys from the 1.5.0 audit, including obsolete rows.
const bsp = [
  ['1/16',7.723,28], ['1/8',9.728,28], ['1/4',13.157,19], ['3/8',16.662,19],
  ['1/2',20.955,14], ['5/8',22.911,14], ['3/4',26.441,14], ['7/8',30.201,14],
  ['1',33.249,11], ['1 1/8',37.897,11], ['1 1/4',41.91,11], ['1 1/2',47.803,11],
  ['1 3/4',53.746,11], ['2',59.614,11]
];
const npt = [
  ['1/16',7.938,27], ['1/8',10.287,27], ['1/4',13.716,18], ['3/8',17.145,18],
  ['1/2',21.336,14], ['3/4',26.67,14], ['1',33.401,11.5], ['1 1/4',42.164,11.5],
  ['1 1/2',48.26,11.5], ['2',60.325,11.5], ['2 1/2',73.025,8], ['3',88.9,8], ['4',114.3,8]
];
const pg = [
  ['7',12.5,20], ['9',15.2,18], ['11',18.6,18], ['13.5',20.4,18], ['16',22.5,18],
  ['21',28.3,16], ['29',37,16], ['36',47,16], ['42',54,16], ['48',59.3,16]
];

test('Fanuc lathe pipe matrix: both hands and all three pass counts close at the intended Z', () => {
  const sizes = { g: bsp, bspt: bsp, npt, nptf: npt.slice(0, 12), npsf: npt.slice(0, 12), pg };
  let cases = 0;
  for (const [threadProfileId, rows] of Object.entries(sizes)) {
    for (const [label, diameter, pitch] of rows) {
      const pipeSize = threadProfileId.toUpperCase() + ' ' + label;
      const input = { ...base, threadProfileId, pipeSize, diameter, pitch, threadLength: 7 };
      const tool = core.filterTools(data, input)[0];
      const removed = threadProfileId === 'bspt' && ['5/8', '7/8', '1 1/8', '1 3/4'].includes(label)
        || threadProfileId === 'npsf' && diameter > 33.401;
      // Synthetic measurements only. The historic nominal OD is a selection key.
      if (tool && !['g', 'pg'].includes(threadProfileId)) {
        input.cutterPitchDiameter = tool.cutterDiameter - 0.64 * 25.4 / pitch;
        if (threadProfileId !== 'npsf') input.referenceTooth = tool.cuttingEdgeLength - 0.5 * 25.4 / pitch;
      }
      for (const threadHand of ['right', 'left']) for (const radialPasses of [1, 2, 3]) {
        const id = [pipeSize, threadHand, radialPasses].join(' ');
        const result = core.calculate({ ...input, threadHand, overrides: { radialPasses } }, data);
        cases++;
        if (removed || !tool) {
          assert.equal(result.canGenerateCncProgram, false, id);
          assert.ok(!result.cncProgram.some(line => /G0[013]/.test(line)), id);
          continue;
        }
        const passes = trace(result, id);
        assert.equal(passes.length, radialPasses, id);
        assert.equal(Math.min(...passes.at(-1)), -7000, id);
        for (const [start, end] of passes) {
          assert.ok(threadHand === 'left' ? end < start : end > start, id);
        }
      }
    }
  }
  assert.equal(cases, 450);
});
