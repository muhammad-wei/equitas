# Equitas model notes

**Implementation:** 0.10.1 hybrid SD–ABM prototype  
**Simulation horizon:** 2025–2075  
**Time step:** one year  
**Spatial resolution:** three synthetic economic archetypes  
**Status:** mixed source-initialized / synthetic demonstration model; not a forecast or policy model

## 1. What this implementation is

Equitas explores the conditional relationships between AI capability, physical automation, population, productive capacity, consumption, distribution and institutions. The v0.5 line introduced five sector accounts, four representative household groups, ownership allocation, government revenue and expenditure, public debt, and a demand-to-investment feedback.

The current engine is a deterministic, reduced-form system-dynamics model with an initial bounded-rational agent layer, written in JavaScript for the browser application. Each region now advances representative household, worker, firm, capital-owner, government, labor-organization, financial-institution and automation agents annually. These are small computational representatives, not a statistically representative micro-population. Their behavioral coefficients remain synthetic assumptions; this is an early hybrid SD–ABM implementation, not a calibrated full-scale ABM.

Every starting value and coefficient is synthetic and illustrative. Values labelled as GDP, income, consumption, capital, energy or welfare are internally consistent model indices only; they are not real currency, official national accounts, observed data or empirically estimated parameters.

## 2. Spatial and demographic structure

The MVP uses three economic archetypes:

1. Advanced, capital-intensive economies.
2. Industrializing, manufacturing-intensive economies.
3. Labor-abundant, lower-income economies.

Their uncalibrated fallback populations sum to 8.22 billion synthetic persons; a loaded WDI snapshot replaces these starting stocks. These archetypes are stylized and are not aggregates of defined national statistical accounts. Country polygons remain neutral until a WDI snapshot is loaded; after calibration, ISO numeric polygon identifiers are joined to the snapshot's ISO3 income-group classification. The classification is the snapshot's current income-group vintage, not a historical reconstruction, and does not imply that countries within a group are homogeneous.

Each archetype contains three age stocks: children, working-age population, and older population. Annual transitions move people between cohorts, with births, deaths and net migration.

The aggregate stock-flow identity is:

\[
P_{t+1}=P_t+B_t-D_t+M_t
\]

With WDI alone, the three cohorts use WDI's age-share indicators. An optional UN WPP 2024 Medium age-sex file refines those shares using five-year age groups (0–4 through 95–99, plus 100+) and male/female population counts. Ages 0–14 map to children, 15–64 to working-age and 65+ to older. WPP country schedules are aggregated over the same current income-group memberships as WDI, with a population-weighted minimum coverage threshold of 80% per archetype. WDI remains authoritative for total regional population; WPP cohort shares are multiplied by the WDI total. When WPP is not supplied the model uses WDI age-share indicators. Male/female counts remain provenance diagnostics only; separate sex-specific demographic dynamics are not implemented.

### Retrospective demographic diagnostic

When a multi-year WDI snapshot is loaded, the interface runs a separate historical demographic backtest over available years ending no later than 2024. The diagnostic initializes population and age shares in the first year, then advances the three cohorts using population-weighted crude birth and death rates from the preceding year. It does not add migration. The difference between observed and projected population is retained as a residual combining migration, statistical revisions and remaining aggregation/model error; no residual is fed back into the projection.

The age buckets use simplified 15-year and 50-year transition durations and fixed relative mortality weights. Mortality weights are rescaled in each year to match the observed crude death rate. The backtest requires at least 80% country population coverage and at least 80% population-weighted coverage for the annual birth/death rates and initial age shares. It uses the WDI snapshot's current income classification throughout the history, not historically reconstructed income groups.

This is a demographic accounting diagnostic only. It does not validate the forward-looking economic model, AI/robotics adoption, production functions, distribution, institutions, fiscal equations or welfare outcomes. It should not be described as a historical validation of Equitas as a whole.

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

