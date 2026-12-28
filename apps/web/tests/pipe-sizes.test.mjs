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
  assert.equal(core.pipeTables.npsf.length, expected.length);
  for (const [idx,size] of core.pipeTables.npsf.entries()) {
    for (const diameter of [size.stock,size.diameter]) {
      const input = {...base, diameter, pipeSize:size.label, pitch:size.tpi};
      const tool = core.filterTools(data,input)[0];
      assert.match(tool.description,/NPSF/);
      assert.equal(blocked(input).pipe.estimate,true);
      const pd = tool.cutterDiameter - 0.64*25.4/size.tpi; // synthetic flank measurement
      for (const cutterDiameter of [tool.cutterDiameter, tool.cutterDiameter-0.02]) {
        const result=core.calculate({...input,cutterPitchDiameter:pd,overrides:{cutterDiameter}},data);
        assert.ok(result.canGenerateCncProgram);
        assert.ok(Math.abs(result.cuttingData.pathRadius - (expected[idx]-pd)/2) < 1e-10);
        assert.ok(Math.abs(result.pipe.programDiameter - (expected[idx]+cutterDiameter-pd)) < 1e-10);
      }
    }
  }
});
test('unverified combinations, stale job keys, raw diameters and manual templates cannot bypass measurement', () => {
  for (const cutterPitchDiameter of ['',null,0,5,6,7,'x']) blocked({...base,cutterPitchDiameter});
  for (const diameter of [9.93,9.929,10.016,14,42.164]) blocked({...base,diameter,pipeSize:undefined,cutterPitchDiameter:5.45});
  for (const change of [{threadLength:16},{pitch:24},{pipeSize:'NPSF 1/16'},{selectedToolId:'missing'},
    {customTool:true},{overrides:{cutterDiameter:6,cuttingEdgeLength:12,flutes:4}},
    {programVariant:'lathe-tapered-1-pass'},{programVariant:'milling-normal-1-pass'}]) {
    blocked({...base,cutterPitchDiameter:5.45,...change});
  }
  const taper = {...base,threadProfileId:'npt',pipeSize:'NPT 1/8',cutterPitchDiameter:5.45,referenceTooth:8};
  for (const change of [{referenceTooth:''},{referenceTooth:12},{gaugeDepth:-1},{gaugeDepth:''},{gaugeDepth:10}]) blocked({...taper,...change});
  assert.equal(core.pipeTables.bspt.length,10);
  assert.equal(core.pipeTables.nptf.length,12);
  assert.equal(core.pipeTables.npt.length,13);
  assert.equal(core.filterTools(data,{...taper,pipeSize:'NPT 1/2',diameter:21.336,pitch:14,threadLength:22.75}).length,0);
  assert.ok(core.filterTools(data,{...taper,pipeSize:'NPT 1/4',diameter:12.487,pitch:18})
    .some(t=>t.description==='XB1010D16_18NPT_AC'));
});
