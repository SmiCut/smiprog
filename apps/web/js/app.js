/*
 * SmiProg Web Widget
 * Copyright (c) 2026 SmiCut AB. Licensed under the MIT License; see LICENSE.
 */

(function attachSmiProgApp(global) {
  "use strict";

  const data = global.SmiProgData;
  const core = global.SmiProgCore;
  const toolWebLinks = global.SmiProgToolWebLinks || {};
  const i18n = global.SmiProgI18n || {
    apply: () => {},
    getMaterialSelectorLanguage: () => "en",
    t: (key, fallback) => fallback !== undefined ? fallback : key
  };

  function uiText(key, fallback) {
    return i18n.t(key, fallback);
  }

  function translatedError(message) {
    if (message.startsWith("pipe.")) return uiText(message);
    if (message.startsWith("The laser-marked diameter cannot exceed") ||
        message.startsWith("The cutter diameter cannot exceed")) {
      const limit = message.match(/\(([^)]+)\)/);
      const key = message.startsWith("The cutter") ? "error.catalogueDiameter" : "error.marked";
      return uiText(key) + (limit ? ` (${limit[1]})` : "");
    }
    const keys = {
      "A radial pass is too small for this cutter or produces zero feed. Use fewer radial passes, a smaller cutter, or suitable cutting data.": "error.geometry",
      "The selected cutting data produces zero spindle speed. Increase the cutting speed.": "error.cutting",
      "Enter thread diameter, pitch and thread length.": "error.dimensions",
      "Enter a valid safety distance.": "error.safety",
      "Enter a valid machine cost.": "compare.rateError",
      "Enter a valid tool life.": "compare.lifeError",
      "Enter a valid cutter diameter.": "error.tool",
      "Enter a valid cutting length.": "error.tool",
      "Enter a valid number of flutes.": "error.wholeFlutes",
      "Enter a valid tool price.": "compare.priceError",
      "Enter a discount from 0 to 100%.": "compare.discountError",
      "Enter a valid cutting speed.": "error.cutting",
      "Enter a valid feed per tooth.": "error.cutting",
      "No matching tool was found for the selected input.": "error.noTool",
      "The cutter diameter must be smaller than the thread diameter.": "error.cutterSmaller",
      "The program doesn't accept your choice.": "cnc.unavailable",
      "Please, test with other values.": "error.generic",
      "Heidenhain Klartext is currently implemented for machining-center milling only.": "cnc.unsupportedCombination",
      "Heidenhain left-hand thread milling is not verified yet.": "cnc.leftHandUnverified"
    };
    return keys[message] ? uiText(keys[message], message) : message;
  }

  const elements = {
    tabs: Array.from(document.querySelectorAll("#smiprog-app .spg-tab")),
    startButtons: Array.from(document.querySelectorAll("#smiprog-app [data-spg-start-tab]")),
    startPanel: document.getElementById("spg-start-panel"),
    mainPanel: document.getElementById("spg-main-panel"),
    materialSelectorPanel: document.getElementById("spg-material-selector-panel"),
    comparePanel: document.getElementById("spg-compare-panel"),
    informationPanel: document.getElementById("spg-information-panel"),
    noteFrame: document.querySelector("#smiprog-app .spg-note"),
    note: document.getElementById("spg-note-message"),
    process: document.getElementById("spg-process"),
    controlSystem: document.getElementById("spg-control-system"),
    threadHand: document.getElementById("spg-thread-hand"),
    programTemplate: document.getElementById("spg-program-template"),
    threadProfile: document.getElementById("spg-thread-profile"),
    threadSize: document.getElementById("spg-thread-size"),
    material: document.getElementById("spg-material"),
    diameter: document.getElementById("spg-diameter"),
    pitchLabel: document.getElementById("spg-pitch-label"),
    pitchLabelText: document.querySelector("#spg-pitch-label .spg-pitch-label-text"),
    pitch: document.getElementById("spg-pitch"),
    threadLength: document.getElementById("spg-thread-length"),
    safetyDistance: document.getElementById("spg-safety-distance"),
    markedDiameter: document.getElementById("spg-marked-diameter"),
    markedDiameterField: document.getElementById("spg-marked-diameter-field"),
    resetDiameter: document.getElementById("spg-reset-diameter"),
    overrideCutterDiameter: document.getElementById("spg-override-cutter-diameter"),
    overrideEdgeLength: document.getElementById("spg-override-edge-length"),
    overrideFlutes: document.getElementById("spg-override-flutes"),
    overrideCuttingSpeed: document.getElementById("spg-override-cutting-speed"),
    overrideFeed: document.getElementById("spg-override-feed"),
    overrideRadialPasses: document.getElementById("spg-override-radial-passes"),
    tool: document.getElementById("spg-tool"),
    toolLink: document.getElementById("spg-tool-link"),
    toolSummary: document.getElementById("spg-tool-summary"),
    customToolFields: document.getElementById("spg-custom-tool-fields"),
    cuttingData: document.getElementById("spg-cutting-data"),
    finalCuttingSpeed: document.getElementById("spg-final-cutting-speed"),
    finalCuttingSpeedNote: document.getElementById("spg-final-cutting-speed-note"),
    finalFeed: document.getElementById("spg-final-feed"),
    finalFeedNote: document.getElementById("spg-final-feed-note"),
    finalRadialPasses: document.getElementById("spg-final-radial-passes"),
    finalRadialPassesNote: document.getElementById("spg-final-radial-passes-note"),
    finalAxialPasses: document.getElementById("spg-final-axial-passes"),
    finalSpindleSpeed: document.getElementById("spg-final-spindle-speed"),
    finalFeedThread: document.getElementById("spg-final-feed-thread"),
    finalFeedCenter: document.getElementById("spg-final-feed-center"),
    finalMachiningTime: document.getElementById("spg-final-machining-time"),
    cncProgram: document.getElementById("spg-cnc-program"),
    copyCuttingData: document.getElementById("spg-copy-cutting-data"),
    cuttingDataCopyMessage: document.getElementById("spg-cutting-data-copy-message"),
    copyCnc: document.getElementById("spg-copy-cnc"),
    copyMessage: document.getElementById("spg-copy-message"),
    compareContent: document.getElementById("spg-compare-content"),
    compareMaterial: document.getElementById("spg-compare-material"),
    compareThreadProfile: document.getElementById("spg-compare-thread-profile"),
    compareThreadSize: document.getElementById("spg-compare-thread-size"),
    compareDiameter: document.getElementById("spg-compare-diameter"),
    comparePitchLabel: document.getElementById("spg-compare-pitch-label"),
    comparePitchLabelText: document.querySelector("#spg-compare-pitch-label .spg-pitch-label-text"),
    comparePitch: document.getElementById("spg-compare-pitch"),
    compareThreadLength: document.getElementById("spg-compare-thread-length"),
    machineCost: document.getElementById("spg-machine-cost"),
    compareSummary: document.getElementById("spg-compare-summary"),
    compareToolA: document.getElementById("spg-compare-tool-a"),
    compareToolAType: document.getElementById("spg-compare-tool-a-type"),
    compareToolASummary: document.getElementById("spg-compare-tool-a-summary"),
    compareToolAPrice: document.getElementById("spg-compare-tool-a-price"),
    compareToolALife: document.getElementById("spg-compare-tool-a-life"),
    compareToolADiameter: document.getElementById("spg-compare-tool-a-diameter"),
    compareToolALength: document.getElementById("spg-compare-tool-a-length"),
    compareToolAFlutes: document.getElementById("spg-compare-tool-a-flutes"),
    compareToolASpeed: document.getElementById("spg-compare-tool-a-speed"),
    compareToolAFeed: document.getElementById("spg-compare-tool-a-feed"),
    compareToolAPasses: document.getElementById("spg-compare-tool-a-passes"),
    compareToolB: document.getElementById("spg-compare-tool-b"),
    compareToolBType: document.getElementById("spg-compare-tool-b-type"),
    compareToolBSummary: document.getElementById("spg-compare-tool-b-summary"),
    compareToolBPrice: document.getElementById("spg-compare-tool-b-price"),
    compareToolBLife: document.getElementById("spg-compare-tool-b-life"),
    compareToolBDiameter: document.getElementById("spg-compare-tool-b-diameter"),
    compareToolBLength: document.getElementById("spg-compare-tool-b-length"),
    compareToolBFlutes: document.getElementById("spg-compare-tool-b-flutes"),
    compareToolBSpeed: document.getElementById("spg-compare-tool-b-speed"),
    compareToolBFeed: document.getElementById("spg-compare-tool-b-feed"),
    compareToolBPasses: document.getElementById("spg-compare-tool-b-passes"),
    costData: document.getElementById("spg-cost-data")
  };

  let currentResult = null;
  let compareInitialized = false;
  let compareDiscountValue = "";

  function compareDiscountActive() {
    const percent = compareDiscountPercent();
    return Number.isFinite(percent) && percent > 0 && percent <= 100;
  }

  function compareDiscountPercent() {
    return Number(compareDiscountValue.replace(",", "."));
  }

  function updateCompareDiscount(input) {
    compareDiscountValue = compareFieldValue(input);
    writeCompareStorage("smiprog.compare.discount", { value: compareDiscountValue, enabled: compareDiscountActive() });
    renderCostData();
  }

  function createCompareDiscountInput(side, mobile = false) {
    const input = document.createElement("input");
    input.setAttribute("data-private", "");
    input.id = `spg-compare-discount-${side}${mobile ? "-mobile" : ""}`;
    input.className = "spg-control spg-compare-discount-input";
    if (mobile) input.classList.add("spg-compare-mobile-row-input");
    input.type = "text";
    input.min = "0";
    input.max = "100";
    input.step = "any";
    input.inputMode = "decimal";
    input.placeholder = "%";
    input.setAttribute("aria-label", `${uiText(side === "a" ? "field.toolA" : "field.toolB")} ${uiText("compare.discount")}`);
    input.value = compareDiscountValue;
    const percent = compareDiscountPercent();
    input.setAttribute("aria-invalid", String(!Number.isFinite(percent) || percent < 0 || percent > 100));
    input.addEventListener("input", () => updateCompareDiscount(input));
    return input;
  }

  function readCompareStorage(key, fallback) {
    try { return JSON.parse(global.localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; }
  }

  function writeCompareStorage(key, value) {
    if (jobIsolated) return;
    try { global.localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* Session values remain usable. */ }
  }

  function compareCurrency() {
    if (jobCurrency) return jobCurrency;
    return (i18n.getLocale ? i18n.getLocale() : "en").split("-")[0] === "sv" ? "SEK" : "EUR";
  }

  function compareReferencePrice(tool) {
    if (!tool || tool.isCustom || !Number.isFinite(tool.priceEur)) return null;
    const cents = Math.round(tool.priceEur * 100);
    return compareCurrency() === "SEK" ? Math.floor((cents * 108 + 500) / 1000) : cents / 100;
  }

  function compareFieldValue(input) {
    return input.validity.badInput ? "NaN" : input.value;
  }

  function persistComparePrices() {
    writeCompareStorage(`smiprog.compare.money.${compareCurrency()}`, {
      machine: compareFieldValue(elements.machineCost),
      a: compareFieldValue(elements.compareToolAPrice), b: compareFieldValue(elements.compareToolBPrice)
    });
  }

  function updateMachineCostLabel() {
    document.querySelector('label[for="spg-machine-cost"] span').textContent = `${uiText("compare.hourlyRate")} (${compareCurrency() === "SEK" ? "kr" : "EUR"})`;
  }

  function useCurrentCompareSetup() {
    const firstVisit = !compareInitialized;
    jobHand = elements.threadHand.value;
    jobArticles.a = jobArticles.main;
    delete jobArticles.b;
    compareInitialized = true;
    const main = getMainThreadControls();
    const target = getCompareThreadControls();
    elements.compareMaterial.value = elements.material.value;
    target.threadProfile.value = main.threadProfile.value;
    target.diameter.value = main.diameter.value;
    target.pitch.value = main.pitch.value;
    currentComparePitchMode = updatePitchField(target);
    updateThreadSizeOptions(main.threadSize.value, target);
    elements.compareThreadLength.value = elements.threadLength.value;
    compareToolAId = elements.tool.value;
    elements.compareToolA.value = compareToolAId;
    compareToolACustomBaseId = customBaseToolId || elements.tool.value;
    compareToolBId = "";
    elements.compareToolB.value = "";
    for (const side of ["a", "b"]) {
      const controls = getCompareControls(side);
      for (const key of ["price", "life", "diameter", "length", "flutes", "speed", "feed", "passes"]) controls[key].value = "";
    }
    const a = getCompareControls("a");
    a.speed.value = elements.overrideCuttingSpeed.value;
    a.feed.value = elements.overrideFeed.value;
    a.passes.value = elements.overrideRadialPasses.value;
    if (isCustomToolSelected()) {
      a.diameter.value = elements.overrideCutterDiameter.value;
      a.length.value = elements.overrideEdgeLength.value;
      a.flutes.value = elements.overrideFlutes.value;
    }
    if (firstVisit && !jobIsolated) {
      const saved = readCompareStorage(`smiprog.compare.money.${compareCurrency()}`, {});
      elements.compareToolAPrice.value = saved.a ?? "";
      elements.compareToolBPrice.value = saved.b ?? "";
    }
    renderCostData();
    persistComparePrices();
  }
  let currentPitchMode = "mm";
  let currentComparePitchMode = "mm";
  let requestedToolId = "";
  let customBaseToolId = "";
  let diameterToolId = "";
  let catalogueDiameter = "";
  let compareToolAId = "";
  let compareToolBId = "";
  let compareToolACustomBaseId = "";
  let compareToolBCustomBaseId = "";
  let currentCompareResults = null;
  const THREAD_SIZE_CUSTOM = "custom";
  const CUSTOM_TOOL_ID = "__custom_tool__";
  const DEFAULT_THREAD_MILL_IMAGE = "NB08075D21_1.5ISO_AC.webp";
  const CUSTOM_SINGLE_TOOTH_IMAGE = "NS06045D16_P60_AC.webp";
  const CUSTOM_TWO_TEETH_IMAGE = "NM06045E16_1.0ISO_AC.webp";
  const widgetConfig = global.SmiProgConfig || {};
  const ASSET_BASE = String(widgetConfig.assetBase || global.SmiProgAssetBase || "./assets/").replace(/\/?$/, "/");
  const THREAD_MILL_IMAGE_BASE = `${ASSET_BASE}thread-mills/`;
  const DEFAULT_MATERIAL_SELECTOR_API_URL = "https://smicut-material-selector-production.up.railway.app/api/chat";
  const MATERIAL_SELECTOR_API_URL = widgetConfig.materialSelectorApiUrl || global.SmiProgMaterialSelectorApiUrl
    || (global.location && global.location.hostname === "smiprog-web-production.up.railway.app"
      ? "/api/material-selector"
      : DEFAULT_MATERIAL_SELECTOR_API_URL);

  const threadProfileOptions = [
    { id: "m", label: "M - Metric coarse", coreProfileId: "m", pitchMode: "mm", sizeTableId: "metricCoarse" },
    { id: "m-manual", label: "M - Metric fine", coreProfileId: "m", pitchMode: "mm" },
    { id: "unc", label: "UNC - Unified", coreProfileId: "un", pitchMode: "tpi", sizeTableId: "unc" },
    { id: "unf", label: "UNF - Unified", coreProfileId: "un", pitchMode: "tpi", sizeTableId: "unf" },
    { id: "unef", label: "UNEF - Unified", coreProfileId: "un", pitchMode: "tpi", sizeTableId: "unef" },
    { id: "un", label: "UN - Unified (manual)", coreProfileId: "un", pitchMode: "tpi" },
    { id: "g", label: "G - Whitworth Pipe Thread", coreProfileId: "g", pitchMode: "tpi", sizeTableId: "g" },
    { id: "g-manual", label: "G - Whitworth (manual)", coreProfileId: "g", pitchMode: "tpi" },
    { id: "bspt", label: "BSPT - Tapered Pipe Thread", coreProfileId: "bspt", pitchMode: "tpi", sizeTableId: "bspt" },
    { id: "pg", label: "PG - Steel Conduit Thread DIN 40430", coreProfileId: "pg", pitchMode: "tpi", sizeTableId: "pg" },
    { id: "npt", label: "NPT - Tapered Pipe Thread", coreProfileId: "npt", pitchMode: "tpi", sizeTableId: "npt" },
    { id: "nptf", label: "NPTF - Tapered Pipe Thread", coreProfileId: "nptf", pitchMode: "tpi", sizeTableId: "nptf" },
    { id: "npsf", label: "NPSF - Pipe Thread", coreProfileId: "npsf", pitchMode: "tpi", sizeTableId: "npsf" }
  ];

  const defaultThreadSizeLabels = {
    m: "M10",
    unc: "1/4-20 UNC",
    unf: "1/4-28 UNF",
    unef: "1/4-32 UNEF",
    g: "G 1/4",
    bspt: "BSPT 1/4",
    pg: "PG 9",
    npt: "NPT 1/4",
    nptf: "NPTF 1/4",
    npsf: "NPSF 1/4"
  };

  const metricCoarseThreadSizes = [
    { label: "M1", diameter: 1, pitch: 0.25 },
    { label: "M1.1", diameter: 1.1, pitch: 0.25 },
    { label: "M1.2", diameter: 1.2, pitch: 0.25 },
    { label: "M1.4", diameter: 1.4, pitch: 0.3 },
    { label: "M1.6", diameter: 1.6, pitch: 0.35 },
    { label: "M1.8", diameter: 1.8, pitch: 0.35 },
    { label: "M2", diameter: 2, pitch: 0.4 },
    { label: "M2.2", diameter: 2.2, pitch: 0.45 },
    { label: "M2.5", diameter: 2.5, pitch: 0.45 },
    { label: "M3", diameter: 3, pitch: 0.5 },
    { label: "M3.5", diameter: 3.5, pitch: 0.6 },
    { label: "M4", diameter: 4, pitch: 0.7 },
    { label: "M4.5", diameter: 4.5, pitch: 0.75 },
    { label: "M5", diameter: 5, pitch: 0.8 },
    { label: "M6", diameter: 6, pitch: 1 },
    { label: "M8", diameter: 8, pitch: 1.25 },
    { label: "M10", diameter: 10, pitch: 1.5 },
    { label: "M12", diameter: 12, pitch: 1.75 },
    { label: "M14", diameter: 14, pitch: 2 },
    { label: "M16", diameter: 16, pitch: 2 },
    { label: "M18", diameter: 18, pitch: 2.5 },
    { label: "M20", diameter: 20, pitch: 2.5 },
    { label: "M22", diameter: 22, pitch: 2.5 },
    { label: "M24", diameter: 24, pitch: 3 },
    { label: "M27", diameter: 27, pitch: 3 },
    { label: "M30", diameter: 30, pitch: 3.5 },
    { label: "M33", diameter: 33, pitch: 3.5 },
    { label: "M36", diameter: 36, pitch: 4 },
    { label: "M39", diameter: 39, pitch: 4 }
  ];

  const metricFineKeys = [
    "1|0.25", "1|0.2", "1.1|0.25", "1.1|0.2", "1.2|0.25", "1.2|0.2", "1.4|0.3", "1.4|0.2",
    "1.6|0.35", "1.6|0.2", "1.7|0.35", "1.7|0.2", "1.8|0.35", "1.8|0.2", "2|0.25", "2.2|0.25",
    "2.3|0.4", "2.3|0.25", "2.6|0.45", "2.5|0.35", "2.6|0.35", "3|0.35", "3|0.6", "3.5|0.35",
    "3.5|0.75", "4|0.35", "4|0.5", "4|0.75", "4|0.8", "4.5|0.5", "5|0.5", "5|0.9", "5|1",
    "5.5|0.5", "5.5|0.9", "6|0.5", "6|0.75", "6|1.25", "7|0.5", "7|0.75", "7|1", "8|0.5",
    "8|0.75", "8|1", "8|1.5", "9|0.75", "9|1", "9|1.25", "10|0.5", "10|0.75", "10|1",
    "10|1.25", "11|0.75", "11|1", "11|1.5", "11|1.25", "12|0.75", "12|1", "12|1.25",
    "12|1.5", "13|0.75", "13|1", "13|1.25", "13|1.5", "13|1.75", "14|0.75", "14|1",
    "14|1.25", "14|1.5", "15|1", "15|1.25", "15|1.5", "15|2", "16|1", "16|1.25", "16|1.5",
    "17|1", "17|1.25", "17|1.5", "18|1", "18|1.25", "18|1.5", "18|2", "19|1", "19|1.25",
    "19|1.5", "20|1", "20|1.25", "20|1.5", "20|2", "21|1", "21|1.25", "21|1.5", "22|1",
    "22|1.25", "22|1.5", "22|2", "23|1", "23|1.5", "24|1", "24|1.25", "24|1.5", "24|2",
    "25|1", "25|1.25", "25|1.5", "25|2", "26|1", "26|1.5", "26|2", "27|1", "27|1.5", "27|2",
    "28|1", "28|1.5", "28|2", "30|1", "30|1.5", "30|2", "30|3", "32|1", "32|1.5", "32|2",
    "33|1", "33|1.5", "33|2", "33|3", "34|1.5", "34|2", "35|1.5", "36|1.5", "36|2", "36|3",
    "38|1.5", "38|2", "39|1.5", "39|2", "39|3", "40|1.5", "40|2", "40|3", "42|4.5",
    "42|1.5", "42|2", "42|3", "44|1.5", "45|4.5", "45|1.5", "45|2", "45|3", "45|4",
    "48|5", "48|1.5", "48|2", "48|3", "48|4", "50|1.5", "50|2", "50|3", "52|1.5", "52|2",
    "52|3", "52|4", "52|5", "56|5.5", "56|1.5", "56|2", "56|3", "56|4", "60|5.5",
    "60|1.5", "60|2", "60|3", "60|4", "64|6", "68|6", "63|1.5"
  ];

  const unifiedCoarseThreadSizes = [
    { label: "No. 1-64 UNC", diameter: 1.854, tpi: 64 },
    { label: "No. 2-56 UNC", diameter: 2.184, tpi: 56 },
    { label: "No. 3-48 UNC", diameter: 2.515, tpi: 48 },
    { label: "No. 4-40 UNC", diameter: 2.845, tpi: 40 },
    { label: "No. 5-40 UNC", diameter: 3.175, tpi: 40 },
    { label: "No. 6-32 UNC", diameter: 3.505, tpi: 32 },
    { label: "No. 8-32 UNC", diameter: 4.166, tpi: 32 },
    { label: "No. 10-24 UNC", diameter: 4.826, tpi: 24 },
    { label: "No. 12-24 UNC", diameter: 5.486, tpi: 24 },
    { label: "1/4-20 UNC", diameter: 6.35, tpi: 20 },
    { label: "5/16-18 UNC", diameter: 7.938, tpi: 18 },
    { label: "3/8-16 UNC", diameter: 9.525, tpi: 16 },
    { label: "7/16-14 UNC", diameter: 11.113, tpi: 14 },
    { label: "1/2-13 UNC", diameter: 12.7, tpi: 13 },
    { label: "9/16-12 UNC", diameter: 14.288, tpi: 12 },
    { label: "5/8-11 UNC", diameter: 15.875, tpi: 11 },
    { label: "3/4-10 UNC", diameter: 19.05, tpi: 10 },
    { label: "7/8-9 UNC", diameter: 22.225, tpi: 9 },
    { label: "1-8 UNC", diameter: 25.4, tpi: 8 },
    { label: "1 1/8-7 UNC", diameter: 28.575, tpi: 7 },
    { label: "1 1/4-7 UNC", diameter: 31.75, tpi: 7 },
    { label: "1 3/8-6 UNC", diameter: 34.925, tpi: 6 },
    { label: "1 1/2-6 UNC", diameter: 38.1, tpi: 6 },
    { label: "1 3/4-5 UNC", diameter: 44.45, tpi: 5 },
    { label: "2-4 1/2 UNC", diameter: 50.8, tpi: 4.5 },
    { label: "2 1/4-4 1/2 UNC", diameter: 57.15, tpi: 4.5 },
    { label: "2 1/2-4 UNC", diameter: 63.5, tpi: 4 }
  ];

  const unifiedFineThreadSizes = [
    { label: "No. 0-80 UNF", diameter: 1.524, tpi: 80 },
    { label: "No. 1-72 UNF", diameter: 1.854, tpi: 72 },
    { label: "No. 2-64 UNF", diameter: 2.184, tpi: 64 },
    { label: "No. 3-56 UNF", diameter: 2.515, tpi: 56 },
    { label: "No. 4-48 UNF", diameter: 2.845, tpi: 48 },
    { label: "No. 5-44 UNF", diameter: 3.175, tpi: 44 },
    { label: "No. 6-40 UNF", diameter: 3.505, tpi: 40 },
    { label: "No. 8-36 UNF", diameter: 4.166, tpi: 36 },
    { label: "No. 10-32 UNF", diameter: 4.826, tpi: 32 },
    { label: "No. 12-28 UNF", diameter: 5.486, tpi: 28 },
    { label: "1/4-28 UNF", diameter: 6.35, tpi: 28 },
    { label: "5/16-24 UNF", diameter: 7.938, tpi: 24 },
    { label: "3/8-24 UNF", diameter: 9.525, tpi: 24 },
    { label: "7/16-20 UNF", diameter: 11.113, tpi: 20 },
    { label: "1/2-20 UNF", diameter: 12.7, tpi: 20 },
    { label: "9/16-18 UNF", diameter: 14.288, tpi: 18 },
    { label: "5/8-18 UNF", diameter: 15.875, tpi: 18 },
    { label: "3/4-16 UNF", diameter: 19.05, tpi: 16 },
    { label: "7/8-14 UNF", diameter: 22.225, tpi: 14 },
    { label: "1-12 UNF", diameter: 25.4, tpi: 12 },
    { label: "1 1/8-12 UNF", diameter: 28.575, tpi: 12 },
    { label: "1 1/4-12 UNF", diameter: 31.75, tpi: 12 },
    { label: "1 3/8-12 UNF", diameter: 34.925, tpi: 12 },
    { label: "1 1/2-12 UNF", diameter: 38.1, tpi: 12 }
  ];

  const unifiedExtraFineThreadSizes = [
    { label: "No. 12-32 UNEF", diameter: 5.486, tpi: 32 },
    { label: "1/4-32 UNEF", diameter: 6.35, tpi: 32 },
    { label: "5/16-32 UNEF", diameter: 7.938, tpi: 32 },
    { label: "3/8-32 UNEF", diameter: 9.525, tpi: 32 },
    { label: "7/16-28 UNEF", diameter: 11.113, tpi: 28 },
    { label: "1/2-28 UNEF", diameter: 12.7, tpi: 28 },
    { label: "9/16-24 UNEF", diameter: 14.288, tpi: 24 },
    { label: "5/8-24 UNEF", diameter: 15.875, tpi: 24 },
    { label: "3/4-20 UNEF", diameter: 19.05, tpi: 20 },
    { label: "7/8-20 UNEF", diameter: 22.225, tpi: 20 },
    { label: "1-20 UNEF", diameter: 25.4, tpi: 20 },
    { label: "1 1/16-18 UNEF", diameter: 26.988, tpi: 18 },
    { label: "1 1/8-18 UNEF", diameter: 28.575, tpi: 18 },
    { label: "1 3/16-18 UNEF", diameter: 30.163, tpi: 18 },
    { label: "1 1/4-18 UNEF", diameter: 31.75, tpi: 18 },
    { label: "1 5/16-18 UNEF", diameter: 33.338, tpi: 18 },
    { label: "1 3/8-18 UNEF", diameter: 34.925, tpi: 18 },
    { label: "1 7/16-18 UNEF", diameter: 36.513, tpi: 18 },
    { label: "1 1/2-18 UNEF", diameter: 38.1, tpi: 18 },
    { label: "1 9/16-18 UNEF", diameter: 39.688, tpi: 18 },
    { label: "1 5/8-18 UNEF", diameter: 41.275, tpi: 18 },
    { label: "1 11/16-18 UNEF", diameter: 42.863, tpi: 18 }
  ];

  const bspThreadSizes = [
    { label: "1/16", diameter: 7.723, tpi: 28 },
    { label: "1/8", diameter: 9.728, tpi: 28 },
    { label: "1/4", diameter: 13.157, tpi: 19 },
    { label: "3/8", diameter: 16.662, tpi: 19 },
    { label: "1/2", diameter: 20.955, tpi: 14 },
    { label: "5/8", diameter: 22.911, tpi: 14 },
    { label: "3/4", diameter: 26.441, tpi: 14 },
    { label: "7/8", diameter: 30.201, tpi: 14 },
    { label: "1", diameter: 33.249, tpi: 11 },
    { label: "1 1/8", diameter: 37.897, tpi: 11 },
    { label: "1 1/4", diameter: 41.91, tpi: 11 },
    { label: "1 1/2", diameter: 47.803, tpi: 11 },
    { label: "1 3/4", diameter: 53.746, tpi: 11 },
    { label: "2", diameter: 59.614, tpi: 11 }
  ];

  const pgThreadSizes = [
    { label: "PG 7", diameter: 12.5, pitch: 1.27, tpi: 20 },
    { label: "PG 9", diameter: 15.2, pitch: 1.411, tpi: 18 },
    { label: "PG 11", diameter: 18.6, pitch: 1.411, tpi: 18 },
    { label: "PG 13.5", diameter: 20.4, pitch: 1.411, tpi: 18 },
    { label: "PG 16", diameter: 22.5, pitch: 1.411, tpi: 18 },
    { label: "PG 21", diameter: 28.3, pitch: 1.588, tpi: 16 },
    { label: "PG 29", diameter: 37, pitch: 1.588, tpi: 16 },
    { label: "PG 36", diameter: 47, pitch: 1.588, tpi: 16 },
    { label: "PG 42", diameter: 54, pitch: 1.588, tpi: 16 },
    { label: "PG 48", diameter: 59.3, pitch: 1.588, tpi: 16 }
  ];

  const threadSizeTables = {
    metricCoarse: dedupeThreadSizes(metricCoarseThreadSizes, "mm"),
    metricFine: dedupeThreadSizes(createMetricFineThreadSizes(), "mm"),
    unc: dedupeThreadSizes(unifiedCoarseThreadSizes, "tpi"),
    unf: dedupeThreadSizes(unifiedFineThreadSizes, "tpi"),
    unef: dedupeThreadSizes(unifiedExtraFineThreadSizes, "tpi"),
    g: prefixThreadSizeLabels("G ", bspThreadSizes),
    bspt: core.pipeTables.bspt.map((size) => normalizeThreadSize(size, "tpi")),
    npt: core.pipeTables.npt.map((size) => normalizeThreadSize(size, "tpi")),
    nptf: core.pipeTables.nptf.map((size) => normalizeThreadSize(size, "tpi")),
    npsf: core.pipeTables.npsf.map((size) => normalizeThreadSize(size, "tpi")),
    pg: pgThreadSizes.map((size) => normalizeThreadSize(size, "tpi"))
  };

  function getThreadProfile(threadProfileId) {
    return threadProfileOptions.find((profile) => profile.id === threadProfileId) || threadProfileOptions[0];
  }

  function getPitchMode(threadProfileId) {
    return getThreadProfile(threadProfileId).pitchMode;
  }

  function isManualThreadProfile(threadProfileId) {
    return !getThreadProfile(threadProfileId).sizeTableId;
  }

  function getCoreThreadProfileId(threadProfileId) {
    return getThreadProfile(threadProfileId).coreProfileId;
  }

  function roundDimension(value) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return NaN;
    return Math.round((numericValue + Number.EPSILON) * 1000) / 1000;
  }

  function formatThreadSizeNumber(value) {
    const roundedValue = roundDimension(value);
    return Number.isFinite(roundedValue) ? String(roundedValue) : "";
  }

  function getThreadSizePitchValue(size, pitchMode) {
    const directValue = pitchMode === "tpi" ? Number(size.tpi) : Number(size.pitch);
    if (Number.isFinite(directValue) && directValue > 0) return directValue;
    const convertedSource = pitchMode === "tpi" ? Number(size.pitch) : Number(size.tpi);
    return Number.isFinite(convertedSource) && convertedSource > 0 ? 25.4 / convertedSource : NaN;
  }

  function normalizeThreadSize(size, pitchMode) {
    const pitchValue = getThreadSizePitchValue(size, pitchMode);
    return {
      ...size,
      pitchMode,
      value: `${size.label}|${formatThreadSizeNumber(size.diameter)}|${formatThreadSizeNumber(pitchValue)}`
    };
  }

  function createMetricFineThreadSizes() {
    return metricFineKeys.map((key) => {
      const [diameter, pitch] = key.split("|").map(Number);
      return {
        label: `M${formatThreadSizeNumber(diameter)}x${formatThreadSizeNumber(pitch)}`,
        diameter,
        pitch
      };
    });
  }

  function prefixThreadSizeLabels(prefix, sizes) {
    return sizes.map((size) => normalizeThreadSize({ ...size, label: `${prefix}${size.label}` }, "tpi"));
  }

  function dedupeThreadSizes(sizes, pitchMode) {
    const seenDimensions = new Set();
    return sizes
      .map((size) => normalizeThreadSize(size, pitchMode))
      .filter((size) => {
        const key = `${formatThreadSizeNumber(size.diameter)}|${formatThreadSizeNumber(getThreadSizePitchValue(size, pitchMode))}`;
        if (seenDimensions.has(key)) return false;
        seenDimensions.add(key);
        return true;
      })
      .sort((a, b) => {
        const diameterDelta = Number(a.diameter) - Number(b.diameter);
        if (diameterDelta !== 0) return diameterDelta;
        const pitchDelta = getThreadSizePitchValue(a, pitchMode) - getThreadSizePitchValue(b, pitchMode);
        return pitchDelta !== 0 ? pitchDelta : a.label.localeCompare(b.label);
      });
  }

  function getThreadSizes(threadProfileId) {
    const sizeTableId = getThreadProfile(threadProfileId).sizeTableId;
    return sizeTableId ? (threadSizeTables[sizeTableId] || []) : [];
  }

  function findThreadSizeByDimensions(threadProfileId, diameter, pitchValue) {
    const sizes = getThreadSizes(threadProfileId);
    const roundedDiameter = roundDimension(diameter);
    const roundedPitch = roundDimension(pitchValue);
    if (!Number.isFinite(roundedDiameter) || !Number.isFinite(roundedPitch)) return null;
    return sizes.find((size) => {
      const sizePitchValue = getThreadSizePitchValue(size, getPitchMode(threadProfileId));
      return roundDimension(size.diameter) === roundedDiameter && roundDimension(sizePitchValue) === roundedPitch;
    }) || null;
  }

  function getDefaultThreadSize(threadProfileId) {
    const sizes = getThreadSizes(threadProfileId);
    if (!sizes.length) return null;
    const defaultLabel = defaultThreadSizeLabels[threadProfileId];
    return sizes.find((size) => size.label === defaultLabel) || sizes[0];
  }

  function getMainThreadControls() {
    return {
      threadProfile: elements.threadProfile,
      threadSize: elements.threadSize,
      diameter: elements.diameter,
      pitch: elements.pitch,
      pitchLabelText: elements.pitchLabelText
    };
  }

  function getCompareThreadControls() {
    return {
      threadProfile: elements.compareThreadProfile,
      threadSize: elements.compareThreadSize,
      diameter: elements.compareDiameter,
      pitch: elements.comparePitch,
      pitchLabelText: elements.comparePitchLabelText
    };
  }

  function updateThreadSizeOptions(preferredValue, controls = getMainThreadControls()) {
    const profileId = controls.threadProfile.value;
    const sizes = getThreadSizes(profileId);
    controls.threadSize.innerHTML = "";
    if (!sizes.length) {
      controls.threadSize.appendChild(option(THREAD_SIZE_CUSTOM, uiText("option.manualSize"), true));
      controls.threadSize.value = THREAD_SIZE_CUSTOM;
      controls.threadSize.disabled = true;
      updateThreadDimensionLock(controls);
      return;
    }

    const matchingSize = findThreadSizeByDimensions(profileId, controls.diameter.value, controls.pitch.value);
    const defaultSize = getDefaultThreadSize(profileId) || sizes[0];
    const hasPreferredValue = preferredValue && sizes.some((size) => size.value === preferredValue);
    const selectedValue = hasPreferredValue ? preferredValue : (matchingSize ? matchingSize.value : defaultSize.value);

    controls.threadSize.disabled = false;
    sizes.forEach((size) => {
      controls.threadSize.appendChild(option(size.value, size.label, size.value === selectedValue));
    });
    controls.threadSize.value = selectedValue;
    updateThreadDimensionLock(controls);
  }

  function getSelectedThreadSize(controls = getMainThreadControls()) {
    return getThreadSizes(controls.threadProfile.value).find((size) => size.value === controls.threadSize.value) || null;
  }

  function applyThreadSizeSelection(controls = getMainThreadControls()) {
    if (isManualThreadProfile(controls.threadProfile.value)) return;
    const selectedSize = getSelectedThreadSize(controls);
    if (!selectedSize) return;
    const pitchMode = getPitchMode(controls.threadProfile.value);
    controls.diameter.value = formatPitchInputValue(selectedSize.diameter);
    controls.pitch.value = formatPitchInputValue(getThreadSizePitchValue(selectedSize, pitchMode));
  }

  function applyDefaultForThreadProfile(previousPitchMode, controls = getMainThreadControls()) {
    const defaultSize = getDefaultThreadSize(controls.threadProfile.value);
    if (defaultSize) {
      updateThreadSizeOptions(defaultSize.value, controls);
      controls.threadSize.value = defaultSize.value;
      applyThreadSizeSelection(controls);
      return;
    }

    updateThreadSizeOptions(THREAD_SIZE_CUSTOM, controls);
    controls.threadSize.value = THREAD_SIZE_CUSTOM;
    if (previousPitchMode !== getPitchMode(controls.threadProfile.value)) {
      controls.pitch.value = "";
    }
  }

  function handleThreadProfileChange() {
    const previousPitchMode = currentPitchMode;
    currentPitchMode = updatePitchField(getMainThreadControls());
    applyDefaultForThreadProfile(previousPitchMode, getMainThreadControls());
    recalculate();
  }

  function handleCompareThreadProfileChange() {
    const previousPitchMode = currentComparePitchMode;
    currentComparePitchMode = updatePitchField(getCompareThreadControls());
    const controls = getCompareThreadControls();
    if (isManualThreadProfile(controls.threadProfile.value)) {
      updateThreadSizeOptions(THREAD_SIZE_CUSTOM, controls);
      const preferred = currentComparePitchMode === "mm" ? 1.5 : (getCoreThreadProfileId(controls.threadProfile.value) === "g" ? 19 : 20);
      const oldPitch = Number(controls.pitch.value);
      const profile = data.threadProfiles.find(profile => profile.id === getCoreThreadProfileId(controls.threadProfile.value));
      const candidates = data.tools.filter(tool => Number(tool.threadProfileCode) === Number(profile.excelId)
        && tool.minThreadDiameter <= Number(controls.diameter.value) && tool.cuttingEdgeLength >= Number(elements.compareThreadLength.value));
      const pitches = [...new Set(candidates.map(tool => tool.pitch))];
      if (previousPitchMode !== currentComparePitchMode || !pitches.includes(oldPitch)) controls.pitch.value = String(pitches.includes(preferred) || !pitches.length ? preferred : pitches[0]);
    } else {
      applyDefaultForThreadProfile(previousPitchMode, controls);
    }
    recalculate({ keepTool: true });
  }

  function syncThreadSizeFromDimensions(controls = getMainThreadControls()) {
    if (isManualThreadProfile(controls.threadProfile.value)) {
      controls.threadSize.value = THREAD_SIZE_CUSTOM;
      return;
    }
    // Field 4 can change independently of the nominal pipe size and TPI.
    if (isTaperedProfile(controls.threadProfile.value)) return;
    const matchingSize = findThreadSizeByDimensions(controls.threadProfile.value, controls.diameter.value, controls.pitch.value);
    if (matchingSize) {
      controls.threadSize.value = matchingSize.value;
      return;
    }
    if (!getSelectedThreadSize(controls)) {
      const defaultSize = getDefaultThreadSize(controls.threadProfile.value);
      if (defaultSize) controls.threadSize.value = defaultSize.value;
      applyThreadSizeSelection(controls);
    }
  }

  function formatPitchInputValue(value) {
    if (!Number.isFinite(value)) return "";
    const rounded = Math.round((value + Number.EPSILON) * 1000) / 1000;
    return String(rounded);
  }

  function updateThreadDimensionLock(controls = getMainThreadControls()) {
    const profile = controls.threadProfile.value;
    [controls.diameter, controls.pitch].forEach((element) => {
      const locked = !isManualThreadProfile(profile) &&
        !(element === controls.diameter && isTaperedProfile(profile));
      element.readOnly = locked;
      element.classList.toggle("spg-control-readonly", locked);
      element.setAttribute("aria-readonly", locked ? "true" : "false");
    });
  }

  function option(value, label, selected) {
    const optionElement = document.createElement("option");
    optionElement.value = value;
    optionElement.textContent = label;
    if (selected) optionElement.selected = true;
    return optionElement;
  }

  function fillSelect(select, items, selectedValue, getValue, getLabel) {
    select.innerHTML = "";
    items.forEach((item, index) => {
      select.appendChild(option(getValue(item), getLabel(item, index), String(getValue(item)) === String(selectedValue)));
    });
  }

  function fillThreadProfileSelect(select, selectedValue) {
    select.innerHTML = "";
    threadProfileOptions.forEach((profile) => {
      const optionElement = option(profile.id, uiText(`profile.${profile.id}`, profile.label), profile.id === selectedValue);
      if (profile.hidden) optionElement.hidden = true;
      select.appendChild(optionElement);
    });
  }

  function resultRow(label, value, highlight) {
    const row = document.createElement("div");
    row.className = highlight ? "spg-result-row spg-result-row-highlight" : "spg-result-row";

    const labelElement = document.createElement("span");
    labelElement.className = "spg-result-label";
    labelElement.textContent = label;

    const valueElement = document.createElement("span");
    valueElement.className = "spg-result-value";
    valueElement.textContent = value;

    row.appendChild(labelElement);
    row.appendChild(valueElement);
    return row;
  }

  function setText(element, value) {
    if (element) element.textContent = value;
  }

  function setNote(message) {
    elements.note.textContent = message;
    elements.noteFrame.hidden = false;
  }

  function setReferenceValueState(element, muted) {
    if (element) element.classList.toggle("spg-result-value-muted", muted);
  }

  function isCustomToolSelected() {
    return elements.tool.value === CUSTOM_TOOL_ID;
  }

  function formatDimension(value) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return "-";
    return numericValue.toLocaleString(i18n.getNumberLocale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatToolPitch(tool) {
    const numericValue = Number(tool && tool.pitch);
    if (!Number.isFinite(numericValue)) return "-";
    const pitchMode = getPitchMode(elements.threadProfile.value);
    const formattedValue = numericValue.toLocaleString(i18n.getNumberLocale(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3
    });
    return pitchMode === "tpi" ? `${formattedValue} TPI` : `${formattedValue} mm`;
  }

  function formatNumberInput(value, decimals) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue.toFixed(decimals) : "";
  }

  function formatSpindleSpeed(value) {
    return Number.isFinite(value) ? String(Math.round(value)) : "-";
  }

  function formatDecimal(value, decimals) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return "-";
    return numericValue.toLocaleString(i18n.getNumberLocale(), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function formatMachiningSeconds(value) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return "-";
    const decimals = Math.abs(numericValue - Math.round(numericValue)) < 0.000001 ? 0 : 1;
    return numericValue.toLocaleString(i18n.getNumberLocale(), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function formatCopyInputNumber(value, maxDecimals) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return String(value || "-");
    return numericValue.toLocaleString(i18n.getNumberLocale(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDecimals
    });
  }

  function getSelectedText(select) {
    return select && select.selectedOptions[0] ? select.selectedOptions[0].textContent.trim() : "-";
  }

  function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getMaterialIndexFromId(materialId) {
    return data.materials.findIndex((material) => String(material.id) === String(materialId));
  }

  function getMaterialTranslation(index) {
    const material = data.materials[index];
    if (!material) return { group: "", descriptor: "" };

    const group = material.groupKey
      ? uiText(`materialGroup.${material.groupKey}`, material.group || "")
      : (material.group || "");
    const descriptor = material.key
      ? uiText(`materialDescriptor.${material.key}`, material.descriptor || "")
      : (material.descriptor || "");
    return { group, descriptor };
  }

  function getMaterialDetails(material) {
    if (!material) return "";
    const details = [material.hardness, material.tensile].filter(Boolean);
    return details.length ? ` (${details.join(", ")})` : "";
  }

  function getMaterialSourceShortLabelByIndex(index) {
    const material = data.materials[index];
    if (!material) return "";
    if (material.group && material.descriptor) return `${material.group}, ${material.descriptor}`;
    return String(material.label || "").replace(/\s*\([^)]*\)\s*$/, "");
  }

  function getMaterialLabelByIndex(index) {
    const material = data.materials[index];
    if (!material) return "";
    const { group, descriptor } = getMaterialTranslation(index);
    const shortLabel = group && descriptor ? `${group}, ${descriptor}` : getMaterialSourceShortLabelByIndex(index);
    return shortLabel ? shortLabel + getMaterialDetails(material) : (material.label || "");
  }

  function getMaterialShortLabelByIndex(index) {
    const { group, descriptor } = getMaterialTranslation(index);
    return group && descriptor ? `${group}, ${descriptor}` : getMaterialSourceShortLabelByIndex(index);
  }

  function getMaterialSourceLabelByIndex(index) {
    const material = data.materials[index];
    if (!material) return "";
    const shortLabel = getMaterialSourceShortLabelByIndex(index);
    return shortLabel ? shortLabel + getMaterialDetails(material) : (material.label || "");
  }

  function normalizeMaterialText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/n\/mm²/g, "n/mm2")
      .replace(/n\/mm\u00b2/g, "n/mm2")
      .replace(/\brm\s*\(\s*n\/mm2\s*\)\s*<\s*(\d+)/g, "rm < $1 n/mm2")
      .replace(/\bn\/mm2\s*<\s*(\d+)/g, "rm < $1 n/mm2")
      .replace(/\bmpa\b/g, "n/mm2")
      .replace(/\bhardness\b/g, " ")
      .replace(/\btensile\s+strength\b/g, " ")
      .replace(/\bstrength\b/g, " ")
      .replace(/\bmaterial\s+category\b/g, " ")
      .replace(/\bcategory\b/g, " ")
      .replace(/\s+/g, " ")
      .replace(/[.,;:()[\]{}*_`"'%]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getMaterialRecommendationText(text) {
      const source = text || '';
      const sections = [
          /(?:^|\n)##\s*(?:✅\s*)?[^\n]*(?:recommendation|rekommendation|anbefaling|recomendaci[oó]n|recommandation|empfehlung|aanbeveling|raccomandazione|zalecenie|rekomendasi|ajánlás|рекомендац|推奨|おすすめ|推荐|推薦|추천|권장)[^\n]*\s*\n([\s\S]*?)(?=\n##\s|\s*$)/i,
          /(?:^|\n)\s*👉\s*(?:\*\*)?([^\n]+?)(?:\*\*)?\s*(?=\n|$)/i
      ];

      for (let i = 0; i < sections.length; i++) {
          const match = source.match(sections[i]);
          if (match && match[1]) {
              return match[1];
          }
      }

      return '';
  }

  function findMaterialIndexFromNumberedCategory(text) {
    const match = String(text || "").match(/(?:material\s+category|materialkategori(?:nummer)?|category|kategori|material\s+number|material\s+no\.?|materialnummer|material\s+nr\.?)\s*(?:nr\.?|no\.?)?\s*[:#-]?\s*(\d{1,2})/i);
    if (!match) return -1;
    const index = Number.parseInt(match[1], 10) - 1;
    return index >= 0 && index < data.materials.length ? index : -1;
  }

  function findMaterialIndexFromKey(key) {
    const normalizedKey = String(key || "").trim().toLowerCase();
    if (!normalizedKey) return -1;
    return data.materials.findIndex((material) => {
      const materialKey = String(material.key || material.materialCategoryKey || "").trim().toLowerCase();
      return materialKey === normalizedKey;
    });
  }

  function findMaterialIndexFromText(text) {
    const recommendationText = getMaterialRecommendationText(text);
    if (!recommendationText) return findMaterialIndexFromNumberedCategory(text);
    const normalizedText = normalizeMaterialText(recommendationText);
    const matches = [];

    data.materials.forEach((material, index) => {
      const candidates = [
        getMaterialLabelByIndex(index),
        getMaterialShortLabelByIndex(index),
        getMaterialSourceLabelByIndex(index),
        getMaterialSourceShortLabelByIndex(index),
        material.label
      ];

      candidates.forEach((candidate) => {
        const normalizedCandidate = normalizeMaterialText(candidate);
        if (normalizedCandidate && normalizedText.includes(normalizedCandidate)) {
          matches.push({ index, length: normalizedCandidate.length });
        }
      });
    });

    if (!matches.length) return -1;

    matches.sort((left, right) => right.length - left.length);
    const bestLength = matches[0].length;
    const bestIndexes = matches
      .filter((match) => match.length === bestLength)
      .map((match) => match.index)
      .filter((index, position, indexes) => indexes.indexOf(index) === position);

    return bestIndexes.length === 1 ? bestIndexes[0] : -1;
  }

  function applyMaterialIndexToSmiProg(index) {
    const material = data.materials[index];
    if (!material) return false;

    [elements.material, elements.compareMaterial].forEach((select) => {
      if (!select) return;
      select.value = material.id;
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    recalculate({ keepTool: true });
    return true;
  }

  function initMaterialSelector() {
    global.SmiCutMaterialSelector.mount({
      root: document.getElementById("spg-material-selector-widget"),
      changeRoot: document.getElementById("smiprog-app"),
      apiUrl: MATERIAL_SELECTOR_API_URL,
      productName: "SmiProg",
      t: uiText,
      getLanguage: () => i18n.getMaterialSelectorLanguage(),
      bridge: {
        findMaterialIndexFromKey,
        findMaterialIndexFromText,
        getMaterialLabel: getMaterialLabelByIndex,
        applyMaterialIndex: applyMaterialIndexToSmiProg
      },
      isMaterialSelected: (index) => [elements.material, elements.compareMaterial]
        .every((select) => select.value === data.materials[index].id),
      calculators: [{
        key: "main",
        label: uiText("tabs.threadMilling", "Internal Thread Milling"),
        open: () => setActiveTab("main")
      }, {
        key: "compare",
        label: uiText("tabs.compare", "Compare"),
        open: () => setActiveTab("compare")
      }]
    });
  }

  function normalizeArticleCode(value) {
    return String(value || "").replace(/\s+/g, "").trim();
  }

  function getToolWebEntry(tool) {
    if (!tool || !tool.description) return null;
    const entry = toolWebLinks[normalizeArticleCode(tool.description)];
    if (!entry) return null;
    if (typeof entry === "string") return { ean: entry, image: "" };
    return entry;
  }

  function getToolPageUrl(tool) {
    const entry = getToolWebEntry(tool);
    const linkTarget = entry && (entry.url || entry.href || entry.ean);
    if (!linkTarget) return "";
    if (i18n.getLocaleKey() === "sv" && entry.shopProductID) {
      return `https://webshop.smicut.hansahosting.se/SWE/shop/productinfo/${encodeURIComponent(entry.shopProductID)}`;
    }
    if (/^https?:\/\//i.test(linkTarget)) return linkTarget;
    return `https://id.smicut.com/${linkTarget}`;
  }

  function getToolImageUrl(tool) {
    const entry = getToolWebEntry(tool);
    const imageTarget = entry && entry.image ? entry.image : DEFAULT_THREAD_MILL_IMAGE;
    return getThreadMillImageUrl(imageTarget);
  }

  function getThreadMillImageUrl(imageTarget) {
    const embedded = widgetConfig.embeddedAssets;
    if (embedded && embedded[`thread-mills/${imageTarget}`]) return embedded[`thread-mills/${imageTarget}`];
    if (/^https?:\/\//i.test(imageTarget)) return imageTarget;
    if (/^(?:\.\/|\.\.\/|\/)/.test(imageTarget)) return imageTarget;
    return `${THREAD_MILL_IMAGE_BASE}${encodeURIComponent(imageTarget)}`;
  }

  function createThreadMillImage(tool, altText, imageTarget) {
    const imageFrame = document.createElement("div");
    imageFrame.className = "spg-thread-mill-image-frame";
    const image = document.createElement("img");
    image.className = "spg-thread-mill-image";
    image.src = imageTarget ? getThreadMillImageUrl(imageTarget) : getToolImageUrl(tool);
    image.alt = altText || uiText("tool.description.standard");
    image.loading = "lazy";
    image.addEventListener("error", () => {
      const fallbackSrc = getThreadMillImageUrl(DEFAULT_THREAD_MILL_IMAGE);
      if (image.src === fallbackSrc) return;
      image.src = fallbackSrc;
    });
    imageFrame.appendChild(image);
    return imageFrame;
  }

  function isSameRoundedDimension(leftValue, rightValue) {
    const left = roundDimension(leftValue);
    const right = roundDimension(rightValue);
    return Number.isFinite(left) && Number.isFinite(right) && left === right;
  }

  function getCustomThreadMillImage(result) {
    const threadPitch = result && result.input ? Number(result.input.programPitch) : NaN;
    const cuttingLength = result && result.tool && result.tool.isCustom
      ? Number(result.tool.cuttingEdgeLength)
      : Number(elements.overrideEdgeLength.value);
    if (!Number.isFinite(threadPitch) || threadPitch <= 0 || !Number.isFinite(cuttingLength) || cuttingLength <= 0) {
      return DEFAULT_THREAD_MILL_IMAGE;
    }
    if (isSameRoundedDimension(cuttingLength, threadPitch)) return CUSTOM_SINGLE_TOOTH_IMAGE;
    if (isSameRoundedDimension(cuttingLength, threadPitch * 2)) return CUSTOM_TWO_TEETH_IMAGE;
    return DEFAULT_THREAD_MILL_IMAGE;
  }

  function getThreadMillType(tool) {
    const article = normalizeArticleCode(tool && tool.description).toUpperCase();
    if (article.startsWith("NBK")) return uiText("tool.description.axial");
    if (article.startsWith("NBT") || article.startsWith("XBT")) return uiText("tool.description.radial");
    if (article.startsWith("NS")) {
      return article.includes("_P60_")
        ? uiText("tool.description.partial")
        : uiText("tool.description.single");
    }
    if (article.startsWith("NM")) return uiText("tool.description.double");
    if (article.startsWith("NF")) return uiText("tool.description.chamfer");
    if (article.startsWith("NB") || article.startsWith("XB")) return uiText("tool.description.threadBurr");
    return uiText("tool.description.standard");
  }

  function renderToolLink(tool) {
    const url = getToolPageUrl(tool);
    if (!url) {
      elements.toolLink.removeAttribute("href");
      elements.toolLink.textContent = "\u00a0";
      elements.toolLink.classList.add("spg-tool-link-disabled");
      elements.toolLink.setAttribute("aria-hidden", "true");
      elements.toolLink.tabIndex = -1;
      return;
    }
    elements.toolLink.href = url;
    elements.toolLink.textContent = uiText("tool.linkText", "➜ See tool page for all dimensions and 3D STEP file");
    elements.toolLink.classList.remove("spg-tool-link-disabled");
    elements.toolLink.removeAttribute("aria-hidden");
    elements.toolLink.removeAttribute("tabindex");
  }

  function updateCustomToolVisibility() {
    const customSelected = isCustomToolSelected();
    elements.customToolFields.hidden = !customSelected;
    elements.markedDiameterField.hidden = customSelected;
    document.getElementById("spg-tool-metrics").hidden = customSelected;
    elements.tool.closest("#spg-tool-field")?.classList.toggle("spg-tool-field-custom", customSelected);
    elements.toolSummary.hidden = false;
  }

  function fillCustomToolFromTool(tool) {
    if (!tool) return;
    if (!elements.overrideCutterDiameter.value) {
      elements.overrideCutterDiameter.value = formatNumberInput(tool.cutterDiameter, 2);
    }
    if (!elements.overrideEdgeLength.value) {
      elements.overrideEdgeLength.value = formatNumberInput(tool.cuttingEdgeLength, 2);
    }
    if (!elements.overrideFlutes.value) {
      elements.overrideFlutes.value = String(tool.flutes || "");
    }
  }

  function updatePitchField(controls = getMainThreadControls()) {
    const nextMode = getPitchMode(controls.threadProfile.value);
    const pipe = core.pipeTables[controls.threadProfile.value];
    if (controls.diameter === elements.compareDiameter) document.getElementById("spg-compare-pipe").hidden = !pipe;
    if (nextMode === "tpi") {
      controls.pitchLabelText.textContent = uiText("field.threadsPerInch", "Threads per inch");
      controls.pitch.placeholder = "11 / 14 / 19";
      controls.pitch.step = "0.001";
      controls.pitch.setAttribute("aria-label", uiText("field.threadsPerInch", "Threads per inch"));
    } else {
      controls.pitchLabelText.textContent = uiText("field.pitch", "Pitch (mm)");
      controls.pitch.placeholder = formatDecimal(1.5, 1);
      controls.pitch.step = "0.001";
      controls.pitch.setAttribute("aria-label", uiText("field.pitchInMillimeters", "Pitch in millimeters"));
    }
    return nextMode;
  }

  function clampRadialPassInput() {
    const rawValue = elements.overrideRadialPasses.value;
    if (rawValue === "") return;
    const numericValue = Number(rawValue);
    if (!Number.isFinite(numericValue)) return;
    const clampedValue = Math.min(3, Math.max(1, Math.round(numericValue)));
    if (numericValue !== clampedValue) {
      elements.overrideRadialPasses.value = String(clampedValue);
    }
  }

  function hasPositiveValue(value) {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) && numericValue > 0;
  }

  function hasThreadLengthInput() {
    return hasPositiveValue(elements.threadLength.value);
  }

  function hasCompareThreadLengthInput() {
    return hasPositiveValue(elements.compareThreadLength.value);
  }

  function getMarkedDiameter() {
    const value = Number(elements.markedDiameter.value.trim().replace(",", "."));
    if (value > 0 && value === Number(catalogueDiameter)) return "";
    return Number.isFinite(value) ? value : 0;
  }

  const pipeSetup = document.getElementById("spg-pipe-setup");
  const pipeStatus = document.getElementById("spg-pipe-status");
  const cncDisclaimer = document.getElementById("spg-cnc-disclaimer");

  // Keep the catalogue key independent of Excel's editable diameter D.
  function threadDimensions(controls) {
    const size = getSelectedThreadSize(controls);
    const values = { diameter: controls.diameter.value, pitch: controls.pitch.value };
    if (core.pipeTables[controls.threadProfile.value]) values.pipeSize = size?.label || "";
    if (size?.tapered && Number(values.pitch) === size.tpi) {
      values.programDiameter = values.diameter;
      values.diameter = size.diameter;
    }
    return values;
  }

  function isTaperedProfile(profile) {
    return Boolean(core.pipeTables[profile]?.[0]?.tapered);
  }

  function withGaugeNote(key) {
    const text = uiText(key);
    return text + (text.endsWith("。") ? "" : " ") + uiText("pipe.gauge");
  }

  function pipeFacts(compare) {
    if (compare) return core.pipeTables[elements.compareThreadProfile.value] ? [[uiText("pipe.estimate"),""]] : [];
    const pipe = currentResult?.pipe;
    if (!pipe) return [];
    if (pipe.estimate) return [[uiText("pipe.estimate"),""]];
    return [[pipe.size.tapered ? withGaugeNote("pipe.taperDiameter") : uiText("pipe.verify"),""]];
  }

  function pipeCopy(compare) {
    return pipeFacts(compare).map(([label,value]) => value ? label + ": " + value : label);
  }

  function getInput() {
    const customToolSelected = isCustomToolSelected();
    return {
      processId: elements.process.value,
      controlSystemId: elements.controlSystem.value,
      threadProfileId: getCoreThreadProfileId(elements.threadProfile.value),
      materialId: elements.material.value,
      programVariant: elements.programTemplate.value,
      threadHand: elements.threadHand.value,
      ...threadDimensions(getMainThreadControls()),
      customTool: isCustomToolSelected(),
      threadLength: elements.threadLength.value,
      safetyDistance: elements.safetyDistance.value,
      selectedToolId: customToolSelected ? customBaseToolId : (requestedToolId || elements.tool.value),
      overrides: {
        cutterDiameter: customToolSelected ? elements.overrideCutterDiameter.value : getMarkedDiameter(),
        cuttingEdgeLength: customToolSelected ? elements.overrideEdgeLength.value : "",
        flutes: customToolSelected ? elements.overrideFlutes.value : "",
        cuttingSpeed: elements.overrideCuttingSpeed.value,
        feedPerTooth: elements.overrideFeed.value,
        radialPasses: elements.overrideRadialPasses.value
      },
      machineCost: jobIsolated ? undefined : elements.machineCost.value,
      toolLife: "120"
    };
  }

  function lengthWarning(input, controls) {
    const limit = core.threadLengthLimit(data, input);
    if (!limit || !controls.threadSize.value) return null;
    const unit = getPitchMode(controls.threadProfile.value) === "tpi" ? "TPI" : "mm";
    const size = getSelectedThreadSize(controls)?.label ||
      `${getSelectedText(controls.threadProfile)} · Ø${formatCopyInputNumber(input.diameter, 6)} mm × ${formatCopyInputNumber(input.pitch, 6)} ${unit}`;
    const max = formatDimension(limit.max);
    return {
      tools: limit.tools,
      option: i18n.format("tool.maxThreadLength", { max }),
      message: i18n.format("note.threadTooLong", {
        size, max, count: limit.tools.length, length: formatCopyInputNumber(input.threadLength, 12)
      })
    };
  }

  function describeLengthError(input, note, warning) {
    if (warning) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", note.id);
    } else {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  }

  function updateToolOptions(candidates, selectedToolId, options) {
    const needsThreadLength = options && options.needsThreadLength;
    const requestedId = String(selectedToolId || "");
    const customSelected = requestedId === CUSTOM_TOOL_ID || elements.tool.value === CUSTOM_TOOL_ID;
    elements.tool.innerHTML = "";
    if (needsThreadLength && !(jobIsolated && customSelected)) {
      elements.tool.appendChild(option("", uiText("tool.enterThreadLength", "Enter thread length"), true));
      elements.tool.value = "";
      updateCustomToolVisibility();
      return elements.tool.value;
    }
    if (!candidates.length) {
      elements.tool.appendChild(option("", options?.warning?.option || uiText("tool.noMatchingTool", "No matching tool"), !customSelected));
      elements.tool.appendChild(option(CUSTOM_TOOL_ID, uiText("tool.customDimensions", "➜ Custom tool dimensions"), customSelected));
      elements.tool.value = customSelected ? CUSTOM_TOOL_ID : "";
      updateCustomToolVisibility();
      return elements.tool.value;
    }
    const requestedToolIsAvailable = candidates.some((tool) => String(tool.id) === requestedId);
    const activeToolId = customSelected ? CUSTOM_TOOL_ID : (requestedToolIsAvailable ? requestedId : String(candidates[0].id));
    candidates.forEach((tool) => {
      const label = tool.description;
      elements.tool.appendChild(option(tool.id, label, String(tool.id) === activeToolId));
    });
    elements.tool.appendChild(option(CUSTOM_TOOL_ID, uiText("tool.customDimensions", "➜ Custom tool dimensions"), activeToolId === CUSTOM_TOOL_ID));
    elements.tool.value = activeToolId;
    if (activeToolId !== CUSTOM_TOOL_ID) {
      customBaseToolId = activeToolId;
    }
    updateCustomToolVisibility();
    return activeToolId;
  }

  function renderTool(result) {
    elements.toolSummary.innerHTML = "";
    renderToolLink(null);
    updateCustomToolVisibility();
    if (isCustomToolSelected()) {
      elements.toolSummary.appendChild(createThreadMillImage(null, uiText("tool.customImage"), getCustomThreadMillImage(result)));
      return;
    }
    const hasTool = Boolean(result.input.threadLength && result.tool);
    const article = normalizeArticleCode(result.tool && result.tool.description).toUpperCase();
    const help = document.getElementById("spg-marked-diameter-help");
    const tapered = isTaperedProfile(elements.threadProfile.value);
    help.dataset.i18n = tapered ? "tool.taperHelp"
      : hasTool && article.startsWith("NS") ? "tool.adjustDiameter" : "tool.markedHelp";
    help.textContent = uiText(help.dataset.i18n);
    const threadMillType = hasTool ? getThreadMillType(result.tool) : "-";
    const summaryLayout = document.createElement("div");
    summaryLayout.className = "spg-tool-summary-layout";

    const imageFrame = createThreadMillImage(hasTool ? result.tool : null, hasTool ? threadMillType : "");

    const typeRow = resultRow(uiText("copy.type"), threadMillType);
    typeRow.classList.add("spg-tool-type-row");
    const visualGroup = document.createElement("div");
    visualGroup.className = "spg-tool-visual-group";

    setText(document.getElementById("spg-tool-cutting-length"), hasTool ? `${formatDimension(result.tool.cuttingEdgeLength)} mm` : "-");
    setText(document.getElementById("spg-tool-flutes"), hasTool ? String(result.tool.flutes) : "-");
    visualGroup.appendChild(typeRow);
    visualGroup.appendChild(imageFrame);
    elements.toolSummary.appendChild(summaryLayout);
    if (hasTool) {
      renderToolLink(result.tool);
      visualGroup.appendChild(elements.toolLink);
    }
    summaryLayout.appendChild(visualGroup);
  }

  function renderCuttingData(result) {
    if (!result.cuttingData) {
      [
        elements.finalCuttingSpeed,
        elements.finalFeed,
        elements.finalRadialPasses,
        elements.finalAxialPasses,
        elements.finalSpindleSpeed,
        elements.finalFeedThread,
        elements.finalFeedCenter,
        elements.finalMachiningTime
      ].forEach((element) => setText(element, "-"));
      setText(elements.finalCuttingSpeedNote, "");
      setText(elements.finalFeedNote, "");
      setText(elements.finalRadialPassesNote, "");
      [
        elements.finalCuttingSpeed,
        elements.finalFeed,
        elements.finalRadialPasses
      ].forEach((element) => setReferenceValueState(element, false));
      return;
    }
    const c = result.cuttingData;
    const overrides = result.input && result.input.overrides ? result.input.overrides : {};
    setText(elements.finalCuttingSpeed, `${core.fmt(c.recommendedCuttingSpeed, 0)} m/min`);
    setText(elements.finalCuttingSpeedNote, "");
    setReferenceValueState(elements.finalCuttingSpeed, Boolean(overrides.cuttingSpeed));
    setText(elements.finalFeed, `${formatDecimal(c.calculatedFeedPerTooth, 3)} ${uiText("unit.feed_per_tooth")}`);
    setText(elements.finalFeedNote, "");
    setReferenceValueState(elements.finalFeed, Boolean(overrides.feedPerTooth));
    setText(elements.finalRadialPasses, String(c.calculatedRadialPasses));
    setText(elements.finalRadialPassesNote, "");
    setReferenceValueState(elements.finalRadialPasses, Boolean(overrides.radialPasses));
    setText(elements.finalAxialPasses, String(c.axialPasses));
    setText(elements.finalSpindleSpeed, `${formatSpindleSpeed(c.spindleSpeed)} rpm`);
    setText(elements.finalFeedThread, `${core.fmt(c.feedAtThreadDiameter, 0)} mm/min`);
    setText(elements.finalFeedCenter, `${core.fmt(c.centerFeed, 0)} mm/min`);
    setText(elements.finalMachiningTime, `${formatMachiningSeconds(c.machiningTime)} ${uiText("compare.seconds")}`);
  }

  function getCompareControls(side) {
    const prefix = side === "a" ? "A" : "B";
    return {
      tool: elements[`compareTool${prefix}`],
      type: elements[`compareTool${prefix}Type`],
      summary: elements[`compareTool${prefix}Summary`],
      price: elements[`compareTool${prefix}Price`],
      life: elements[`compareTool${prefix}Life`],
      diameter: elements[`compareTool${prefix}Diameter`],
      length: elements[`compareTool${prefix}Length`],
      flutes: elements[`compareTool${prefix}Flutes`],
      speed: elements[`compareTool${prefix}Speed`],
      feed: elements[`compareTool${prefix}Feed`],
      passes: elements[`compareTool${prefix}Passes`]
    };
  }

  function getCompareOperationInput() {
    return {
      processId: elements.process.value,
      controlSystemId: elements.controlSystem.value,
      threadProfileId: getCoreThreadProfileId(elements.compareThreadProfile.value),
      materialId: elements.compareMaterial.value,
      programVariant: "",
      ...threadDimensions(getCompareThreadControls()),
      threadLength: elements.compareThreadLength.value,
      safetyDistance: jobIsolated ? "0" : "2",
      threadHand: jobHand,
      machineCost: compareFieldValue(elements.machineCost)
    };
  }

  function findCompareTool(candidates, toolId) {
    return candidates.find((tool) => String(tool.id) === String(toolId)) || null;
  }

  function getCompareCustomBaseToolId(side) {
    return side === "a" ? compareToolACustomBaseId : compareToolBCustomBaseId;
  }

  function setCompareCustomBaseToolId(side, toolId) {
    if (side === "a") {
      compareToolACustomBaseId = toolId || "";
    } else {
      compareToolBCustomBaseId = toolId || "";
    }
  }

  function setInputPlaceholder(input, value, decimals) {
    const numericValue = Number(value);
    input.placeholder = Number.isFinite(numericValue) ? formatDecimal(numericValue, decimals) : uiText("placeholder.auto");
  }

  function getDefaultCompareToolId(side, candidates) {
    const mainToolId = currentResult && currentResult.tool && !currentResult.tool.isCustom ? String(currentResult.tool.id) : "";
    if (side === "a" && mainToolId && candidates.some((tool) => String(tool.id) === mainToolId)) {
      return mainToolId;
    }
    if (side === "b") {
      const avoidToolId = compareToolAId || mainToolId;
      const alternateTool = candidates.find((tool) => String(tool.id) !== String(avoidToolId));
      return String((alternateTool || candidates[0]).id);
    }
    return candidates.length ? String(candidates[0].id) : "";
  }

  function updateCompareToolSelect(side, candidates, options) {
    const controls = getCompareControls(side);
    const needsThreadLength = options && options.needsThreadLength;
    const previousToolId = side === "a" ? (compareToolAId || controls.tool.value) : (compareToolBId || controls.tool.value);
    const customSelected = previousToolId === CUSTOM_TOOL_ID || controls.tool.value === CUSTOM_TOOL_ID;
    const previousCustomBaseId = getCompareCustomBaseToolId(side);

    controls.tool.innerHTML = "";
    if (needsThreadLength && !(jobIsolated && customSelected)) {
      controls.tool.appendChild(option("", uiText("tool.enterThreadLength", "Enter thread length"), true));
      return "";
    }

    const hasCandidates = candidates.length > 0;
    if (!hasCandidates) {
      controls.tool.appendChild(option("", options?.warning?.option || uiText("tool.noMatchingTool", "No matching tool"), !customSelected));
      controls.tool.appendChild(option(CUSTOM_TOOL_ID, uiText("tool.customDimensions", "➜ Custom tool dimensions"), customSelected));
      controls.tool.value = customSelected ? CUSTOM_TOOL_ID : "";
      return controls.tool.value;
    }

    const previousIsAvailable = candidates.some((tool) => String(tool.id) === String(previousToolId));
    const customBaseIsAvailable = candidates.some((tool) => String(tool.id) === String(previousCustomBaseId));
    const activeToolId = customSelected
      ? CUSTOM_TOOL_ID
      : (previousIsAvailable ? String(previousToolId) : getDefaultCompareToolId(side, candidates));

    candidates.forEach((tool) => {
      controls.tool.appendChild(option(String(tool.id), tool.description, String(tool.id) === String(activeToolId)));
    });
    controls.tool.appendChild(option(CUSTOM_TOOL_ID, uiText("tool.customDimensions", "➜ Custom tool dimensions"), activeToolId === CUSTOM_TOOL_ID));
    controls.tool.value = activeToolId;
    if (activeToolId === CUSTOM_TOOL_ID && !customBaseIsAvailable) {
      const fallbackBaseToolId = previousIsAvailable ? String(previousToolId) : getDefaultCompareToolId(side, candidates);
      setCompareCustomBaseToolId(side, fallbackBaseToolId);
    } else if (activeToolId !== CUSTOM_TOOL_ID) {
      setCompareCustomBaseToolId(side, activeToolId);
    }
    return activeToolId;
  }

  function updateCompareToolOptions(candidates, options) {
    compareToolAId = updateCompareToolSelect("a", candidates, options);
    compareToolBId = updateCompareToolSelect("b", candidates, options);
  }

  function hasCompareDimensionOverride(controls) {
    return Boolean(controls.diameter.value || controls.length.value || controls.flutes.value);
  }

  function hasCompleteCompareCustomDimensions(controls) {
    return Boolean(controls.diameter.value && controls.length.value && controls.flutes.value);
  }

  function seedCompareCustomDimensions(side, toolId) {
    const tool = data.tools.find(tool => String(tool.id) === String(toolId));
    if (!tool) return;
    const controls = getCompareControls(side);
    for (const [key, property] of [["diameter", "cutterDiameter"], ["length", "cuttingEdgeLength"], ["flutes", "flutes"]]) {
      if (controls[key].value === "") controls[key].value = String(tool[property]);
    }
  }

  function getCompareDimensionOverride(controls, selectedTool, key) {
    const value = compareFieldValue(controls[key]);
    if (value !== "") return value;
    if (controls.tool.value === CUSTOM_TOOL_ID) return "";
    if (!selectedTool) return "";
    if (key === "diameter") return String(selectedTool.cutterDiameter || "");
    if (key === "length") return String(selectedTool.cuttingEdgeLength || "");
    if (key === "flutes") return String(selectedTool.flutes || "");
    return "";
  }

  function getCompareScenarioInput(side, candidates, operationInput) {
    const controls = getCompareControls(side);
    const selectedToolId = controls.tool.value;
    const dimensionOverride = selectedToolId === CUSTOM_TOOL_ID;
    const baseToolId = dimensionOverride ? getCompareCustomBaseToolId(side) : selectedToolId;
    const selectedTool = findCompareTool(candidates, baseToolId);
    return {
      ...operationInput,
      selectedToolId: dimensionOverride ? (selectedTool ? String(selectedTool.id) : "") : selectedToolId,
      toolLife: compareFieldValue(controls.life) || "120",
      overrides: {
        toolPrice: compareFieldValue(controls.price),
        cutterDiameter: dimensionOverride ? getCompareDimensionOverride(controls, selectedTool, "diameter") : "",
        cuttingEdgeLength: dimensionOverride ? getCompareDimensionOverride(controls, selectedTool, "length") : "",
        flutes: dimensionOverride ? getCompareDimensionOverride(controls, selectedTool, "flutes") : "",
        cuttingSpeed: compareFieldValue(controls.speed),
        feedPerTooth: compareFieldValue(controls.feed),
        radialPasses: compareFieldValue(controls.passes)
      }
    };
  }

  function createCompareToolMetric(label, value, input) {
    const item = document.createElement("div");
    item.className = input ? "spg-compare-tool-metric spg-compare-tool-metric-input" : "spg-compare-tool-metric";

    const labelElement = document.createElement("span");
    labelElement.className = "spg-result-label";
    labelElement.textContent = label;
    item.appendChild(labelElement);

    if (input) {
      input.classList.remove("spg-compare-row-input");
      input.placeholder = "";
      item.appendChild(input);
    } else {
      const valueElement = document.createElement("span");
      valueElement.className = "spg-result-value";
      valueElement.textContent = value;
      item.appendChild(valueElement);
    }

    return item;
  }

  function createCompareToolLink(tool) {
    const link = document.createElement("a");
    link.className = "spg-tool-link spg-compare-tool-link";
    link.textContent = uiText("tool.linkText", "➜ See tool page for all dimensions and 3D STEP file");
    const url = getToolPageUrl(tool);
    if (!url) {
      link.removeAttribute("href");
      link.textContent = "\u00a0";
      link.classList.add("spg-tool-link-disabled");
      link.setAttribute("aria-hidden", "true");
      link.tabIndex = -1;
      return link;
    }
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }

  function renderCompareToolSummary(side, result, selectedTool) {
    const controls = getCompareControls(side);
    const selectedToolId = controls.tool.value;
    const resultTool = result && result.tool ? result.tool : selectedTool;
    const customSelected = selectedToolId === CUSTOM_TOOL_ID;
    const hasVisibleTool = Boolean(resultTool && !customSelected);
    const toolType = customSelected
      ? uiText("tool.customDimensions", "➜ Custom tool dimensions").replace(/^➜\s*/, "")
      : (hasVisibleTool ? getThreadMillType(resultTool) : "-");

    controls.summary.innerHTML = "";
    const metricGrid = document.createElement("div");
    metricGrid.className = "spg-compare-tool-metric-grid";
    if (customSelected) {
      metricGrid.appendChild(createCompareToolMetric(uiText("field.cutterDiameter", "Cutter diameter (mm)").replace(/\s*\(.*\)$/, ""), "", controls.diameter));
      metricGrid.appendChild(createCompareToolMetric(uiText("field.cuttingLength", "Cutting length (mm)").replace(/\s*\(.*\)$/, ""), "", controls.length));
      metricGrid.appendChild(createCompareToolMetric(uiText("field.flutes", "Flutes"), "", controls.flutes));
    } else {
      metricGrid.appendChild(createCompareToolMetric(uiText("field.cutterDiameter", "Cutter diameter (mm)").replace(/\s*\(.*\)$/, ""), resultTool ? `${formatDimension(resultTool.cutterDiameter)} mm` : "-"));
      metricGrid.appendChild(createCompareToolMetric(uiText("field.cuttingLength", "Cutting length (mm)").replace(/\s*\(.*\)$/, ""), resultTool ? `${formatDimension(resultTool.cuttingEdgeLength)} mm` : "-"));
      metricGrid.appendChild(createCompareToolMetric(uiText("field.flutes", "Flutes"), resultTool ? formatDecimal(resultTool.flutes, 0) : "-"));
    }
    controls.summary.appendChild(metricGrid);

    const typeText = document.createElement("div");
    typeText.className = "spg-compare-tool-type-label";
    typeText.textContent = toolType;

    const imageAlt = customSelected
      ? uiText("tool.customImage")
      : (hasVisibleTool ? getThreadMillType(resultTool) : "Solid carbide thread mill");
    const imageTarget = customSelected ? getCustomThreadMillImage(result)
      : (resultTool && resultTool.description.startsWith("XBT") ? "NBT08075D21_1.5ISO_AC.webp" : undefined);
    const visualRow = document.createElement("div");
    visualRow.className = "spg-compare-tool-visual-row";
    const imageFrame = createThreadMillImage(hasVisibleTool ? resultTool : null, imageAlt, imageTarget);
    imageFrame.classList.add("spg-compare-thread-mill-image-frame");
    visualRow.appendChild(typeText);
    visualRow.appendChild(imageFrame);
    visualRow.appendChild(createCompareToolLink(hasVisibleTool ? resultTool : null));
    controls.summary.appendChild(visualRow);
  }

  function updateCompareToolMeta(side, candidates, result) {
    const controls = getCompareControls(side);
    controls.price.classList.add("spg-compare-price-input");
    const selectedToolId = controls.tool.value;
    const selectedTool = selectedToolId === CUSTOM_TOOL_ID ? null : findCompareTool(candidates, selectedToolId);
    const resultTool = result && result.tool ? result.tool : selectedTool;

    controls.type.textContent = selectedToolId === CUSTOM_TOOL_ID
      ? uiText("tool.customDimensions", "➜ Custom tool dimensions").replace(/^➜\s*/, "")
      : (resultTool ? getThreadMillType(resultTool) : "-");
    renderCompareToolSummary(side, result, selectedTool);

    if (selectedTool) {
      controls.price.placeholder = compareCurrency() === "SEK" ? "kr" : "€";
      controls.price.title = uiText("compare.ownPrice");
      setInputPlaceholder(controls.diameter, selectedTool.cutterDiameter, 2);
      setInputPlaceholder(controls.length, selectedTool.cuttingEdgeLength, 2);
      setInputPlaceholder(controls.flutes, selectedTool.flutes, 0);
    } else {
      controls.price.placeholder = compareCurrency() === "SEK" ? "kr" : "€";
      controls.price.title = uiText("compare.ownPrice");
      controls.diameter.placeholder = "mm";
      controls.length.placeholder = "mm";
      controls.flutes.placeholder = uiText("placeholder.required");
    }

    if (result && result.cuttingData) {
      setInputPlaceholder(controls.speed, result.cuttingData.recommendedCuttingSpeed, 0);
      setInputPlaceholder(controls.feed, result.cuttingData.calculatedFeedPerTooth, 3);
      setInputPlaceholder(controls.passes, result.cuttingData.calculatedRadialPasses, 0);
    } else {
      controls.speed.placeholder = uiText("placeholder.auto");
      controls.feed.placeholder = uiText("placeholder.auto");
      controls.passes.placeholder = uiText("placeholder.auto");
    }
  }

  function formatCompareSeconds(value) {
    return `${formatDecimal(value, 1)} s`;
  }

  function formatCompareCurrency(value) {
    if (!Number.isFinite(Number(value)) || value === null || value === "") return "-";
    return compareCurrency() === "SEK" ? `${formatDecimal(value, 2)} kr` : `€ ${formatDecimal(value, 2)}`;
  }

  function formatComparePercent(leftValue, rightValue) {
    const left = Number(leftValue);
    const right = Number(rightValue);
    if (!Number.isFinite(left) || !Number.isFinite(right) || left === 0) return "";
    const percent = (right / left - 1) * 100;
    const rounded = Math.round(percent);
    return `${rounded > 0 ? "+" : ""}${rounded}%`;
  }

  function getCompareInputParking() {
    let parking = document.getElementById("spg-compare-input-parking");
    if (!parking) {
      parking = document.createElement("div");
      parking.id = "spg-compare-input-parking";
      parking.hidden = true;
      elements.compareContent.appendChild(parking);
    }
    return parking;
  }

  function parkCompareInputs() {
    const parking = getCompareInputParking();
    ["a", "b"].forEach((side) => {
      const controls = getCompareControls(side);
      ["price", "life", "diameter", "length", "flutes", "speed", "feed", "passes"].forEach((key) => {
        if (controls[key]) parking.appendChild(controls[key]);
      });
    });
  }

  function getActiveCompareInputId() {
    const activeElement = document.activeElement;
    return activeElement && activeElement.matches(".spg-compare-row-input, .spg-compare-discount-input") ? activeElement.id : "";
  }

  function restoreCompareInputFocus(inputId) {
    if (!inputId) return;
    const input = document.getElementById(inputId);
    if (!input) return;
    const valueLength = input.value.length;
    input.focus({ preventScroll: true });
    if (typeof input.setSelectionRange === "function") {
      try {
        input.setSelectionRange(valueLength, valueLength);
      } catch (error) {
        // Number inputs do not allow text selection in some browsers.
      }
    }
  }

  function addCompareDifferenceClass(element, diffText) {
    const numericDiff = Number(String(diffText || "").replace("%", ""));
    if (!Number.isFinite(numericDiff)) return;
    if (numericDiff < 0) element.classList.add("spg-compare-better");
    if (numericDiff > 0) element.classList.add("spg-compare-worse");
  }

  function hasCompareOwnValue(input) {
    return Boolean(input && !input.classList.contains("spg-compare-discount-input") && String(input.value || "").trim() !== "");
  }

  function getCompareReferenceToolPrice(result) {
    return compareReferencePrice(result && result.tool);
  }

  function getCompareDiscountedPrice(result, controls) {
    if (!result || !result.costData || compareDiscountValue.trim() === "") return null;
    const basePrice = controls.price.value !== "" ? Number(compareFieldValue(controls.price)) : getCompareReferenceToolPrice(result);
    const percent = compareDiscountPercent();
    return core.discountedToolPrice(basePrice, percent);
  }

  function isInactiveComparePrice(priceKind) {
    return priceKind === "original" ? compareDiscountActive() : priceKind === "discounted" && compareDiscountValue.trim() !== "" && !compareDiscountActive();
  }

  function getCompareReferenceToolLife() {
    return 120;
  }

  function createCompareValueCell(value, input, diffText) {
    const cell = document.createElement("span");
    cell.className = (input || diffText)
      ? "spg-result-value spg-compare-value-cell spg-compare-value-cell-editable"
      : "spg-result-value spg-compare-value-cell";

    const valueElement = document.createElement("span");
    valueElement.className = "spg-compare-cell-value";
    if (hasCompareOwnValue(input)) valueElement.classList.add("spg-result-value-muted");
    valueElement.textContent = value;
    cell.appendChild(valueElement);

    if (input) {
      input.classList.add("spg-compare-row-input");
      const inputLabels = { price: "compare.toolPrice", life: "compare.toolLife", speed: "cutting.speed", feed: "compare.feedPerTooth", passes: "cutting.passesMaximum" };
      if (!input.classList.contains("spg-compare-discount-input")) {
        input.setAttribute("aria-label", `${uiText(input.id.includes("-a-") ? "field.toolA" : "field.toolB")} ${uiText(inputLabels[input.id.split("-").at(-1)])}`);
        if (!input.value && !input.id.endsWith("-price")) input.placeholder = "";
      }
      cell.appendChild(createCompareInputField(input));
      syncCompareOwnInputReferenceState(input);
      const reset = createCompareReset(input);
      if (reset) {
        valueElement.classList.add("spg-compare-reference-reset");
        valueElement.appendChild(reset);
      }
    } else if (diffText) {
      const diffElement = document.createElement("span");
      diffElement.className = "spg-compare-cell-difference";
      diffElement.textContent = diffText;
      addCompareDifferenceClass(diffElement, diffText);
      cell.appendChild(diffElement);
    }

    return cell;
  }

  function createCompareInputField(input) {
    const discount = input.classList.contains("spg-compare-discount-input");
    if (!discount && !input.classList.contains("spg-compare-price-input")) return input;
    const field = document.createElement("span");
    field.className = "spg-compare-unit-field";
    const unit = document.createElement("span");
    unit.className = "spg-compare-input-unit";
    unit.textContent = discount ? "%" : (compareCurrency() === "SEK" ? "kr" : "€");
    unit.setAttribute("aria-hidden", "true");
    input.placeholder = "";
    field.append(input, unit);
    return field;
  }

  function syncCompareOwnInputReferenceState(input) {
    if (!input) return;
    const cell = input.closest(".spg-compare-value-cell");
    const valueElement = cell && cell.querySelector(".spg-compare-cell-value");
    if (valueElement) valueElement.classList.toggle("spg-result-value-muted", hasCompareOwnValue(input));
  }

  function createCompareReset(input) {
    if (!input || String(input.value).trim() === "") return null;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spg-button spg-compare-reset";
    button.textContent = "↺";
    button.title = uiText("compare.restore");
    button.setAttribute("aria-label", `${uiText("compare.restore")}: ${input.getAttribute("aria-label")}`);
    button.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return button;
  }

  function createCompareResultRow(label, leftValue, rightValue, options) {
    const row = document.createElement("div");
    row.className = "spg-compare-result-row spg-result-row";
    if (options && options.highlight) row.classList.add("spg-result-row-highlight");
    if (options && options.editable) row.classList.add("spg-compare-result-row-editable");
    if (options && options.priceKind === "discounted") row.classList.add("spg-compare-discount-row");
    if (options && isInactiveComparePrice(options.priceKind)) row.classList.add("spg-compare-price-inactive");

    const labelElement = document.createElement("span");
    labelElement.className = "spg-result-label";
    labelElement.textContent = label;

    const leftElement = createCompareValueCell(leftValue, options && options.leftInput, options && options.leftDiff);
    const rightElement = createCompareValueCell(rightValue, options && options.rightInput, options && options.rightDiff);

    row.appendChild(labelElement);
    row.appendChild(leftElement);
    row.appendChild(rightElement);
    return row;
  }

  function getCompareResultRows(resultA, resultB) {
    const invalidA = Boolean(resultA && resultA.errors && resultA.errors.length);
    const invalidB = Boolean(resultB && resultB.errors && resultB.errors.length);
    const cA = !invalidA && resultA && resultA.cuttingData ? resultA.cuttingData : {};
    const cB = !invalidB && resultB && resultB.cuttingData ? resultB.cuttingData : {};
    const costA = !invalidA && resultA && resultA.costData ? resultA.costData : {};
    const costB = !invalidB && resultB && resultB.costData ? resultB.costData : {};
    const priceDecimals = compareCurrency() === "SEK" ? 0 : 2;
    const currencySuffix = compareCurrency() === "SEK" ? " kr" : " €";
    const controlsA = getCompareControls("a");
    const controlsB = getCompareControls("b");
    const valueOrDash = (value, decimals, suffix = "") => (
      Number.isFinite(value) ? `${formatDecimal(value, decimals)}${suffix}` : "-"
    );
    const diffOrNull = (baseValue, compareValue) => (
      Number.isFinite(baseValue) && Number.isFinite(compareValue) ? formatComparePercent(baseValue, compareValue) : null
    );

    return [
      [uiText("compare.toolPrice"), invalidA ? "-" : valueOrDash(getCompareReferenceToolPrice(resultA), priceDecimals, currencySuffix), invalidB ? "-" : valueOrDash(getCompareReferenceToolPrice(resultB), priceDecimals, currencySuffix), controlsA.price, controlsB.price, null, null, "original"],
      [uiText("compare.netPrice"), valueOrDash(getCompareDiscountedPrice(resultA, controlsA), 2, currencySuffix), valueOrDash(getCompareDiscountedPrice(resultB, controlsB), 2, currencySuffix), createCompareDiscountInput("a"), createCompareDiscountInput("b"), null, null, "discounted"],
      [uiText("compare.toolLife"), invalidA ? "-" : `${formatDecimal(getCompareReferenceToolLife(), 0)} ${uiText("compare.minutes")}`, invalidB ? "-" : `${formatDecimal(getCompareReferenceToolLife(), 0)} ${uiText("compare.minutes")}`, controlsA.life, controlsB.life],
      [uiText("cutting.speed"), valueOrDash(cA.recommendedCuttingSpeed, 0, " m/min"), valueOrDash(cB.recommendedCuttingSpeed, 0, " m/min"), controlsA.speed, controlsB.speed],
      [uiText("compare.feedPerTooth"), valueOrDash(cA.calculatedFeedPerTooth, 3, ` ${uiText("unit.feed_per_tooth")}`), valueOrDash(cB.calculatedFeedPerTooth, 3, ` ${uiText("unit.feed_per_tooth")}`), controlsA.feed, controlsB.feed],
      [uiText("cutting.passesMaximum"), valueOrDash(cA.calculatedRadialPasses, 0), valueOrDash(cB.calculatedRadialPasses, 0), controlsA.passes, controlsB.passes],
      [uiText("results.axial"), valueOrDash(cA.axialPasses, 0), valueOrDash(cB.axialPasses, 0)],
      [uiText("results.rpm"), Number.isFinite(cA.spindleSpeed) ? `${formatSpindleSpeed(cA.spindleSpeed)} rpm` : "-", Number.isFinite(cB.spindleSpeed) ? `${formatSpindleSpeed(cB.spindleSpeed)} rpm` : "-"],
      [uiText("results.threadFeed"), valueOrDash(cA.feedAtThreadDiameter, 0, " mm/min"), valueOrDash(cB.feedAtThreadDiameter, 0, " mm/min")],
      [uiText("results.center"), valueOrDash(cA.centerFeed, 0, " mm/min"), valueOrDash(cB.centerFeed, 0, " mm/min")],
      [uiText("results.time"), valueOrDash(cA.machiningTime, 1, ` ${uiText("compare.seconds")}`), valueOrDash(cB.machiningTime, 1, ` ${uiText("compare.seconds")}`), null, null, diffOrNull(cB.machiningTime, cA.machiningTime), diffOrNull(cA.machiningTime, cB.machiningTime)],
      [uiText("compare.toolingCost"), valueOrDash(costA.toolingCostPerThread, 2, currencySuffix), valueOrDash(costB.toolingCostPerThread, 2, currencySuffix), null, null, diffOrNull(costB.toolingCostPerThread, costA.toolingCostPerThread), diffOrNull(costA.toolingCostPerThread, costB.toolingCostPerThread)],
      [uiText("compare.machinePerThread"), valueOrDash(costA.machineCostPerThread, 2, currencySuffix), valueOrDash(costB.machineCostPerThread, 2, currencySuffix), null, null, diffOrNull(costB.machineCostPerThread, costA.machineCostPerThread), diffOrNull(costA.machineCostPerThread, costB.machineCostPerThread)],
      [uiText("compare.totalCost"), valueOrDash(costA.totalCostPerThread, 2, currencySuffix), valueOrDash(costB.totalCostPerThread, 2, currencySuffix), null, null, diffOrNull(costB.totalCostPerThread, costA.totalCostPerThread), diffOrNull(costA.totalCostPerThread, costB.totalCostPerThread)]
    ];
  }

  function createCompareMobileResultCard(title, article, rows, side) {
    const card = document.createElement("section");
    card.className = "spg-compare-mobile-result-card";

    const header = document.createElement("div");
    header.className = "spg-compare-mobile-result-header";
    const titleElement = document.createElement("span");
    titleElement.className = "spg-compare-mobile-result-title";
    titleElement.textContent = title;
    const articleElement = document.createElement("span");
    articleElement.className = "spg-compare-mobile-result-article";
    articleElement.textContent = article;
    header.appendChild(titleElement);
    header.appendChild(articleElement);
    card.appendChild(header);

    rows.forEach(([label, leftValue, rightValue, leftInput, rightInput, leftDiff, rightDiff, priceKind]) => {
      const sourceInput = side === "a" ? leftInput : rightInput;
      const displayValue = side === "a" ? leftValue : rightValue;
      const diffText = side === "a" ? leftDiff : rightDiff;
      const row = document.createElement("div");
      row.className = "spg-compare-mobile-result-row";
      if (priceKind === "discounted") row.classList.add("spg-compare-discount-row");
      if (isInactiveComparePrice(priceKind)) row.classList.add("spg-compare-price-inactive");
      if (sourceInput) row.classList.add("spg-compare-mobile-result-row-editable");
      const labelElement = document.createElement("span");
      labelElement.className = "spg-result-label";
      labelElement.textContent = label;
      const valueElement = document.createElement("span");
      valueElement.className = "spg-result-value";
      const referenceElement = document.createElement("span");
      referenceElement.className = "spg-compare-mobile-reference-value";
      if (sourceInput && hasCompareOwnValue(sourceInput)) referenceElement.classList.add("spg-result-value-muted");
      referenceElement.textContent = displayValue;
      valueElement.appendChild(referenceElement);
      if (priceKind === "discounted") {
        const discountInput = createCompareDiscountInput(side, true);
        valueElement.appendChild(createCompareInputField(discountInput));
        const reset = createCompareReset(discountInput);
        if (reset) {
          referenceElement.classList.add("spg-compare-reference-reset");
          referenceElement.appendChild(reset);
        }
      } else if (sourceInput) {
        const mobileInput = document.createElement("input");
        mobileInput.className = "spg-compare-mobile-row-input";
        if (sourceInput.id.endsWith("-price")) mobileInput.classList.add("spg-compare-price-input");
        mobileInput.type = sourceInput.type || "number";
        mobileInput.min = sourceInput.min || "";
        mobileInput.max = sourceInput.max || "";
        mobileInput.step = sourceInput.step || "";
        mobileInput.placeholder = sourceInput.placeholder || "";
        mobileInput.value = sourceInput.value || "";
        mobileInput.setAttribute("aria-label", `${title} ${label}`);
        mobileInput.addEventListener("input", () => {
          sourceInput.value = mobileInput.value;
        });
        mobileInput.addEventListener("change", () => {
          sourceInput.dispatchEvent(new Event("input", { bubbles: true }));
          sourceInput.dispatchEvent(new Event("change", { bubbles: true }));
        });
        valueElement.appendChild(createCompareInputField(mobileInput));
        const reset = createCompareReset(sourceInput);
        if (reset) {
          referenceElement.classList.add("spg-compare-reference-reset");
          referenceElement.appendChild(reset);
        }
      }
      if (diffText) {
        const diffElement = document.createElement("span");
        diffElement.className = "spg-compare-cell-difference";
        diffElement.textContent = diffText;
        addCompareDifferenceClass(diffElement, diffText);
        valueElement.appendChild(diffElement);
      }
      row.appendChild(labelElement);
      row.appendChild(valueElement);
      card.appendChild(row);
    });

    return card;
  }

  function renderCompareMobileResults(resultA, resultB, rows) {
    const wrapper = document.createElement("div");
    wrapper.className = "spg-compare-mobile-results";
    wrapper.appendChild(createCompareMobileResultCard(uiText("field.toolA", "Tool A"), getCompareDisplayToolArticle(resultA, "a"), rows, "a"));
    wrapper.appendChild(createCompareMobileResultCard(uiText("field.toolB", "Tool B"), getCompareDisplayToolArticle(resultB, "b"), rows, "b"));
    elements.costData.appendChild(wrapper);
  }

  function renderCompareError(resultA, resultB, warning) {
    // Both tools share the thread length. Show its warning once and keep
    // independent errors (prices, custom dimensions, missing articles).
    const messages = warning ? [warning.message] : [];
    for (const [name, result] of [["field.toolA", resultA], ["field.toolB", resultB]]) {
      const errors = result.errors.map(translatedError)
        .filter(error => !warning || error !== uiText("error.noTool"));
      if (errors.length) messages.push(`${uiText(name)}: ${errors.join(" ")}`);
    }
    elements.compareSummary.textContent = messages.join(" ");
  }

  function renderCompareSummary(resultA, resultB) {
    elements.compareSummary.textContent = "";
    if (!resultA.costData || !resultB.costData) return;
    const totalA = resultA.costData.totalCostPerThread;
    const totalB = resultB.costData.totalCostPerThread;
    if (!Number.isFinite(totalA) || !Number.isFinite(totalB)) return;
    const difference = totalB - totalA;
    if (!Number.isFinite(difference) || difference === 0) {
      elements.compareSummary.textContent = uiText("compare.equalCost");
      return;
    }
    const winner = difference < 0
      ? `${uiText("field.toolB")}: ${getCompareResultToolArticle(resultB)}`
      : `${uiText("field.toolA")}: ${getCompareResultToolArticle(resultA)}`;
    const saving = Math.abs(difference);
    const baseline = difference < 0 ? totalA : totalB;
    const savingPercent = baseline ? Math.round(saving / baseline * 100) : 0;
    elements.compareSummary.textContent = i18n.format("compare.saving", { tool: winner, amount: formatCompareCurrency(saving), percent: formatDecimal(savingPercent, 0) });
  }

  function getCompareResultToolArticle(result) {
    if (!result || !result.tool) return "-";
    if (result.tool.isCustom) return uiText("tool.custom", "Custom tool");
    return result.tool.description || uiText("tool.custom", "Custom tool");
  }

  function getCompareDisplayToolArticle(result, side) {
    const controls = getCompareControls(side);
    if (controls.tool.value === CUSTOM_TOOL_ID) return uiText("tool.custom");
    return getCompareResultToolArticle(result);
  }

  function createCompareHeaderCell(title, article) {
    const cell = document.createElement("span");
    if (!article) {
      cell.textContent = title;
      return cell;
    }
    cell.className = "spg-compare-result-tool-header";
    const titleElement = document.createElement("span");
    titleElement.className = "spg-compare-result-tool-title";
    titleElement.textContent = title;
    const articleElement = document.createElement("span");
    articleElement.className = "spg-compare-result-tool-article";
    articleElement.textContent = article;
    cell.appendChild(titleElement);
    cell.appendChild(articleElement);
    return cell;
  }

  function createCompareResultMainHeader() {
    const cell = document.createElement("span");
    cell.className = "spg-compare-result-main-header";

    const titleElement = document.createElement("span");
    titleElement.className = "spg-compare-result-main-title";
    titleElement.textContent = uiText("compare.result", "Result");
    cell.appendChild(titleElement);

    const copyGroup = document.createElement("span");
    copyGroup.className = "spg-compare-result-copy-group";

    const button = document.createElement("button");
    button.id = "spg-copy-compare-results";
    button.type = "button";
    button.className = "spg-button spg-compare-copy-button";
    button.textContent = uiText("button.copy", "Copy");
    button.addEventListener("click", copyCompareResults);
    copyGroup.append(button, createPrintButton(button, "compare"));

    const message = document.createElement("span");
    message.id = "spg-compare-copy-message";
    message.className = "spg-copy-message spg-compare-copy-message";
    message.setAttribute("aria-live", "polite");
    copyGroup.appendChild(message);

    cell.appendChild(copyGroup);
    return cell;
  }

  function renderCompareResultTable(resultA, resultB) {
    const header = document.createElement("div");
    header.className = "spg-compare-result-row spg-compare-result-header";
    header.appendChild(createCompareResultMainHeader());
    header.appendChild(createCompareHeaderCell(uiText("field.toolA"), getCompareDisplayToolArticle(resultA, "a")));
    header.appendChild(createCompareHeaderCell(uiText("field.toolB"), getCompareDisplayToolArticle(resultB, "b")));
    elements.costData.appendChild(header);

    const rows = getCompareResultRows(resultA, resultB);
    rows.forEach(([label, leftValue, rightValue, leftInput, rightInput, leftDiff, rightDiff, priceKind]) => {
      elements.costData.appendChild(createCompareResultRow(label, leftValue, rightValue, {
        priceKind,
        leftInput,
        rightInput,
        leftDiff,
        rightDiff,
        editable: Boolean(leftInput || rightInput),
        highlight: Boolean(leftDiff || rightDiff)
      }));
    });
    renderCompareMobileResults(resultA, resultB, rows);
  }

  function addCompareCustomToolError(side, result) {
    const controls = getCompareControls(side);
    if (controls.tool.value === CUSTOM_TOOL_ID && !Number.isInteger(Number(controls.flutes.value))) {
      result.errors.push(uiText("error.wholeFlutes"));
    }
    if (controls.tool.value !== CUSTOM_TOOL_ID || hasCompleteCompareCustomDimensions(controls)) return;
    result.errors.push(uiText("error.tool"));
  }

  function renderCostData() {
    const activeCompareInputId = getActiveCompareInputId();
    parkCompareInputs();
    currentCompareResults = null;
    elements.costData.innerHTML = "";
    elements.compareSummary.textContent = "";

    const operationInput = getCompareOperationInput();
    const needsThreadLength = !hasCompareThreadLengthInput();
    const candidates = needsThreadLength ? [] : core.filterTools(data, operationInput);
    const warning = needsThreadLength || candidates.length ? null : lengthWarning(operationInput, getCompareThreadControls());
    updateCompareToolOptions(candidates, { needsThreadLength, warning });
    const missingA = resolveJobArticle("a", candidates, elements.compareToolA, warning);
    const missingB = resolveJobArticle("b", candidates, elements.compareToolB, warning);
    const showLimit = warning && ((!missingA && elements.compareToolA.value !== CUSTOM_TOOL_ID) ||
      (!missingB && elements.compareToolB.value !== CUSTOM_TOOL_ID));
    describeLengthError(elements.compareThreadLength, elements.compareSummary, showLimit);

    if (needsThreadLength) {
      elements.compareSummary.textContent = uiText("compare.enterThreadLength", "Enter thread length to compare tools.");
      renderCompareResultTable(
        { tool: null, cuttingData: null, costData: null, errors: [] },
        { tool: null, cuttingData: null, costData: null, errors: [] }
      );
      restoreCompareInputFocus(activeCompareInputId);
      return;
    }

    const inputA = getCompareScenarioInput("a", candidates, operationInput);
    const inputB = getCompareScenarioInput("b", candidates, operationInput);
    const pricing = side => ({ comparePricing: {
      referencePrice: compareReferencePrice(findCompareTool(candidates, getCompareControls(side).tool.value)),
      discountPercent: compareDiscountPercent()
    } });
    const resultA = core.calculate(inputA, data, pricing("a"));
    const resultB = core.calculate(inputB, data, pricing("b"));
    addCompareCustomToolError("a", resultA);
    addCompareCustomToolError("b", resultB);
    if (missingA || (jobIsolated && (!elements.compareThreadSize.value || invalidDraft(inputA, elements.compareToolA.value === CUSTOM_TOOL_ID))))
      blockJobResult(resultA, uiText(missingA ? "jobs.missing" : "error.cutting"));
    if (missingB || (jobIsolated && (!elements.compareThreadSize.value || invalidDraft(inputB, elements.compareToolB.value === CUSTOM_TOOL_ID))))
      blockJobResult(resultB, uiText(missingB ? "jobs.missing" : "error.cutting"));

    updateCompareToolMeta("a", candidates, resultA);
    updateCompareToolMeta("b", candidates, resultB);

    renderCompareError(resultA, resultB, showLimit ? warning : null);
    currentCompareResults = { resultA, resultB };
    if (!elements.compareSummary.textContent) renderCompareSummary(resultA, resultB);
    renderCompareResultTable(resultA, resultB);
    restoreCompareInputFocus(activeCompareInputId);
  }

  function getComparePitchCopyText() {
    const pitchMode = getPitchMode(elements.compareThreadProfile.value);
    const pitchLabel = uiText(pitchMode === "tpi" ? "thread.tpi" : "thread.pitch");
    const pitchUnit = pitchMode === "tpi" ? "TPI" : "mm";
    return {
      label: pitchLabel,
      value: `${formatCopyInputNumber(elements.comparePitch.value, 3)} ${pitchUnit}`
    };
  }

  function getCompareActiveToolPrice(result, controls) {
    return controls.price.value || getCompareReferenceToolPrice(result);
  }

  function getCompareActiveToolLife(controls) {
    return controls.life.value || getCompareReferenceToolLife();
  }

  function getCompareToolTypeForCopy(result) {
    if (!result || !result.tool) return "-";
    return result.tool.isCustom ? uiText("tool.custom") : getThreadMillType(result.tool);
  }

  function buildCompareToolCopyLines(label, result, controls) {
    const tool = result && result.tool;
    const toolPageUrl = tool && !tool.isCustom ? getToolPageUrl(tool) : "";
    return [
      label,
      "------",
      `${uiText("copy.article")}: ${getCompareResultToolArticle(result)}`,
      `${uiText("copy.type")}: ${getCompareToolTypeForCopy(result)}`,
      `${uiText("tool.diameter")}: ${tool ? `${formatDimension(tool.cutterDiameter)} mm` : "-"}`,
      `${uiText("tool.length")}: ${tool ? `${formatDimension(tool.cuttingEdgeLength)} mm` : "-"}`,
      `${uiText("tool.flutes")}: ${tool ? formatDecimal(tool.flutes, 0) : "-"}`,
      `${uiText("compare.toolPrice")}: ${formatCompareCurrency(getCompareActiveToolPrice(result, controls))}`,
      `${uiText("compare.toolLife")}: ${formatDecimal(getCompareActiveToolLife(controls), 0)} ${uiText("compare.minutes")}`,
      ...(toolPageUrl ? [`${uiText("copy.toolPage")}: ${toolPageUrl}`] : [])
    ];
  }

  function buildCompareSingleResultLine(label, value, diffText) {
    return `${label}: ${diffText ? `${value} (${diffText})` : value}`;
  }

  function buildCompareToolResultCopyLines(article, rows, side) {
    const isToolA = side === "a";
    return [
      `${uiText("copy.article")}: ${article}`,
      "",
      ...rows.map(([label, leftValue, rightValue, leftInput, rightInput, leftDiff, rightDiff]) => (
        buildCompareSingleResultLine(label, isToolA ? leftValue : rightValue, isToolA ? leftDiff : rightDiff)
      ))
    ];
  }

  function buildCompareResultsCopyText() {
    if (!currentCompareResults || !currentCompareResults.resultA || !currentCompareResults.resultB) return "";
    const resultA = currentCompareResults.resultA;
    const resultB = currentCompareResults.resultB;
    if (!resultA.cuttingData && !resultB.cuttingData) return "";

    const controlsA = getCompareControls("a");
    const controlsB = getCompareControls("b");
    const pitchCopy = getComparePitchCopyText();
    const rows = getCompareResultRows(resultA, resultB).filter(row => row[7] !== "discounted" || compareDiscountActive());

    const lines = [
      `SmiCut ${uiText("tabs.threadMilling")} - ${uiText("tabs.compare")}`,
      "",
      uiText("copy.thread"),
      `${uiText("copy.material")}: ${getSelectedText(elements.compareMaterial)}`,
      `${uiText("thread.profile")}: ${getSelectedText(elements.compareThreadProfile)}`,
      `${uiText("thread.size")}: ${getSelectedText(elements.compareThreadSize)}`,
      `${uiText("thread.diameter")}: ${formatCopyInputNumber(elements.compareDiameter.value, 3)} mm`,
      ...pipeCopy(true),
      `${pitchCopy.label}: ${pitchCopy.value}`,
      `${uiText("thread.length")}: ${formatCopyInputNumber(elements.compareThreadLength.value, 3)} mm`,
      `${uiText("compare.hourlyRate")}: ${formatCompareCurrency(elements.machineCost.value)}`,
      ...(compareDiscountActive() ? [`${uiText("compare.discount")}: ${formatDecimal(compareDiscountPercent(), 2)}`] : []),
      "",
      ...buildCompareToolCopyLines(uiText("field.toolA"), resultA, controlsA),
      "",
      ...buildCompareToolCopyLines(uiText("field.toolB"), resultB, controlsB),
      "",
      `${uiText("field.toolA")} - ${uiText("compare.result")}`,
      "--------------",
      ...buildCompareToolResultCopyLines(getCompareResultToolArticle(resultA), rows, "a"),
      "",
      `${uiText("field.toolB")} - ${uiText("compare.result")}`,
      "--------------",
      ...buildCompareToolResultCopyLines(getCompareResultToolArticle(resultB), rows, "b")
    ];

    if (elements.compareSummary.textContent) lines.push("", elements.compareSummary.textContent);
    return lines.join("\n");
  }

  function renderProgram(result, warning) {
    if (!result.input.threadLength) {
      elements.cncProgram.value = "";
      elements.cncProgram.style.setProperty("height", "198px", "important");
      return;
    }
    if (result.canGenerateCncProgram) {
      elements.cncProgram.value = result.cncProgram.join("\n");
    } else if (warning) {
      elements.cncProgram.value = [uiText("cnc.unavailable"), warning.option].join("\n");
    } else {
      elements.cncProgram.value = result.cncProgram.map(translatedError).join("\n");
    }
    const lineHeightPx = 19;
    const targetHeight = Math.min(560, Math.max(198, 42 + (result.cncProgram.length * lineHeightPx)));
    elements.cncProgram.style.setProperty("height", `${targetHeight}px`, "important");
  }

  function updateNote(result) {
    if (!result.input.threadLength) {
      setNote(uiText("note.enterThreadLength", "Enter thread length to select a matching tool."));
      return;
    }
    if (!result.input.diameter || !result.input.pitch) {
      setNote(uiText("note.enterThreadGeometry", "Enter thread diameter, pitch and thread length."));
      return;
    }
    if (!result.tool) {
      setNote(uiText("note.noMatchingTool", "No matching tool was found for the selected thread and thread length."));
      return;
    }
    if (result.errors.length) {
      setNote(result.errors.map(translatedError).join(" "));
      return;
    }
    if (!result.canGenerateCncProgram) {
      setNote(result.cncProgram.map(translatedError).join(" "));
      return;
    }
    setNote("");
  }

  function recalculate(options) {
    const input = getInput();
    const needsThreadLength = !hasThreadLengthInput();
    const preCandidates = needsThreadLength ? [] : core.filterTools(data, input);
    const warning = needsThreadLength || preCandidates.length ? null : lengthWarning(input, getMainThreadControls());
    if (!options || !options.keepTool) {
      updateToolOptions(preCandidates, input.selectedToolId, { needsThreadLength, warning });
    }
    const missing = resolveJobArticle("main", preCandidates, elements.tool, warning);
    const showLimit = warning && !missing && !isCustomToolSelected();
    describeLengthError(elements.threadLength, elements.note, showLimit);
    if (!isCustomToolSelected()) {
      const selected = preCandidates.find(tool => String(tool.id) === elements.tool.value);
      const nextId = selected ? String(selected.id) : "";
      if (nextId !== diameterToolId) {
        diameterToolId = nextId;
        catalogueDiameter = selected ? formatNumberInput(selected.cutterDiameter, 2) : "";
        elements.markedDiameter.value = catalogueDiameter.replace(".", ",");
        requestedToolId = nextId;
      }
      elements.markedDiameter.disabled = !selected;
      elements.resetDiameter.disabled = !selected;
    } else {
      diameterToolId = "";
    }
    if (options?.jobMarked !== undefined) elements.markedDiameter.value = options.jobMarked;
    const actual = getInput();
    const result = core.calculate(actual, data);
    const incomplete = jobIsolated && (!elements.threadSize.value || invalidDraft(actual,isCustomToolSelected()) ||
      (!isCustomToolSelected() && !/^\d+(?:[.,]\d+)?$/.test(elements.markedDiameter.value)));
    if (missing || incomplete) blockJobResult(result, uiText(missing ? "jobs.missing" : "error.cutting"));
    elements.copyCnc.disabled = !result.canGenerateCncProgram;
    currentResult = result;
    const tapered = isTaperedProfile(elements.threadProfile.value);
    cncDisclaimer.textContent = tapered ? withGaugeNote("cnc.disclaimer") : uiText("cnc.disclaimer");
    const showStatus = result.pipe && result.cuttingData && (!tapered || result.pipe.estimate);
    pipeStatus.textContent = showStatus ? pipeCopy(false).join(" · ") : "";
    pipeSetup.hidden = !pipeStatus.textContent;
    renderTool(result);
    renderCuttingData(result);
    renderProgram(result, showLimit ? warning : null);
    renderCostData(result);
    if (showLimit) setNote(warning.message);
    else if (missing || incomplete) setNote(result.errors[0]);
    else updateNote(result);
  }

  function buildCuttingDataCopyText() {
    if (!currentResult || !currentResult.tool || !currentResult.cuttingData) {
      return "";
    }

    const tool = currentResult.tool;
    const c = currentResult.cuttingData;
    const toolPageUrl = getToolPageUrl(tool);
    const pitchMode = getPitchMode(elements.threadProfile.value);
    const pitchLabel = uiText(pitchMode === "tpi" ? "thread.tpi" : "thread.pitch");
    const pitchUnit = pitchMode === "tpi" ? "TPI" : "mm";
    const threadPitchText = `${formatCopyInputNumber(elements.pitch.value, 3)} ${pitchUnit}`;
    const lines = [
      `SmiCut ${uiText("tabs.threadMilling")}`,
      "",
      uiText("copy.thread"),
      `${uiText("copy.material")}: ${getSelectedText(elements.material)}`,
      `${uiText("thread.profile")}: ${getSelectedText(elements.threadProfile)}`,
      `${uiText("thread.size")}: ${getSelectedText(elements.threadSize)}`,
      `${uiText("thread.diameter")}: ${formatCopyInputNumber(elements.diameter.value, 3)} mm`,
      ...pipeCopy(false),
      `${pitchLabel}: ${threadPitchText}`,
      `${uiText("thread.length")}: ${formatCopyInputNumber(elements.threadLength.value, 3)} mm`,
      "",
      uiText("tool.title"),
      `${uiText("copy.article")}: ${tool.isCustom ? uiText("tool.custom") : tool.description || "-"}`,
      `${uiText("copy.type")}: ${getThreadMillType(tool)}`,
      `${uiText("thread.pitch")}: ${threadPitchText}`,
      `${uiText("tool.diameter")}: ${formatDimension(tool.cutterDiameter)} mm`,
      `${uiText("tool.length")}: ${formatDimension(tool.cuttingEdgeLength)} mm`,
      `${uiText("tool.flutes")}: ${tool.flutes || "-"}`,
      ...(toolPageUrl ? [`${uiText("copy.toolPage")}: ${toolPageUrl}`] : []),
      "",
      uiText("section.cuttingData"),
      `${uiText("cutting.speed")} Vc: ${formatDecimal(c.cuttingSpeed, 0)} m/min`,
      `${uiText("cutting.feed")} fz: ${formatDecimal(c.feedPerTooth, 3)} ${uiText("unit.feed_per_tooth")}`,
      `${uiText("cutting.passes")}: ${c.radialPasses}`,
      `${uiText("results.axial")}: ${c.axialPasses}`,
      `${uiText("results.rpm")} n: ${formatSpindleSpeed(c.spindleSpeed)} rpm`,
      `${uiText("results.threadFeed")} FD: ${formatDecimal(c.feedAtThreadDiameter, 0)} mm/min`,
      `${uiText("results.center")} Fd: ${formatDecimal(c.centerFeed, 0)} mm/min`,
      `${uiText("results.time")}: ${formatMachiningSeconds(c.machiningTime)} ${uiText("compare.seconds")}`
    ];

    return lines.join("\n");
  }

  function buildCncProgramCopyText() {
    const cncProgram = elements.cncProgram.value.trim();
    if (!cncProgram) return "";

    const processText = getSelectedText(elements.process);
    const controlSystemText = getSelectedText(elements.controlSystem);
    const threadHandText = getSelectedText(elements.threadHand);
    return [
      `${uiText("section.cncProgram")}: ${processText}`,
      `${uiText("field.controlSystem")}: ${controlSystemText}`,
      `${uiText("field.threadHand")}: ${threadHandText}`,
      "",
      cncProgram
    ].join("\n");
  }

  function setActiveTab(tabName) {
    if (tabName === "main" || tabName === "compare") jobView = tabName === "main" ? "milling" : "compare";
    if (tabName === "compare" && !compareInitialized) useCurrentCompareSetup();
    elements.tabs.forEach((tab) => {
      const active = tab.dataset.spgTab === tabName;
      tab.classList.toggle("spg-tab-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    [
      [elements.startPanel, "start"],
      [elements.materialSelectorPanel, "materialselector"],
      [elements.mainPanel, "main"],
      [elements.comparePanel, "compare"],
      [elements.informationPanel, "information"]
    ].forEach(([panel, name]) => {
      const active = tabName === name;
      panel.classList.toggle("spg-panel-active", active);
      panel.hidden = !active;
    });

    if (tabName === "materialselector") initMaterialSelector();
  }

  async function copyCncProgram() {
    if (!currentResult?.canGenerateCncProgram) return;
    elements.copyMessage.textContent = "";
    elements.cuttingDataCopyMessage.textContent = "";
    const compareCopyMessage = document.getElementById("spg-compare-copy-message");
    if (compareCopyMessage) compareCopyMessage.textContent = "";
    const text = buildCncProgramCopyText();
    try {
      await navigator.clipboard.writeText(text);
      elements.copyMessage.textContent = uiText("copy.copied", "copied");
    } catch (error) {
      elements.cncProgram.focus();
      elements.cncProgram.select();
      elements.copyMessage.textContent = uiText("copy.failed", "copy failed");
    }
  }

  async function copyCuttingData() {
    elements.cuttingDataCopyMessage.textContent = "";
    elements.copyMessage.textContent = "";
    const compareCopyMessage = document.getElementById("spg-compare-copy-message");
    if (compareCopyMessage) compareCopyMessage.textContent = "";
    const text = buildCuttingDataCopyText();
    if (!text) {
      elements.cuttingDataCopyMessage.textContent = uiText("copy.noData", "no data");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      elements.cuttingDataCopyMessage.textContent = uiText("copy.copied", "copied");
    } catch (error) {
      elements.cuttingDataCopyMessage.textContent = uiText("copy.failed", "copy failed");
    }
  }

  async function copyCompareResults() {
    const compareCopyMessage = document.getElementById("spg-compare-copy-message");
    if (compareCopyMessage) compareCopyMessage.textContent = "";
    elements.cuttingDataCopyMessage.textContent = "";
    elements.copyMessage.textContent = "";
    const text = buildCompareResultsCopyText();
    if (!text) {
      if (compareCopyMessage) compareCopyMessage.textContent = uiText("copy.noData", "no data");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      if (compareCopyMessage) compareCopyMessage.textContent = uiText("copy.copied", "copied");
    } catch (error) {
      if (compareCopyMessage) compareCopyMessage.textContent = uiText("copy.failed", "copy failed");
    }
  }

  function bindRecalculateEvents(element, callback) {
    if (!element) return;
    const handler = callback || (() => recalculate());
    element.addEventListener("input", handler);
    element.addEventListener("change", handler);
  }

  function bindChangeRecalculateEvent(element, callback) {
    if (!element) return;
    element.addEventListener("change", callback || (() => recalculate()));
  }

  function clampCompareRadialPassInput(input) {
    if (!input || input.value === "") return;
    const numericValue = Math.round(Number(input.value));
    input.value = String(Math.min(3, Math.max(1, Number.isFinite(numericValue) ? numericValue : 1)));
  }

  function bindInfoHelp() {
    const closeHelp = [];
    document.querySelectorAll("#smiprog-app .spg-info").forEach((wrapper) => {
      const button = wrapper.querySelector("button");
      const tip = wrapper.querySelector("[role=tooltip]");
      let pinned = false;
      const show = (open) => {
        tip.hidden = !open;
        button.setAttribute("aria-expanded", String(open));
      };
      const close = () => { pinned = false; show(false); };
      closeHelp.push(close);
      wrapper.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") show(true);
      });
      wrapper.addEventListener("pointerleave", () => { if (!pinned) show(false); });
      button.addEventListener("focus", () => show(true));
      button.addEventListener("click", () => {
        const nextPinned = !pinned;
        closeHelp.forEach((hide) => hide());
        pinned = nextPinned;
        show(pinned);
      });
      wrapper.addEventListener("focusout", (event) => {
        if (!wrapper.contains(event.relatedTarget)) close();
      });
      document.addEventListener("click", (event) => {
        if (!wrapper.contains(event.target)) close();
      });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeHelp.forEach((close) => close());
    });
  }

  function bindEvents() {
    bindInfoHelp();
    bindRecalculateEvents(elements.markedDiameter);
    elements.resetDiameter.addEventListener("click", () => {
      jobs.edited();
      elements.markedDiameter.value = catalogueDiameter.replace(".", ",");
      recalculate({ keepTool: true });
    });
    const compareOwnValueInputs = [
      elements.compareToolAPrice,
      elements.compareToolALife,
      elements.compareToolADiameter,
      elements.compareToolALength,
      elements.compareToolAFlutes,
      elements.compareToolASpeed,
      elements.compareToolAFeed,
      elements.compareToolAPasses,
      elements.compareToolBPrice,
      elements.compareToolBLife,
      elements.compareToolBDiameter,
      elements.compareToolBLength,
      elements.compareToolBFlutes,
      elements.compareToolBSpeed,
      elements.compareToolBFeed,
      elements.compareToolBPasses
    ];

    [
      elements.process,
      elements.controlSystem,
      elements.threadHand,
      elements.programTemplate,
      elements.material,
      elements.threadLength,
      elements.safetyDistance,
      elements.overrideCutterDiameter,
      elements.overrideEdgeLength,
      elements.overrideFlutes,
      elements.overrideCuttingSpeed,
      elements.overrideFeed,
      elements.overrideRadialPasses
    ].forEach((element) => bindRecalculateEvents(element));

    [
      elements.machineCost,
      ...compareOwnValueInputs.filter((element) => element !== elements.compareToolAPasses && element !== elements.compareToolBPasses)
    ].forEach((element) => bindChangeRecalculateEvent(element, () => recalculate({ keepTool: true })));

    [
      elements.compareMaterial,
      elements.compareThreadLength
    ].forEach((element) => bindRecalculateEvents(element, () => recalculate({ keepTool: true })));

    compareOwnValueInputs.forEach((element) => {
      if (element) element.addEventListener("change", () => syncCompareOwnInputReferenceState(element));
    });

    [elements.diameter, elements.pitch].forEach((element) => {
      element.addEventListener("input", () => {
        syncThreadSizeFromDimensions();
        recalculate();
      });
      element.addEventListener("change", () => {
        syncThreadSizeFromDimensions();
        recalculate();
      });
    });

    elements.threadSize.addEventListener("change", () => {
      applyThreadSizeSelection();
      recalculate();
    });
    [elements.compareDiameter, elements.comparePitch].forEach((element) => {
      element.addEventListener("input", () => {
        syncThreadSizeFromDimensions(getCompareThreadControls());
        recalculate({ keepTool: true });
      });
      element.addEventListener("change", () => {
        // A taper diameter was already calculated on input. Replacing the
        // Compare buttons on blur would cancel the user's first Copy click.
        if (element === elements.compareDiameter && isTaperedProfile(elements.compareThreadProfile.value)) return;
        syncThreadSizeFromDimensions(getCompareThreadControls());
        recalculate({ keepTool: true });
      });
    });
    elements.compareThreadSize.addEventListener("change", () => {
      applyThreadSizeSelection(getCompareThreadControls());
      recalculate({ keepTool: true });
    });
    elements.compareThreadProfile.addEventListener("input", handleCompareThreadProfileChange);
    elements.compareThreadProfile.addEventListener("change", handleCompareThreadProfileChange);
    elements.tool.addEventListener("change", () => {
      delete jobArticles.main;
      requestedToolId = elements.tool.value;
      if (isCustomToolSelected()) {
        const baseTool = currentResult && currentResult.tool && !currentResult.tool.isCustom ? currentResult.tool : null;
        if (baseTool) {
          customBaseToolId = String(baseTool.id);
          fillCustomToolFromTool(baseTool);
        }
      } else {
        customBaseToolId = elements.tool.value;
      }
      updateCustomToolVisibility();
      recalculate({ keepTool: true });
    });
    elements.threadProfile.addEventListener("input", handleThreadProfileChange);
    elements.threadProfile.addEventListener("change", handleThreadProfileChange);
    elements.overrideRadialPasses.addEventListener("change", () => {
      clampRadialPassInput();
      recalculate();
    });
    [elements.compareToolAPasses, elements.compareToolBPasses].forEach((element) => {
      element.addEventListener("change", () => {
        clampCompareRadialPassInput(element);
        recalculate({ keepTool: true });
      });
    });
    elements.compareToolA.addEventListener("change", () => {
      delete jobArticles.a;
      const previousToolId = compareToolAId;
      compareToolAId = elements.compareToolA.value;
      if (compareToolAId === CUSTOM_TOOL_ID && previousToolId && previousToolId !== CUSTOM_TOOL_ID) {
        compareToolACustomBaseId = previousToolId;
        seedCompareCustomDimensions("a", previousToolId);
      } else if (compareToolAId !== CUSTOM_TOOL_ID) {
        compareToolACustomBaseId = compareToolAId;
      }
      recalculate({ keepTool: true });
    });
    elements.compareToolB.addEventListener("change", () => {
      delete jobArticles.b;
      const previousToolId = compareToolBId;
      compareToolBId = elements.compareToolB.value;
      if (compareToolBId === CUSTOM_TOOL_ID && previousToolId && previousToolId !== CUSTOM_TOOL_ID) {
        compareToolBCustomBaseId = previousToolId;
        seedCompareCustomDimensions("b", previousToolId);
      } else if (compareToolBId !== CUSTOM_TOOL_ID) {
        compareToolBCustomBaseId = compareToolBId;
      }
      recalculate({ keepTool: true });
    });
    elements.copyCuttingData.addEventListener("click", copyCuttingData);
    elements.copyCnc.addEventListener("click", copyCncProgram);
    document.getElementById("spg-use-current-setup").addEventListener("click", () => { jobs.edited(); useCurrentCompareSetup(); });
    [elements.machineCost, elements.compareToolAPrice, elements.compareToolBPrice].forEach(input => input.addEventListener("input", persistComparePrices));
    elements.tabs.forEach((tab) => {
      tab.addEventListener("click", () => setActiveTab(tab.dataset.spgTab));
    });
    elements.startButtons.forEach((button) => {
      button.addEventListener("click", () => setActiveTab(button.dataset.spgStartTab));
    });

  }

  function createPrintButton(copy, target) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = copy.className;
    button.id = 'print-' + target;
    button.dataset.reportTarget = target;
    button.textContent = uiText('print.button');
    button.setAttribute('aria-haspopup','dialog');
    return button;
  }
  function installPrintReports() {
    const label = (key, english) => i18n.getLocaleKey() === 'en' ? english : uiText(key);
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const logo = '<img class="report-logo" alt="SmiCut" src="'+esc(widgetConfig.embeddedAssets?.['info/smicut-logo.webp'] || ASSET_BASE+'info/smicut-logo.webp')+'">';
    const name = (control) => getSelectedText(control);
    const number = (value, digits, unit) => formatDecimal(value, digits) + (unit ? ' ' + unit : '');
    const facts = (entries, layout = '') => '<dl class="'+layout+'">'+entries.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
    const section = (title, content, identifier = '') => '<section class="report-card"><h2>'+esc(title)
      +(identifier ? ' <span class="report-identifier">'+esc(identifier)+'</span>' : '')+'</h2>'+content+'</section>';
    const head = title => '<header class="report-header">'+logo
      +'<div class="report-heading"><span class="report-brand">SmiProg</span><h1>'+esc(title)
      +'</h1></div></header>';
    const contacts = [
      ['+46 240 182 30','<path d="M6 3 3.6 4.3c-1.7 1 .3 6.2 4.9 10.8s9.8 6.6 10.8 4.9l1.3-2.4-4.8-3.2-2.1 2c-2.6-1.2-5.1-3.7-6.3-6.3l2-2.1z"/>'],
      ['info@smicut.se','<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3.5 6 8.5 6.5L20.5 6"/>'],
      ['smicut.com','<circle cx="12" cy="12" r="9.2"/><ellipse cx="12" cy="12" rx="4" ry="9.2"/><path d="M3 12h18"/>']
    ].map(([value,shape]) => {
      function icon(size,top) {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 '+top+' 24 24" fill="none" stroke="#805743" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>';
        return 'data:image/svg+xml,'+encodeURIComponent(svg);
      }
      // Margin-box images sit on the text baseline. Center their artwork on the ink instead.
      return {value, icon:icon(12,0), marginIcon:icon(11,-2)};
    });
    const contactItems = contacts.map(({value,icon})=>'<span class="report-contact"><img alt="" src="'+icon+'"><span>'+esc(value)+'</span></span>').join('');
    const marginContacts = '"SmiCut AB　" '+contacts.map(({value,marginIcon})=>'url("'+marginIcon+'") " '+value+'"').join(' "　" ');
    function footer() {
      const date = new Intl.DateTimeFormat(i18n.getLocaleKey() === 'en' ? 'en-GB' : i18n.getNumberLocale(), {dateStyle:'medium'}).format(new Date());
      return '<footer class="report-footer"><div><strong>SmiCut AB</strong>'+contactItems+'</div><div class="report-folio"><time>'+esc(date)+'</time><span class="report-page-number"></span></div></footer>';
    }
    function toolPicture(result, summary) {
      const image = summary.querySelector('.spg-thread-mill-image');
      if (!image || result.tool.isCustom) return '';
      return '<img class="report-tool-image" src="'+esc(image.src)+'" alt="'+esc(image.alt)+'">';
    }
    const table = (headers,body) => '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
    const dataRows = rows => rows.map(([label,...values])=>'<tr><th scope="row">'+esc(label)+'</th>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('');
    function thread(compare) {
      const fields = compare ? [elements.compareMaterial,elements.compareThreadProfile,elements.compareThreadSize,elements.compareDiameter,elements.comparePitch,elements.compareThreadLength] : [elements.material,elements.threadProfile,elements.threadSize,elements.diameter,elements.pitch,elements.threadLength];
      const [material,profile,size,dia,pitch,length]=fields;
      const pitchText = pitch.value+(getPitchMode(profile.value)==='tpi'?' TPI':' mm');
      const details = facts([[uiText('copy.material'),name(material)],[uiText('thread.profile'),name(profile)]], 'thread-description')
        + facts([[uiText('thread.size'),name(size)],[uiText("thread.diameter"),dia.value+' mm'],[uiText('thread.pitch'),pitchText],[uiText('thread.length'),length.value+' mm']], 'thread-dimensions');
      const measurements = pipeFacts(compare);
      return section(uiText('thread.title'),details + (measurements.length ? facts(measurements,'thread-dimensions') : ''));
    }
    function setup(includeCnc) {
      const {tool,cuttingData:c}=currentResult;
      const article=getCompareResultToolArticle(currentResult);
      const rows=[
        [label('cutting.speed', 'Cutting speed')+' · Vc',number(c.cuttingSpeed,0,'m/min')],[label('cutting.feed', 'Feed per tooth')+' · fz',number(c.feedPerTooth,3,uiText('unit.feed_per_tooth'))],
        [label('results.rpm', 'Spindle speed')+' · n',formatSpindleSpeed(c.spindleSpeed)+' rpm'],[label('results.threadFeed', 'Feed at thread diameter')+' · FD',number(c.feedAtThreadDiameter,0,'mm/min')],
        [label('results.center', 'Feed at cutter centre')+' · Fd',number(c.centerFeed,0,'mm/min')],[uiText('cutting.passes'),c.radialPasses],[uiText('results.axial'),c.axialPasses],[label('results.time', 'Time per thread'),formatMachiningSeconds(c.machiningTime)+' s']];
      const toolDetails = facts([[uiText('print.part'),article],[uiText('tool.diameter'),formatDimension(tool.cutterDiameter)+' mm'],[uiText('tool.length'),formatDimension(tool.cuttingEdgeLength)+' mm'],[uiText('tool.flutes'),tool.flutes]]);
      const picture = toolPicture(currentResult,elements.toolSummary);
      const figure = picture ? '<figure>'+picture+'<figcaption>'+esc(getThreadMillType(tool))+'</figcaption></figure>' : '';
      let html = '<section class="report-sheet">'+head(uiText('print.setup'))
        + thread(false)
        + section(label('field.tool', 'Tool'),'<div class="report-tool">'+toolDetails+figure+'</div>')
        + section(uiText('section.cuttingData'),'<table><tbody>'+dataRows(rows)+'</tbody></table>') + footer()+'</section>';
      if (includeCnc) {
        const machine = facts([[label('cnc.process', 'Process'),name(elements.process)],[uiText('cnc.control'),name(elements.controlSystem)]], 'machine-details')
          + facts([[uiText('thread.hand'),name(elements.threadHand)],[uiText('thread.safety'),elements.safetyDistance.value+' mm']], 'machine-settings');
        html += '<section class="report-sheet report-code">' + head(label('cnc.title', 'CNC program'))
          + section(uiText('print.machine'),machine,article)
          + '<p>'+esc(uiText('cnc.disclaimer'))+'</p><pre>'+esc(elements.cncProgram.value)+'</pre>'+footer()+'</section>';
      }
      return html;
    }
    function compareCell(reference,input,difference,priceKind) {
      const own = input && input.value.trim() !== '';
      const inactive = isInactiveComparePrice(priceKind);
      const muted = inactive || hasCompareOwnValue(input);
      const parts = [];
      if (reference !== '-' || !own) {
        parts.push('<span class="'+(muted ? 'report-muted' : 'report-reference')+'">'+esc(reference)+'</span>');
      }
      if (own) {
        let unit = '';
        if (priceKind === 'discounted') unit = '%';
        else if (priceKind === 'original') unit = compareCurrency() === 'SEK' ? 'kr' : '€';
        else unit = reference.split(' ').slice(1).join(' ');
        parts.push('<span class="'+(inactive ? 'report-muted' : 'report-own')+'">'+esc([input.value,unit].filter(Boolean).join(' '))+'</span>');
      }
      if (difference) {
        const percent = document.createElement('span');
        percent.className = 'report-difference';
        addCompareDifferenceClass(percent,difference);
        percent.textContent = difference;
        parts.push(percent.outerHTML);
      }
      return '<td><div class="report-cell-values">'+parts.join('')+'</div></td>';
    }
    function compareRow([label,left,right,leftInput,rightInput,leftDiff,rightDiff,priceKind]) {
      const title = priceKind === 'original' ? uiText('print.price') : label;
      const rowClass = priceKind ? ' class="report-price"' :
        leftInput === elements.compareToolALife ? ' class="report-tool-life"' : '';
      return '<tr'+rowClass+'><th scope="row">'+esc(title)+'</th>'
        +compareCell(left,leftInput,leftDiff,priceKind)+compareCell(right,rightInput,rightDiff,priceKind)+'</tr>';
    }
    function comparison() {
      const {resultA:a,resultB:b}=currentCompareResults;
      const pair=[a,b], row=(label,get)=>[label,...pair.map(get)];
      const dimensions = dataRows([
        row(uiText('tool.diameter'),r=>formatDimension(r.tool.cutterDiameter)+' mm'),
        row(uiText('tool.length'),r=>formatDimension(r.tool.cuttingEdgeLength)+' mm'),
        row(uiText('tool.flutes'),r=>r.tool.flutes)
      ]);
      const appRows = getCompareResultRows(a,b);
      const start = appRows.findIndex(r=>r[3]===getCompareControls('a').speed);
      const toolSettings = appRows.slice(0,start).map(compareRow).join('');
      const machine = dataRows([row(uiText('compare.machineCost'),r=>r.costData ? formatCompareCurrency(r.costData.machineCost)+'/h' : '-')]);
      const results = appRows.slice(start).map(compareRow).join('');
      const priced=pair.every(r=>Number.isFinite(r.costData?.totalCostPerThread));
      const delta=a.cuttingData.machiningTime-b.cuttingData.machiningTime;
      const result=delta === 0 ? uiText('print.sameTime') : i18n.format('print.saved', { tool: uiText(delta > 0 ? 'field.toolB' : 'field.toolA'), seconds: formatMachiningSeconds(Math.abs(delta)) });
      const parts = pair.map((result,index) => {
        const summary = getCompareControls(index === 0 ? 'a' : 'b').summary;
        return '<td>'+esc(getCompareResultToolArticle(result))+toolPicture(result,summary)+'</td>';
      });
      const partRow = '<tr class="report-part-row"><th scope="row">'+esc(uiText('print.part'))+'</th>'+parts.join('')+'</tr>';
      const comparisonCard = '<section class="report-card report-tool-comparison" aria-label="'+esc(uiText('print.tools'))+'">'
        +table([uiText('print.tools'),uiText('field.toolA'),uiText('field.toolB')],partRow+dimensions+toolSettings+machine
          +'<tr class="report-results-heading"><th colspan="3">'+esc(uiText('print.results'))+'</th></tr>'+results)+'</section>';
      return head(uiText('print.comparison'))+thread(true)+comparisonCard+'<p class="report-result">'+esc(result)+(priced?' '+esc(elements.compareSummary.textContent):'')+'</p>';
    }
    const dialog=document.createElement('dialog'); dialog.id='spg-report-preview';dialog.setAttribute('aria-label',uiText('print.preview'));
    dialog.innerHTML='<div class="report-actions"><button type="button" data-close>'+esc(uiText('print.back'))+'</button><label><input type="checkbox">'+esc(uiText('print.includeCnc'))+'</label><button type="button" data-print>'+esc(uiText('print.button'))+'</button></div><article class="report-page"></article>';
    dialog.lang = i18n.getLocaleKey();
    document.body.append(dialog);
    const paper=document.createElement('article');paper.id='spg-print-paper';paper.className='report-page';paper.lang = dialog.lang;document.body.append(paper);
    const printDateStyle=document.createElement('style');
    document.head.append(printDateStyle);
    const preview=dialog.querySelector('article'), include=dialog.querySelector('input');let mode;
    // Number the preview and provide explicit page breaks for printers without CSS margin boxes.
    function paginateCnc() {
      let sheet = paper.querySelector('.report-code');
      if (!sheet) return;
      let lines = sheet.querySelector('pre').textContent.split('\n');
      const limit = paper.clientHeight;
      while (sheet.offsetHeight > limit && lines.length > 1) {
        const code = sheet.querySelector('pre');
        let low = 1, high = lines.length - 1;
        while (low < high) {
          const count = Math.ceil((low + high) / 2);
          code.textContent = lines.slice(0,count).join('\n');
          if (sheet.offsetHeight <= limit) low = count;
          else high = count - 1;
        }
        code.textContent = lines.slice(0,low).join('\n');
        lines = lines.slice(low);
        const continuation = document.createElement('section');
        continuation.className = sheet.className;
        const remainder = document.createElement('pre');
        remainder.textContent = lines.join('\n');
        continuation.append(remainder,sheet.querySelector('footer').cloneNode(true));
        sheet.after(continuation);
        sheet = continuation;
      }
    }
    function fitComparison() {
      const content = paper.querySelector('.report-comparison-content');
      if (!content) return;
      const sheet = content.parentElement;
      const limit = paper.clientHeight;
      if (sheet.offsetHeight <= limit) return;
      sheet.classList.add('report-compact');
      if (sheet.offsetHeight > limit) {
        const available = limit - (sheet.offsetHeight - content.offsetHeight);
        content.style.zoom = String(Math.min(1, (available - 4) / content.offsetHeight));
      }
    }
    function refresh() {
      const original = mode === 'main' ? setup(include.checked && !include.disabled)
        : '<section class="report-sheet report-comparison"><div class="report-comparison-content">'+comparison()+'</div>'+footer()+'</section>';
      paper.innerHTML = original;
      paper.classList.add('report-measure');
      paginateCnc();
      fitComparison();
      paper.classList.remove('report-measure');
      const numbers = paper.querySelectorAll('.report-page-number');
      numbers.forEach((label,i) => { label.textContent = i18n.format('print.page',{page:i+1,pages:numbers.length}); });
      preview.innerHTML = paper.innerHTML;
      const date = paper.querySelector('time').textContent;
      const folio = uiText('print.page').split(/(\{pages?\})/).map(token =>
        token === '{page}' ? 'counter(page)' : token === '{pages}' ? 'counter(pages)' : JSON.stringify(token)).join(' ');
      printDateStyle.textContent = '@page spg-report { @bottom-left { content: '+marginContacts+' } @bottom-right { content: '+JSON.stringify(date+'   ·   ')+' '+folio+' } }';
      const nativePages = Boolean(printDateStyle.sheet.cssRules[0]?.cssRules?.length);
      paper.classList.toggle('spg-margin-boxes',nativePages);
      if (nativePages && mode === 'main') paper.innerHTML = original;
    }
    include.addEventListener('change',refresh);
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.querySelector('[data-print]').onclick=()=>window.print();
    dialog.addEventListener('close',()=>{document.body.classList.remove('spg-report-active');paper.replaceChildren();});
    for (const [copy, target] of [[elements.copyCuttingData,'main'], [elements.copyCnc,'cnc']]) {
      const actions = document.createElement('span');
      actions.className = 'spg-report-buttons';
      copy.before(actions);
      actions.append(copy, createPrintButton(copy,target));
    }
    document.getElementById('smiprog-app').addEventListener('click', event => {
      const launcher = event.target.closest('button[data-report-target]');
      if (!launcher) return;
      const target = launcher.dataset.reportTarget;
      mode = target === 'compare' ? 'compare' : 'main';
      const results = mode === 'main' ? [currentResult] : [currentCompareResults?.resultA,currentCompareResults?.resultB];
      if (!results.every(r => r?.cuttingData && r.tool && !r.errors.length)) {
        const panel = launcher.closest('section');
        let message = panel.querySelector('.spg-report-error');
        if (!message) {
          message=document.createElement('p'); message.className='spg-report-error';
          message.setAttribute('role','status');panel.append(message);
        }
        message.textContent=uiText('print.incomplete');
        document.getElementById('smiprog-app').addEventListener('input',()=>message.remove(),{once:true});
        return;
      }
      include.disabled = mode === 'compare' || !currentResult?.canGenerateCncProgram;
      include.parentElement.hidden = include.disabled;
      include.checked = target === 'cnc' && !include.disabled;
      refresh();
      document.body.classList.add('spg-report-active');
      dialog.showModal();
      dialog.scrollTop=0;
    });
  }

  function init() {
    i18n.apply(document.getElementById("smiprog-app"));
    document.getElementById("smiprog-app").lang = i18n.getLocaleKey();
    elements.resetDiameter.title = uiText("action.reset");
    const visibleControlSystems = core.getVisibleControlSystems(data);
    fillSelect(elements.process, data.processes, "machining-center", (item) => item.id, (item) => uiText(item.id === "lathe-live-tool" ? "cnc.lathe" : "cnc.machiningCenter", item.label));
    fillSelect(elements.controlSystem, visibleControlSystems, "fanuc", (item) => item.id, (item) => item.label);
    fillThreadProfileSelect(elements.threadProfile, "m");
    fillThreadProfileSelect(elements.compareThreadProfile, "m");
    fillSelect(elements.material, data.materials, "material-14", (item) => item.id, (_item, index) => getMaterialLabelByIndex(index));
    fillSelect(elements.compareMaterial, data.materials, "material-14", (item) => item.id, (_item, index) => getMaterialLabelByIndex(index));
    currentPitchMode = updatePitchField(getMainThreadControls());
    currentComparePitchMode = updatePitchField(getCompareThreadControls());
    updateThreadSizeOptions(undefined, getMainThreadControls());
    updateThreadSizeOptions(undefined, getCompareThreadControls());
    applyThreadSizeSelection();
    applyThreadSizeSelection(getCompareThreadControls());
    bindEvents();
    initMaterialSelector();
    recalculate();
    for (const input of [elements.machineCost, elements.compareToolAPrice, elements.compareToolBPrice]) input.setAttribute("data-private", "");
    const savedDiscount = readCompareStorage("smiprog.compare.discount", {});
    compareDiscountValue = savedDiscount.enabled === true ? String(savedDiscount.value ?? "") : "";
    const savedMoney = readCompareStorage(`smiprog.compare.money.${compareCurrency()}`, {});
    elements.machineCost.value = savedMoney.machine ?? (compareCurrency() === "SEK" ? "900" : "80");
    updateMachineCostLabel();
    renderCostData();
  }

  if (!data || !core) {
    throw new Error("SmiProg data or core module is missing.");
  }

  function jobCodec(materials) {
    const str = { type: 'string' }, bool = { type: 'boolean' }, num = { type: 'number' }
    const choices = (...values) => ({ enum: values })
    const fields = names => Object.fromEntries(names.split(' ').map(k => [k, str]))
    const record = (required, optional = {}) => ({
      type: 'object', additionalProperties: false, required: Object.keys(required),
      properties: { ...required, ...Object.fromEntries(Object.entries(optional)
        .map(([k,v]) => [k, { anyOf: [v, {type: 'null'}] }])) }
    })
    function prog(materialID) {
      const draft = record({
        materialID, ...fields('size diameter pitch length safety markedDiameter customDiameter customLength customFlutes speed feed'),
        hand: choices('right','left'), customTool: bool, radialPasses: {type:'integer', minimum:-Number.MAX_SAFE_INTEGER, maximum:Number.MAX_SAFE_INTEGER}
      }, {
        controlSystem: choices('fanuc','heidenhain'), manufacturingProcess: choices('machining-center','lathe-live-tool'),
        threadProfile: choices('m','m-manual','unc','unf','unef','un','g','g-manual','bspt','pg','npt','nptf','npsf'),
        customToolType: choices(1,2,3,4), article:str, radialPassesText:str, programDiameter:str
      })
      const side = record({milling:draft,life:str})
      const prices = record({currency:choices('EUR','SEK'), ...fields('a b hourlyRate discount')})
      return record({version:{const:1}, name:str, mode:choices('milling','compare'), milling:draft, operation:draft,
        initialized:bool, a:side, b:side}, {prices})
    }
    const own = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key)
    const plain = obj => obj !== null && typeof obj === 'object' && !Array.isArray(obj) &&
      (Object.getPrototypeOf(obj) === Object.prototype || Object.getPrototypeOf(obj) === null)

    // Only the subset generated above. Never accept schema definitions from a job file.
    function matches(rule,x) {
      if (own(rule,'const')) return rule.const === x
      if (rule.enum) return rule.enum.includes(x)
      if (rule.anyOf) return rule.anyOf.some(r => matches(r,x))
      if (rule.oneOf) return rule.oneOf.filter(r => matches(r,x)).length === 1
      switch (rule.type) {
        case 'null': return x === null
        case 'string': return typeof x === 'string'
        case 'boolean': return typeof x === 'boolean'
        case 'integer': return Number.isSafeInteger(x) && x >= rule.minimum && x <= rule.maximum
        case 'number': return Number.isFinite(x)
        case 'array': return Array.isArray(x) && x.every(v => matches(rule.items,v))
        case 'object': return plain(x) && rule.required.every(k => own(x,k)) &&
          Object.keys(x).every(k => own(rule.properties,k) && matches(rule.properties[k],x[k]))
        default: return false
      }
    }
    function fail(code) { throw new Error(code) }


    const schema = prog(choices(...materials))
    function unknown(rule,x) {
      if (x==null) return false
      if (rule.anyOf) return unknown(rule.anyOf[0],x)
      if (rule.oneOf && plain(x)) return !rule.oneOf.some(r=>own(x,r.required[0]) && !unknown(r,x))
      if (rule.type==='array' && Array.isArray(x)) return x.some(v=>unknown(rule.items,v))
      return rule.type==='object' && plain(x) && Object.keys(x).some(k=>!own(rule.properties,k)||unknown(rule.properties[k],x[k]))
    }
    function check(o) {
      if(!plain(o)) fail('invalid')
      if (own(o,'format')) fail('wrongKind')
      if(!Number.isSafeInteger(o.version)) fail('invalid')
      if(o.version!==1) fail('version')
      if(!matches(schema,o)) fail(unknown(schema,o)?'unsupported':'invalid')
      const len=typeof Intl.Segmenter==='function'?new Intl.Segmenter().segment(o.name):o.name
      let count=0
      for(const part of len) if(++count>160) fail('name')
      return o
    }
    function decode(filename,bytes) {
      if(bytes.length>262144) fail('tooLarge')
      return check(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)))
    }
    function encode(value,{includePrices}) {
      check(value)
      if (!includePrices) delete value.prices
      else if (!value.prices) fail('pricesMissing')
      if(!value.name.trim()) fail('name')
      const bytes=new TextEncoder().encode(JSON.stringify(value))
      if(bytes.length>262144) fail('tooLarge')
      return bytes
    }
    return {decode,encode}
  }
  // Local single-job exchange. No file data is placed in storage or sent to a service.
  function installJobs(root, tabs, kind, text, createAdapter, materials) {
    const ext = '.' + kind;
    const node = (tag, label, cls) => {
      const e = document.createElement(tag);
      if (label != null) e.textContent = label;
      if (cls) e.className = cls;
      return e;
    };
    const button = (label, onClick, cls) => {
      const b = node('button', label, cls);
      b.type = 'button';
      b.onclick = onClick;
      return b;
    };
    // Keep the action outside the scrolling tablist and its keyboard navigation.
    const nav = node('div', null, 'sj-nav');
    tabs.classList.add('sj-tabs');
    const bar = node('div', null, 'sj-bar');
    const status = node('span', '', 'sj-status');
    status.setAttribute('aria-live', 'polite');
    const title = node('span', '', 'sj-title');
    const step = node('span', '', 'sj-step');
    title.dir = 'auto';
    title.setAttribute('data-private', '');
    const current = node('div', null, 'sj-current');
    current.append(node('small',text.current),step,title);
    const trigger = button(null, menu, 'sj-trigger');
    trigger.title = text.jobs;
    trigger.setAttribute('aria-label', text.jobs);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const icon = node('span', '', 'sj-folder');
    icon.setAttribute('aria-hidden','true');
    trigger.append(icon, node('span',text.jobs,'sj-label'));
    bar.append(status, current, trigger);
    tabs.before(nav);
    nav.append(tabs, bar);

    let adapter, codec, dialog, picker, lastSection, generation = 0, dirty = false, name = '';
    function edited() {
      generation++;
      dirty = true;
      if (status.textContent) status.textContent = '';
    }
    function observe(e) {
      if (bar.contains(e.target) || !e.target.matches('select,input') || e.target.closest('#scd-materialselector-section,#spg-material-selector-panel')) return;
      edited();
    }
    root.addEventListener('input', observe, true);
    root.addEventListener('change', observe, true);
    function showName(value) {
      title.textContent = title.title = name = value;
    }
    function start() {
      if (adapter) return;
      adapter = createAdapter(edited, (index,count)=>{
        step.textContent = index>=0 && count>1 ? (index+1)+' / '+count : '';
      });
      if (lastSection) adapter.navigate(lastSection);
      codec = jobCodec(materials());
      dialog = node('dialog', null, 'sj-dialog');
      dialog.setAttribute('data-private','');
      dialog.id = kind + '-job-dialog';
      trigger.setAttribute('aria-controls', dialog.id);
      picker = node('input');
      picker.type = 'file';
      picker.accept = ext;
      picker.hidden = true;
      picker.onchange = () => {
        const files = Array.from(picker.files);
        picker.value = '';
        if (files.length) read(files);
      };
      bar.append(picker, dialog);
      dialog.onclose = () => {
        if (!dialog.open) {
          if (listening) endMenu();
          dialog.replaceChildren();
        }
      };
      dialog.onkeydown = e => {
        if (listening && e.key==='Escape') {
          e.preventDefault();
          close();
        }
      };
    }
    let listening;
    function endMenu() {
      listening.abort();
      listening = null;
      trigger.setAttribute('aria-expanded','false');
      dialog.classList.remove('sj-menu','sj-above');
      bar.append(current);
    }
    function close(restoreFocus=true) {
      if (listening) endMenu();
      dialog.close();
      if (restoreFocus) trigger.focus({preventScroll:true});
    }
    function display(heading, content, actions, focus) {
      if (listening) close();
      dialog.removeAttribute('aria-label');
      dialog.setAttribute('aria-labelledby', kind + '-job-action');
      const h = node('h2', heading);
      h.id = kind + '-job-action';
      const group = node('div', null, 'sj-actions');
      const cancel = button(text.cancel, close);
      group.append(cancel, ...actions);
      dialog.replaceChildren(h, ...content, group);
      if (!dialog.open) dialog.showModal();
      if (focus?.type==='text' && window.matchMedia('(pointer:coarse)').matches) {
        // Leave the touch keyboard closed until the user chooses to rename the job.
        h.tabIndex=-1;
        h.focus();
      } else (focus || cancel).focus();
    }
    function error(message) {
      status.textContent = message;
      display(text.jobs, [node('div', message, 'sj-warning')], []);
    }
    function menu() {
      start();
      if (listening) return close();
      generation++;
      const open = button(text.open, () => { close(); picker.click(); });
      const choices = [open];
      if (adapter.active()) choices.push(button(text.saveAs, () => save()));
      choices.push(button(text.new, () => replace(null, '')));
      adapter.menu?.(choices, node, close);
      if (name || step.textContent) choices.unshift(current);
      dialog.removeAttribute('aria-labelledby');
      dialog.setAttribute('aria-label',text.jobs);
      dialog.replaceChildren(...choices);
      dialog.classList.add('sj-menu');
      trigger.setAttribute('aria-expanded','true');
      dialog.show();
      const rect=bar.getBoundingClientRect();
      dialog.classList.toggle('sj-above',rect.bottom+dialog.offsetHeight+10>innerHeight && rect.top>innerHeight-rect.bottom);
      open.focus({preventScroll:true});
      // Dismiss on outside interaction without stealing focus from a calculator field.
      listening = new AbortController();
      const dismiss = e => { if (!bar.contains(e.target)) close(false); };
      for (const event of ['pointerdown','focusin'])
        document.addEventListener(event, dismiss, {capture:true,signal:listening.signal});
    }
    function replace(obj, message) {
      const apply = () => {
        const restore = adapter.backup();
        try {
          adapter.apply(obj);
          showName(obj?.name || '');
          dirty = false;
          generation++;
          status.textContent = obj ? text.current : text.new;
          if (dialog.open) close();
          else trigger.focus();
        } catch {
          restore();
          error(text.invalid);
        }
      };
      if (!dirty && !message) return apply();
      const actions = [];
      if (dirty && adapter.canSave()) actions.push(button(text.saveAs, () => save(() => replace(obj, message))));
      actions.push(button(obj ? text.open : text.new, apply, 'sj-primary'));
      display(dirty ? text.replace : text.open, message ? [node('div', message)] : [], actions);
    }
    async function read(files) {
      start();
      const task = ++generation;
      const file = files[0];
      if (files.length !== 1 || !file) return error(text.one);
      const other = kind === 'smicalc' ? 'smiprog' : 'smicalc';
      const wrong = text.wrong;
      if (!file.name.toLowerCase().endsWith(ext)) return error(file.name.toLowerCase().endsWith('.'+other) ? wrong : text.one);
      if (file.size > 262144) return error(text.large);
      let bytes;
      try { bytes = new Uint8Array(await file.arrayBuffer()); }
      catch { if (generation === task) error(text.read); return; }
      if (task !== generation) return;
      try {
        const job = codec.decode(file.name, bytes);
        const notice = adapter.validate(job);
        replace(job, notice);
      } catch (e) {
        error(({version:text.version,wrongKind:wrong,tooLarge:text.large,unsupported:text.unsupported})[e.message] || text.invalid);
      }
    }
    function save(after) {
      const input = node('input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = name.trim() ? name : adapter.suggest();
      const suggested = input.value;
      const field = node('label', text.name);
      const line = node('span', null, 'sj-name');
      line.append(input, node('span', ext));
      field.append(line);
      const content = [field];
      const prices = node('input');
      prices.type = 'checkbox';
      if (adapter.currency?.()) {
        const check = node('label', null, 'sj-prices');
        check.append(prices, node('span', text.prices+' ('+adapter.currency()+')'));
        content.push(check, node('small', text.details));
      }
      const feedback = node('div', '', 'sj-warning');
      feedback.setAttribute('role','alert');
      content.push(feedback);
      const download = () => {
        try {
          const job = adapter.exportJob(prices.checked);
          if (!job) return;
          job.name = input.value === suggested && name.trim() ? name : input.value;
          adapter.validate(job);
          const data = codec.encode(job,{includePrices:prices.checked});
          const link = node('a');
          const base = job.name.split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f:*?"<>|\u202a-\u202e\u2066-\u2069]/g,'').trim()
            .replace(/(?:\.(?:smicalc|smiprog))+$/i,'').replace(/^[. ]+|[. ]+$/g,'');
          link.download = (Array.from(base).slice(0,54).join('') || kind) + ext;
          link.href = URL.createObjectURL(new Blob([data],{type:'application/json'}));
          link.hidden = true;
          dialog.append(link);
          try { link.click(); } finally { setTimeout(()=>URL.revokeObjectURL(link.href),30000); link.remove(); }
          dirty = false;
          showName(job.name);
          status.textContent = text.download;
          close();
          if (after) after();
        } catch(e) {
          feedback.textContent = e.message === 'name' ? text.name+' (1–160)' : e.message === 'tooLarge' ? text.large : text.invalid;
          input.focus();
        }
      };
      input.onkeydown = e => { if (e.key==='Enter' && !e.isComposing) {e.preventDefault();download();} };
      display(text.saveAs, content, [button(text.save, download, 'sj-primary')], input);
      if (document.activeElement===input) input.select();
    }
    root.addEventListener('click', e => {
      if (e.target.closest('[data-scd-section],[data-spg-tab],[data-spg-start-tab]')) generation++;
    },true);
    let depth = 0;
    function dragging(e) { return Array.from(e.dataTransfer?.types || []).includes('Files'); }
    function clearDrop() { depth=0;root.classList.remove('sj-over');status.textContent=''; }
    root.addEventListener('dragenter', e => {
      if (!dragging(e)) return;
      e.preventDefault();
      if (++depth === 1) { root.classList.add('sj-over'); status.textContent=text.drop; }
    });
    root.addEventListener('dragleave', () => { if (depth && !--depth) clearDrop(); });
    root.addEventListener('dragover', e => { if (dragging(e)) {e.preventDefault(); e.dataTransfer.dropEffect='copy';} });
    root.addEventListener('drop', e => {
      if (!dragging(e)) return;
      e.preventDefault();
      clearDrop();
      if (listening) close();
      if (!dialog?.open) read(Array.from(e.dataTransfer.files));
    });
    return {edited, navigate(section) {
      if (section!=='start' && section!=='materialselector') lastSection=section;
      adapter?.navigate(section);
    }};
  }
  // File articles are catalogue descriptions. Never substitute the first candidate for a missing one.
  let jobCurrency = '', jobArticles = {}, jobIsolated = false, jobHand = 'right', jobView = 'milling';
  const jobRoot = document.getElementById('smiprog-app');
  function resolveJobArticle(side, candidates, select, warning) {
    const article = jobArticles[side];
    if (!article) return false;
    const found = candidates.find(t=>t.description===article);
    if (select.value===CUSTOM_TOOL_ID) {
      if(side==='main') customBaseToolId=found ? String(found.id) : '';
      else setCompareCustomBaseToolId(side,found ? String(found.id) : '');
      return !found;
    }
    if (found) {
      select.value=String(found.id);
      if(side==='main') requestedToolId=customBaseToolId=select.value;
      else {
        setCompareCustomBaseToolId(side,select.value);
        if(side==='a') compareToolAId=select.value;
        else compareToolBId=select.value;
      }
      return false;
    }
    // Keep a saved article pinned when only the length prevents its use.
    if (warning?.tools.some(tool => tool.description === article)) return false;
    select.prepend(option('',article+' — '+uiText('jobs.missing'),true));
    select.selectedIndex=0;
    return true;
  }
  function blockJobResult(result,message) {
    result.errors=[message];
    result.tool=result.cuttingData=result.costData=null;
    result.canGenerateCncProgram=false;
    result.cncProgram=[];
  }
  function invalidDraft(input,custom) {
    const o=input.overrides;
    const bad=v=>v!=='' && !/^\d+(?:[.,]\d+)?$/.test(v);
    const diameter=input.programDiameter ?? input.diameter;
    return !diameter || !input.pitch || !input.threadLength || [diameter,input.pitch,input.threadLength,input.safetyDistance,o.cuttingSpeed,o.feedPerTooth].some(bad)
      || input.safetyDistance===''
      || (o.radialPasses!=='' && !/^[123]$/.test(o.radialPasses))
      || (custom && (!o.cutterDiameter || !o.cuttingEdgeLength || !o.flutes ||
          bad(o.cutterDiameter)||bad(o.cuttingEdgeLength)||!/^\d+$/.test(o.flutes)));
  }
  function programJobs() {
    const E=elements;
    const sides=['a','b'];
    let source, initial;
    const control = side => side==='main' ? {
      tool:E.tool,diameter:E.overrideCutterDiameter,length:E.overrideEdgeLength,flutes:E.overrideFlutes,
      speed:E.overrideCuttingSpeed,feed:E.overrideFeed,passes:E.overrideRadialPasses
    } : getCompareControls(side);
    const blank=()=>({materialID:'material-14',size:'M10',diameter:'10',pitch:'1.5',length:E.threadLength.defaultValue,safety:'2',hand:'right',
      customTool:false,markedDiameter:'',customDiameter:'',customLength:'',customFlutes:'',speed:'',feed:'',radialPasses:0});
    const fresh=()=>({version:1,mode:'milling',milling:blank(),operation:blank(),initialized:false,
      a:{milling:blank(),life:''},b:{milling:blank(),life:''}});
    const numeric=(input,value)=>{
      const s=String(value??'');
      if(input.type==='number' || input.dataset.jobNumeric) {
        input.dataset.jobNumeric='1';
        input.type=s && !/^-?\d+(?:[.,]\d+)?$/.test(s)?'text':'number';
        input.inputMode='decimal';
      }
      input.value=input.type==='number'?s.replace(',','.'):s;
    };
    // Older iOS drafts may mark the size as manual while retaining the parent profile.
    function profileFor(d) {
      const id=d.threadProfile||'m';
      if(d.size!=='manual') return id;
      return ({m:'m-manual',unc:'un',unf:'un',unef:'un',g:'g-manual'})[id]||id;
    }
    function retiredSize(d) {
      return (d.threadProfile === 'npsf' && /^NPSF (1 1\/4|1 1\/2|2|2 1\/2|3)$/.test(d.size)) ||
        (d.threadProfile === 'bspt' && /^BSPT (5\/8|7\/8|1 1\/8|1 3\/4)$/.test(d.size));
    }
    function validate(obj) {
      const notes=[];
      if(obj.prices && obj.prices.currency!==compareCurrency())
        notes.push(jobText.details+' · '+compareCurrency()+' → '+obj.prices.currency+'?');
      for (const d of [obj.milling,obj.operation,obj.a.milling,obj.b.milling]) {
        const profile=profileFor(d);
        if(d.controlSystem==='heidenhain' && d.manufacturingProcess==='lathe-live-tool') throw Error('invalid');
        if(d.programDiameter != null && !isTaperedProfile(profile)) throw Error('invalid');
        if(retiredSize(d)) notes.push(uiText('pipe.legacy'));
        else if(!isManualThreadProfile(profile) && !getThreadSizes(profile).some(s=>s.label===d.size)) throw Error('invalid');
        // Field 8 belongs to Milling. A different profile in Compare must
        // not add conflicting cutter instructions for the same job.
        else if(d===obj.milling && core.pipeTables[profile]) {
          if (isTaperedProfile(profile)) {
            notes.push(withGaugeNote('pipe.taperDiameter'));
          } else {
            notes.push(uiText('pipe.verify'));
          }
        }
        if(d.article===CUSTOM_TOOL_ID || d.article==='__native_manual__') throw Error('invalid');
        if(d.customToolType!=null) notes.push(jobText.keep);
      }
      return [...new Set(notes)].join(' ');
    }
    function setOperation(d,compare) {
      const c=compare?getCompareThreadControls():getMainThreadControls();
      (compare?E.compareMaterial:E.material).value=d.materialID;
      c.threadProfile.value=profileFor(d);
      const pitch=updatePitchField(c);
      if(compare) currentComparePitchMode=pitch;
      else currentPitchMode=pitch;
      numeric(c.diameter,d.diameter);
      numeric(c.pitch,d.pitch);
      const size=getThreadSizes(c.threadProfile.value).find(x=>x.label===d.size);
      updateThreadSizeOptions(size?.value,c);
      if(size || retiredSize(d)) {
        const matches=(text,n)=>/^\d+(?:[.,]\d+)?$/.test(text) && roundDimension(text.replace(',','.'))===roundDimension(n);
        // v1 files normally use stock OD. Also recognise old displayed pitch
        // targets and the new major reference, only for the named size and TPI.
        const validDiameters = size?.stock ? [size.stock,size.target,size.diameter] : [size?.diameter];
        if(size && validDiameters.some(n=>matches(d.diameter,n)) && matches(d.pitch,getThreadSizePitchValue(size,pitch))) {
          applyThreadSizeSelection(c);
          if (size.tapered && d.programDiameter != null) numeric(c.diameter,d.programDiameter);
        } else {
          // Do not substitute catalogue dimensions for an incomplete or inconsistent draft.
          const pending=option('',d.size+' — '+uiText(size?'error.dimensions':'pipe.legacy'),true);
          pending.disabled=true;
          c.threadSize.prepend(pending);
          c.threadSize.selectedIndex=0;
        }
      }
      numeric(compare?E.compareThreadLength:E.threadLength,d.length);
    }
    function putTool(side,d,candidates) {
      const c=control(side);
      const base=candidates.find(t=>t.description===d.article);
      const id=base?String(base.id):'';
      const selected=d.customTool?CUSTOM_TOOL_ID:id;
      if(d.article) jobArticles[side]=d.article;
      c.tool.replaceChildren(option(selected,'',true));
      if(side==='main') {
        customBaseToolId=id;
        requestedToolId=selected;
      } else {
        setCompareCustomBaseToolId(side,id);
        if(side==='a') compareToolAId=selected;
        else compareToolBId=selected;
      }
      numeric(c.diameter,d.customDiameter);
      numeric(c.length,d.customLength);
      numeric(c.flutes,d.customFlutes);
      numeric(c.speed,d.speed);
      numeric(c.feed,d.feed);
      numeric(c.passes,d.radialPassesText??(d.radialPasses||''));
    }
    function apply(obj) {
      const j=obj||fresh();
      jobIsolated=true;
      source=obj;
      jobCurrency=j.prices?.currency||'';
      jobArticles={};
      jobHand=j.operation.hand;
      jobView=j.mode;
      compareInitialized=j.initialized;
      diameterToolId=catalogueDiameter='';
      E.controlSystem.value=j.milling.controlSystem||'fanuc';
      E.process.value=j.milling.manufacturingProcess||'machining-center';
      E.threadHand.value=j.milling.hand;
      E.programTemplate.value='';
      setOperation(j.milling,false);
      numeric(E.safetyDistance,j.milling.safety);
      setOperation(j.operation,true);
      const prices=j.prices;
      numeric(E.machineCost,prices?.hourlyRate??(compareCurrency()==='SEK'?'900':'80'));
      compareDiscountValue=prices?.discount??'';
      updateMachineCostLabel();
      putTool('main',j.milling,core.filterTools(data,getInput()));
      const candidates=core.filterTools(data,getCompareOperationInput());
      for(const side of sides) {
        putTool(side,j[side].milling,candidates);
        numeric(control(side).life,j[side].life);
        numeric(control(side).price,prices?.[side]??'');
      }
      E.markedDiameter.value='';
      // Swift requires the marked diameter even when it equals the catalogue diameter.
      recalculate({jobMarked:j.milling.article && !j.milling.customTool ? j.milling.markedDiameter : undefined});
      setActiveTab(!obj?'start':j.mode==='compare'?'compare':'main');
      initial=snapshot();
    }
    function geometry(compare) {
      const c=compare?getCompareThreadControls():getMainThreadControls();
      const size=getSelectedThreadSize(c);
      return {materialID:(compare?E.compareMaterial:E.material).value,threadProfile:c.threadProfile.value,
        size:size?.label||(isManualThreadProfile(c.threadProfile.value)?'manual':(compare?source.operation:source.milling).size),
        // Keep the v1 size key. Only an explicitly edited D needs an extension.
        diameter:String(size?.stock ?? c.diameter.value),pitch:c.pitch.value,
        programDiameter:size?.tapered && Number(c.diameter.value)!==size.diameter ? c.diameter.value : undefined,
        length:(compare?E.compareThreadLength:E.threadLength).value,hand:compare?jobHand:E.threadHand.value};
    }
    function toolValues(side) {
      const c=control(side), customTool=c.tool.value===CUSTOM_TOOL_ID;
      const id=customTool ? (side==='main'?customBaseToolId:getCompareCustomBaseToolId(side)) : c.tool.value;
      const article=jobArticles[side]||data.tools.find(t=>String(t.id)===id)?.description;
      return {customTool,article,customDiameter:c.diameter.value,customLength:c.length.value,customFlutes:c.flutes.value,
        speed:c.speed.value,feed:c.feed.value,radialPassesText:c.passes.value};
    }
    function snapshot() {
      const main=toolValues('main');
      const result={milling:{...geometry(false),...main,controlSystem:E.controlSystem.value,manufacturingProcess:E.process.value,
        safety:E.safetyDistance.value,markedDiameter:main.customTool?'':E.markedDiameter.value},
        operation:geometry(true),initialized:compareInitialized,
        prices:{currency:compareCurrency(),hourlyRate:E.machineCost.value,discount:compareDiscountValue}};
      for(const s of sides) {
        result[s]={life:control(s).life.value,milling:toolValues(s)};
        result.prices[s]=control(s).price.value;
      }
      return result;
    }
    // Compare raw controls with the post-import baseline, never with formatted results.
    function patch(target,now,old) {
      for(const k of Object.keys(now)) {
        if(old && old[k]===now[k]) continue;
        if(k==='radialPassesText') target.radialPasses=0;
        if(k==='programDiameter' && now[k]===undefined) delete target[k];
        else if(k==='article' && !now[k]) delete target.article;
        else target[k]=now[k];
      }
    }
    function exportJob(withPrices) {
      const j=source?JSON.parse(JSON.stringify(source)):fresh(),now=snapshot();
      const before=source?initial:null;
      j.mode=jobView;
      j.initialized=compareInitialized;
      patch(j.milling,now.milling,before?.milling);
      if(before && !now.milling.customTool && (before.milling.article!==now.milling.article || before.milling.customTool))
        j.milling.markedDiameter=now.milling.markedDiameter;
      if(compareInitialized) {
        const previous=before?.initialized?before:null;
        patch(j.operation,now.operation,previous?.operation);
        for(const s of sides) {
          if(!previous) j[s]={milling:{...blank(),...now.operation,safety:'0'},life:''};
          patch(j[s].milling,now.operation,previous?.operation);
          patch(j[s].milling,now[s].milling,previous?.[s].milling);
          if(now[s].life!==previous?.[s].life) j[s].life=now[s].life;
        }
      }
      if(withPrices) {
        if(j.prices) patch(j.prices,now.prices,before.prices);
        else j.prices=now.prices;
      } else delete j.prices;
      return j;
    }
    return {
      active:()=>!E.mainPanel.hidden||!E.comparePanel.hidden,
      canSave:()=>true,
      currency:()=>compareInitialized||source?.prices?compareCurrency():'',
      suggest:()=>{const d=geometry(jobView==='compare');return uiText(jobView==='compare'?'tabs.compare':'tabs.threadMilling')+' '+(d.size==='manual'?d.diameter+' × '+d.pitch:d.size);},
      validate,apply,exportJob,
      backup(){
        const previous=exportJob(true),saved={source,initial,jobIsolated,jobCurrency,tab:elements.tabs.find(t=>t.classList.contains('spg-tab-active')).dataset.spgTab};
        return ()=>{apply(previous);source=saved.source;initial=saved.initial;jobIsolated=saved.jobIsolated;jobCurrency=saved.jobCurrency;setActiveTab(saved.tab);};
      }
    };
  }

  init();
  const jobText = Object.fromEntries("jobs open saveAs save cancel replace drop one large wrong read keep details missing download unsupported invalid version name current new prices".split(" ").map(k=>[k,uiText("jobs."+k)]));
  const jobs = installJobs(jobRoot,jobRoot.querySelector(".spg-tabs"),"smiprog",jobText,programJobs,()=>data.materials.map(m=>m.id));
  installPrintReports();
})(window);
