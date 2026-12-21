# Equitas model notes

**Model version:** 0.2.0  
**Simulation horizon:** 2025–2075  
**Time step:** one year  
**Status:** synthetic prototype; not calibrated or predictive

## 1. Purpose and interpretation

The prototype is an executable demonstration of the model's data flow and feedback structure. It is not empirically calibrated, back-tested, or validated, and must not be used for forecasting or policy evaluation.

The globe and dashboards visualize model state. They do not independently generate evidence about the real world.

## 2. Spatial and demographic resolution

The model currently uses three synthetic macro-regions:

- Asia-Pacific
- Europe & Africa
- Americas

Each region has three demographic cohorts: children (0–14), working age (15–64), and older people (65+). These broad regions conceal substantial internal differences. In particular, Europe and Africa should be separated before empirical calibration or policy comparison.

The regional starting populations sum to 8.22 billion. These values are synthetic placeholders, not official demographic estimates.

## 3. State variables

| State | Meaning | Unit / range |
|---|---|---|
| Population | Sum of age cohorts | billions |
| Age cohorts | Children, working-age, older | billions per cohort |
| Birth rate | Crude births per 1,000 people | births / 1,000 / year |
| Net migration | Net migration rate | people / 1,000 / year |
| AI capability | Frontier capability proxy | relative index; baseline 1.0 |
| AI access | Diffusion/access proxy, distinct from capability | 0–1 |
| Robotics | Penetration of exposed tasks | 0–1 |
| Task automation | Combined AI and robotics task-automation proxy | 0–1 |
| Productivity | Productive-capacity proxy | relative index |
| Labor supply | Working-age population × assumed participation | billions |
| Labor demand | Labor requirement after task substitution | billions-equivalent |
| Employment ratio | Labor demand relative to labor supply | 0–1 |
| Labor share | Share of output accruing to labor | 0–1 |
| Capital concentration | Concentration pressure in productive ownership | 0–1 |
| Inequality | Synthetic distributional pressure index | 0–1 |
| Prosperity | Composite consumption/prosperity proxy | 0–100 |
| Energy pressure | Synthetic energy/resource pressure | 0–1 |
| Redistribution | Institutional redistribution capacity | 0–100 |
| Bargaining | Worker bargaining strength | 0–100 |
| Legitimacy | Institutional legitimacy proxy | 0–100 |
| Demand | Aggregate-demand adequacy proxy | 0–100 |

These indicators are not interchangeable with measured statistics. In particular, the inequality index is not a Gini coefficient, prosperity is not a monetary consumption measure, and robotics penetration is not a robot count.

## 4. Demographic accounting

For each region and year, the model tracks cohort stocks and the flows between them.

Let C, W, and O denote children, working-age people, and older people. Let B be births, D_C, D_W, and D_O cohort deaths, and M net migration. The simplified cohort transitions are:

- Children: C(t+1) = C(t) + B(t) − D_C(t) − C(t)/15 + 0.18M(t)
- Working age: W(t+1) = W(t) + C(t)/15 − D_W(t) − W(t)/50 + 0.72M(t)
- Older: O(t+1) = O(t) + W(t)/50 − D_O(t) + 0.10M(t)

The cohort transition terms cancel when summed, so total population must satisfy:

**P(t+1) = P(t) + B(t) − D(t) + M(t)**

The implementation includes automated tests for this accounting identity and for cohort-stock consistency.

The birth-rate and migration controls are adjustments to synthetic regional starting rates. They are not direct fertility-rate or migration forecasts. A calibrated model needs age-specific fertility, survival, sex structure, and explicit migration by age.

## 5. Technology and labor mechanisms

AI capability grows at the user-selected rate, with regional multipliers. AI access is modeled separately and responds gradually to capability, redistribution capacity, and ownership concentration.

Robotics penetration approaches saturation. A task-automation proxy combines AI access and robotics. Labor demand responds to task automation and a user-controlled substitution parameter. Productivity receives a base trend and AI/robotics contributions.

