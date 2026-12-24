// ILOSTAT occupation-by-industry normalization for Equitas research calibration.
// National-source observations are retained as reported; this module does not impute or interpolate.

export const ILOSTAT_JOINT_DATASET = "EMP_TEMP_SEX_OCU_EC2_NB_A";
export const ILOSTAT_SCHEMA_VERSION = "equitas-ilostat-occupation-sector-v1";
export const LABOR_SECTORS = Object.freeze(["primary", "manufacturing", "energy", "market", "public"]);

const SECTOR_BY_ISIC_SECTION = Object.freeze({
  A: "primary", B: "primary",
  C: "manufacturing", F: "manufacturing",
  D: "energy", E: "energy",
  G: "market", H: "market", I: "market", J: "market", K: "market",
  L: "market", M: "market", N: "market",
  O: "public", P: "public", Q: "public", R: "public", S: "public", T: "public", U: "public"
});

const ISIC_DIVISION_TO_SECTION = Object.freeze({
  "01": "A", "02": "A", "03": "A",
  "05": "B", "06": "B", "07": "B", "08": "B", "09": "B",
  "10": "C", "11": "C", "12": "C", "13": "C", "14": "C", "15": "C",
  "16": "C", "17": "C", "18": "C", "19": "C", "20": "C", "21": "C",
  "22": "C", "23": "C", "24": "C", "25": "C", "26": "C", "27": "C",
  "28": "C", "29": "C", "30": "C", "31": "C", "32": "C", "33": "C",
  "35": "D",
  "36": "E", "37": "E", "38": "E", "39": "E",
  "41": "F", "42": "F", "43": "F",
  "45": "G", "46": "G", "47": "G",
  "49": "H", "50": "H", "51": "H", "52": "H", "53": "H",
  "55": "I", "56": "I",
  "58": "J", "59": "J", "60": "J", "61": "J", "62": "J", "63": "J",
  "64": "K", "65": "K", "66": "K",
  "68": "L",
  "69": "M", "70": "M", "71": "M", "72": "M", "73": "M", "74": "M", "75": "M",
  "77": "N", "78": "N", "79": "N", "80": "N", "81": "N", "82": "N",
  "84": "O", "85": "P",
  "86": "Q", "87": "Q", "88": "Q",
  "90": "R", "91": "R", "92": "R", "93": "R",
  "94": "S", "95": "S", "96": "S",
  "97": "T", "98": "T", "99": "U"
});

export const ISCO_08_MAJOR_GROUPS = Object.freeze({
  0: "Armed forces occupations",
  1: "Managers",
  2: "Professionals",
  3: "Technicians and associate professionals",
  4: "Clerical support workers",
  5: "Services and sales workers",
  6: "Skilled agricultural, forestry and fishery workers",
  7: "Craft and related trades workers",
  8: "Plant and machine operators and assemblers",
  9: "Elementary occupations"
});

export function parseIsicRev4Industry(code) {
  const normalized = String(code ?? "").trim().toUpperCase();
  const match = normalized.match(/^(?:EC2|ECO)_ISIC4_([A-U]|\d{2})$/);
  if (!match) return null;
  const token = match[1];
  const division = /^\d{2}$/.test(token) ? token : null;
  const section = division ? ISIC_DIVISION_TO_SECTION[division] ?? null : token;
  if (!section) return null;
  return {
    classification: "ISIC Rev.4",
    division,
    section,
    sectorId: SECTOR_BY_ISIC_SECTION[section] ?? null
  };
}

export function parseIsco08Occupation(code) {
  const normalized = String(code ?? "").trim().toUpperCase();
  if (normalized === "OCU_ISCO08_TOTAL" || normalized === "OCU_ISCO08_T") {
    return { classification: "ISCO-08", isTotal: true, majorGroup: null };
  }
  const match = normalized.match(/^OCU_ISCO08_([0-9])$/);
  if (!match) return null;
  const majorGroup = Number(match[1]);
  return {
    classification: "ISCO-08",
    isTotal: false,
    majorGroup,
    label: ISCO_08_MAJOR_GROUPS[majorGroup]
  };
}

