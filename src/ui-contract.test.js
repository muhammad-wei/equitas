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
  assert.match(html, /MODEL 0\.10/);
  assert.match(html, /MODEL 0\.10\.0/);
});
