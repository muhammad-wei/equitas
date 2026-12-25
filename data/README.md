# Data acquisition and calibration

Equitas v0.4 can initialize its three demographic/economic archetypes from a World Bank World Development Indicators (WDI) snapshot and optionally refine their age structure using the UN World Population Prospects (WPP) 2024 five-year age-by-sex data. Raw observations are not bundled with the application.

## Download a versioned WDI snapshot

Requirements: Node.js 22 or newer.

```bash
npm install
npm run data:fetch:wdi -- --from=2000 --to=2024
```

Optional output path:

```bash
npm run data:fetch:wdi -- --from=2000 --to=2024 --output=data/raw/wdi-2000-2024.json
```

The importer uses the World Bank Indicators API (WDI source ID 2), retrieves country metadata, pages through each indicator series, preserves null/missing observations, and writes a snapshot using the `equitas-wdi-snapshot-v1` schema. It does not interpolate or silently fill missing data. The default output is ignored by Git because the multi-year country snapshot can be large; version and archive a reviewed snapshot separately when reproducing a study. The default calibration year is the latest requested observation no later than 2024. If a requested range begins in 2025 and contains no 2024 observation, 2025 may be used as a same-year initialization. Other post-2025-only ranges are rejected to avoid look-ahead bias. Calibration metadata records the source year, simulation start year and initialization lag; the model does not silently advance a 2024 observation to 2025.

## Indicators acquired

| Code | Use in v0.4 | Unit |
|---|---|---|
| `SP.POP.TOTL` | Population stock | Persons |
| `SP.POP.0014.TO.ZS` | Children cohort share | Percent |
| `SP.POP.1564.TO.ZS` | Working-age cohort share | Percent |
| `SP.POP.65UP.TO.ZS` | Older cohort share | Percent |
| `SP.DYN.CBRT.IN` | Birth-rate initialization | Births per 1,000 |
| `SP.DYN.CDRT.IN` | Mortality scaling | Deaths per 1,000 |
| `SM.POP.NETM` | Retained for reference; not annualized/applied in v0.4 | Five-year net migrants |
| `NY.GDP.PCAP.KD` | Relative initial productivity | Constant 2015 US$ per person |
| `SL.TLF.CACT.ZS` | Labor-force participation proxy | Percent of population ages 15+ |
| `EG.USE.PCAP.KG.OE` | Relative energy-use scaling | kg oil equivalent per person |
| `EN.ATM.CO2E.PC` | Retained for later ecological model work | Metric tons per person |

## How the groups are formed

For this MVP, country income-level metadata is mapped as follows:

- HIC → high-income archetype.
- UMC → upper-middle-income archetype.
- LMC and LIC → low-/lower-middle-income archetype.

This uses the income classification returned at snapshot retrieval time. It is **not** a reconstructed historical income classification for the observation year. The snapshot records this classification vintage and a SHA-256 checksum of its pre-checksum content.

Country polygons on the Earth monitor are joined using ISO 3166-1 numeric → alpha-3 codes. Unclassified polygons remain neutral. The map reflects the current uploaded classification; it does not claim that a country is internally homogeneous.

## Applying the snapshot

Open the simulator, expand **Fiscal, ownership & resource assumptions**, choose the downloaded JSON snapshot, and apply it. For the default 2000–2024 fetch, the source year is 2024 and the model starts in 2025; the one-year initialization lag is recorded in the UI status, CSV parameter snapshot and model metadata. v0.4 requires at least 80% country coverage for population and at least 80% population-weighted coverage for age shares, crude birth/death rates and GDP per capita in each of the three groups. It rejects a snapshot if a required indicator misses that threshold or the age shares fail the reconciliation tolerance.

Optional labor-participation and energy indicators are applied only when their population-weighted coverage reaches the threshold. Otherwise the simulator retains the corresponding synthetic default and explicitly lists that fallback in the calibration status and output metadata. WDI `SM.POP.NETM` is a five-year estimate; v0.4 retains its aggregate for reference but does not convert it to an annual flow. The annual migration control therefore remains synthetic.

The model calibrates:
- population in billions and the three age-cohort stocks;
- crude birth rate and an age-profile mortality scale;
- net migration aggregate retained for reference only; not applied to annual migration.
- initial productivity relative to the population-weighted mean GDP per capita;
- energy-use scale relative to the population-weighted mean energy use per capita.

AI capability, AI access, robot feasibility/adoption, five-sector weights, household-group ownership shares, most policy and institutional mechanisms, and coefficients remain model assumptions. Outputs therefore remain a **mixed calibrated/synthetic scenario model**, not a fully empirically calibrated economic forecast. Labor-force participation is a 15+ indicator used as a proxy for working-age participation; this approximation is disclosed rather than treated as age-exact.

