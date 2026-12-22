# Data acquisition and calibration

Equitas v0.4 can initialize its three demographic/economic archetypes from a local World Bank World Development Indicators (WDI) snapshot. The raw observations are not bundled with the application.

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

## Further demographic calibration

The World Bank WDI age-share series is sufficient for this three-cohort MVP. For single-year ages, sex-specific fertility/mortality schedules and probabilistic demographic projections, use the official UN World Population Prospects dataset as a later higher-resolution source:

- https://population.un.org/wpp/
- https://www.un.org/development/desa/pd/content/world-population-prospects-2024

The WPP 2024 revision provides country/area estimates and projections to 2100 and single-age/5-year age data. It is not yet imported by the v0.4 application.

## Research safeguard

Do not interpret the calibration year as a forecast starting date if the input dataset's year coverage differs. Preserve the raw snapshot, source metadata, transformations, country classification vintage and code commit for any research run. Calibration improves the starting conditions; it does not prove that structural equations or future mechanisms are valid.
