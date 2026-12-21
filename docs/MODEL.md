# Equitas model notes

**Implementation:** 0.3.0 prototype  
**Simulation horizon:** 2025–2075  
**Time step:** one year  
**Spatial resolution:** three synthetic economic archetypes  
**Status:** uncalibrated demonstration model; not a forecast or policy model

## 1. What this implementation is

Equitas explores the conditional relationships between AI capability, physical automation, population, productive capacity, consumption, distribution and institutions. Version 0.3 moves beyond the v0.2 indicator-only model by introducing five sector accounts, four representative household groups, ownership allocation, government revenue and expenditure, public debt, and a demand-to-investment feedback.

The current engine is a deterministic, reduced-form system-dynamics prototype written in JavaScript for the browser application. It is not yet a full agent-based model. Household groups and sectors are representative accounting cohorts, not individually simulated agents or firm populations.

Every starting value and coefficient is synthetic and illustrative. Values labelled as GDP, income, consumption, capital, energy or welfare are internally consistent model indices only; they are not real currency, official national accounts, observed data or empirically estimated parameters.

## 2. Spatial and demographic structure

The MVP uses three economic archetypes:

1. Advanced, capital-intensive economies.
2. Industrializing, manufacturing-intensive economies.
3. Labor-abundant, lower-income economies.

Their initial populations sum to 8.22 billion synthetic persons. These archetypes are stylized and are not aggregates of defined national statistical accounts. The map assigns selected country polygons to archetypes using a static ISO numeric-code lookup. Unassigned polygons remain neutral. This coloring is a contextual visualization convention, not country-level evidence or a claim that every country in a group has the same economic characteristics.

Each archetype contains three age stocks: children, working-age population, and older population. Annual transitions move people between cohorts, with births, deaths and net migration.

The aggregate stock-flow identity is:

\[
P_{t+1}=P_t+B_t-D_t+M_t
\]

Age-specific fertility, survival schedules, sex structure, education, labor-force participation by age, and calibrated migration profiles remain future work.

## 3. Five-sector production model

The five sector archetypes and illustrative output weights are:

| Sector | Initial output weight |
|---|---:|
| Primary production and resources | 10% |
| Manufacturing and construction | 24% |
| Energy and infrastructure | 13% |
| Market and digital services | 32% |
| Healthcare, education and public services | 21% |

Weights sum to 100%. Each sector has separate labor intensity, capital intensity, AI task exposure, robot task exposure, human-complementarity, energy intensity, depreciation, capital stock, labor demand, automation feasibility, deployment and utilization indicators.

The reduced-form sector output function is:

\[
Y_s=Y_{s,0}\,Q^{0.62}\,K_s^{0.20}\,L_s^{0.32}\,A_s
\]

where Y(s,0) is synthetic base output, Q is the regional productivity index, K(s) is sector capital relative to initial stock, L(s) is the available-labor ratio, and A(s) is a task-automation/complementarity output factor. This is a transparent illustrative production rule, not a calibrated production function or an estimated CES elasticity.

### Automation pipeline

The implementation distinguishes four stages:

1. Technical feasibility: capability and sector exposure indicate what could technically be automated.
2. Economic viability: a reduced-form calculation accounts for wages, capital intensity and energy constraint.
3. Deployment: sector adoption moves gradually toward its target.
4. Utilization: realized output relative to a synthetic productive benchmark.

Labor demand includes task substitution, human complementarity and a small maintenance/supervision term. Initial worker allocation is normalized so sector staffing sums to modeled labor supply; this avoids creating artificial baseline unemployment solely from inconsistent sector weights.

## 4. Household groups and distribution

Four representative household groups are used:

| Group | Population weight | Illustrative role |
|---|---:|---|
| Low-wealth and vulnerable | 34% | High labor dependence, low capital income, high propensity to consume |
| Workers and lower-middle | 34% | Main wage-income group |
| Middle-income households | 24% | Mixed wage and capital income |
| Capital-owning households | 8% | Disproportionate share of private capital income |

These are accounting groups, not mutually exclusive demographic categories or microdata. Their shares are fixed in this prototype.

Household gross income is assembled from labor, employee-ownership and private-capital income. Disposable income subtracts allocated tax and adds modeled UBI per person. Consumption is disposable income multiplied by a group-specific marginal propensity to consume, adjusted by the user control.

The engine reports mean and median consumption indices, bottom-quintile consumption, a poverty proxy based on a fixed synthetic threshold, service access and group-level outcomes. It also reports a top-group income-concentration proxy. These are not a Gini coefficient, measured poverty rate or real consumption distribution.

Public-service benefits are reported as service-access proxies and are not added to cash household consumption, avoiding direct cash/in-kind double counting in the household consumption index.

## 5. Ownership of automation gains

The automation surplus is allocated explicitly among employee ownership, public ownership/social fund, and private ownership. The three ownership shares sum to 100% by construction. Employee and public ownership settings determine the allocation; the remaining share accrues to private ownership. Public-fund return is recorded as public revenue. Employee ownership is distributed to representative household groups using synthetic employee-ownership weights.

This is an accounting prototype, not a modeled stock market, cooperative, public-fund portfolio or firm-agent system. Ownership does not yet emerge from individual acquisition, inheritance, firm entry/exit or financial-market behavior.