Household gross income is assembled from labor, employee-ownership and private-capital income. Disposable income subtracts allocated tax and adds modeled UBI per person. Consumption is disposable income multiplied by a group-specific marginal propensity to consume, adjusted by the user control. Labor-market matching determines each group's relative employment and wage outcomes; the realized wage bill is then weighted by the explicit reference wage-share prior for that household group. This prevents population shares from silently replacing the model's intended income distribution.

The engine reports mean and median consumption indices, bottom-quintile consumption, service access and group-level outcomes. Poverty is represented by two distinct measures against a fixed synthetic consumption-index threshold of 30:

- **Poverty headcount:** the population share whose representative household group's per-person consumption index is below 30. With four representative household groups, this threshold-based measure can remain flat while the depth of deprivation changes.
- **Poverty gap:** the population-weighted average shortfall below 30, divided by 30. Groups at or above the threshold contribute zero; groups below it contribute in proportion to how far their consumption falls short. This continuous measure can move even when the headcount does not.

Both measures are reported regionally and globally; global values are weighted by regional population. The dashboard's main poverty tile and evolution chart show the poverty gap, with the headcount displayed alongside it. The threshold is not currency, a World Bank poverty line, a national poverty line or a measured real-world poverty rate. It is an illustrative internal cutoff for comparing conditional scenarios. The engine also reports a top-group income-concentration proxy; none of these measures is a Gini coefficient or observed consumption distribution.

Public-service benefits are reported as service-access proxies and are not added to cash household consumption, avoiding direct cash/in-kind double counting in the household consumption index.

## 5. Ownership of automation gains

The automation surplus is allocated explicitly among employee ownership, public ownership/social fund, and private ownership. The three ownership shares sum to 100% by construction. Employee and public ownership settings determine the allocation; the remaining share accrues to private ownership. Public-fund return is recorded as public revenue. Employee ownership is distributed to representative household groups using synthetic employee-ownership weights.

This is still an accounting prototype rather than an endogenous ownership market. Firm agents are representative decision-makers, but ownership does not yet emerge from individual acquisition, inheritance, firm entry/exit, portfolio trades or financial-market clearing.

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

The web UI currently provides an interactive 3D Earth with country outlines and archetype markers, neutral country polygons before calibration and a source-classified income-group overlay after calibration, a selected-region age/sex population pyramid when detailed WPP cohorts are loaded, timeline playback, year stepping, population/technology/welfare/labor/resource indicators, regional sector adoption/output breakdown, representative household distribution breakdown, a labor-market clearing panel with worker-pool employment, vacancies, normalized wages and per-sector matching, an institutional response panel with policy adoption/implementation probabilities and announced/implemented/backlog levels, a wide set of scenario controls, fourteen scenario presets, a counterfactual comparison panel across seven outcome dimensions, and long-form CSV export.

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

## 12. Early agent layer and remaining omissions

`src/agents.js` initializes deterministic representative agents in each region. Firm agents update automation investment, operating margins, retained earnings, R&D, productivity, market share, wage offers, labor demand, relocation pressure and simplified balance sheets; firm cash, productive assets, debt, interest expense, credit access and distress influence investment and survival. Insolvent firms can exit, and replacement entry depends on sector viability and credit conditions; their labor-demand decisions determine vacancies and sector staffing, while firm productivity feeds sector output. Worker agents update skills, retraining, search intensity, reservation wages, employment, employer matches, wages and job security. A deterministic representative matching routine allocates weighted worker supply to firm job capacity by sector; firms compete through wage offers and productivity, and workers are matched to the best available offer above their reservation wage. Household agents update employment probabilities toward matched group outcomes, retraining, skills, labor participation, precautionary savings, marginal propensity to consume and political participation. Matched wage-bill shares determine household-group labor-income allocation; realized employment and the normalized wage index adjust the aggregate labor share. Sector-level vacancy fulfillment constrains output only when firms cannot fill demanded positions. Capital owners update political influence, exit incentives and relocated-capital stocks. Government, labor-organization, financial-institution and automation-capacity agents maintain bounded state; government legitimacy and financial credit capacity feed back into the macro model. Aggregates are weighted by household population shares, sector labor/output shares and owner wealth. The layer is deliberately small and deterministic so it remains inspectable and reproducible. Agent counts and coefficients are synthetic computational abstractions, not estimates of actual population or firm counts.