## Coverage and provenance rules

- Every observation retains country code, indicator code, year, value and observation status.
- Null observations remain null.
- The model never interpolates missing observations during import.
- Core indicators below the minimum coverage threshold block calibration.
- Optional fields below the threshold use an explicitly recorded synthetic fallback.
- Country classification vintage, WDI retrieval timestamp and SHA-256 checksum are retained. The browser recomputes the checksum before accepting a snapshot and rejects modified content.
- Each CSV export records the source tag, calibration year and parameter/calibration snapshot.

## Historical demographic backtest

When a multi-year WDI snapshot is loaded, the calibration panel also runs a retrospective demographic-only check over the snapshot's available historical years (ending no later than 2024). It initializes total population and the three broad age cohorts from the first year, then advances the population year by year using that archetype's population-weighted crude birth and death rates from the preceding year. It reports final projection error, mean absolute error and root-mean-square error for each of the three income archetypes.

The backtest deliberately adds **no migration flow**. The difference between observed and projected population is shown as a residual that combines net migration, statistical revisions and any remaining aggregation/model error; it must not be interpreted as a pure migration estimate. The residual is not fitted back into the projection and does not change model parameters. Each year requires at least 80% country coverage for population and at least 80% population-weighted coverage for both crude birth and crude death rates. Initial age shares must meet the same population-weighted coverage threshold and reconcile within 2.5 percentage points. Missing annual rates or coverage shortfalls block the diagnostic instead of triggering interpolation.

The current WDI income-group classification is held fixed across the historical interval because the importer records the classification returned at fetch time; historical World Bank classifications are not reconstructed. Results therefore compare broad, current-classification archetypes, not historically invariant country groups. The age transition is a simplified three-cohort accounting approximation (0–14, 15–64, 65+) using 15-year and 50-year cohort durations and fixed relative mortality weights, rescaled each year to the observed crude death rate. It does not independently estimate age-specific mortality or fertility.

This check is limited to demographic accounting. A close match does not validate the AI, robotics, sectoral production, ownership, fiscal, institutional or welfare mechanisms in the 2025–2075 simulation. It is not a forecast and should not be used to claim that the full economic model has passed historical validation.

## Optional UN WPP 2024 age-sex structure

Install dependencies and generate the default 2023 historical estimate snapshot:

```bash
npm run data:fetch:wpp
```

Optional year and output path:

```bash
npm run data:fetch:wpp -- --year=2023 --output=data/raw/un-wpp-age-sex-2023.json
```

The importer downloads the official WPP 2024 Medium-variant age-by-sex CSV (five-year age groups, 0–4 through 95–99, plus 100+) and stores population in persons after converting the source's thousands-of-persons units. It downloads the official interim-update ZIP and, by default, replaces Togo's age-sex rows with the UN correction published on 19 January 2026. The update is limited to Togo; other locations are unchanged. Use `--no-update` only when deliberately reproducing the original, uncorrected 2024 release. Raw CSV and ZIP files are ignored by Git.

The default 2023 year is the latest historical estimate year in the WPP 2024 release. From 2024 onward the WPP file contains projections. For a WDI calibration year of 2024, the application accepts WPP 2023 (up to five years earlier) and rejects a future WPP age structure to prevent look-ahead.

To apply both sources in the browser, load the WDI JSON first or second, then load the WPP JSON in the separate optional age-sex field, review the coverage status and apply the calibrated baseline. WDI continues to supply total population, births, crude deaths, GDP per capita, labor participation and energy indicators. WPP supplies the age composition only:

- Child cohort: ages 0–14.
- Working-age cohort: ages 15–64.
- Older cohort: ages 65 and above.

WPP observations are aggregated over the WDI country membership in each current income group and normalized into shares; those shares are multiplied by WDI's regional population total. At least 80% of WDI population in every archetype must have a complete WPP age schedule. The fallback is WDI's three age-share indicators when no WPP file is supplied. If a WPP file is supplied but fails coverage or validation, calibration is blocked rather than silently falling back.

Male/female totals are retained as diagnostics, not used as separate population cohorts in the current model. This does not yet introduce age-specific fertility, sex-specific mortality, single-year ages, education cohorts or a fully cohort-component projection engine.

Official source and licence:

- UN World Population Prospects 2024: https://population.un.org/wpp/
- UN WPP 2024 downloads and corrections: https://population.un.org/wpp/assets/downloads.json
- Data are made available under CC BY 3.0 IGO. Cite the UN Population Division and preserve the source/revision, update and transformation metadata when reusing the dataset.

## ILOSTAT occupation-by-industry snapshot

Requirements: Node.js 22 or newer.

```bash
npm run data:fetch:ilostat -- --from=2015 --to=2024
```

