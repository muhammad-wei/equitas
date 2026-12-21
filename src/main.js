import * as THREE from "three";
import ThreeGlobe from "three-globe";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DEFAULTS, runSimulation, scenarioConfig, getLayerValue, BASE_YEAR, END_YEAR } from "./simulation.js";
import "./styles.css";

const $ = id => document.getElementById(id);
const state = { config: { ...DEFAULTS }, rows: [], referenceRows: [], referenceScenario: "baseline", year: BASE_YEAR, selected: "industrializing", layer: "population", playing: false, timer: null };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const layerNames = {
  population: "POPULATION INDEX", ai: "AI CAPABILITY INDEX",
  robotics: "ROBOTICS TASK PENETRATION", prosperity: "MEDIAN CONSUMPTION INDEX",
  inequality: "WEALTH CONCENTRATION PRESSURE", energy: "ENERGY PRESSURE",
  age: "AGE-DEPENDENCY RATIO", productivity: "PRODUCTIVITY INDEX"
};
const formatB = n => n.toFixed(2).replace(/0$/, "") + "B";
const pct = n => Math.round(n * 100) + "%";
const clamp = (n, lo=0, hi=1) => Math.max(lo, Math.min(hi,n));

const host = $("globe");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#091421");
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0, 4.15);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 2.35;
controls.maxDistance = 6.5;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.22;

scene.add(new THREE.AmbientLight(0x8ba9c4, 1.2));
const keyLight = new THREE.DirectionalLight(0xb7e3f4, 2.25);
keyLight.position.set(-3, 2, 4);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x3289ad, 22, 8);
rimLight.position.set(2, -1, -3);
scene.add(rimLight);

const earthGroup = new THREE.Group();
scene.add(earthGroup);

// Country polygons come from the Natural Earth-derived world-atlas 1:110m dataset.
// They provide recognizable coastlines and national boundaries, not subnational precision.
const countries = feature(worldAtlas, worldAtlas.objects.countries).features;
// ISO 3166-1 numeric codes are assigned to broad economic archetypes for
// contextual visualization only. This is a scenario classification, not measured
// country-level economic output, and unclassified countries remain neutral.
const ADVANCED_IDS = new Set([
  "036","040","056","100","191","196","203","208","233","246","250","276","300",
  "348","352","372","380","428","440","442","470","528","578","616","620","703",
  "705","724","752","756","826","840","392","410","554","702","784","682","376"
]);
const INDUSTRIALIZING_IDS = new Set([
  "012","032","076","152","170","188","214","218","222","320","340","484","591",
  "604","608","704","764","458","360","156","158","344","702","710","818","504",
  "764","792","764","144","586"
]);
const LABOR_ABUNDANT_IDS = new Set([
  "004","050","064","104","116","144","356","364","368","417","418","462","496",
  "524","586","608","762","795","860","024","108","120","140","148","174","178",
  "180","204","262","266","270","288","324","384","404","426","430","434","450",
  "454","466","478","480","508","516","562","566","646","686","694","706",
  "710","716","728","729","800","834","854","894"
]);
function countryRegion(country) {
  const id = String(country.id ?? "").padStart(3, "0");
  if (ADVANCED_IDS.has(id)) return "advanced";
  if (INDUSTRIALIZING_IDS.has(id)) return "industrializing";
  if (LABOR_ABUNDANT_IDS.has(id)) return "labor_abundant";
  return null;
}
for (const country of countries) {
  country.properties = { ...(country.properties || {}), equitasRegion: countryRegion(country) };
}

const globe = new ThreeGlobe()
  .showGlobe(true)
  .showAtmosphere(true)
  .atmosphereColor("#3d91b4")
  .atmosphereAltitude(0.105)
  .globeMaterial(new THREE.MeshPhongMaterial({ color: 0x102b3b, emissive: 0x061725, shininess: 18, specular: 0x244b61 }))
  .polygonsData(countries)
  .polygonCapColor(() => "#355d68")
  .polygonSideColor(() => "rgba(15,42,54,0.8)")
  .polygonStrokeColor(() => "rgba(146,190,196,0.52)")
  .polygonAltitude(0.004);
