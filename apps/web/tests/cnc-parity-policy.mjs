import fs from "node:fs";
import { createHash } from "node:crypto";
const reviewedCorrections = JSON.parse(fs.readFileSync(new URL("./cnc-reviewed-corrections.json", import.meta.url), "utf8"));

// These specific workbook dimensions do not correspond to selectable nominal
// pipe sizes. Direct core parity tests still exercise every Excel reference.
const syntheticPipeDimensions = new Set([
  "npsf/24/11.5", "npsf/8/27", "bspt/25/11", "bspt/8.8/28",
  "npt/30/8", "npt/8/27", "nptf/30/8", "nptf/8/27"
]);
export function isSyntheticPipeInput(input) {
  return syntheticPipeDimensions.has([input.threadProfileId, input.diameter, input.pitch].join("/"));
}

// Test-only path for historical postprocessor inputs, which already specify
// the programming diameter. Use the production core unchanged. The isolated
// catalogue keeps the original profile's Excel ID (tool selection, passes,
// programme type) and supplies only its matching manual TPI / flank angle.
export function calculateRawPipeReference(core, input, data, options) {
  if (!core.pipeTables[input.threadProfileId]) return core.calculate(input, data, options);
  const profile = data.threadProfiles.find(p => p.id === input.threadProfileId);
  const id = profile.id === "bspt" ? "g" : "un";
  const catalogue = { ...data, threadProfiles: [{ ...profile, id }] };
  return core.calculate({ ...input, threadProfileId: id }, catalogue, options);
}

export function calculateReference(core, input, data, options) {
  const result = core.calculate(input, data, options);
  if (!isSyntheticPipeInput(input)) return result;
  if (!rejectsInputSafely(result) || !result.errors.includes("pipe.legacy") || result.candidates.length) {
    throw new Error("Expected rejection of synthetic pipe dimensions: " + JSON.stringify(input));
  }
  return calculateRawPipeReference(core, input, data, options);
}

// Preserved Excel programs stay immutable. Each intentional motion correction is
// pinned to a full reference hash and exact before/after blocks; no numeric tolerance.
export function compareCncPrograms(actual, expected, controlSystemId) {
  const referenceHash = createHash("sha256").update(JSON.stringify(expected)).digest("hex");
  const correction = reviewedCorrections.find(entry => entry.controlSystemId === controlSystemId
    && entry.referenceSha256 === referenceHash);
  const differences = [];
  const accepted = [];
  for (let index = 0; index < Math.max(actual.length, expected.length); index++) {
    const web = actual[index];
    const excel = expected[index];
    // A reviewed block is mandatory. A regression to the original Excel motion
    // (even for just one line) must not pass as an exact match.
    const reviewed = correction?.changes.find(entry => entry.line === index + 1);
    if (reviewed) {
      const change = { line: index + 1, excel, web, corrected: reviewed.corrected };
      if (reviewed.excel === excel && reviewed.corrected === web) {
        accepted.push({ ...change, kind: correction.reason });
      } else {
        differences.push(change);
      }
      continue;
    }
    if (web === excel) continue;
    const change = { line: index + 1, excel, web };
    const legacySignedAxis = controlSystemId === "heidenhain" && typeof excel === "string"
      && excel.match(/^(\d+ L IZ)\+(-\d+(?:\.\d*)?) FMAX$/);
    if (legacySignedAxis && web === `${legacySignedAxis[1]}${legacySignedAxis[2]} FMAX`) {
      accepted.push({ ...change, kind: "heidenhain-single-axis-sign" });
      continue;
    }
    const excelRapid = typeof excel === "string" && excel.match(/^G00 Z(-?\d+(?:\.\d*)?)$/);
    const webRapid = typeof web === "string" && web.match(/^G00 Z(-?\d+(?:\.\d{0,3})?)$/);
    if (excelRapid && webRapid && Number.isFinite(Number(excelRapid[1]))
      && Number.isFinite(Number(webRapid[1])) && Math.abs(Number(excelRapid[1]) - Number(webRapid[1])) <= 1e-12) {
      accepted.push({ ...change, kind: "excel-float-display-artifact" });
      continue;
    }
    differences.push(change);
  }
  return { differences, accepted };
}

export function rejectsInputSafely(result) {
  return result.errors.length > 0 && result.cuttingData === null && result.costData === null
    && result.canGenerateCncProgram === false
    && JSON.stringify(result.cncProgram) === JSON.stringify([
      "The program doesn't accept your choice.", "Please, test with other values."
    ]);
}