export function normalizeIlostatLaborRow(row, diagnostics = {}) {
  diagnostics.inputRows = (diagnostics.inputRows ?? 0) + 1;
  const iso3 = String(row.ref_area ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(iso3)) {
    diagnostics.nonCountryAreas = (diagnostics.nonCountryAreas ?? 0) + 1;
    return null;
  }
  if (String(row.sex ?? "").trim().toUpperCase() !== "SEX_T") {
    diagnostics.nonTotalSexRows = (diagnostics.nonTotalSexRows ?? 0) + 1;
    return null;
  }
  const year = Number(row.time);
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    diagnostics.invalidYears = (diagnostics.invalidYears ?? 0) + 1;
    return null;
  }

  const occupation = parseIsco08Occupation(row.classif1);
  if (!occupation) {
    diagnostics.unsupportedOccupationRows = (diagnostics.unsupportedOccupationRows ?? 0) + 1;
    const key = String(row.classif1 ?? "missing");
    diagnostics.unsupportedOccupationCodes ??= {};
    diagnostics.unsupportedOccupationCodes[key] = (diagnostics.unsupportedOccupationCodes[key] ?? 0) + 1;
    return null;
  }
  const industry = parseIsicRev4Industry(row.classif2);
  if (!industry?.sectorId || !industry.division) {
    diagnostics.unsupportedIndustryRows = (diagnostics.unsupportedIndustryRows ?? 0) + 1;
    const key = String(row.classif2 ?? "missing");
    diagnostics.unsupportedIndustryCodes ??= {};
    diagnostics.unsupportedIndustryCodes[key] = (diagnostics.unsupportedIndustryCodes[key] ?? 0) + 1;
    return null;
  }

  const rawValue = String(row.obs_value ?? "").trim();
  const valueThousands = rawValue === "" ? null : Number(rawValue);
  if (valueThousands !== null && (!Number.isFinite(valueThousands) || valueThousands < 0)) {
    diagnostics.invalidValues = (diagnostics.invalidValues ?? 0) + 1;
    throw new Error("ILOSTAT employment value must be a nonnegative number or blank.");
  }

  const record = {
    iso3,
    countryName: String(row["ref_area.label"] ?? row.ref_area ?? iso3).trim(),
    year,
    sourceCode: String(row.source ?? "SOURCE_UNSPECIFIED").trim(),
    sourceLabel: String(row["source.label"] ?? "").trim() || null,
    indicatorCode: String(row.indicator ?? ILOSTAT_JOINT_DATASET).trim(),
    sex: "SEX_T",
    occupationCode: String(row.classif1).trim(),
    occupationLabel: String(row["classif1.label"] ?? "").trim() || null,
    iscoMajorGroup: occupation.majorGroup,
    iscoMajorGroupLabel: occupation.label ?? null,
    occupationTotal: occupation.isTotal,
    industryCode: String(row.classif2).trim(),
    industryLabel: String(row["classif2.label"] ?? "").trim() || null,
    isicDivision: industry.division,
    isicSection: industry.section,
    sectorId: industry.sectorId,
    valueThousands,
    observationStatus: String(row.obs_status ?? "").trim() || null,
    noteClassification: String(row.note_classif ?? "").trim() || null,
    noteIndicator: String(row.note_indicator ?? "").trim() || null,
    noteSource: String(row.note_source ?? "").trim() || null
  };

  diagnostics.selectedRows = (diagnostics.selectedRows ?? 0) + 1;
  if (valueThousands === null) diagnostics.missingValues = (diagnostics.missingValues ?? 0) + 1;
  diagnostics.countries ??= {};
  diagnostics.countries[iso3] = record.countryName;
  return record;
}

function addMapValue(map, key, value) {
  map.set(key, (map.get(key) ?? 0) + value);
}