earthGroup.add(globe);

function seededRandom(seed) { let x=seed; return () => { x=(x*1664525+1013904223)%4294967296; return x/4294967296; }; }
const rand=seededRandom(41), starPositions=[];
for(let i=0;i<950;i++){const r=7+rand()*12,a=rand()*Math.PI*2,z=rand()*2-1,q=Math.sqrt(1-z*z);starPositions.push(r*q*Math.cos(a),r*z,r*q*Math.sin(a));}
const starGeo=new THREE.BufferGeometry();
starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x8ba9bd,size:.018,transparent:true,opacity:.65})));

const regions=[
  {id:"advanced",lat:39,lon:-98,color:0x78d5b8},
  {id:"industrializing",lat:31,lon:108,color:0x75b9eb},
  {id:"labor_abundant",lat:19,lon:78,color:0xe6b76d}
];
const markers=new Map();
function latLon(lat,lon,r=1.025){
  const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;
  return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
}
for(const region of regions){
  const point=latLon(region.lat,region.lon);
  const marker=new THREE.Mesh(new THREE.SphereGeometry(.025,18,14),new THREE.MeshBasicMaterial({color:region.color}));
  marker.position.copy(point);marker.userData.region=region.id;earthGroup.add(marker);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.034,.041,36),new THREE.MeshBasicMaterial({color:region.color,side:THREE.DoubleSide,transparent:true,opacity:.8}));
  ring.position.copy(point.clone().multiplyScalar(1.005));
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),point.clone().normalize());
  ring.userData.region=region.id;earthGroup.add(ring);
  markers.set(region.id,{marker,ring});
}

const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
renderer.domElement.addEventListener("click",event=>{
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(pointer,camera);
  const markerHits=raycaster.intersectObjects([...markers.values()].map(x=>x.marker));
  const globeHits=raycaster.intersectObject(globe,true);
  // Do not allow selecting a marker hidden on the far side of the planet.
  if(markerHits.length && (!globeHits.length || markerHits[0].distance < globeHits[0].distance)){
    selectRegion(markerHits[0].object.userData.region);
  }
});
function resize(){
  const width=host.clientWidth,height=host.clientHeight;
  if(!width||!height)return;
  camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height,false);
}
new ResizeObserver(resize).observe(host);resize();

function current(){return state.rows[state.year-BASE_YEAR];}
function updateGlobe(){
  const row=current();
  const regionById=Object.fromEntries(row.regions.map(r=>[r.id,r]));
  globe.polygonCapColor(country=>{
    const regionId=country.properties.equitasRegion;
    const region=regionById[regionId];
    if(!region)return "#243341";
    const value=getLayerValue(region,state.layer);
    const color=new THREE.Color().setHSL(.54-value*.42,.42,.22+value*.25);
    return "#"+color.getHexString();
  });
  for(const region of row.regions){
    const marker=markers.get(region.id).marker;
    const value=getLayerValue(region,state.layer);
    marker.material.color.setHSL(.53-value*.43,.58,.39+value*.24);
    marker.scale.setScalar(.82+value*.78);
  }
  $("globe-layer-name").textContent=layerNames[state.layer];
}
function animate(){
  requestAnimationFrame(animate);
  controls.update();
  for(const [id,marker] of markers){
    const active=id===state.selected;
    marker.ring.scale.setScalar(active?1.28:1);
    marker.ring.material.opacity = active ? 0.95 : 0.48;
  }
  renderer.render(scene,camera);
}
animate();

