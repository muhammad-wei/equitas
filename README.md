# Equitas

Equitas is an exploratory simulator for studying how AI, robotics, population change, productive capacity, consumption, ownership and institutions interact. The central question is conditional: under what combinations of technology, resource availability and governance can high living standards be broadly shared while people remain secure and free?

## Current implementation

**Prototype 0.3** is a browser-based, deterministic system-dynamics demonstration model. It advances the earlier Earth monitor with:

- A recognizable 3D Earth, country outlines, archetype markers and a year-by-year simulation timeline.
- Three synthetic economic archetypes: advanced/capital-intensive, industrializing/manufacturing-intensive, and labor-abundant/lower-income.
- Five productive sectors with separate exposure, feasibility, adoption, labor demand, output, capital and energy indicators.
- Four representative household groups with modeled labor/capital income, taxes, UBI, consumption, median and bottom-quintile consumption, and a poverty proxy.
- Explicit employee, public and private ownership allocation of automation gains.
- Regional government revenue, expenditure, fiscal balance and debt stocks.
- Energy availability constraints and consumption-to-demand-to-investment-to-capital feedback.
- Fourteen scenario presets and controls for technology, demographics, distribution, fiscal policy, ownership, institutions and resources.
- A counterfactual comparison panel for comparing active runs with a chosen reference preset across seven welfare, labor, institutional and resource measures, without inventing a composite score.
- Long-form CSV export with parameter snapshots and synthetic-data provenance labels.
- Automated tests for demographic and fiscal accounting, model bounds, normalized shares and reproducibility.

## Run locally

Requirements: Node.js 22 or a compatible recent Node.js release.

\`\`\`bash
npm install
npm run dev
\`\`\`

Run verification:

\`\`\`bash
npm test
npm run build
\`\`\`

## Documentation

- [Project specification](docs/SPEC.md)
- [Current model equations, assumptions and limitations](docs/MODEL.md)

## Interpretation safeguards

All current initial conditions and coefficients are synthetic. GDP, income, consumption, capital, energy and welfare outputs are internally defined indices, not measured real-world values. The three archetypes are illustrative categories, not national aggregates. Country coloring on the globe is a static visualization grouping and must not be interpreted as country-level model results.

The current engine is not yet a full agent-based model, empirically calibrated, back-tested or validated. It does not yet support robust Monte Carlo uncertainty, sensitivity analysis or Pareto-frontier exploration. Passing software invariants confirms accounting and code behavior only; it does not validate the economic assumptions.

Equitas must not assume that automation, population decline, redistribution, public ownership or any other institutional arrangement produces a predetermined outcome. It must expose conditional mechanisms, trade-offs, distributional effects and uncertainty rather than present a universal winner.

## Roadmap

1. Validate the accounting architecture and calibrate initialization against versioned demographic/economic sources.
2. Add household, firm, worker, government and labor-organization agent decisions.
3. Add scenario combinations, controlled counterfactuals, parameter sweeps and stochastic experiments.
4. Add a multi-objective dashboard, vulnerability-group analysis and Pareto-frontier exploration.
5. Add historical back-testing and held-out validation before any real-world policy interpretation.

## Data and provenance

Calibration sources must be documented with source, release/version, units, geographic coverage, transformations, missing-data policy and license before inclusion.
