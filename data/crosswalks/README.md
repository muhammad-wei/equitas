# Occupational classification crosswalk inputs

Three versioned CSV inputs are required. The repository now includes a preparation script that downloads the source assets and writes normalized UTF-8 CSV files while preserving every mapping pair and all BLS #/## markers.

1. `onet-soc2019-to-soc2018.csv`: `onet_soc_code,onet_soc_title,soc_2018_code,soc_2018_title`. Source: [O*NET official crosswalk](https://www.onetcenter.org/taxonomy/2019/soc/2019_to_SOC_Crosswalk.xlsx).
2. BLS SOC transition input: use either `soc2018-to-soc2010.csv` (`soc_2018_code,soc_2018_title,soc_2010_code,soc_2010_title`) exported from Appendix B, or `soc2010-to-soc2018.csv` (`soc_2010_code,soc_2010_title,soc_2018_code,soc_2018_title`) exported from the official [BLS 2010-to-2018 XLSX](https://www.bls.gov/soc/2018/soc_2010_to_2018_crosswalk.xlsx) / Appendix A. With Appendix A the importer re-orients every pair to SOC 2018 → SOC 2010 while keeping each `#` / `##` marker attached to its original code/title, so split/merge annotations retain their meaning. Preserve every pair row and all markers.
3. `soc2010-to-isco08.csv`: `soc_2010_code,soc_2010_title,isco08_code,isco08_title,relation,partial,source_reference`. Source: Hardy, Keister & Lewandowski (2018), IBS SOC 2010 to ISCO-08 crosswalk. The downloadable Stata file is preserved in the public [iscoCrosswalks source repository](https://github.com/eworx-org/iscoCrosswalks/tree/master/data-raw/stata_dset/onetsoc_to_isco_cws_ibs). Preserve its original pair rows; do not pre-collapse. [IBS source](https://ibs.org.pl/en/resources/occupation-classifications-crosswalks-from-onet-soc-to-isco/).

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
