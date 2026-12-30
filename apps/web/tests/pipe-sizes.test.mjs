import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const context = vm.createContext({ window: {} });
for (const file of ['../data/smiprog-data.js', '../js/core.js']) {
  vm.runInContext(fs.readFileSync(new URL(file, import.meta.url),'utf8'), context);
}
const { SmiProgCore: core, SmiProgData: data } = context.window;
const base = {threadProfileId:'npsf', materialId:'material-6', threadLength:10, diameter:10.287, pitch:27,
  processId:'lathe-live-tool', controlSystemId:'fanuc', safetyDistance:2, pipeSize:'NPSF 1/8'};
function blocked(input) {
  const result = core.calculate(input, data);
  assert.equal(result.canGenerateCncProgram, false, JSON.stringify(input));
  assert.doesNotMatch(result.cncProgram.join('\n'), /G0[013]|CP IPA/);
  return result;
}
test('all seven internal NPSF sizes use pitch midpoints, independent of nominal stock and laser OD', () => {
  const expected = [7.07517,9.42213,12.39012,15.82674,19.64309,24.98979,31.30423];
  // Independent reference targets in mm from the root and pitch midpoints.
  const major = [7.66889538,10.01585538,13.34801807,16.78463807,20.95014752,26.29684752,32.88681654];
  assert.equal(core.pipeTables.npsf.length, expected.length);
  for (const [idx,size] of core.pipeTables.npsf.entries()) {
    assert.equal(size.diameter, Number(major[idx].toFixed(3)));
    for (const diameter of [size.stock,size.diameter]) {
      const input = {...base, diameter, pipeSize:size.label, pitch:size.tpi};
      const tool = core.filterTools(data,input)[0];
      assert.match(tool.description,/NPSF/);
      assert.ok(Math.abs(size.target - expected[idx]) < 1e-10);
      const standard = core.calculate(input,data);
      assert.ok(standard.canGenerateCncProgram);
      assert.equal(standard.pipe.estimate,false);
      for (const cutterDiameter of [tool.cutterDiameter, tool.cutterDiameter-0.02]) {
        const result=core.calculate({...input,overrides:{cutterDiameter}},data);
        assert.ok(result.canGenerateCncProgram);
        assert.ok(Math.abs(result.cuttingData.pathRadius - (major[idx]-cutterDiameter)/2) < 1e-8);
        assert.ok(Math.abs(result.pipe.programDiameter - major[idx]) < 1e-8);
        if (cutterDiameter < tool.cutterDiameter) {
          assert.ok(Math.abs(result.cuttingData.pathRadius - standard.cuttingData.pathRadius - 0.010) < 1e-10);
          assert.notDeepEqual(result.cncProgram,standard.cncProgram);
        }
      }
    }
  }
});
test('unverified combinations, stale job keys, raw diameters and manual templates cannot bypass size and tool checks', () => {
  for (const cutterDiameter of [0,-1,6.01]) blocked({...base,overrides:{cutterDiameter}});
  for (const diameter of [9.93,9.929,9.422,14,42.164]) blocked({...base,diameter,pipeSize:undefined});
  for (const change of [{threadLength:16},{pitch:24},{pipeSize:'NPSF 1/16'},{selectedToolId:'missing'},
    {customTool:true},{overrides:{cutterDiameter:6,cuttingEdgeLength:12,flutes:4}},
    {programVariant:'lathe-tapered-1-pass'},{programVariant:'milling-normal-1-pass'}]) {
    blocked({...base,...change});
  }
  const taper = {...base,threadProfileId:'npt',pipeSize:'NPT 1/8'};
  for (const programDiameter of ['', -1, 0, 6, 6.5, NaN, Infinity, 'bad']) blocked({...taper,programDiameter});
  assert.equal(core.calculate({...taper,programDiameter:'10.156'},data).input.diameter,10.156);
  assert.equal(core.calculate({...base,programDiameter:'10.156'},data).input.diameter,core.pipeTables.npsf[1].major);
  assert.equal(core.pipeTables.bspt.length,10);
  assert.equal(core.pipeTables.nptf.length,12);
  assert.equal(core.pipeTables.npt.length,13);
  assert.equal(core.filterTools(data,{...taper,pipeSize:'NPT 1/2',diameter:21.336,pitch:14,threadLength:22.75}).length,0);
  assert.ok(core.filterTools(data,{...taper,pipeSize:'NPT 1/4',diameter:13.616,pitch:18})
    .some(t=>t.description==='XB1010D16_18NPT_AC'));
});

test('a length warning requires otherwise suitable articles and uses the effective limit', () => {
  for (const [profile,pipeSize,max,number] of [
    ['npt','NPT 1/8',10.82,2],['nptf','NPTF 1/16',10.82,1],['npsf','NPSF 1/8',12.70,1],
    ['npt','NPT 3/4',22.68,3],['npt','NPT 1/2',22.68,2]
  ]) {
    const size = core.pipeTables[profile].find(row => row.label === pipeSize);
    const input = {threadProfileId:profile,pipeSize,diameter:size.diameter,pitch:size.tpi,threadLength:max};
    assert.equal(core.threadLengthLimit(data,input),null);
    assert.ok(core.filterTools(data,input).length > 0);
    input.threadLength += 0.001;
    assert.equal(core.filterTools(data,input).length,0);
    const limit=core.threadLengthLimit(data,input);
    assert.equal(limit.max,max);
    assert.equal(limit.tools.length,number);
  }
  const metric={threadProfileId:'m',diameter:10,pitch:1.5,threadLength:20};
  assert.equal(core.threadLengthLimit(data,metric),null);
  assert.equal(core.threadLengthLimit(data,{...metric,pitch:7,threadLength:999}),null);
  for (const threadLength of ['',0,-1,NaN,Infinity]) {
    assert.equal(core.threadLengthLimit(data,{...metric,threadLength}),null);
  }
  assert.equal(core.threadLengthLimit(data,{...base,pipeSize:'NPSF 1 1/4',threadLength:99}),null);
});