## 6. Government budget and debt

The revenue account contains illustrative labor, capital, inheritance, resource and other taxes plus modeled public-fund income.

The expenditure account contains UBI budget, pension spending proxy, public services, infrastructure and debt service.

For each region:

\[
FiscalBalance_t=Revenue_t-Expenditure_t
\]

\[
Debt_{t+1}=\max(0,Debt_t-FiscalBalance_t)
\]

The implementation tests the budget identity and nonnegative debt stock. The present model does not yet include interest-rate feedback, maturity structure, contingent liabilities, monetary financing, tax evasion, endogenous tax bases, or a full national-accounts bridge. UBI and public-service controls are budget shares, not proposed policy settings.

## 7. Consumption, demand and investment feedback

Household consumption and government service expenditure feed a capacity-utilization proxy. Capacity utilization changes the investment rate, subject to bounds. Investment is allocated across sectors according to output shares, and sector capital stocks evolve with depreciation:

\[
K_{s,t+1}=(1-\delta_s)K_{s,t}+I_t w_{s,t}
\]

where w(s,t) is the sector's share of current modeled output.

Demand therefore affects investment, capital accumulation and subsequent productive capacity. The strength of this feedback is adjustable. Trade balances, inventories, credit constraints, interest rates, financial crises and endogenous price formation are not yet modeled.

## 8. Energy constraints and productivity

Each sector has an illustrative energy intensity. The model compares total modeled energy demand with scenario-controlled available-energy supply and scales realized sector output by the resulting availability factor. AI capability growth is also damped under tighter energy assumptions.

This is a simple energy-availability constraint, not a physical energy-system model. Generation technologies, storage, grid bottlenecks, mineral stocks, water, land, carbon budgets, compute hardware supply and rebound effects remain future work.

## 9. Institutional response and scenario presets

Institutional response is gradual rather than instantaneous. Redistribution and bargaining move toward targets influenced by inequality, automation, legitimacy, lobbying and capital mobility. Capital taxation converges toward a scenario-dependent target over the configured institutional lag. The delay is an illustrative representation of inertia, not a probability-calibrated political process.

Fourteen scenario presets are provided:

- Institutional inertia.
- Strong redistribution.
- Socialization of automation gains.
- Population decline.
- Population decline with high automation and concentrated ownership.
- Population decline with high automation and shared gains.
- Boycott and capital exit.
- Concentrated AGI ownership.
- Shared AGI governance.
- Energy and resource constraints.
- Political capture and policy lag.
- Productivity surplus and underconsumption.
- Strong demand feedback.
- Weak demand feedback.

The labels denote parameter assumptions, not forecasts or claims about actual governments or economic systems. The presets can be combined with individual control changes, which override selected preset values.

## 10. UI, reproducibility and export

The web UI currently provides an interactive 3D Earth with country outlines and archetype markers, synthetic archetype overlays, timeline playback, year stepping, population/technology/welfare/labor/resource indicators, regional sector adoption/output breakdown, representative household distribution breakdown, a wide set of scenario controls, fourteen scenario presets, a counterfactual comparison panel across seven outcome dimensions, and long-form CSV export.

CSV records include simulation/scenario identifiers, year, region, sector, household group, variable, unit, synthetic-data source/classification tags, uncertainty status and a parameter snapshot. Data source is labelled synthetic-model; uncertainty is labelled not-quantified. A saved CSV is reproducible only when the same code version and complete parameter snapshot are retained.

## 11. Automated invariants

The test suite checks:

1. One deterministic annual observation for every model year.
2. Regional population and cohort accounting.
3. Population stock-flow reconciliation.
4. Five sectors and four household groups with normalized weights.
5. Nonnegative production and bounded sector adoption.
6. Ownership shares sum to 100%.
7. Regional and global fiscal balances reconcile.
8. Debt stocks remain nonnegative.
9. Household values are finite and population weights sum to one.
10. Technology, policy and resource indicators stay within declared bounds.
11. Strong and weak demand settings produce different investment outcomes.
12. Repeated runs with the same parameters are identical.

Passing these tests checks software and accounting properties. It does not validate coefficients, causal relationships, model structure or future outcomes.

## 12. Important omissions and next stages

Still not implemented:

- Individual household, worker, firm, government, union, capital-owner and financial agents.
- Ten-sector extension and explicit international trade, capital flows and migration networks.
- Task/occupation-level data and heterogeneous worker retraining/reemployment.
- A complete national-accounts flow-of-funds system.
- Separate tax schedules, tax evasion, fiscal rules, pension formulas and social-insurance cohorts.
- Real price formation, housing, credit and household balance sheets.
- Physical energy, mineral, carbon, water and compute stock-flow models.
- Shocks with duration/recovery and stochastic innovation.
- Factorial experiments, Monte Carlo, Latin-hypercube sampling, sensitivity analysis and uncertainty intervals.
- Pareto-frontier comparison and user-defined welfare weights.
- Historical calibration, back-testing, held-out validation, and a provenance-controlled real data pipeline.

Do not use this prototype to rank real countries, recommend a particular tax or ownership regime, or forecast future prosperity. Its purpose is to make assumptions visible and allow conditional experiments that later versions can calibrate and test.