function updatePolicy(row){
  for(const [key,value] of [["redistribution",row.redistribution],["bargaining",row.bargaining],["legitimacy",row.legitimacy]]){
    $("policy-"+key).textContent=Math.round(value)+"%";
    $("bar-"+key).style.width=value+"%";
  }
  const event=row.redistribution>70
    ?"Redistribution capacity is high in this scenario; check whether household outcomes actually converge."
    :row.inequality>.66
      ?"Wealth concentration is elevated, increasing pressure for institutional change."
      :row.legitimacy<42
        ?"Institutional legitimacy is under significant stress."
        :row.robots>.55
          ?"High task automation is changing labor demand; re-employment and income allocation become decisive."
          :"Institutions are adapting gradually. No automatic transition to fair distribution is assumed.";
  $("policy-event").lastElementChild.textContent=event;
}
function updateRegion(){
  const region=current().regions.find(r=>r.id===state.selected);
  if(!region)return;
  $("region-name").textContent=region.name;
  $("region-description").textContent=region.description;
  $("region-pop").textContent=formatB(region.population);
  $("region-working").textContent=pct(region.workingAgeShare);
  $("region-dependency").textContent=Math.round(region.dependencyRatio*100)+"%";
  $("region-ai-access").textContent=pct(region.aiAccess);
  $("region-robots").textContent=pct(region.robots);
  $("region-prosperity").textContent=region.medianConsumptionIndex.toFixed(1);
  $("region-gdp").textContent=region.gdpPerCapita.toFixed(2);
  $("region-poverty").textContent=pct(region.povertyRate);
  $("region-employment").textContent=pct(region.employmentRatio);
  document.querySelectorAll(".region-option").forEach(button=>button.classList.toggle("active",button.dataset.region===state.selected));
}
function updateComposition(region){
  const sectorHost=$("sector-summary");
  sectorHost.replaceChildren();
  for(const sector of region.sectors){
    const row=document.createElement("div");
    row.className="sector-row";
    const name=document.createElement("span");
    name.className="sector-name";
    name.textContent=sector.name;
    const detail=document.createElement("span");
    detail.className="sector-detail";
    detail.textContent=(sector.automationAdoption*100).toFixed(0)+"% automated · "+(sector.outputShare*100).toFixed(0)+"% output";
    const bar=document.createElement("div");
    bar.className="sector-bar";
    const fill=document.createElement("i");
    fill.style.width=(sector.automationAdoption*100)+"%";
    bar.append(fill);
    row.append(name,detail,bar);
    sectorHost.append(row);
  }
  const householdHost=$("household-summary");
  householdHost.replaceChildren();
  for(const group of region.households){
    const row=document.createElement("div");
    row.className="household-row";
    const name=document.createElement("span");
    name.textContent=group.name;
    const detail=document.createElement("strong");
    detail.textContent=group.consumptionIndex.toFixed(1)+" · "+(group.populationShare*100).toFixed(0)+"%";
    row.append(name,detail);
    householdHost.append(row);
  }
}
function updateEvolutionChart(){
  const variables=[
    {key:"ai",label:"A · AI capability",value:row=>row.ai,color:"series-a"},
    {key:"robots",label:"R · Task automation",value:row=>row.robots,color:"series-r"},
    {key:"distribution",label:"D · Labor-share proxy",value:row=>row.laborShare,color:"series-d"},
    {key:"population",label:"P · Population",value:row=>row.population,color:"series-p"},
    {key:"productivity",label:"Q · Productivity",value:row=>row.productivity,color:"series-q"},
    {key:"consumption",label:"C · Median consumption",value:row=>row.medianConsumptionIndex,color:"series-c"},
    {key:"institutions",label:"I · Legitimacy",value:row=>row.legitimacy,color:"series-i"}
  ];
  const width=900,height=230,left=12,right=12,top=12,bottom=16;
  const plotWidth=width-left-right,plotHeight=height-top-bottom;
  const xAt=index=>left+(index/Math.max(1,state.rows.length-1))*plotWidth;
  const legend=$("evolution-legend");
  legend.replaceChildren();
  const svg=$("evolution-chart");
  const parts=[
    '<title>Normalized trajectories for the seven Equitas system variables</title>',
    '<line class="chart-grid" x1="'+left+'" y1="'+(top+plotHeight*.25)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.25)+'"></line>',
    '<line class="chart-grid" x1="'+left+'" y1="'+(top+plotHeight*.5)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.5)+'"></line>',
    '<line class="chart-grid" x1="'+left+'" y1="'+(top+plotHeight*.75)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.75)+'"></line>'
  ];
  for(const variable of variables){
    const values=state.rows.map(variable.value);
    const min=Math.min(...values),max=Math.max(...values);
    const normalize=value=>(max-min)<1e-9?0.5:(value-min)/(max-min);
    const points=values.map((value,index)=>[xAt(index),top+plotHeight*(1-normalize(value))]);
    const path=points.map((point,index)=>(index===0?"M":"L")+point[0].toFixed(2)+" "+point[1].toFixed(2)).join(" ");
    parts.push('<path class="chart-series '+variable.color+'" d="'+path+'"></path>');
    const selected=points[state.year-BASE_YEAR];
    parts.push('<circle class="chart-point '+variable.color+'" cx="'+selected[0]+'" cy="'+selected[1]+'" r="3.4"><title>'+variable.label+': '+values[state.year-BASE_YEAR].toFixed(3)+'</title></circle>');
    const item=document.createElement("span");
    item.className="legend-item "+variable.color;
    item.textContent=variable.label;
    legend.append(item);
  }
  const selectedX=xAt(state.year-BASE_YEAR);
  parts.push('<line class="chart-cursor" x1="'+selectedX+'" y1="'+top+'" x2="'+selectedX+'" y2="'+(top+plotHeight)+'"></line>');
  svg.innerHTML=parts.join("");
  $("chart-year").textContent=state.year;
}
function updateComparison(row){
  const reference=state.referenceRows[state.year-BASE_YEAR];
  const presetNames={
    baseline:"Institutional inertia",redistribution:"Strong redistribution",
    socialized:"Socialized automation gains",population_decline:"Population decline",
    concentrated:"Decline + automation + concentration",shared_decline:"Decline + automation + shared gains",
    boycott_exit:"Boycott and capital exit",agi_concentrated:"Concentrated AGI ownership",
    agi_shared:"Shared AGI governance",energy_constraints:"Energy and resource constraints",
    policy_capture:"Political capture and policy lag",underconsumption:"Productivity surplus / underconsumption",
    strong_demand:"Strong demand feedback",weak_demand:"Weak demand feedback"
  };
  $("active-case-name").textContent=presetNames[state.config.scenario]+" · current controls";
  $("reference-case-name").textContent=presetNames[state.referenceScenario];
  const metrics=[
    {name:"Median consumption index",active:row.medianConsumptionIndex,reference:reference.medianConsumptionIndex,digits:1,unit:"",direction:1},
    {name:"Bottom 20% consumption",active:row.bottom20Consumption,reference:reference.bottom20Consumption,digits:1,unit:"",direction:1},
    {name:"Poverty proxy",active:row.povertyRate*100,reference:reference.povertyRate*100,digits:1,valueUnit:"%",unit:" pp",direction:-1},
    {name:"Employment rate",active:row.employmentRate*100,reference:reference.employmentRate*100,digits:1,valueUnit:"%",unit:" pp",direction:1},
    {name:"Labor share",active:row.laborShare*100,reference:reference.laborShare*100,digits:1,valueUnit:"%",unit:" pp",direction:1},
    {name:"Institutional legitimacy",active:row.legitimacy,reference:reference.legitimacy,digits:1,valueUnit:"%",unit:" pp",direction:1},
    {name:"Energy pressure",active:row.energyPressure*100,reference:reference.energyPressure*100,digits:1,valueUnit:"%",unit:" pp",direction:-1}
  ];
  const host=$("comparison-summary");
  host.replaceChildren();
  const header=document.createElement("div");
  header.className="comparison-row comparison-header";
  for(const label of ["Outcome","Active","Reference","Δ vs reference"]){
    const cell=document.createElement("span");cell.textContent=label;header.append(cell);
  }
  host.append(header);
  for(const metric of metrics){
    const delta=metric.active-metric.reference;
    const rowNode=document.createElement("div");
    rowNode.className="comparison-row";
    const name=document.createElement("span");name.className="comparison-metric";name.textContent=metric.name;
    const active=document.createElement("strong");active.textContent=metric.active.toFixed(metric.digits)+(metric.valueUnit||"");
    const ref=document.createElement("span");ref.textContent=metric.reference.toFixed(metric.digits)+(metric.valueUnit||"");
    const change=document.createElement("strong");
    change.textContent=(delta>0?"+":"")+delta.toFixed(metric.digits)+metric.unit;
    change.className="comparison-delta "+(Math.abs(delta)<1e-8?"neutral":delta*metric.direction>=0?"favorable":"unfavorable");
    rowNode.append(name,active,ref,change);host.append(rowNode);
  }
}
function render(){
  const row=current(),base=state.rows[0];
  $("model-year").textContent=row.year;
  $("globe-year").textContent=row.year;
  $("year").value=row.year;
  $("population-total").textContent=formatB(row.population);
  $("population-change").textContent=(row.population-base.population>=0?"+":"")+(row.population-base.population).toFixed(2)+"B vs 2025";
  $("ai-total").textContent=row.ai.toFixed(2)+"×";
  $("ai-change").textContent="Frontier capability index";
  $("robotics-total").textContent=pct(row.robots);
  $("robotics-change").textContent="Weighted sector task adoption";
  $("consumption-total").textContent=row.medianConsumptionIndex.toFixed(1);
  $("consumption-change").textContent="Median household consumption · index";
  $("bottom20-total").textContent=row.bottom20Consumption.toFixed(1);
  $("bottom20-change").textContent="Bottom quintile consumption · index";
  $("poverty-total").textContent=pct(row.povertyRate);
  $("poverty-change").textContent="Below illustrative threshold";
  $("employment-total").textContent=pct(row.employmentRate);
  $("employment-change").textContent="Employment / modeled labor supply";
  $("energy-total").textContent=pct(row.energyPressure);
  $("energy-change").textContent="Demand pressure on available supply";
  updateRegion();
  updatePolicy(row);
  updateComposition(row.regions.find(r=>r.id===state.selected));
  updateEvolutionChart();
  updateComparison(row);
  updateGlobe();
}
function selectRegion(id){state.selected=id;updateRegion();updateComposition(current().regions.find(r=>r.id===id));}