### Representative labor-market mechanism

Each sector starts with one representative worker cohort per household income group. Its populationWeight is the cohort's share of regional labor supply in that sector; weights across all sectors sum to each household group's population share. Fractional cross-sector transitions transfer this mass between sector cohorts without creating or destroying workers. Firm market shares and labor-demand ratios determine target job capacity. Workers are ordered by skill and search intensity, then assigned to the best remaining firm offer that exceeds their reservation wage. Assignments can be fractional because each representative stands for a population weight. Wage offers evolve gradually with prior vacancies and bargaining conditions. A modest incumbent-retention bonus represents the friction of leaving an active employer; the bonus falls as worker search intensity rises. A worker's dominant employer is the firm receiving the largest share of that representative's matched labor mass.

A job-to-job transition is recorded only when the representative was employed by an active firm in the prior step, remains employed, and its dominant employer changes. Moving from unemployment into work, losing a job because the former firm exits, or shifting work shares without changing the dominant employer is not counted as a job-to-job transition. The transition rate is weighted by the continuing employed mass; the model also reports group-specific rates. The matching output records sector employment, vacancy and fulfillment rates, wage indices and job-to-job transitions. Group wage bills are adjusted by the ratio of each group's reference wage-income share to its population share before normalization; realized employment and wage differences still move the final group income shares.

This is an explicit, deterministic within-sector employer-matching approximation, not an empirically calibrated search-and-matching model. It does not yet model observed vacancy posting histories, credential requirements, commuting, negotiated contracts or measured worker-flow data. Search, retention and employer-transition parameters remain synthetic. The resulting rate is a conditional model diagnostic, not an estimate of real-world labor turnover.

### Occupational and industry evidence (acquisition only)

The optional ILOSTAT importer uses national-source annual employment by sex, occupation and economic activity at ISIC Rev.4 level 2 (EMP_TEMP_SEX_OCU_EC2_NB_A). It retains total-sex observations, one-digit ISCO-08 major groups and ISIC Rev.4 two-digit divisions, preserves source identifiers and quality/status notes, and reports the share of sector employment represented by the included major groups when a source sector denominator exists. Values are retained in thousands of employed persons.

The importer maps ISIC Rev.4 divisions to the model's five sectors but does not automatically alter simulation parameters. Country/source/time selection, completeness checks, source-vintage review and classification harmonization are required before empirical application. Unsupported ISCO-88 and ISIC Rev.3 rows are counted and excluded rather than force-mapped. National-source data are distinct from ILO's modelled estimates; modelled estimates must not be blended with national observations without an explicit source hierarchy.

### Synthetic occupation and task exposure

The MVP maps each broad sector to one explicit representative occupation archetype: field operations, production/construction, infrastructure technician, digital/market services, or care/education. Each profile contains normalized weights over five task families (routine cognitive, non-routine cognitive, interpersonal, routine manual and physical maintenance). Task-family AI and robotics exposure and human-complementarity coefficients are transparent synthetic assumptions in `src/task-model.js`; these profiles are not observed occupational employment shares and must not be described as empirical occupation data.

Worker representatives retain a task-specific skill vector. Annual training updates each task skill separately. Gross task displacement is the occupation-weighted sum of task automation exposure, sector adoption and the task-substitution control. Effective displacement is reduced by an explicit, bounded human-complementarity protection term. Task components reconcile to the reported effective displacement. The labor-market panel and CSV expose the occupation proxy, AI/robotics task exposure, human complementarity, gross displacement and effective displacement by sector.