export function aggregateIlostatLaborObservations(observations) {
  const groups = new Map();
  for (const row of observations) {
    const key = [row.iso3, row.year, row.sourceCode, row.sectorId].join("|");
    if (!groups.has(key)) {
      groups.set(key, {
        iso3: row.iso3,
        year: row.year,
        sourceCode: row.sourceCode,
        sectorId: row.sectorId,
        countryName: row.countryName,
        sectorEmploymentThousands: 0,
        hasSectorTotal: false,
        classifiedOccupationThousands: 0,
        occupationMass: new Map(),
        divisions: new Set(),
        statusCodes: new Set()
      });
    }
    const group = groups.get(key);
    group.divisions.add(row.isicDivision);
    if (row.observationStatus) group.statusCodes.add(row.observationStatus);
    if (row.valueThousands === null) continue;
    if (row.occupationTotal) {
      group.sectorEmploymentThousands += row.valueThousands;
      group.hasSectorTotal = true;
    } else {
      group.classifiedOccupationThousands += row.valueThousands;
      addMapValue(group.occupationMass, row.iscoMajorGroup, row.valueThousands);
    }
  }

  const result = [...groups.values()].map(group => {
    const occupationShares = [...group.occupationMass.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([majorGroup, employmentThousands]) => ({
        majorGroup,
        label: ISCO_08_MAJOR_GROUPS[majorGroup],
        employmentThousands,
        shareOfClassifiedOccupation: group.classifiedOccupationThousands > 0
          ? employmentThousands / group.classifiedOccupationThousands
          : 0,
        shareOfSectorTotal: group.sectorEmploymentThousands > 0
          ? employmentThousands / group.sectorEmploymentThousands
          : null
      }));
    const coverageRatio = group.hasSectorTotal && group.sectorEmploymentThousands > 0
      ? group.classifiedOccupationThousands / group.sectorEmploymentThousands
      : null;
    return {
      iso3: group.iso3,
      countryName: group.countryName,
      year: group.year,
      sourceCode: group.sourceCode,
      sectorId: group.sectorId,
      divisions: [...group.divisions].sort(),
      sectorEmploymentThousands: group.hasSectorTotal ? group.sectorEmploymentThousands : null,
      classifiedOccupationThousands: group.classifiedOccupationThousands,
      occupationCoverageRatio: coverageRatio,
      coverageStatus: coverageRatio === null
        ? "sector denominator unavailable"
        : coverageRatio > 1.05
          ? "classified occupations exceed sector total; inspect source overlap"
          : "classified occupation coverage measured against source sector total",
      occupationShares,
      observationStatusCodes: [...group.statusCodes].sort()
    };
  }).sort((a, b) =>
    a.iso3.localeCompare(b.iso3) || a.year - b.year ||
    a.sourceCode.localeCompare(b.sourceCode) || a.sectorId.localeCompare(b.sectorId)
  );

  const countryYears = new Map();
  for (const row of result) {
    const key = [row.iso3, row.year, row.sourceCode].join("|");
    if (!countryYears.has(key)) {
      countryYears.set(key, {
        iso3: row.iso3,
        countryName: row.countryName,
        year: row.year,
        sourceCode: row.sourceCode,
        mappedSectorTotalThousands: 0,
        sectorsWithDenominators: 0,
        sectorTotals: []
      });
    }
    const aggregate = countryYears.get(key);
    if (row.sectorEmploymentThousands !== null) {
      aggregate.mappedSectorTotalThousands += row.sectorEmploymentThousands;
      aggregate.sectorsWithDenominators++;
      aggregate.sectorTotals.push({
        sectorId: row.sectorId,
        employmentThousands: row.sectorEmploymentThousands
      });
    }
  }

  const sectorTotalsByCountryYear = [...countryYears.values()].map(row => ({
    ...row,
    sectorTotals: row.sectorTotals.map(sector => ({
      ...sector,
      shareOfObservedMappedSectors: row.mappedSectorTotalThousands > 0
        ? sector.employmentThousands / row.mappedSectorTotalThousands
        : 0
    }))
  })).sort((a, b) =>
    a.iso3.localeCompare(b.iso3) || a.year - b.year || a.sourceCode.localeCompare(b.sourceCode)
  );

  return { sectorOccupationDistributions: result, sectorTotalsByCountryYear };
}

export function buildIlostatLaborSnapshot({
  observations,
  diagnostics,
  fetchedAt = new Date().toISOString(),
  datasetCode = ILOSTAT_JOINT_DATASET,
  yearRange,
  requestedCountries = [],
  rawSourceSha256 = null,
  rawSourceBytes = null,
  sourceUrl = null
}) {
  if (!Array.isArray(observations) || observations.length === 0) {
    throw new Error("No usable ISCO-08 / ISIC Rev.4 employment observations were found.");
  }
  const countryCodes = [...new Set(observations.map(row => row.iso3))].sort();
  const aggregate = aggregateIlostatLaborObservations(observations);
  return {
    schemaVersion: ILOSTAT_SCHEMA_VERSION,
    metadata: {
      datasetId: datasetCode + "-" + yearRange.from + "-" + yearRange.to,
      source: "International Labour Organization (ILO), ILOSTAT Labour Force Statistics; national-source employment observations",
      sourceUrl: "https://ilostat.ilo.org/data/bulk/",
      apiUrl: sourceUrl,
      datasetCode,
      fetchedAt,
      yearRange,
      requestedCountries,
      countryCount: countryCodes.length,
      observationCount: observations.length,
      units: "thousands of employed persons",
      selectedSex: "Total (SEX_T)",
      occupationClassification: "ISCO-08 major groups (one-digit groups only; ISCO-88 and other classifications excluded)",
      industryClassification: "ISIC Rev.4 two-digit divisions mapped to five Equitas sectors",
      sectorMappingVersion: "equitas-isic4-five-sector-v1",
      imputation: "No Equitas-side imputation or interpolation; original ILOSTAT observation status and source identifiers are retained.",
      rawSourceSha256,
      rawSourceBytes,
      diagnostics
    },
    countries: countryCodes.map(iso3 => ({
      iso3,
      name: diagnostics?.countries?.[iso3] ?? iso3
    })),
    observations,
    sectorOccupationDistributions: aggregate.sectorOccupationDistributions,
    sectorTotalsByCountryYear: aggregate.sectorTotalsByCountryYear
  };
}

