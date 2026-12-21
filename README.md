# Equitas

**An evolutionary simulator for AI, robotics, population, productivity, distribution and human prosperity.**

Equitas explores when automation's productive gains can support a high standard of living for everyone without economic exploitation or domination. It is a research simulator, not a forecast engine or political ideology validator.

## Current prototype

The first browser prototype is being developed on `feat/earth-monitor-mvp`.

- Interactive Three.js 3D Earth with three selectable illustrative macro-regions.
- Population, AI capability, robotics deployment, prosperity proxy, wealth-concentration pressure and energy-pressure visualization layers.
- Annual timeline from 2025 to 2075 with play, pause and step controls.
- Scenario presets and adjustable AI growth, robotics adoption, redistribution, worker bargaining and demographic trend.
- Regional drill-down and an institutional-response monitor.
- Deterministic simulation rules separated from the rendering layer.

### Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.

## Important model caveat

**All initial values and transition coefficients are synthetic and illustrative.** This prototype has not been empirically calibrated, back-tested or validated. Its population values are not demographic estimates; its prosperity indicator is not a dollar amount or measured utility; its inequality indicator is not a Gini coefficient. Do not use it to forecast outcomes or make policy claims.

See [docs/MODEL.md](docs/MODEL.md) for the prototype's variables, transition logic, scenario assumptions and limitations.

## Research direction

The intended full model couples annual stock-flow system dynamics with agent-based decisions across households, workers, firms, capital owners, governments, unions and AI/robotics providers. It will distinguish productive capacity from distribution, and income equality from ownership and political power.

Planned extensions include age cohorts, sector accounts, household income groups, fiscal and resource accounting, migration and capital flows, uncertainty analysis, empirical calibration and historical validation.

## License

Not yet specified.