The model now supports bounded, fractional cross-sector cohort reallocation. Each household-group/sector representative carries a regional labor-mass weight; that weight is conserved within each household group when a fraction of the representative cohort moves to another sector. The mobility rule compares transferable task-skill fit, destination labor-demand and wage signals, human complementarity, current employment/automation pressure, retraining access and task-distance transition cost. Migrant mass enters the destination sector as searching labor rather than being assumed to have a job waiting. The matching routine then allocates the expanded destination pool to firm job capacity. Each source cohort can move at most five percent of its remaining mass per annual step. Cross-sector inflows, outflows, sector-pair flows, household-group transition rates and the weighted transition-cost index are reported separately from within-sector employer changes.

This remains a stylized deterministic transition mechanism, not measured worker flows. The sector-level role profiles are still proxies rather than a full taxonomy of occupations inside each sector; there are no occupation-level vacancy posting records, credential/licensing barriers, commuting or geographic relocation costs, stochastic search, or empirically calibrated transition matrices. Parameters require external calibration and sensitivity analysis.


### Policy adoption and implementation

The government agent now keeps announced policy separate from implemented policy. A bounded logistic policy-change probability responds to modeled crisis pressure, labor organization, household political participation, perceived legitimacy loss and coalition support, offset by lobbying influence, capital-exit pressure and implementation cost. Implementation probability is separately constrained by administrative and fiscal capacity. Announced policy converges toward the configured redistribution target according to the adoption probability; implemented policy then approaches the announced level over the institutional lag. The macro redistribution and effective capital-tax paths respond to the product of adoption and implementation probabilities.

These probabilities are used as deterministic expected transition intensities, not as random Bernoulli events. The implementation backlog is reported explicitly. This separates policy preference or announcement from administrative execution, but does not yet model elections, parliamentary votes, legal review, individual lobbying transactions, policy-specific budget costing or stochastic political events. Parameters remain synthetic and require empirical calibration.

## 13. Important omissions and next stages

The following requirements remain open; items that are already present in the prototype are deliberately not repeated here:

- Demographically and economically calibrated household, worker, firm, government, union, capital-owner and financial-agent populations. Current agents are deterministic representatives with synthetic behavioral coefficients.
- Reviewed application of occupation-by-industry evidence to model starting sector shares and worker profiles. The ILOSTAT importer now produces a separate evidence snapshot, but country/year/source selection, coverage gates and empirical parameter application remain outstanding.
- A complete national-accounts and flow-of-funds system linking households, firms, banks, government and the external sector. Current firm and household balance sheets are simplified ledgers; mortgage lending is not matched to bank deposit creation or a complete creditor network.
- Separate tax schedules, tax evasion, pension formulas, social-insurance cohorts, endogenous tax bases and a full fiscal reaction function.
- Real price formation, inventories, trade balances, international capital and migration networks, credit constraints, maturity-specific debt contracts and financial-crisis dynamics.
- Physical energy, mineral, water, land, carbon and compute stock-flow models, including generation technologies, storage, grids, supply-chain bottlenecks and rebound effects.
- Duration- and recovery-based shocks, stochastic innovation, stochastic agent events and stochastic simulation runs. Current Latin-hypercube draws represent parameter uncertainty only.
- Full agent negotiation, explicit agent-to-agent networks, supplier/customer relationships, legal enforcement, creditor recovery and workout negotiations.
- Factorial experiment orchestration and Monte Carlo treatment of structural uncertainty. The current application already includes fourteen deterministic presets, counterfactual comparisons, one-factor sensitivity, reproducible Latin-hypercube parameter draws and a seven-objective Pareto comparison.
- Historical calibration and held-out validation of the economic, AI/robotics, ownership, labor, fiscal, institutional and welfare mechanisms. The current retrospective check is limited to demographic accounting.

The next development sequence is to strengthen structural and extreme-condition tests, improve demographic and agent calibration, introduce controlled shocks and factorial experiments, and only then expand historical validation. Passing software invariants does not establish empirical validity.

Do not use this prototype to rank real countries, recommend a particular tax or ownership regime, or forecast future prosperity. Its purpose is to make assumptions visible and allow conditional experiments that later versions can calibrate and test.


## 14. Version 0.4 source-data calibration