export function validateIlostatLaborSnapshot(snapshot) {
  const errors = [];
  if (!snapshot || typeof snapshot !== "object") errors.push("Snapshot must be a JSON object.");
  if (snapshot?.schemaVersion !== ILOSTAT_SCHEMA_VERSION) errors.push("Unsupported ILOSTAT labor snapshot schemaVersion.");
  if (!snapshot?.metadata?.datasetCode || !snapshot?.metadata?.fetchedAt) errors.push("Snapshot is missing dataset or retrieval metadata.");
  if (!Array.isArray(snapshot?.countries) || !Array.isArray(snapshot?.observations) ||
      !Array.isArray(snapshot?.sectorOccupationDistributions)) {
    errors.push("Snapshot requires country, observation and sector-occupation arrays.");
  }
  if (errors.length) throw new Error(errors.join(" "));
  const countries = new Set(snapshot.countries.map(row => row.iso3));
  const keys = new Set();
  for (const row of snapshot.observations) {
    if (!countries.has(row.iso3)) errors.push("Observation country is absent from the country catalog.");
    if (!Number.isInteger(row.year)) errors.push("Observation has an invalid year.");
    if (!LABOR_SECTORS.includes(row.sectorId)) errors.push("Observation has an unsupported Equitas sector.");
    if (!Number.isFinite(row.valueThousands) && row.valueThousands !== null) errors.push("Observation employment value must be numeric or null.");
    if (row.valueThousands !== null && row.valueThousands < 0) errors.push("Observation employment value cannot be negative.");
    const key = [row.iso3, row.year, row.sourceCode, row.industryCode, row.occupationCode].join("|");
    if (keys.has(key)) errors.push("Duplicate country-year-source-industry-occupation record: " + key);
    keys.add(key);
  }
  for (const row of snapshot.sectorOccupationDistributions) {
    const shareSum = row.occupationShares.reduce((total, item) => total + item.shareOfClassifiedOccupation, 0);
    if (row.classifiedOccupationThousands > 0 && Math.abs(shareSum - 1) > 1e-8) {
      errors.push("ISCO major-group shares do not sum to one for " + [row.iso3, row.year, row.sourceCode, row.sectorId].join("/"));
    }
  }
  if (errors.length) throw new Error(errors.slice(0, 25).join(" "));
  return {
    countryCount: countries.size,
    observationCount: snapshot.observations.length,
    sectorOccupationDistributionCount: snapshot.sectorOccupationDistributions.length
  };
}

// Streaming CSV reader. Supports quoted commas, escaped quotes and quoted newlines.
export async function* parseIlostatCsvStream(readable) {
  const { StringDecoder } = await import("node:string_decoder");
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  let field = "";
  let row = [];
  let inQuotes = false;
  let afterQuote = false;

  const consume = (input, final) => {
    const rows = [];
    let index = 0;
    while (index < input.length) {
      const char = input[index];
      if (inQuotes) {
        if (char === '"') {
          if (index + 1 >= input.length && !final) break;
          if (input[index + 1] === '"') {
            field += '"';
            index += 2;
          } else {
            inQuotes = false;
            afterQuote = true;
            index++;
          }
        } else {
          field += char;
          index++;
        }
        continue;
      }
      if (afterQuote) {
        if (char === "," || char === "\n" || char === "\r") afterQuote = false;
        else if (char === " " || char === "\t") {
          index++;
          continue;
        } else throw new Error("Unexpected character after a quoted ILOSTAT CSV field.");
      }
      if (char === '"') {
        if (field.length !== 0) throw new Error("Unexpected quote inside an unquoted ILOSTAT CSV field.");
        inQuotes = true;
        index++;
      } else if (char === ",") {
        row.push(field);
        field = "";
        index++;
      } else if (char === "\n" || char === "\r") {
        if (char === "\r" && index + 1 >= input.length && !final) break;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        index += char === "\r" && input[index + 1] === "\n" ? 2 : 1;
      } else {
        field += char;
        index++;
      }
    }
    return { rows, remainder: input.slice(index) };
  };

  for await (const chunk of readable) {
    buffer += decoder.write(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    const parsed = consume(buffer, false);
    for (const parsedRow of parsed.rows) yield parsedRow;
    buffer = parsed.remainder;
  }
  buffer += decoder.end();
  const final = consume(buffer, true);
  for (const parsedRow of final.rows) yield parsedRow;
  if (inQuotes) throw new Error("The ILOSTAT CSV ended inside a quoted field.");
  if (final.remainder.length > 0) throw new Error("The ILOSTAT CSV ended with an incomplete record.");
  if (field.length > 0 || row.length > 0 || afterQuote) {
    row.push(field);
    yield row;
  }
}
