import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { inspectKlartext } from './cnc-command-trace.mjs';

const context = vm.createContext({ window: {} });
for (const file of ['../data/smiprog-data.js', '../js/core.js']) {
  vm.runInContext(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), context);
}
const { SmiProgCore: core, SmiProgData: data } = context.window;
const um = value => Math.round(value * 1000);

// Read incremental Fanuc endpoints and I/J in integer micrometres. Every
// emitted arc, including approach and departure, must turn exactly +90°.
function fanucTrace(lines, lathe) {
  const trace = [];
  let x = 0, y = 0, z = 0;
  assert.match(lines[1], /G91/);
  for (const line of lines) {
    if (!/^G0[013] /.test(line)) continue;
    const values = Object.fromEntries(Array.from(line.matchAll(/\b([XYZCIJ])([+-]?[\d.]+)/g),
      ([, axis, value]) => [axis, um(Number(value))]));
    const { X: dx = 0, Z: dz = 0, I: i, J: j } = values;
    const dy = values[lathe ? 'C' : 'Y'] ?? 0;
    if (/^G00 /.test(line)) assert.deepEqual([x, y], [0, 0], 'rapid away from bore center');
    x += dx;
    y += dy;
    z += dz;
    if (/^G03 /.test(line)) {
      assert.ok(i * i + j * j > 0);
      assert.deepEqual([dx - i, dy - j], [j, -i].map(v => v || 0), line);
      trace.push([x, y, z]);
    }
  }
  assert.deepEqual([x, y, z], [0, 0, 0]);
  return trace;
}

function run(input, controlSystemId, processId = 'machining-center') {
  const result = core.calculate({ ...input, controlSystemId, processId }, data);
  assert.ok(result.canGenerateCncProgram, result.errors.join(' '));
  let trace;
  if (controlSystemId === 'fanuc') {
    trace = fanucTrace(result.cncProgram, processId === 'lathe-live-tool');
  } else {
    const klar = inspectKlartext(result.cncProgram, input.threadHand);
    assert.deepEqual(klar.issues, []);
    assert.ok(klar.end.every(v => Math.abs(v) < 1e-9));
    trace = klar.arcTrace.map(a => [a.x, a.y, a.z].map(v => um(v) || 0));
  }
  return { trace, pathRadius: result.cuttingData.pathRadius };
}

// Nominal size keys, TPI and independent pitch-Ø targets at the gauge plane.
// Tool measurements below are synthetic, not recommended machine settings.
const samples = [
  ['npt', 10.287, 27, 0.37360 * 25.4], ['nptf', 13.716, 18, 0.49163 * 25.4],
  ['npt', 21.336, 14, 0.77843 * 25.4], ['nptf', 33.401, 11.5, 1.23863 * 25.4],
  ['npt', 73.025, 8, 2.76216 * 25.4], ['bspt', 9.728, 28, 9.147],
  ['bspt', 13.157, 19, 12.301], ['bspt', 20.955, 14, 19.793], ['bspt', 33.249, 11, 31.770]
];

