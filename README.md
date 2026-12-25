# Equitas

Equitas is an exploratory simulator for studying how AI, robotics, population change, productive capacity, consumption, ownership and institutions interact. The central question is conditional: under what combinations of technology, resource availability and governance can high living standards be broadly shared while people remain secure and free?

## Current implementation

**Prototype 0.10.1** is a browser-based, deterministic hybrid system-dynamics and early agent-based demonstration model. It advances the earlier Earth monitor with:

- A recognizable 3D Earth with a locally generated, offline surface texture, Natural Earth country boundaries, a separate drifting cloud shell, daylight and atmospheric lighting, archetype markers and a year-by-year simulation timeline. Clouds are illustrative visuals, not meteorological observations. Country polygons stay neutral until a source snapshot provides the country income-group classification.
- Three economic archetypes: high-income (HIC), upper-middle-income (UMC), and low-/lower-middle-income (LIC/LMC) groups when a WDI snapshot is loaded; otherwise illustrative synthetic starting categories.
- Five productive sectors with separate exposure, feasibility, adoption, labor demand, output, capital and energy indicators.
- Four representative household groups with modeled labor/capital income, taxes, UBI, consumption, median and bottom-quintile consumption, and a poverty proxy.
- A deterministic bounded-rational agent layer for representative households, workers, firms, capital owners, government, labor organizations, financial institutions, and sectoral automation capacity. Agent decisions feed back into adoption, labor participation, bargaining, capital concentration, consumption, and demand; regional aggregates are weighted by household population shares and sector/owner exposure.
- A representative labor market that matches workers to firm vacancies using skill, search intensity, reservation wages and firm pay offers. An incumbent-retention friction creates persistent employer matches while allowing sufficiently attractive offers to trigger within-sector job-to-job transitions. Five synthetic sector-aligned occupation archetypes hold task-weight vectors and task-specific skill profiles; AI/robotics task exposure and human complementarity determine gross and effective displacement separately. A conservative fractional cohort-mobility rule moves workers across sectors when destination demand/wages, transferable skills and retraining access justify the transition, conserving household-group labor mass. Wage and employment outcomes adjust explicit household-group wage-share priors, which feed household incomes, sector staffing and realized labor share. The interface exposes regional and per-sector employment, vacancy, wage, job-to-job transition and task-displacement diagnostics. These occupational profiles are stylized assumptions, not measured labor-market composition.
- Representative firm balance sheets with productive assets, cash, debt, equity, interest expense, retained profit, dividends, capex and leverage-sensitive credit access. Persistent distress can trigger deterministic insolvency and conditional replacement entry; the UI and CSV expose firm counts, leverage, default risk, credit conditions and firm-level accounts.
- Household balance sheets with liquid and housing assets, mortgage and consumer debt, interest income/expense, annual savings, down payments, credit-constrained mortgage originations and principal repayment. Net worth feeds back into household wealth and capital-income allocation; household balance-sheet stocks and flows are visible by representative household in the UI and CSV.
- Government policy adoption and implementation are modeled separately: crisis, coalition support, labor organization, lobbying and capital-exit pressure affect policy change probability, while administrative and fiscal capacity constrain implementation and create a visible policy backlog. The regional policy panel displays adoption and implementation probabilities, announced and implemented levels, and the remaining backlog.
- Explicit employee, public and private ownership allocation of automation gains.
- Regional government revenue, expenditure, fiscal balance and debt stocks.
- Energy availability constraints and consumption-to-demand-to-investment-to-capital feedback.
- Fourteen scenario presets and controls for technology, demographics, distribution, fiscal policy, ownership, institutions and resources.
- A counterfactual comparison panel for comparing active runs with a chosen reference preset across seven welfare, labor, institutional and resource measures, without inventing a composite score.
- Long-form CSV export with calibration/source and parameter provenance labels.
- Optional World Bank WDI snapshot import with explicit coverage checks, income-group mapping and no silent imputation.
- Optional UN WPP 2024 age-by-sex snapshot import, including the official January 2026 Togo correction; when loaded, 21 five-year male/female cohorts drive age transitions and a source-calibrated crude-mortality baseline, while WDI supplies total population and macro indicators.
- An ILOSTAT occupation-by-industry research-data importer that preserves national-source employment by ISCO-08 major group and ISIC Rev.4 industry, maps industries to the five model sectors, measures classification coverage and retains source/status metadata. The resulting snapshot is not yet applied to model parameters.
- A regional age/sex population pyramid that follows the selected archetype and simulation year, exposing the detailed WPP cohorts used by the model.
- Retrospective demographic-only backtest against annual WDI population, births and deaths, with migration/statistical-revision residuals reported rather than fitted.
- Seven-objective Pareto-frontier explorer across all 14 scenario presets.
- Reproducible Latin-hypercube parameter uncertainty draws with P10/P50/P90 outcome envelopes.
- Automated tests for demographic and fiscal accounting, agent initialization and decision invariants, model bounds, normalized shares and reproducibility.

## Run locally

