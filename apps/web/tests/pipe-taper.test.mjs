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

// Frozen examples keyed by stock diameter. The last number is the diameter
// shown in field 4, at the same precision that can be typed in Excel.
const samples = [
  ['npt', 10.287, 27, 10.242], ['nptf', 13.716, 18, 13.445],
  ['npt', 21.336, 14, 21.224], ['nptf', 33.401, 11.5, 33.044],
  ['npt', 73.025, 8, 72.699], ['bspt', 9.728, 28, 9.728],
  ['bspt', 13.157, 19, 13.157], ['bspt', 20.955, 14, 20.955], ['bspt', 33.249, 11, 33.249]
];

// Excel CNC!FH16 rounded quarter-turn increments, in micrometres.
const step = { 8:25, 11:18, 11.5:17, 14:14, 18:11, 19:10, 27:7, 28:7 };

test('pipe taper uses matching closed arcs, mirrored axial stations and a full lead on all posts', () => {
  for (const [threadProfileId, diameter, pitch, field4] of samples) for (const radialPasses of [1, 2, 3]) {
    const lead = 25400 / pitch;
    const stations = {};
    for (const threadHand of ['right', 'left']) {
      const input = { threadProfileId, diameter, pitch, threadHand, materialId: 'material-6',
        threadLength: 7, safetyDistance: 2, overrides: { radialPasses } };
      const tool = core.filterTools(data, input)[0];
      const ideal = (field4 - tool.cutterDiameter) / 2;
      const excelRadius = 2 * Math.round(ideal * 500);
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
        assert.equal(rEnd - r, 4 * step[pitch]);
        if (pass === radialPasses - 1) {
          assert.ok(Math.abs(ideal - pathRadius)<1e-9);
          assert.equal(r, excelRadius);
        }
        for (let k = 0; k < 5; k++) {
          const [z, radius] = depths[k];
          assert.equal(z - deep, Math.round(lead * k / 4));
          if (k > 0) assert.ok(radius > depths[k - 1][1]);
          assert.ok(Math.abs(radius - r - step[pitch] * k) <= 1);
        }
        stations[threadHand].push(depths);
      }
    }
    assert.deepEqual(stations.left, stations.right);
  }
});

test('Excel rounds the lead half up across catalogue diameters, including exact half micrometres', () => {
  for (const threadProfileId of ['npt', 'nptf', 'bspt']) {
    for (const size of core.pipeTables[threadProfileId]) {
      const input = { threadProfileId, pipeSize: size.label, diameter: size.diameter, pitch: size.tpi,
        threadLength: 10, safetyDistance: 2, materialId: 'material-6', overrides: { radialPasses: 1 } };
      for (const tool of core.filterTools(data, input)) {
        const delta = um(size.diameter) - um(tool.cutterDiameter);
        const deep = 2 * Math.floor((delta + 2) / 4);
        for (const threadHand of ['right', 'left']) {
          const { trace } = run({ ...input, selectedToolId: String(tool.id), threadHand }, 'fanuc');
          assert.equal(trace[threadHand === 'left' ? 4 : 0][0], deep, size.label + ' ' + tool.description);
        }
      }
    }
  }
});

test('field 4 supplies D directly, with no offset from depth, old measurement inputs or clearance', () => {
  for (const [threadProfileId, diameter, pitch, field4] of samples) for (const threadHand of ['right', 'left']) {
    const input = { threadProfileId, diameter, pitch, threadHand, materialId: 'material-6',
      threadLength: 7, safetyDistance: 2, overrides: { radialPasses: 1 } };
    const tool = core.filterTools(data, input)[0];
    input.selectedToolId = String(tool.id);
    const ref = run(input, 'fanuc');
    const deeper = run({ ...input, threadLength: 9 }, 'fanuc');
    const raised = run({ ...input, safetyDistance: 5 }, 'fanuc');
    const outdated = run({ ...input, referenceTooth: 6.125, gaugeDepth: 1 }, 'fanuc');
    assert.deepEqual(outdated,ref);
    const edit = run({ ...input, programDiameter: field4 - 0.040 }, 'fanuc');
    const relabel = run({ ...input, overrides: { ...input.overrides,
      cutterDiameter: tool.cutterDiameter - 0.012 } }, 'fanuc');
    assert.equal(ref.pathRadius,deeper.pathRadius);
    assert.ok(Math.abs(ref.pathRadius - edit.pathRadius - 0.020) < 1e-9);
    for (let k = 0; k < 5; k++) {
      const [x,y,z] = ref.trace[k];
      assert.deepEqual(deeper.trace[k], [x, y, z - 2000]);
      assert.deepEqual(raised.trace[k], [x, y, z - 3000]);
      assert.equal(Math.hypot(...edit.trace[k].slice(0,2)), Math.hypot(x,y)-20);
      assert.equal(Math.hypot(...relabel.trace[k].slice(0,2)), Math.hypot(x,y)+6);
    }
  }
});