test('pipe taper uses matching closed arcs, mirrored axial stations and a full lead on all posts', () => {
  for (const [threadProfileId, diameter, pitch, target] of samples) for (const radialPasses of [1, 2, 3]) {
    const lead = 25400 / pitch;
    const stations = {};
    for (const threadHand of ['right', 'left']) {
      const input = { threadProfileId, diameter, pitch, threadHand, materialId: 'material-6',
        threadLength: 7, safetyDistance: 2, referenceTooth: 4.125, overrides: { radialPasses } };
      const tool = core.filterTools(data, input)[0];
      const major = threadProfileId === 'bspt' ? diameter
        : threadProfileId === 'npt' ? target + 20.32/pitch
        : target + Math.sqrt(3)*12.7/pitch - 25.4*({18:.0104,11.5:.013}[pitch]);
      const { trace, pathRadius } = run(input, 'fanuc');
      assert.equal(trace.length, 6 * radialPasses);
      assert.deepEqual(run(input, 'fanuc', 'lathe-live-tool').trace, trace);
      assert.deepEqual(run(input, 'heidenhain').trace, trace);
      stations[threadHand] = [];
      for (let pass = 0; pass < radialPasses; pass++) {
        const points = trace.slice(pass * 6, pass * 6 + 5);
        const depths = points.map(([x, y, z], k) => {
          assert.equal(k % 2 ? x : y, 0);
          return [z, Math.hypot(x, y)];
        });
        if (threadHand === 'left') depths.reverse();
        const [deep, r] = depths[0];
        const [shallow, rEnd] = depths[4];
        assert.equal(shallow - deep, Math.round(lead));
        assert.ok(Math.abs(rEnd - r - lead / 32) <= 1.000001);
        const gauge = threadProfileId === 'bspt' ? lead / 2 : 0;
        const referenceZ = deep + um(input.safetyDistance + input.referenceTooth);
        const idealRadius = (major - tool.cutterDiameter) * 500 + (gauge + referenceZ) / 32;
        if (pass === radialPasses - 1) assert.ok(Math.abs(idealRadius - pathRadius * 1000) < 1e-7);
        for (let k = 0; k < 5; k++) {
          const [z, radius] = depths[k];
          assert.equal(z - deep, Math.round(lead * k / 4));
          if (k > 0) assert.ok(radius > depths[k - 1][1]);
          if (pass === radialPasses - 1) {
            const ideal = idealRadius + lead * k / 128;
            assert.ok(Math.abs(radius - ideal) <= 1.000001, 'wrong final-pass reference radius');
          }
        }
        stations[threadHand].push(depths);
      }
    }
    assert.deepEqual(stations.left, stations.right);
  }
});

test('programmed radius follows the selected tooth at depth, responds to field 8 and is independent of clearance', () => {
  for (const [threadProfileId, diameter, pitch] of samples) for (const threadHand of ['right', 'left']) {
    const input = { threadProfileId, diameter, pitch, threadHand, materialId: 'material-6',
      threadLength: 7, safetyDistance: 2, referenceTooth: 4.125, overrides: { radialPasses: 1 } };
    const tool = core.filterTools(data, input)[0];
    input.selectedToolId = String(tool.id);
    const ref = run(input, 'fanuc');
    const deeper = run({ ...input, threadLength: 9 }, 'fanuc');
    const raised = run({ ...input, safetyDistance: 5 }, 'fanuc');
    const movedTooth = run({ ...input, threadLength: 9, referenceTooth: 6.125 }, 'fanuc');
    const relabel = run({ ...input, overrides: { ...input.overrides,
      cutterDiameter: tool.cutterDiameter - 0.012 } }, 'fanuc');
    assert.ok(Math.abs(ref.pathRadius - deeper.pathRadius - 0.0625) < 1e-8);
    assert.ok(Math.abs(ref.pathRadius - movedTooth.pathRadius) < 1e-8);
    for (let k = 0; k < 5; k++) {
      const [x, y, z] = ref.trace[k];
      const [x2, y2, z2] = deeper.trace[k];
      // Each independently quantized radius is accurate within one micrometre.
      const rise = (threadHand === 'left' ? 4 - k : k) * 25400 / pitch / 128;
      assert.ok(Math.abs(Math.hypot(x, y) - ref.pathRadius * 1000 - rise) <= 1.000001);
      assert.ok(Math.abs(Math.hypot(x2, y2) - ref.pathRadius * 1000 + 62.5 - rise) <= 1.000001);
      assert.equal(z2, z - 2000);
      assert.deepEqual(raised.trace[k], [x, y, z - 3000]);
      assert.deepEqual(movedTooth.trace[k], [x, y, z - 2000]);
      assert.equal(relabel.trace[k][2],z);
      assert.ok(Math.abs(Math.hypot(...relabel.trace[k].slice(0,2)) - Math.hypot(x,y) - 6) < 1e-7);
    }
  }
});