Requirements: Node.js 22 or a compatible recent Node.js release.

```bash
npm install
npm run dev
```

Run verification:

```bash
npm test
npm run build
npm run deploy:dry-run
npm run data:fetch:wdi -- --from=2000 --to=2024
npm run data:fetch:wpp -- --year=2023
npm run data:fetch:ilostat -- --from=2015 --to=2024
```

## Cloudflare deployment

Equitas is deployed as an asset-only **Cloudflare Worker** (not a Pages project). Wrangler serves the Vite production output from `dist/`; unknown navigation paths fall back to `index.html` for single-page-app routing.

The repository includes `wrangler.jsonc` and pins Wrangler in `devDependencies`. In Cloudflare Workers Builds, use:

- Root directory: `/`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Workers Builds installs dependencies from the lockfile before running the build command, so the build command should not repeat `npm ci`. The build step must finish before deployment. A bare `npx wrangler deploy` against a fresh checkout cannot serve this Vite application because `dist/` does not exist until Vite builds it. Preview builds use the matching `npm run build` command followed by `npx wrangler preview`; `wrangler.jsonc` includes the required `previews` configuration. The CI dry-run validates Wrangler configuration and generated static assets without publishing a production deployment.

## Documentation

- [Project specification](docs/SPEC.md)
- [Current model equations, assumptions and limitations](docs/MODEL.md)

## Interpretation safeguards

Without an uploaded WDI snapshot, all initial conditions and coefficients are synthetic. With a WDI snapshot, population, crude births/deaths and relative GDP per capita are source-initialized; a matching WPP snapshot additionally initializes 21 five-year male/female cohorts, while WDI-only calibration retains the three-cohort approximation. Labor participation and energy use are also initialized when coverage permits. WDI net migration is retained only as a five-year reference estimate and is not used as an annual flow. AI, robot adoption, sectoral composition, household distribution, institutions and most coefficients remain synthetic assumptions. GDP, income, consumption, capital, energy and welfare outputs remain internal model indices, not measured real-world outputs. The three groups are World Bank income-classification proxies when calibrated; they are not homogeneous economies or country-level outcomes. Country polygons remain neutral before calibration, and the map adopts the snapshot's current income classification only after application.

The current engine is not yet a full agent-based model or historically validated. Firm and household financial stocks are synthetic representative accounts and are not yet reconciled to a complete national flow-of-funds system. Household mortgage balances are tracked as a simplified loan-book proxy; lender deposits, collateral recovery and full sectoral flow-of-funds are not yet modeled. The demographic backtest is a narrow retrospective accounting check of population, births and deaths; it does not back-test the AI, robotics, sectoral production, ownership, fiscal, institutional or welfare mechanisms. Latin-hypercube draws explore parameter ranges and the Pareto frontier identifies non-dominated scenario outcomes across seven indicators; neither validates causal mechanisms. Parameter percentiles are not probabilities of future events. Passing software invariants confirms accounting and code behavior only.

Equitas must not assume that automation, population decline, redistribution, public ownership or any other institutional arrangement produces a predetermined outcome. It must expose conditional mechanisms, trade-offs, distributional effects and uncertainty rather than present a universal winner.

## Roadmap

1. Archive reviewed WDI/WPP source vintages and checksums; add age-specific fertility schedules, life-table mortality and demographic source-vintage sensitivity.
2. Expand and calibrate representative agent populations and labor markets; add job-to-job transitions, occupation-level matching, empirically constrained firm entry/exit, richer bargaining and policy decisions.
3. Add controlled factorial experiments, duration/recovery-based shocks, stochastic simulation and Monte Carlo treatment of structural uncertainty; keep these distinct from existing parameter-only Latin-hypercube draws.
4. Reconcile household, firm, bank and government balance sheets into a complete national-accounts flow-of-funds framework; extend the energy/resource model with physical constraints.
5. Develop held-out historical validation for production, AI/robotics adoption, ownership, labor, fiscal, institutional and welfare mechanisms. The current demographic backtest must remain clearly separated from validation of the full economic model.

## Data and provenance

See [data acquisition and calibration](data/README.md) for the WDI, UN WPP, ILOSTAT and occupational crosswalk data pipelines, source vintages, grouping rules, coverage thresholds and limitations. Raw snapshots are not committed by default; archive exact data versions for reproducible research.


Poverty reporting distinguishes a threshold-based headcount from a continuous poverty gap (average normalized shortfall below the synthetic consumption-index threshold of 30). Neither is a measured real-world poverty rate.


### Occupational task evidence

Download O*NET 31.1 task statements and ratings with `npm run data:fetch:onet`. This preserves source task/rating data and classification provenance; it does not change the simulator's synthetic task-exposure assumptions. See [data acquisition and calibration](data/README.md#onet-task-evidence-snapshot).

### Occupational classification bridge

Build the provenance-preserving many-to-many O*NET-SOC 2019 to ISCO-08 bridge with `npm run data:build:occupation-crosswalk`. See [crosswalk source preparation](data/crosswalks/README.md).