The v0.4 importer (`scripts/fetch-world-bank-data.mjs`) acquires country metadata and 11 World Bank World Development Indicators (WDI) series, source ID 2. Most series are annual; the net-migration series is explicitly treated as a five-year reference estimate. The output schema is `equitas-wdi-snapshot-v1`. Null records and observation statuses are preserved; no imputation or interpolation is performed by the importer.

Country groups use the income-level metadata in the snapshot: HIC → high-income; UMC → upper-middle-income; LMC/LIC → lower-income. This classification is the vintage returned when the snapshot is fetched, not a reconstruction of historical income-level membership.

The browser calibration adapter requires at least 80% coverage of classifiable countries for population and at least 80% population-weighted coverage for children/working/older shares, crude birth rate, crude death rate and GDP per capita. Age shares must reconcile within 2.5 percentage points before normalization. If core coverage is inadequate, calibration fails rather than substituting synthetic values.

The calibrated initial state uses source year 2024 by default for the 2025 simulation start (one-year initialization lag), or 2025 only when the imported date range starts at 2025 and contains no earlier baseline year. The precise source year, simulation start year, initialization lag and snapshot checksum are retained in calibration metadata and CSV parameter snapshots. The calibrated initial state applies:
- WDI population to the population stock, converted to billions.
- WDI cohort shares to child, working-age and older population stocks.
- Crude birth rate directly to the annual births-per-thousand baseline.
- Crude death rate to a scale factor on the simplified age-specific mortality profile.
- GDP per capita (constant 2015 US$) to a relative productivity index, normalized by the population-weighted mean across the three groups.
- Labor-force participation and energy use per capita when their population-weighted coverage reaches the threshold. WDI net migration is retained as a five-year reference estimate and is not fed into the annual migration equation.

CO2 per capita is retained in calibration metadata for later ecological modeling but is not yet fed into a carbon stock. If optional participation or energy series coverage is insufficient, the synthetic fallback is listed explicitly in the calibration metadata and UI status. The WDI net-migration reference is always kept out of the annual migration equation because the indicator is a five-year estimate. The labor-force participation series covers ages 15+; applying it to working-age stock is an approximation.

The current output remains mixed calibrated/synthetic: AI capability and access, robotics, task exposure, five-sector output weights, four household-group weights, ownership allocation, taxes, transfers, policy response and most coefficients remain illustrative. The ILOSTAT occupational pipeline is an acquisition step only and does not yet empirically calibrate sector weights, task profiles or mobility parameters. Calibrated population and initial relative productivity do not validate the production or institutional equations.

## 15. Version 0.4 scenario and uncertainty experiments

### Pareto comparison

The experiment layer evaluates all 14 scenario presets at the selected simulation year. The seven objective directions are:

| Objective | Direction |
|---|---|
| Median household consumption index | Maximize |
| Bottom-quintile consumption index | Maximize |
| Poverty proxy | Minimize |
| Employment rate | Maximize |
| Labor share | Maximize |
| Institutional legitimacy | Maximize |
| Energy pressure | Minimize |

Scenario A dominates scenario B only when it is at least as good on every objective and strictly better on at least one, within a numerical tolerance. Results are labelled Pareto-efficient or dominated. No aggregate score or universal winning scenario is constructed. The UI's two-dimensional scatter is only a projection of the seven-dimensional dominance result.

### Latin-hypercube parameter uncertainty

The robustness tool samples nine parameters over documented ranges using reproducible Latin-hypercube draws. It reports P10/P50/P90, minimum and maximum outcomes for the seven objectives. The same model, selected scenario and initialization are held fixed while parameters vary.

These runs represent parameter uncertainty only. They do not include stochastic innovation shocks, crisis events, agent heterogeneity, structural uncertainty or a probability model of the future. Percentiles must not be interpreted as forecasts or probabilities of a real-world outcome. A separate one-factor sensitivity function is also available for controlled parameter sweeps.

## 16. Validation status after v0.4