function setConfigFromControls(){
  const numericKeys=Object.keys(DEFAULTS).filter(key=>key!=="scenario");
  state.config={scenario:$("scenario").value};
  for(const key of numericKeys){
    const id=key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());
    const control=$(id);
    if(!control) throw new Error("Missing simulation control: "+id);
    state.config[key]=Number(control.value);
  }
  const displays={
    "ai-growth-value":state.config.aiGrowth.toFixed(1)+"% / yr",
    "robotics-value":state.config.robotics.toFixed(1)+"% / yr",
    "redistribution-value":Math.round(state.config.redistribution)+" / 100",
    "bargaining-value":Math.round(state.config.bargaining)+" / 100",
    "fertility-value":(state.config.fertility<0?"−":"+")+Math.abs(state.config.fertility).toFixed(1)+"‰",
    "migration-value":(state.config.migration<0?"−":"+")+Math.abs(state.config.migration).toFixed(1)+"‰",
    "task-substitution-value":state.config.taskSubstitution.toFixed(2),
    "capital-tax-value":state.config.capitalTax+"%",
    "inheritance-tax-value":state.config.inheritanceTax+"%",
    "ubi-value":state.config.ubi+"% GDP",
    "consumption-propensity-value":state.config.consumptionPropensity+"%",
    "public-services-value":state.config.publicServices+"% GDP",
    "employee-ownership-value":state.config.employeeOwnership+"%",
    "capital-mobility-value":state.config.capitalMobility+"%",
    "institutional-lag-value":state.config.institutionalLag+" years",
    "energy-constraint-value":state.config.energyConstraint+"%",
    "lobbying-intensity-value":state.config.lobbyingIntensity+"%",
    "demand-feedback-value":state.config.demandFeedback+"%"
  };
  for(const [id,value] of Object.entries(displays))$(id).textContent=value;
  state.rows=runSimulation(state.config);
  state.year=Math.min(state.year,END_YEAR);
  render();
}
function csvCell(value){
  const text=String(value ?? "");
  return '"' + text.replaceAll('"','""') + '"';
}
function exportCSV(){
  const fields=["simulation_id","scenario_id","run_id","year","region_id","sector_id","agent_group_id","variable_name","value","unit","data_source","variable_class","uncertainty","parameter_snapshot"];
  const scenarioId=state.config.scenario;
  const simulationId="equitas-"+scenarioId+"-"+BASE_YEAR+"-"+END_YEAR;
  const parameterSnapshot=JSON.stringify(state.config);
  const rows=[fields.join(",")];
  const append=(year,region,variable,value,unit,regionId=region.id,sectorId="",groupId="",variableClass="endogenous")=>{
    rows.push([
      simulationId,scenarioId,simulationId+"-"+year,year,regionId,sectorId,groupId,
      variable,value,unit,"synthetic-model",variableClass,"not-quantified",parameterSnapshot
    ].map(csvCell).join(","));
  };
  for(const yearRow of state.rows){
    for(const metric of [
      ["births",yearRow.flows.births,"billions"],
      ["deaths",yearRow.flows.deaths,"billions"],
      ["net_migration",yearRow.flows.netMigration,"billions"]
    ]){
      rows.push([simulationId,scenarioId,simulationId+"-"+yearRow.year,yearRow.year,"global","","",metric[0],metric[1],metric[2],"synthetic-model","derived","not-quantified",parameterSnapshot].map(csvCell).join(","));
    }
    for(const region of yearRow.regions){
      const metrics={
        population:[region.population,"billions"],
        working_age_population:[region.age.working,"billions"],
        children_population:[region.age.children,"billions"],
        older_population:[region.age.older,"billions"],
        ai_capability:[region.ai,"relative-index"],
        ai_access:[region.aiAccess,"0-1"],
        robotics_task_adoption:[region.robots,"0-1"],
        productivity:[region.productivity,"relative-index"],
        gdp:[region.gdp,"synthetic-output-index"],
        gdp_per_capita:[region.gdpPerCapita,"synthetic-output-index-per-person"],
        median_consumption:[region.medianConsumption,"synthetic-consumption-index"],
        bottom_20_consumption:[region.bottom20Consumption,"synthetic-consumption-index"],
        poverty_rate:[region.povertyRate,"share"],
        employment_rate:[region.employmentRatio,"share"],
        unemployment_rate:[region.unemploymentRate,"share"],
        labor_share:[region.laborShare,"share"],
        capital_concentration:[region.capitalConcentration,"0-1"],
        employee_ownership:[region.employeeOwnership,"percent"],
        public_ownership:[region.publicOwnership,"percent"],
        private_ownership:[region.privateOwnership,"percent"],
        investment:[region.investment,"synthetic-output-index"],
        aggregate_demand:[region.aggregateDemand,"synthetic-output-index"],
        fiscal_balance:[region.fiscalBalance,"synthetic-output-index"],
        public_debt:[region.debt,"synthetic-output-index"],
        energy_demand:[region.energyDemand,"synthetic-energy-index"],
        energy_supply:[region.energySupply,"synthetic-energy-index"],
        energy_pressure:[region.energy,"0-1"],
        dependency_ratio:[region.dependencyRatio,"ratio"],
        legitimacy:[region.legitimacy,"percent"],
        redistribution_capacity:[region.redistribution,"percent"],
        bargaining_power:[region.bargaining,"percent"]
      };
      for(const [name,[value,unit]] of Object.entries(metrics))append(yearRow.year,region,name,value,unit);
      for(const sector of region.sectors){
        append(yearRow.year,region,"sector_output",sector.output,"synthetic-output-index",region.id,sector.id);
        append(yearRow.year,region,"sector_automation_adoption",sector.automationAdoption,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_technical_feasibility",sector.technicalFeasibility,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_energy_use",sector.energyUse,"synthetic-energy-index",region.id,sector.id);
        append(yearRow.year,region,"sector_capital_stock",sector.capitalStock,"synthetic-capital-index",region.id,sector.id);
      }
      for(const group of region.households){
        append(yearRow.year,region,"household_income_per_person",group.incomeIndex,"synthetic-income-index",region.id,"",group.id);
        append(yearRow.year,region,"household_disposable_income_per_person",group.disposableIncomeIndex,"synthetic-income-index",region.id,"",group.id);
        append(yearRow.year,region,"household_consumption_per_person",group.consumptionIndex,"synthetic-consumption-index",region.id,"",group.id);
        append(yearRow.year,region,"household_service_access",group.serviceAccess,"share",region.id,"",group.id);
      }
    }
  }
  const blob=new Blob(["\uFEFF"+rows.join("\n")],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=simulationId+".csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
function stop(){
  state.playing=false;clearInterval(state.timer);state.timer=null;
  $("play").textContent="▶ Play evolution";
}
function play(){
  if(state.playing){stop();return;}
  if(state.year>=END_YEAR)state.year=BASE_YEAR;
  state.playing=true;$("play").textContent="Ⅱ Pause";
  state.timer=setInterval(()=>{
    if(state.year>=END_YEAR){stop();return;}
    state.year++;render();
  },reduceMotion?900:420);
}
const controlIds=Object.keys(DEFAULTS).filter(key=>key!=="scenario").map(key=>key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase()));
for(const id of controlIds)$(id).addEventListener("input",setConfigFromControls);
$("scenario").addEventListener("change",()=>{
  const preset=scenarioConfig($("scenario").value);
  for(const [key,value] of Object.entries(preset)){
    const id=key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());
    if($(id))$(id).value=value;
  }
  setConfigFromControls();
});
$("layer").addEventListener("change",event=>{state.layer=event.target.value;updateGlobe();});
$("year").addEventListener("input",event=>{stop();state.year=+event.target.value;render();});
$("play").addEventListener("click",play);
$("export-csv").addEventListener("click",exportCSV);
$("compare-scenario").addEventListener("change",event=>{
  state.referenceScenario=event.target.value;
  state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario));
  render();
});
$("step-back").addEventListener("click",()=>{stop();state.year=Math.max(BASE_YEAR,state.year-1);render();});
$("step-forward").addEventListener("click",()=>{stop();state.year=Math.min(END_YEAR,state.year+1);render();});
document.querySelectorAll(".region-option").forEach(button=>button.addEventListener("click",()=>selectRegion(button.dataset.region)));
$("reset").addEventListener("click",()=>{
  stop();$("scenario").value="baseline";
  for(const [key,value] of Object.entries(DEFAULTS)){
    const id=key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());
    if($(id))$(id).value=value;
  }
  state.year=BASE_YEAR;
  state.referenceScenario="baseline";
  $("compare-scenario").value="baseline";
  state.referenceRows=runSimulation(scenarioConfig("baseline"));
  setConfigFromControls();
});
state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario));
state.rows=runSimulation(state.config);render();
