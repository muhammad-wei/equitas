import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const main = readFileSync(new URL("./main.js", import.meta.url), "utf8");
const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

test("labor-market and policy diagnostics have unique UI targets", () => {
  const ids = [
    "policy-change-probability",
    "policy-implementation-probability",
    "policy-implementation-state",
    "policy-implementation-backlog",
    "labor-market-employment",
    "labor-market-vacancy",
    "labor-market-wage",
    "labor-market-regional-employment",
    "labor-market-job-to-job",
    "labor-market-cross-sector",
    "labor-market-transition-cost",
    "labor-market-task-displacement",
    "labor-market-human-complementarity",
    "labor-market-summary",
    "firm-finance-count",
    "firm-finance-debt",
    "firm-finance-leverage",
    "firm-finance-risk",
    "firm-finance-credit",
    "firm-finance-events",
    "household-finance-net-worth",
    "household-finance-assets",
    "household-finance-debt",
    "household-finance-leverage",
    "household-finance-saving",
    "household-finance-mortgage"
  ];
  for (const id of ids) {
    const matches = html.match(new RegExp('id="' + id + '"', "g")) ?? [];
    assert.equal(matches.length, 1, id + " must exist exactly once");
  }
  assert.match(main, /function updatePolicy\(row,region\)/);
  assert.match(main, /function updateLaborMarket\(region\)/);
  assert.match(main, /labor-market-job-to-job/);
  assert.match(main, /market\.jobToJobTransitionRate/);
  assert.match(main, /workerEffectiveTaskDisplacement/);
  assert.match(main, /workerCrossSectorTransitionRate/);
  assert.match(main, /crossSectorTransitionRate/);
  assert.match(main, /averageTransitionCost/);
  assert.match(main, /workerHumanComplementarity/);
  assert.match(main, /averageTaskDisplacement/);
  assert.match(main, /groupJobToJobTransitionRates/);
  assert.match(main, /household_job_to_job_transition_rate/);
  assert.match(main, /function updateFirmFinance\(region\)/);
  assert.match(main, /function updateHouseholdFinance\(region\)/);
  assert.match(main, /updatePolicy\(row,selectedRegion\)/);
  assert.match(main, /updateLaborMarket\(selectedRegion\)/);
  assert.match(main, /updateFirmFinance\(selectedRegion\)/);
  assert.match(main, /updateHouseholdFinance\(selectedRegion\)/);
  assert.match(css, /\.labor-market-card/);
  assert.match(css, /\.household-finance-card/);
});

test("the browser identifies the deployed model version consistently", () => {
test("task-displacement diagnostics disclose synthetic occupation proxies", () => {
  assert.match(html, /synthetic task-weight proxies/);
  assert.match(html, /not a probability of complete job replacement/);
  assert.match(main, /sector_effective_task_displacement/);
  assert.match(main, /sector_occupation_profile/);
});

  assert.match(html, /MODEL 0\.10\.1/);
  assert.match(html, /MODEL 0\.10\.1/);
});


test("diagnostic inspector uses accessible tabs and keeps every diagnostic group addressable", () => {
  const tabs = ["region", "policy", "economy", "people"];
  for (const tab of tabs) {
    assert.match(html, new RegExp('id="tab-' + tab + '"[^>]*role="tab"'));
    assert.match(html, new RegExp('id="panel-' + tab + '"[^>]*role="tabpanel"'));
  }
  assert.match(main, /function setInsightTab\(tabId\)/);
  assert.match(main, /event\.key!=="ArrowLeft"&&event\.key!=="ArrowRight"/);
  assert.match(main, /setInsightTab\("region"\)/);
  assert.match(css, /\.insight-tab-panel\[hidden\]\{display:none!important\}/);
});

test("the interface explains the primary workflow and keeps desktop controls accessible", () => {
  assert.match(html, /A SIMPLE WORKFLOW/);
  assert.match(html, /Choose a scenario/);
  assert.match(html, /Adjust assumptions/);
  assert.match(html, /Explore the outcomes/);
  assert.match(css, /\.control-panel\{position:sticky/);
  assert.match(css, /\.control-panel\{position:static;max-height:none;overflow:visible\}/);
});


test("trajectory chart exposes per-series values and explains its independent normalization", () => {
  assert.match(main, /format:value=>value\.toFixed\(2\)\+"×"/);
  assert.match(main, /currentValue=values\[state\.year-BASE_YEAR\]/);
  assert.match(main, /item\.textContent=variable\.label\+" · "\+variable\.format\(currentValue\)/);
  assert.match(html, /Each line scaled to its own 2025–2075 range/);
  assert.match(html, /Compare direction and timing, not the relative height or magnitude/);
  assert.match(main, /chart-tick-label/);
});

test("small-screen UI keeps chart, metrics and touch controls legible", () => {
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /\.icon-button\{width:40px;height:40px\}/);
  assert.match(css, /#evolution-chart\{height:150px/);
  assert.match(css, /@media\(max-width:370px\)/);
  assert.match(css, /\.comparison-row\{grid-template-columns:minmax\(76px/);
});


test("mobile trajectory chart fills its responsive plot area", () => {
  assert.match(html, /id="evolution-chart"[^>]*preserveAspectRatio="none"/);
  assert.match(css, /#evolution-chart\{height:150px;aspect-ratio:auto\}/);
});


test("poverty gap tile discloses its synthetic threshold and non-empirical meaning", () => {
  assert.match(html, /Population-weighted average shortfall below synthetic consumption index 30/);
  assert.match(html, /POVERTY GAP PROXY/);
  assert.match(main, /Poverty gap · headcount "\+pct\(row\.povertyRate\)/);
  assert.match(main, /row\.povertyGap/);
});


test("household panel compares each group consumption and employment with the selected reference path", () => {
  assert.ok(main.includes("const referenceRow=state.referenceRows[state.year-BASE_YEAR]"));
  assert.ok(main.includes('consumption "+signed(consumptionDelta)'));
  assert.ok(main.includes("employmentDelta*100"));
  assert.ok(css.includes(".household-row-comparison.favorable"));
  assert.ok(css.includes(".household-row-comparison.unfavorable"));
});