Software tests now cover the WDI snapshot schema, duplicate/missing-data handling, coverage rejection, income-group mapping, calibrated cohort stocks, Pareto dominance directions, reproducible Latin-hypercube draws and one-factor sensitivity outputs.

This validation remains structural and software-level. No official WDI snapshot is bundled by default, and the model has not yet been historically back-tested. The next research stages include agent decision validation and richer interactions, archiving reviewed source vintages, comparing initialization against independent totals, adding age-specific fertility and life-table mortality sensitivity, and calibrating/back-testing dynamic equations against held-out historical periods.


## 17. Version 0.5 detailed demographic cohort flow

When a UN WPP 2024 age-by-sex snapshot is supplied, the calibration adapter now retains all 21 source age bands (0–4 through 95–99 and 100+) instead of collapsing them immediately. Male and female counts are rescaled proportionally so that their combined initial population reconciles exactly to the corresponding WDI income-group population. The three broad child, working-age and older stocks used elsewhere in the economic model are derived from those detailed bands each year.

Each annual step applies an explicit age-band mortality schedule separately to males and females. A single mortality multiplier is fitted at initialization so the schedule reproduces the WDI crude death rate for that starting year. The multiplier remains fixed thereafter; future crude mortality therefore responds to the modelled age composition rather than being forced to match future observed rates. Within each five-year band, the model assumes a uniform age distribution and advances one fifth of survivors to the next band each year. The 100+ band has no further age transition. Annual births enter the 0–4 band using an assumed 51.2% male share at birth. Net migration, which remains a synthetic scenario input, is distributed proportionally across the current age/sex profile.

The WPP age counts are observed/source-initialized inputs, but the age-specific mortality schedule, male/female mortality multipliers, uniform-within-band transition, sex ratio at birth and migration allocation are still stylized assumptions. WDI provides only a crude birth rate here: the model does not yet include age-specific fertility rates, parity, fertility by sex/age, explicit survival probabilities from UN life tables, or age/sex-selective migration. With no WPP snapshot, the earlier three-cohort transition remains active. This extension improves cohort accounting and age-composition dynamics; it does not by itself validate demographic forecasts or the broader economic model.


## 18. Earth rendering and geographic display

The globe's surface texture is generated locally in the browser from the bundled Natural Earth-derived country GeoJSON. It is an equirectangular canvas texture with an ocean gradient, graticule, land fills and country outlines; it does not depend on a remote image URL, third-party tile service or cross-origin texture fetch. The texture's land colors are refreshed with the active map layer. Before WDI income-group classification is applied, all countries use one neutral land color; after calibration, the same country geometry is shaded by the selected modeled indicator and the snapshot's current income-group mapping.

This is a stylized cartographic visualization, not satellite imagery or a measured country-level dataset. The three archetype markers remain illustrative regional anchors. Country polygons use a 1:110m world-atlas dataset and are not intended for subnational or border-dispute precision.


## 19. Version 0.9 representative firm finance and lifecycle

Each active representative firm maintains a compact annual balance sheet:

\[
Assets_t = Capital_t + Cash_t,\qquad Equity_t = Assets_t - Debt_t
\]

Operating profit is calculated from a synthetic firm revenue proxy and operating margin. Interest expense depends on debt and a leverage-sensitive interest rate. Taxes are applied to positive earnings after interest and research expense. A bounded retained-earnings rule determines dividends; cash flow finances planned capex first, with additional borrowing limited by firm capital, leverage and regional financial-institution credit capacity. Productive assets depreciate and increase by realized capex. Cash, debt and equity are then updated so the balance-sheet identity reconciles exactly.

Leverage, liquidity, profitability and regional credit capacity determine a bounded default-risk indicator and financial-capacity score. Persistent distress can trigger deterministic insolvency after two consecutive distressed annual states when equity is impaired, leverage remains excessive or default risk is very high. Replacement entry is conditional on sector viability and credit capacity. Active firm counts are kept to at most two representatives per sector; market shares are re-normalized after exits and entrants. Firm entry/default counts and losses feed the financial institution's loan-loss and credit-capacity states.

