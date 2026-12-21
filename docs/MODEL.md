# Equitas model notes — v0.1

## Purpose and status

The first implementation is a deterministic, synthetic demonstration model. It exists to validate the application architecture and make feedback mechanisms inspectable. It is **not calibrated, back-tested, empirically validated, or suitable for forecasting or policy evaluation**.

## State variables in the prototype

The model advances annually from 2025 through 2075. Three broad macro-regions are represented: Asia-Pacific, Europe & Africa, and the Americas. These are intentionally coarse aggregates; they must not be interpreted as country estimates.

| Variable | Prototype representation | Unit |
|---|---|---|
| Population | Regional population stock | billions |
| AI capability | Relative capability index | baseline = 1.0× |
| Robotics | Share of exposed tasks penetrated by robotics | 0–1 |
| Productivity | Relative productive capacity index | baseline = 1.0 |
| Prosperity | Composite illustrative consumption proxy | 0–100 |
| Inequality | Synthetic wealth-concentration pressure index | 0–1 |
| Energy pressure | Synthetic energy/resource pressure index | 0–1 |
| Redistribution | Institutional redistribution capacity | 0–100 |
| Bargaining | Worker bargaining strength | 0–100 |
| Legitimacy | Institutional legitimacy proxy | 0–100 |
| Demand | Aggregate demand adequacy proxy | 0–100 |

## Annual transition logic

For each region, AI capability grows at the user-selected annual rate with a regional multiplier. Robotics penetration increases toward saturation, with adoption affected by the selected rate and AI capability. Productivity grows through a base trend plus AI and robotics contributions. Population changes through a user-selected fertility/demographic trend and a fixed regional adjustment.

Wealth-concentration pressure increases with robotics deployment and an ownership-regime drag; it decreases with redistribution capacity and worker bargaining. The prosperity proxy responds to productivity growth, redistribution, bargaining and inequality pressure. Energy pressure responds to robotics deployment, AI growth and productivity efficiency.

At the aggregate level, political pressure is a function of inequality, automation and legitimacy. Redistribution and bargaining capacity move gradually toward targets determined by political pressure and a scenario-specific capture drag. Legitimacy and demand respond to prosperity and inequality.

These are transparent illustrative rules, not estimated causal coefficients. The equations are deliberately simple and will be replaced by a documented stock-flow and agent-based model after data definitions, calibration strategy and accounting identities are implemented.

## Scenarios

- **Institutional inertia:** moderate redistribution and bargaining, moderate capture drag.
- **Shared automation gains:** stronger initial redistribution and bargaining, lower capture drag.
- **Concentrated ownership:** weak initial redistribution and bargaining, higher capture drag and faster automation.
- **Universal public services:** high initial redistribution capacity.

Scenario presets are starting conditions, not claims about real countries or political systems.

## Interpretation safeguards

- AI capability is not the same as AI adoption or economic value.
- Robotics penetration is a task-exposure proxy, not a count of robots.
- Prosperity is an index, not dollars, purchasing power parity, or measured utility.
- Wealth concentration is a pressure index, not a Gini coefficient or wealth share.
- The regional population values are synthetic and must not be cited as demographic estimates.
- The prototype has no household microdata, sector-level production accounts, trade, migration, fiscal accounting, capital exit, or uncertainty intervals.
- The policy response is a stylized endogenous feedback. It is not a prediction that political systems will respond effectively or democratically.

## Planned model integrity work

1. Add explicit age cohorts, births, deaths and migration flows.
2. Add household income groups and separate wages, capital income, taxes, transfers and in-kind services.
3. Add sectoral production, capital stocks, effective labor, energy and material constraints.
4. Add government budget identities and output-allocation accounting.
5. Add ownership concentration, firm entry/exit, bargaining and policy capture as separate mechanisms.
6. Add reproducible stochastic runs, sensitivity analysis and uncertainty bands.
7. Source and version empirical calibration data, preserve provenance and back-test against held-out historical periods.
8. Add automated invariant tests for population, budget and resource accounting before using the model for substantive conclusions.