This is a deliberately reduced-form mechanism. It does not yet distinguish task substitution from task complementarity by occupation or sector, nor does it model robot capital costs, maintenance workers, compute supply, or firm adoption decisions.

## 6. Distribution and institutional feedback

The model keeps labor share, capital concentration, inequality pressure, redistribution capacity, bargaining strength, legitimacy, and demand as separate state variables.

Political pressure is a stylized function of inequality, automation, prosperity, and legitimacy. Redistribution and bargaining move gradually toward scenario-dependent targets, with a capture drag. Ownership concentration and labor share respond to automation and institutional strength.

These coefficients are illustrative assumptions, not estimates of causal effects. The model does not yet represent lobbying agents, collective action, capital flight, electoral institutions, or government budget constraints.

## 7. Scenarios and controls

Scenario presets:

- **Institutional inertia:** moderate initial redistribution and bargaining.
- **Shared automation gains:** stronger initial redistribution and bargaining, lower capture drag.
- **Concentrated ownership:** weaker initial redistribution and bargaining, higher capture drag and faster automation.
- **Universal public services:** higher initial redistribution capacity.

User controls include AI capability growth, robotics adoption, redistribution, worker bargaining, birth-rate adjustment, net migration adjustment, and task-substitution elasticity.

Scenario presets are experimental parameterizations, not descriptions of actual countries or predictions.

## 8. Visualization

The 3D monitor uses country outlines from the Natural Earth-derived world-atlas 1:110m dataset. The current model still operates on three broad macro-regions. Country shapes are grouped into those regions only for visualization; this does not create country-level simulation data.

Available layers include population, AI capability, robotics/task automation, prosperity proxy, wealth-concentration pressure, energy pressure, age dependency, and productivity. A future release should include explicit missing-data states, uncertainty intervals, provenance and country-level resolution only where supported by data.

## 9. Validation status and safeguards

Automated tests check:

1. Annual horizon length.
2. Population equals the sum of regional populations.
3. Each regional population equals the sum of its age cohorts.
4. Population changes reconcile to births, deaths and net migration.
5. AI and robotics indicators remain monotonic and bounded.
6. Policy indicators remain within declared bounds.
7. Identical configurations produce identical results.

Passing these software invariants does not validate the economic assumptions or coefficients.

## 10. Required research work before substantive conclusions

1. Replace synthetic starting conditions with versioned, sourced demographic and economic data.
2. Split broad regions into 6–10 defensible regions and document cross-border trade, migration, capital and technology diffusion.
3. Add age-specific fertility, mortality, education and labor-force participation.
4. Add sectoral production accounts, capital stocks, energy/material constraints and task-level occupational exposure.
5. Add household income/wealth cohorts and distinguish wages, profits, rents, taxes, transfers, public services and savings.
6. Add government budget identities, fiscal capacity, debt dynamics and social wealth funds.
7. Model firm adoption, ownership, market concentration, worker organization, lobbying and capital relocation as agent decisions.
8. Run sensitivity and uncertainty analysis; publish parameter provenance and calibration ranges.
9. Back-test against historical periods and reserve held-out periods for validation.
10. Report multi-objective outcomes and Pareto trade-offs rather than one opaque equality or prosperity score.

## 11. Data sources to evaluate

Candidate sources include UN World Population Prospects, World Bank World Development Indicators, ILOSTAT, Penn World Table, OECD, WIID, LIS, WID.world, OECD SOCX, IEA, EIA, FAO, USGS, ITU, Stanford AI Index, International Federation of Robotics, OECD.AI, V-Dem, and national statistical agencies. Availability, licensing, coverage, definitions and revision history must be checked before use.

## 12. Limitations

The prototype omits country-level variation, household microdata, sector accounts, explicit production and fiscal identities, trade, capital flows, resource stocks, uncertainty, and calibrated agent behavior. Its visual precision must not be mistaken for empirical precision. It cannot yet answer the project's central normative question; it can only demonstrate an initial set of mechanisms that future validated models must test.
