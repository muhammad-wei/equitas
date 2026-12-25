# Occupational classification crosswalk inputs

Three versioned CSV inputs are required. The repository now includes a preparation script that downloads the source assets and writes normalized UTF-8 CSV files while preserving every mapping pair and all BLS #/## markers.

1. `onet-soc2019-to-soc2018.csv`: `onet_soc_code,onet_soc_title,soc_2018_code,soc_2018_title`. Source: [O*NET official 1,016-row XLSX](https://www.onetcenter.org/taxonomy/2019/soc/2019_to_SOC_Crosswalk.xlsx?fmt=xlsx).
2. BLS SOC transition input: use either `soc2018-to-soc2010.csv` (`soc_2018_code,soc_2018_title,soc_2010_code,soc_2010_title`) exported from Appendix B, or `soc2010-to-soc2018.csv` (`soc_2010_code,soc_2010_title,soc_2018_code,soc_2018_title`) exported from the official [BLS 2010-to-2018 XLSX](https://www.bls.gov/soc/2018/soc_2010_to_2018_crosswalk.xlsx) / Appendix A. With Appendix A the importer re-orients every pair to SOC 2018 → SOC 2010 while keeping each `#` / `##` marker attached to its original code/title, so split/merge annotations retain their meaning. Preserve every pair row and all markers.
3. `soc2010-to-isco08.csv`: `soc_2010_code,soc_2010_title,isco08_code,isco08_title,relation,partial,source_reference`. Source: Hardy, Keister & Lewandowski (2018), IBS SOC 2010 to ISCO-08 crosswalk. The downloadable Stata file is preserved in the public [iscoCrosswalks source repository](https://github.com/eworx-org/iscoCrosswalks/tree/master/data-raw/stata_dset/onetsoc_to_isco_cws_ibs). Preserve its original pair rows; do not pre-collapse. [IBS source](https://ibs.org.pl/en/resources/occupation-classifications-crosswalks-from-onet-soc-to-isco/).

## Automated source preparation

Requirements: Python 3.10 or newer. From the Equitas repository root:

```bash
python3 -m venv .venv-data
source .venv-data/bin/activate
python -m pip install -r scripts/requirements-data.txt
python scripts/prepare-occupation-crosswalk-sources.py
```

The script downloads the official O*NET-SOC 2019 → SOC 2018 XLSX, the BLS SOC 2010 → SOC 2018 XLSX, and the IBS `soc10_isco08.dta` mapping file from the public `iscoCrosswalks` source archive. The latter is an IBS data file preserved by the package maintainers, and its IBS provenance is retained in every row and in the manifest. The script converts numeric Stata codes to text while preserving leading zeroes and retains every pair. Since the IBS file does not define a partial-match flag, `partial` is left blank/unknown rather than fabricated as false.

Outputs are written to `data/raw/occupation-crosswalk-sources/`, which is ignored by Git. `source-manifest.json` records all source URLs, byte counts, SHA-256 hashes and normalized row counts. The expected IBS reference diagnostics are 1,131 pairs, 839 SOC 2010 codes and 436 ISCO-08 unit groups; deviations are reported as warnings for inspection, not silently forced.

After source preparation, build the mapping. To include the distinct occupations present in the O*NET 31.1 task snapshot as the coverage denominator, first fetch it:

```bash
npm run data:fetch:onet
```

The O*NET task snapshot is optional. If you do not download it, omit the final `--onet-snapshot=...` argument from the build command; the denominator will then use the 1,016 occupations in the O*NET-SOC 2019 crosswalk.

```bash
npm run data:build:occupation-crosswalk -- \\
  --onet-to-soc2018=data/raw/occupation-crosswalk-sources/onet-soc2019-to-soc2018.csv \\
  --soc2010-to-soc2018=data/raw/occupation-crosswalk-sources/soc2010-to-soc2018.csv \\
  --soc2010-to-isco08=data/raw/occupation-crosswalk-sources/soc2010-to-isco08.csv \\
  --onet-snapshot=data/raw/onet-31.1-task-evidence.json
```

The O*NET task snapshot is optional; omit the final argument when it is not available. Raw downloads and normalized CSVs remain local and are not committed.

Build:

```bash
npm run data:build:occupation-crosswalk -- \
  --onet-to-soc2018=data/raw/onet-soc2019-to-soc2018.csv \
  --soc2010-to-soc2018=data/raw/soc2010-to-soc2018.csv \
  --soc2010-to-isco08=data/raw/soc2010-to-isco08.csv \
  --onet-snapshot=data/raw/onet-31.1-task-evidence.json
```

The O*NET snapshot is optional; if supplied, its distinct occupation codes define the coverage denominator. All valid mapping paths are retained. No confidence probabilities or weights are invented; every path is labelled `unassessed` and `none`. Missing mappings are reported by stage. Path counts are not employment shares, and multiple paths must not be used to average O*NET ratings or infer global occupation composition. Output metadata includes raw input hashes. The bridge is a separate research artifact, not automatically joined to ILOSTAT or simulator parameters.

The BLS also publishes an ISCO-08 to SOC 2010 crosswalk; that is a different classification bridge and is not silently reversed as if it were an equivalent correspondence. The Appendix A/B direction choice above is different: both are the BLS-authored SOC 2010 ↔ SOC 2018 revision pair tables. Sources: [O*NET](https://www.onetcenter.org/crosswalks.html), [BLS 2018 SOC Manual](https://www.bls.gov/soc/2018/soc_2018_manual.pdf), [BLS 2010 crosswalks](https://www.bls.gov/soc/soccrosswalks.htm), [IBS](https://ibs.org.pl/en/resources/occupation-classifications-crosswalks-from-onet-soc-to-isco/).