For a smaller country subset or a local source file:

```bash
npm run data:fetch:ilostat -- --from=2015 --to=2024 --countries=USA,CHN,IND
npm run data:fetch:ilostat -- --input=data/raw/EMP_TEMP_SEX_OCU_EC2_NB_A.csv.gz --from=2015 --to=2024
```

The importer uses ILOSTAT's annual national-source employment by sex, occupation and economic activity (ISIC Rev.4 level 2) table, dataset code EMP_TEMP_SEX_OCU_EC2_NB_A. The ILO bulk catalogue listed approximately 3.54 million source rows across 135 reference areas for this joint table on 22 December 2026. Values remain in the source unit of thousands of employed persons.

The importer retains total-sex (SEX_T) observations, one-digit ISCO-08 major groups, ISIC Rev.4 two-digit divisions, source identifiers, observation status and classification/source notes. ISIC divisions are mapped transparently into Equitas's five broad sectors. The output reports sector employment totals, classified occupation mass and their coverage ratio when the source provides a sector denominator. Occupation shares are normalized only over the included ISCO-08 major groups; sector shares are calculated only over observed mapped sectors. Neither is silently presented as complete national employment composition.

Unsupported ISCO-88 / ISIC Rev.3 classifications are excluded and counted in diagnostics rather than force-converted. Missing values remain missing. Equitas performs no interpolation or imputation. Raw-source and normalized-snapshot checksums are recorded.

This snapshot is a separate research input and is not automatically applied to the simulator. Country/year/source selection, classification-vintage harmonization, coverage gates and comparison against independent totals must be reviewed before applying these observations to the model's five sector shares or worker profiles. National-source observations must also remain distinct from ILO modelled estimates (for example, EMP_2EMP_SEX_OCU_NB_A); those source classes must not be blended without a declared hierarchy.

The ILO warns that national definitions, age coverage, armed-forces treatment, reporting frequency and classification revisions can affect international and time-series comparability. Source, status, notes and classification are retained so later calibration can screen these differences.

Official sources: ILOSTAT bulk downloads (https://ilostat.ilo.org/data/bulk/), ILOSTAT data tools (https://ilostat.ilo.org/data/), ISCO-08 and ISIC Rev.4 classification documentation.


## Research safeguard

Do not interpret the calibration year as a forecast starting date if the input dataset's year coverage differs. Preserve the raw snapshot, source metadata, transformations, country classification vintage and code commit for any research run. Calibration improves the starting conditions; it does not prove that structural equations or future mechanisms are valid.

## O*NET task evidence snapshot

Requirements: Node.js 22 or newer.

```bash
npm run data:fetch:onet
```

For local source files or a custom output path:

```bash
npm run data:fetch:onet -- --input-tasks=data/raw/task_statements.csv --input-ratings=data/raw/task_ratings.csv
npm run data:fetch:onet -- --output=data/raw/onet-task-evidence.json --refresh
```

The importer downloads the paired O*NET 31.1 CSV files for task statements and task ratings. It joins them by O*NET-SOC occupation code and task ID and preserves task text, Core/Supplemental designation, incumbent response count, update date, domain source, rating scale ID/name, category, value, sample size, standard error, confidence bounds and suppression flag. Raw source and normalized snapshot checksums are recorded. The snapshot is not bundled into the application.

O*NET 31.1 lists 18,838 task statements and 165,780 task ratings. Core tasks meet O*NET relevance and importance criteria; Supplemental tasks are less relevant and/or important. Original rating scales are preserved, not converted into task time shares, AI exposure, robotics exposure, automation probabilities or displacement rates. Low-precision/suppression flags remain explicit.

**Geographic and classification limitation:** O*NET is a U.S.-focused occupational taxonomy. O*NET-SOC codes are not ISCO-08 codes. No automatic crosswalk is applied and U.S. task profiles are not assumed to represent every country. A separately versioned many-to-many crosswalk with provenance, direction, match confidence and unmatched coverage is required before joining O*NET task evidence to ILOSTAT ISCO-08 employment distributions.

The downloadable O*NET database files are CC BY 4.0. Attribute the O*NET 31.1 Database and the U.S. Department of Labor, Employment and Training Administration, link the license and disclose modifications. Official sources: https://www.onetcenter.org/database.html and https://www.onetcenter.org/db_releases.html.

## O*NET-SOC to ISCO-08 crosswalk

See [crosswalk source preparation and interpretation](crosswalks/README.md) for the automated Python downloader/normalizer and the many-to-many bridge builder. The BLS transition can be supplied from either Appendix A (2010→2018, reoriented pair-by-pair) or Appendix B (2018→2010); both preserve the BLS split/merge annotations. This separate research artifact is not automatically joined to ILOSTAT or the simulator.
