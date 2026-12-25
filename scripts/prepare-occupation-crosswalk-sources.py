#!/usr/bin/env python3
"""Download and normalize the source files for Equitas' occupation crosswalk.

This is a research-data preparation tool. It preserves mapping rows and does not
assign mapping weights, probabilities, or confidence scores.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path
from typing import Iterable, Mapping

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT = ROOT / "data" / "raw" / "occupation-crosswalk-sources"

SOURCES = {
    "onet": {
        "url": "https://www.onetcenter.org/taxonomy/2019/soc/2019_to_SOC_Crosswalk.xlsx?fmt=xlsx",
        "filename": "onet_soc2019_to_soc2018.xlsx",
    },
    "bls": {
        "url": "https://www.bls.gov/soc/2018/soc_2010_to_2018_crosswalk.xlsx",
        "filename": "soc_2010_to_2018_crosswalk.xlsx",
    },
    "ibs": {
        "url": "https://raw.githubusercontent.com/eworx-org/iscoCrosswalks/master/data-raw/stata_dset/onetsoc_to_isco_cws_ibs.zip",
        "filename": "onetsoc_to_isco_cws_ibs.zip",
    },
}

IBS_SOURCE_REFERENCE = (
    "Hardy, Keister & Lewandowski (2018), IBS SOC 2010 to ISCO-08 crosswalk; "
    "original IBS package mirrored by eworx-org/iscoCrosswalks"
)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def download(url: str, destination: Path, refresh: bool = False) -> dict:
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists() and destination.stat().st_size > 100 and not refresh:
        return {
            "url": url,
            "path": str(destination),
            "bytes": destination.stat().st_size,
            "sha256": sha256_file(destination),
            "downloaded": False,
        }

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (compatible; Equitas research data preparation/1.0)",
            "Referer": "https://www.onetcenter.org/crosswalks.html",
            "Accept": "text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/zip,*/*",
        },
    )
    temporary = destination.with_suffix(destination.suffix + ".part")
    try:
        with urllib.request.urlopen(request, timeout=120) as response, temporary.open("wb") as output:
            if response.status != 200:
                raise RuntimeError(f"HTTP {response.status} downloading {url}")
            while True:
                block = response.read(1024 * 1024)
                if not block:
                    break
                output.write(block)
        if temporary.stat().st_size < 100:
            raise RuntimeError(f"Downloaded file is unexpectedly small: {url}")
        temporary.replace(destination)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise

    return {
        "url": url,
        "path": str(destination),
        "bytes": destination.stat().st_size,
        "sha256": sha256_file(destination),
        "downloaded": True,
    }


def key(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(value or "").strip().lower())


def find_header(headers: Iterable[object], candidates: Iterable[str]) -> str:
    by_key = {key(value): str(value) for value in headers}
    for candidate in candidates:
        actual = by_key.get(key(candidate))
        if actual is not None:
            return actual
    raise ValueError(
        "Could not find a required source column. "
        f"Expected one of {list(candidates)}; available columns: {list(headers)}"
    )


def read_onet_csv(source: Path, destination: Path) -> int:
    aliases = {
        "onet_soc_code": ("O*NET-SOC 2019 Code", "O*NET-SOC Code"),
        "onet_soc_title": ("O*NET-SOC 2019 Title", "O*NET-SOC Title"),
        "soc_2018_code": ("2018 SOC Code", "SOC 2018 Code"),
        "soc_2018_title": ("2018 SOC Title", "SOC 2018 Title"),
    }
    with source.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames:
            raise ValueError(f"O*NET CSV has no header: {source}")
        selected = {name: find_header(reader.fieldnames, names) for name, names in aliases.items()}
        rows = []
        for row in reader:
            values = {name: (row.get(column) or "").strip() for name, column in selected.items()}
            if not any(values.values()):
                continue
            if not values["onet_soc_code"] or not values["soc_2018_code"]:
                raise ValueError(f"O*NET crosswalk row has a missing code: {row}")
            rows.append(values)
    if len(rows) != 1016:
        raise ValueError(
            f"Expected the documented 1,016 O*NET-SOC 2019 rows, found {len(rows)}. "
            "Inspect the source release before proceeding."
        )
    write_csv(destination, list(aliases), rows)
    return len(rows)


def read_onet_xlsx(source: Path, destination: Path) -> int:
    try:
        from openpyxl import load_workbook
    except ImportError as exc:
        raise RuntimeError("Install data-preparation requirements: python -m pip install -r scripts/requirements-data.txt") from exc

    aliases = {
        "onet_soc_code": ("O*NET-SOC 2019 Code", "O*NET-SOC Code"),
        "onet_soc_title": ("O*NET-SOC 2019 Title", "O*NET-SOC Title"),
        "soc_2018_code": ("2018 SOC Code", "SOC 2018 Code"),
        "soc_2018_title": ("2018 SOC Title", "SOC 2018 Title"),
    }
    workbook = load_workbook(source, read_only=True, data_only=True)
    try:
        match = None
        for sheet in workbook.worksheets:
            for row_number, cells in enumerate(sheet.iter_rows(min_row=1, max_row=40, values_only=True), start=1):
                headers = [str(value).strip() if value is not None else "" for value in cells]
                try:
                    selected = {name: find_header(headers, names) for name, names in aliases.items()}
                except ValueError:
                    continue
                index = {header: i for i, header in enumerate(headers)}
                match = (sheet, row_number, {name: index[column] for name, column in selected.items()})
                break
            if match:
                break
        if not match:
            raise ValueError("Could not identify the O*NET-SOC 2019 and SOC 2018 code/title columns.")
        sheet, header_row, columns = match
        rows = []
        for values in sheet.iter_rows(min_row=header_row + 1, values_only=True):
            record = {
                name: code_from_cell(values[index] if index < len(values) else None)
                for name, index in columns.items()
            }
            if not any(record.values()):
                continue
            if not record["onet_soc_code"] or not record["soc_2018_code"]:
                raise ValueError(f"O*NET crosswalk row has a missing code: {record}")
            rows.append(record)
    finally:
        workbook.close()
    if len(rows) != 1016:
        raise ValueError(
            f"Expected the documented 1,016 O*NET-SOC 2019 rows, found {len(rows)}. "
            "Inspect the downloaded source release before proceeding."
        )
    write_csv(destination, list(aliases), rows)
    return len(rows)


def code_from_cell(value: object) -> str:
    if value is None:
        return ""
    return str(value).strip()


def read_bls_xlsx(source: Path, destination: Path) -> int:
    try:
        from openpyxl import load_workbook
    except ImportError as exc:
        raise RuntimeError("Install data-preparation requirements: python -m pip install -r scripts/requirements-data.txt") from exc

    aliases = {
        "soc_2010_code": ("2010 SOC Code", "SOC 2010 Code"),
        "soc_2010_title": ("2010 SOC Title", "SOC 2010 Title"),
        "soc_2018_code": ("2018 SOC Code", "SOC 2018 Code"),
        "soc_2018_title": ("2018 SOC Title", "SOC 2018 Title"),
    }
    workbook = load_workbook(source, read_only=True, data_only=True)
    try:
        match = None
        required = set(aliases)
        for sheet in workbook.worksheets:
            for row_number, cells in enumerate(sheet.iter_rows(min_row=1, max_row=40, values_only=True), start=1):
                headers = [str(value).strip() if value is not None else "" for value in cells]
                try:
                    selected = {name: find_header(headers, names) for name, names in aliases.items()}
                except ValueError:
                    continue
                index = {header: i for i, header in enumerate(headers)}
                match = (sheet, row_number, {name: index[column] for name, column in selected.items()})
                break
            if match:
                break
        if not match:
            raise ValueError("Could not identify the four SOC code/title columns in the BLS workbook.")
        sheet, header_row, columns = match
        rows = []
        for values in sheet.iter_rows(min_row=header_row + 1, values_only=True):
            record = {
                name: code_from_cell(values[index] if index < len(values) else None)
                for name, index in columns.items()
            }
            if not any(record.values()):
                continue
            if not record["soc_2010_code"] or not record["soc_2018_code"]:
                raise ValueError(f"BLS crosswalk row has a missing code: {record}")
            rows.append(record)
    finally:
        workbook.close()
    if not rows:
        raise ValueError("The BLS workbook contained no crosswalk data rows.")
    write_csv(destination, list(aliases), rows)
    return len(rows)


def normalize_soc10(value: object) -> str:
    text = str(value).strip()
    if text.endswith(".0"):
        text = text[:-2]
    digits = re.sub(r"[^0-9]", "", text)
    if len(digits) != 6:
        raise ValueError(f"Invalid SOC 2010 code in IBS data: {value!r}")
    return digits[:2] + "-" + digits[2:]


def normalize_isco08(value: object) -> str:
    text = str(value).strip()
    if text.endswith(".0"):
        text = text[:-2]
    digits = re.sub(r"[^0-9]", "", text)
    if not 1 <= len(digits) <= 4:
        raise ValueError(f"Invalid ISCO-08 code in IBS data: {value!r}")
    return digits.zfill(4)


def normalize_ibs_rows(rows: Iterable[Mapping[str, object]]) -> list[dict]:
    output = []
    seen = set()
    for row in rows:
        # The IBS Stata data and its published R mirror use these exact variables.
        soc = normalize_soc10(row.get("soc10", row.get("soc_2010_code", "")))
        isco = normalize_isco08(row.get("isco08", row.get("isco08_code", "")))
        pair = (soc, isco)
        if pair in seen:
            raise ValueError(f"Duplicate SOC 2010 / ISCO-08 pair in IBS data: {soc} -> {isco}")
        seen.add(pair)
        output.append({
            "soc_2010_code": soc,
            "soc_2010_title": "",
            "isco08_code": isco,
            "isco08_title": "",
            "relation": "source_defined",
            "partial": "",
            "source_reference": IBS_SOURCE_REFERENCE,
        })
    if not output:
        raise ValueError("IBS SOC 2010 to ISCO-08 dataset contains no mapping rows.")
    return output


def read_ibs_dta(source: Path, destination: Path) -> dict:
    try:
        import pandas as pd
    except ImportError as exc:
        raise RuntimeError("Install data-preparation requirements: python -m pip install -r scripts/requirements-data.txt") from exc

    frame = pd.read_stata(source, convert_categoricals=False)
    columns = {key(column): column for column in frame.columns}
    soc_col = columns.get("soc10") or columns.get("soc2010code")
    isco_col = columns.get("isco08") or columns.get("isco08code")
    if not soc_col or not isco_col:
        raise ValueError(
            "Unexpected IBS Stata schema. Expected variables soc10 and isco08; "
            f"found {list(frame.columns)}"
        )
    rows = normalize_ibs_rows(
        {"soc10": row[soc_col], "isco08": row[isco_col]}
        for _, row in frame.iterrows()
    )
    unique_soc = len({row["soc_2010_code"] for row in rows})
    unique_isco = len({row["isco08_code"] for row in rows})
    duplicate_paths = len(rows) - len({(row["soc_2010_code"], row["isco08_code"]) for row in rows})
    if duplicate_paths:
        raise ValueError(f"IBS DTA contains {duplicate_paths} duplicate mapping pairs.")
    write_csv(destination, list(rows[0]), rows)
    return {
        "rows": len(rows),
        "distinctSoc2010": unique_soc,
        "distinctIsco08UnitGroups": unique_isco,
        "notes": "Counts are diagnostics; all source pair rows are retained.",
    }


def write_csv(path: Path, headers: list[str], rows: Iterable[Mapping[str, object]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=headers, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def prepare(output_dir: Path, refresh: bool = False) -> dict:
    output_dir.mkdir(parents=True, exist_ok=True)
    downloaded = {}
    source_paths = {}
    for name, info in SOURCES.items():
        path = output_dir / info["filename"]
        try:
            downloaded[name] = download(info["url"], path, refresh)
        except Exception as exc:
            raise RuntimeError(f"{name.upper()} source download failed: {exc}") from exc
        source_paths[name] = path

    onet_csv = output_dir / "onet-soc2019-to-soc2018.csv"
    bls_csv = output_dir / "soc2010-to-soc2018.csv"
    ibs_csv = output_dir / "soc2010-to-isco08.csv"

    onet_count = read_onet_xlsx(source_paths["onet"], onet_csv)
    bls_count = read_bls_xlsx(source_paths["bls"], bls_csv)

    with zipfile.ZipFile(source_paths["ibs"]) as archive:
        candidates = [name for name in archive.namelist() if name.replace("\\", "/").lower().endswith("/soc10_isco08.dta") or name.replace("\\", "/").lower() == "soc10_isco08.dta"]
        if len(candidates) != 1:
            raise ValueError(
                "IBS source archive must contain exactly one soc10_isco08.dta; "
                f"found {candidates[:10]}"
            )
        dta_path = output_dir / "soc10_isco08.dta"
        dta_path.write_bytes(archive.read(candidates[0]))
    dta_source = {"archiveMember": candidates[0], "bytes": dta_path.stat().st_size, "sha256": sha256_file(dta_path)}

    ibs_counts = read_ibs_dta(dta_path, ibs_csv)
    result = {
        "schemaVersion": "equitas-occupation-crosswalk-source-manifest-v1",
        "sources": downloaded,
        "extractedSourceFiles": {"soc10_isco08.dta": dta_source},
        "normalizedOutputs": {
            "onet-soc2019-to-soc2018.csv": {"rows": onet_count, "sha256": sha256_file(onet_csv)},
            "soc2010-to-soc2018.csv": {"rows": bls_count, "sha256": sha256_file(bls_csv)},
            "soc2010-to-isco08.csv": {**ibs_counts, "sha256": sha256_file(ibs_csv)},
        },
        "warnings": [],
    }
    # These are published reference counts for the preserved IBS SOC10→ISCO08 table.
    # Report deviations rather than silently dropping rows or forcing expected totals.
    if ibs_counts["rows"] != 1131 or ibs_counts["distinctSoc2010"] != 839 or ibs_counts["distinctIsco08UnitGroups"] != 436:
        result["warnings"].append(
            "IBS counts differ from the published reference snapshot (1,131 pairs, "
            "839 SOC codes, 436 ISCO unit groups); inspect the downloaded source/version."
        )
    manifest = output_dir / "source-manifest.json"
    manifest.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return result


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Download and normalize Equitas occupation-crosswalk source files.")
    parser.add_argument("--output-dir", default=str(DEFAULT_OUTPUT), help="Directory for raw and normalized source files.")
    parser.add_argument("--refresh", action="store_true", help="Redownload source files even when cached copies exist.")
    args = parser.parse_args(argv)
    try:
        result = prepare(Path(args.output_dir).expanduser().resolve(), refresh=args.refresh)
    except Exception as exc:
        print(f"Occupation crosswalk source preparation failed: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result["normalizedOutputs"], indent=2))
    print(f"Saved source manifest: {Path(args.output_dir).expanduser().resolve() / 'source-manifest.json'}")
    for warning in result["warnings"]:
        print(f"WARNING: {warning}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