These are deterministic mechanisms, not random default probabilities or calibrated estimates of bankruptcy, interest rates, bank credit or firm population. The representative firm accounts are normalized synthetic ledgers and are not yet connected through a complete creditor/depositor network or fully reconciled national flow-of-funds system. The macro sector-capital and household-investment equations remain reduced-form; firm balance sheets should therefore be interpreted as an additional decision layer, not as audited real-world balance sheets. The model still omits firm-specific price setting, maturity structure, collateral recovery, bankruptcy courts, supplier/customer networks and empirically calibrated entry/exit rates.


## 20. Version 0.10 household balance sheets and saving/borrowing flows

Each representative household carries liquid financial assets, housing assets, mortgage debt and consumer debt. Opening liquid balances earn a synthetic deposit return; mortgage and consumer liabilities incur separate synthetic interest rates. Interest income and expense enter household disposable income before the consumption decision. The existing household marginal propensity to consume therefore acts on income after taxes, transfers and net interest.

Annual saving is the nonnegative residual between disposable income and consumption. A group-specific share of saving is used as a housing down payment. New mortgage credit finances part of the associated housing acquisition, with the credit-capacity index constraining loan origination. Remaining saving is split between liquid deposits and principal repayment. Housing assets appreciate at an explicit 1.2% annual assumption; this capital gain is not treated as cash income or consumption capacity in the same year.

For each household representative, the stock-flow identity is:

\[
\Delta NetWorth = SavingFlow + HousingCapitalGain
\]

and the closing balance sheet is:

\[
NetWorth = LiquidAssets + HousingAssets - MortgageDebt - ConsumerDebt
\]

Interest income/expense, savings, mortgage originations, principal repayments, debt service, asset stocks and net worth are exported by representative household. Aggregate household debt is also retained as a simplified financial-institution loan-book proxy. Wealth and debt-to-asset positions feed back into household marginal propensity to consume and the distribution of capital income across the four household groups.

These are deterministic, stylized balance sheets expressed in synthetic indices, not observed household wealth or currency balances. There is no calibrated household-level debt microdata, age/lifecycle schedule, rental market, house-price cycle, collateral constraint, mortgage maturity schedule, default or foreclosure process, deposit creation, bank capital regulation, or full lender/borrower flow-of-funds reconciliation. The mortgage loan-book proxy does not yet create matching bank deposits or a full financial-sector asset-liability system. The 1.2% housing appreciation, deposit/mortgage/consumer interest rates and group down-payment propensities are illustrative parameters requiring sensitivity analysis and empirical calibration.
## 12. Occupational task evidence boundary

The optional O*NET 31.1 snapshot is a research input, not a replacement for the current synthetic five-family task profiles. It stores U.S. occupation-specific task statements and original task ratings, joined by O*NET-SOC code and task ID. Core/Supplemental labels, scale IDs, values, sample sizes, uncertainty fields and suppression flags are retained.

The model does not translate O*NET importance, relevance or frequency ratings into task-time weights or AI/robotics exposure. Such a transformation requires an explicit measurement model and validation; rating scales are not interchangeable with time allocation or automation probabilities. Existing five-family exposures and sector occupation profiles remain synthetic assumptions until a separately reviewed calibration method is implemented.

O*NET-SOC and ISCO-08 are distinct classifications. No automatic crosswalk is applied. A future bridge must retain many-to-many matches, classification vintages, match direction, confidence/ambiguity and unmatched coverage. O*NET's U.S.-focused task data must not be presented as globally representative. ILOSTAT national-source employment distributions remain independent of O*NET task content until a validated join exists.

## Occupational classification crosswalk boundary

The optional O*NET-SOC 2019 to ISCO-08 bridge expands source-supported paths through SOC 2018 and SOC 2010 and retains BLS split/merge annotations. It does not assign probabilities or weights, average O*NET ratings, or redistribute U.S. task profiles into global labor markets. No task-based automation coefficient or employment distribution is calibrated from this bridge. Stage-level unmatched coverage and source checksums accompany downstream analysis.
