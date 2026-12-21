# Equitas

**An evolutionary simulator for AI, robotics, population, productivity, distribution and human prosperity.**

Equitas investigates a difficult question: under what combinations of automation, productive capacity, ownership, population dynamics and institutions can every person enjoy a high material standard of living without being subject to economic exploitation or domination?

It is a research simulator, not a forecast engine or a political ideology validator. It must be able to show that a policy fails.

## Product principles

- **Human outcomes first:** measure material security, capabilities, leisure, agency and distribution—not GDP alone.
- **Technology is not destiny:** AI and robotics create productive possibilities; ownership and institutions determine who captures the gains.
- **No magic threshold:** do not assume a particular automation percentage automatically produces equality.
- **Power as well as income:** track ownership, market concentration, political influence and dependence on essential infrastructure.
- **Auditable causality:** every displayed result must trace to explicit model rules, parameters, data provenance and scenario assumptions.
- **Uncertainty honestly represented:** report ranges, sensitivities and structural uncertainty, never deterministic claims about a future year.

## Experience

The application combines three connected layers:

1. **Simulation engine** — annual stock-flow system dynamics coupled to agent-based decisions by households, firms, workers, capital owners, governments, unions and AI/robotics providers.
2. **3D Earth monitor** — an interactive globe with regional population, age structure, AI capability, robotics deployment, productivity, inequality, resource stress and policy overlays. The globe visualizes simulation state; it does not generate its own fictional data.
3. **Analysis workspace** — time controls, scenario comparisons, regional drill-down, indicator histories, policy timelines, distributional outcomes, uncertainty bands and export.

## Initial build

The first release is a transparent, deterministic demonstration model with three regions and annual steps. It is deliberately labelled illustrative until historical calibration and validation are completed. It should establish the architecture and user experience before expanding model complexity.

## Core system

Seven coupled state groups:

- **A — AI:** capability, access, compute and data concentration.
- **R — Robotics/automation:** task penetration, substitution/complementarity, deployment cost, maintenance labor, energy and compute demand.
- **D — Distribution regime:** taxes, transfers, public services, bargaining, profit sharing, employee ownership, social wealth funds and antitrust.
- **P — Population:** size, age cohorts, fertility, mortality, migration, education and labor-force participation.
- **Q — Productivity:** output, TFP, capital, effective labor, energy/resource efficiency and innovation.
- **C — Consumption:** household demand, public/in-kind services, essential needs, discretionary demand and demand feedback.
- **I — Institutions:** property rights, democratic participation, policy capacity, legitimacy, elite capture and international constraints.

Key feedbacks: A/R → Q → wages/profits/labor share → D/I → household and public consumption → demand/investment → A/R; population and age structure alter labor supply, demand and fiscal capacity; institutions determine ownership and allocation of automation gains.

## 3D Earth monitor

The globe must support:
- rotate, zoom, pan, region selection and accessible non-globe region list;
- selectable layers: population, age dependency, AI capability/access, robotics penetration, productivity, median consumption, poverty/basic-service coverage, labor share, wealth concentration, energy/carbon and institutional legitimacy;
- year slider, play/pause, step forward/back, simulation speed and scenario comparison;
- regional tooltips with current value, baseline, change, units, uncertainty and provenance;
- policy events and technology milestones on a synchronized timeline;
- visual encoding with legends, explicit missing-data states and color-blind-safe alternatives.

Initial geometry may use a low-complexity sphere and region-level markers/polygons. Do not imply precise subnational resolution where the model only has country/region-level data. Use Three.js via React Three Fiber; provide a 2D/table fallback when WebGL is unavailable. See the official [Three.js documentation](https://threejs.org/docs/) and [React Three Fiber](https://r3f.docs.pmnd.rs/).

## Model integrity

- Keep simulation logic independent of React and rendering.
- Annual accounting must conserve population, output allocation, government budgets and energy/material flows within declared tolerances.
- Distinguish stocks from flows; avoid double-counting capital, compute and intermediate inputs.
- Policies may change endogenously only through explicit political/institutional rules. Exogenous scenario settings must be labelled.
- A higher automation rate is not automatically a higher welfare score.
- Never infer that a society has eliminated exploitation from income equality alone. Track coercive dependence, bargaining power, ownership and political capture separately.
- All illustrative parameters and demo data must be visibly marked as synthetic.

## Initial scenarios

1. Institutional inertia / baseline.
2. Progressive taxation and universal high-quality public services.
3. Shared automation gains: public wealth fund, employee ownership and broad capital participation.
4. Concentrated ownership with rapid AI/robotics deployment.
5. Population ageing and decline with low migration.
6. Population ageing with high automation and shared gains.
7. Energy and critical-mineral constraints.
8. Political capture, capital exit and policy delay.
9. High productivity with under-consumption.
10. Strong versus weak aggregate-demand feedback.

## MVP scope

- Browser-based, desktop-first application.
- Three illustrative macro-regions, five sectors and 20–50 annual steps.
- Seven core state groups and at least four explicit feedback loops.
- Adjustable AI growth, robot adoption, task substitution, capital taxation, UBI/public services, union/bargaining strength, fertility, migration and consumption propensity.
- Scenario comparison, regional drill-down, CSV export, sensitivity runs and multi-objective outcomes.
- Reproducible runs with fixed random seeds and versioned configurations.

## Human prosperity scorecard

Report a dashboard, not one opaque score:
- real median and lower-decile consumption;
- universal access to housing, healthcare, education, energy, food, mobility and digital access;
- poverty and material insecurity;
- working time, leisure, job quality and meaningful participation;
- labor share, wage growth, capital income and wealth concentration;
- ownership concentration and economic dependency;
- political influence concentration, institutional legitimacy and policy responsiveness;
- ecological footprint and resource security;
- fiscal sustainability and resilience.

Pareto frontiers and explicit trade-offs are required. Equality of opportunity, equality of outcomes and equality of power are distinct dimensions.

## Development status

Early scaffold. No empirical calibration, validation or policy conclusions should be inferred from the initial illustrative model.

## License

Not yet specified.
