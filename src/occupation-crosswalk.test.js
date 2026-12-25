import test from"node:test";import{parseArgs}from"../scripts/build-occupation-crosswalk.mjs";import assert from"node:assert/strict";import{buildOccupationCrosswalk,normalizeOnetSoc2018,normalizeSoc2018Soc2010,normalizeSoc2010Soc2018,normalizeSoc2010Isco08,validateOccupationCrosswalk}from"./occupation-crosswalk.js";
const a=normalizeOnetSoc2018([{onet_soc_code:"15-1252.00",soc_2018_code:"15-1252"},{onet_soc_code:"15-1252.01",soc_2018_code:"15-1252"}]),b=normalizeSoc2018Soc2010([{soc_2018_code:"15-1252",soc_2010_code:"15-1132#"},{soc_2018_code:"15-1252",soc_2010_code:"15-1133#"}]),c=normalizeSoc2010Isco08([{soc_2010_code:"15-1132",isco08_code:"2512"},{soc_2010_code:"15-1132",isco08_code:"2513"},{soc_2010_code:"15-1133",isco08_code:"2512"}]);
test("retains every many-to-many path without invented weights",()=>{const s=buildOccupationCrosswalk({onetToSoc2018:a,soc2018ToSoc2010:b,soc2010ToIsco08:c});assert.equal(s.paths.length,6);assert.equal(s.metadata.coverage.onetOccupationsWithAnyIsco08,2);assert.equal(s.metadata.coverage.distinctIsco08UnitGroups,2);assert.ok(s.paths.every(p=>p.confidence==="unassessed"&&p.weighting==="none"&&p.partial));assert.equal(validateOccupationCrosswalk(s).pathCount,6);});
test("reports unmatched mapping stages separately",()=>{const s=buildOccupationCrosswalk({onetToSoc2018:a,soc2018ToSoc2010:b,soc2010ToIsco08:[],onetOccupationCodes:["15-1252.00","15-1252.01","15-1252.02"]});assert.equal(s.metadata.unmatched.noOnetToSoc2018.length,1);assert.equal(s.metadata.unmatched.noSoc2010ToIsco08.length,4);});
test("reorients the official BLS Appendix A SOC 2010 to 2018 table and preserves split/merge markers",()=>{
 const rows=normalizeSoc2010Soc2018([
  {soc_2010_code:"25-4021",soc_2010_title:"Librarians",soc_2018_code:"25-4022",soc_2018_title:"Librarians and Media Collections Specialists (##)"},
  {soc_2010_code:"25-9011",soc_2010_title:"Audio-Visual and Multimedia Collections Specialists",soc_2018_code:"25-4022",soc_2018_title:"Librarians and Media Collections Specialists (##)"},
  {soc_2010_code:"11-2031",soc_2010_title:"Public Relations and Fundraising Managers (#)",soc_2018_code:"11-2032",soc_2018_title:"Public Relations Managers"},
  {soc_2010_code:"11-2031",soc_2010_title:"Public Relations and Fundraising Managers (#)",soc_2018_code:"11-2033",soc_2018_title:"Fundraising Managers"}
 ]);
 const merge=rows.find(r=>r.sourceCode==="25-4022"&&r.targetCode==="25-4021");
 const split=rows.find(r=>r.sourceCode==="11-2032"&&r.targetCode==="11-2031");
 assert.equal(merge.relation,"merge");assert.equal(merge.partial,true);
 assert.equal(split.relation,"split");assert.equal(split.partial,true);
 assert.ok(rows.every(r=>r.sourceReference.includes("Appendix A")));
});
test("keeps IBS partial-match status unknown when the source does not specify it",()=>{
 const rows=normalizeSoc2010Isco08([{soc_2010_code:"15-1252",isco08_code:"2512",relation:"source_defined",partial:""}]);
 assert.equal(rows[0].partial,null);
 assert.equal(rows[0].relation,"source_defined");
});
test("rejects malformed codes and duplicate mappings",()=>{assert.throws(()=>normalizeOnetSoc2018([{onet_soc_code:"bad",soc_2018_code:"15-1252"}]),/O\*NET-SOC code/);assert.throws(()=>normalizeSoc2010Isco08([{soc_2010_code:"15-1132",isco08_code:"2512"},{soc_2010_code:"15-1132",isco08_code:"2512"}]),/Duplicate/);});
test("rejects synthetic path weights",()=>{const s=buildOccupationCrosswalk({onetToSoc2018:a,soc2018ToSoc2010:b,soc2010ToIsco08:c});s.paths[0].weighting="0.5";assert.throws(()=>validateOccupationCrosswalk(s),/invent confidence or weights/);});
test("crosswalk CLI requires all source files and preserves output options",()=>{assert.throws(()=>parseArgs(["--onet-to-soc2018=a.csv"]),/All three/);const a=parseArgs(["--onet-to-soc2018=a.csv","--soc2018-to-soc2010=b.csv","--soc2010-to-isco08=c.csv","--output=out.json"]);assert.equal(a.onet,"a.csv");assert.equal(a.soc18,"b.csv");assert.equal(a.soc10,"c.csv");assert.equal(a.output,"out.json");const reverse=parseArgs(["--onet-to-soc2018=a.csv","--soc2010-to-soc2018=b.csv","--soc2010-to-isco08=c.csv"]);assert.equal(reverse.soc10to18,"b.csv");assert.throws(()=>parseArgs(["--onet-to-soc2018=a.csv","--soc2018-to-soc2010=b.csv","--soc2010-to-soc2018=c.csv","--soc2010-to-isco08=d.csv"]),/only one BLS/);});
