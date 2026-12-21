# Equitas

**An evolutionary simulator for AI, robotics, population, productivity, distribution and human prosperity.**

Equitas explores under what combinations of automation, productive capacity, ownership, population dynamics and institutions everyone could enjoy a high material standard of living without economic exploitation or domination.

It is a research simulator, not a forecast engine or a political ideology validator. It must be able to show that a policy fails.

## Current prototype — v0.2

The active development branch is feat/earth-monitor-mvp.

- Interactive Three.js Earth with recognizable country outlines from a Natural Earth-derived 1:110m world dataset.
- Three explicitly synthetic macro-regions: Asia-Pacific, Europe & Africa, and the Americas. Country polygons are grouped for visualization only; the simulation does not claim country-level data.
- Visual layers for population, AI capability, robotics/task automation, prosperity proxy, wealth-concentration pressure, energy pressure, age dependency and productivity.
- Annual timeline from 2025 to 2075 with play, pause and step controls.
- Scenario presets and adjustable AI growth, robotics adoption, redistribution, worker bargaining, birth-rate adjustment, migration and task-substitution elasticity.
- Three-cohort population accounting (children, working-age, older people) with births, deaths, cohort ageing and migration flows.
- Regional drill-down and an institutional-response monitor.
- Deterministic simulation core, invariant tests and a CI workflow for tests and production builds.

### Run locally

```bash
npm install
npm run dev
```

Run the invariant tests and production build:

```bash
npm test
npm run build
```

## Model status and safeguards

**All starting values and transition coefficients are synthetic and illustrative.** The prototype has not been empirically calibrated, back-tested or validated. Its population figures are placeholders; its prosperity indicator is not money or measured utility; its inequality indicator is not a Gini coefficient. Do not use it to forecast outcomes or make policy claims.

The demographic module now enforces a stock-flow identity: population changes by births minus deaths plus net migration. Software tests check cohort totals and this flow identity. Passing these tests verifies code consistency, not the model's real-world validity.

See [docs/MODEL.md](docs/MODEL.md) for variables, equations, scenario assumptions, validation safeguards and limitations.

## Research direction

The intended full model couples annual stock-flow system dynamics with agent-based decisions across households, workers, firms, capital owners, governments, unions and AI/robotics providers.

Seven connected state groups remain central:

- **A — AI:** capability, access, compute and data concentration.
- **R — Robotics/automation:** task penetration, substitution/complementarity, deployment cost, maintenance labor, energy and compute demand.
- **D — Distribution:** taxes, transfers, public services, bargaining, profit sharing, employee ownership, social wealth funds and antitrust.
- **P — Population:** size, age cohorts, fertility, mortality, migration, education and labor-force participation.
- **Q — Productivity:** output, TFP, capital, effective labor, energy/resource efficiency and innovation.
- **C — Consumption:** household demand, public/in-kind services, essential needs, discretionary demand and demand feedback.
- **I — Institutions:** property rights, democratic participation, policy capacity, legitimacy, elite capture and international constraints.

The next research milestones are country/region calibration, sector-level production and task data, household income/wealth cohorts, public budgets, resource constraints, uncertainty analysis and historical back-testing.

## License

Not yet specified.
