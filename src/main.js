import * as THREE from "three";
import ThreeGlobe from "three-globe";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DEFAULTS, runSimulation, scenarioConfig, getLayerValue, BASE_YEAR, END_YEAR } from "./simulation.js";
import { validateWdiSnapshot, verifyWdiSnapshotChecksum, buildCalibratedRegionSeeds, buildIncomeGroupMap, validateWppAgeSexSnapshot, verifyWppAgeSexSnapshotChecksum } from "./calibration.js";
import { runHistoricalDemographicBacktest } from "./demographic-validation.js";
import { evaluateScenarioPresets, runParameterUncertainty } from "./experiments.js";
import isoNumericToAlpha3 from "./iso-numeric-to-alpha3.json";
import {
  drawEarthTexture, drawCloudTexture, EARTH_TEXTURE_WIDTH, EARTH_TEXTURE_HEIGHT
} from "./earth-texture.js";
import "./styles.css";

const $ = id => document.getElementById(id);
const state = {
  config: { ...DEFAULTS }, rows: [], referenceRows: [], referenceScenario: "baseline",
  year: BASE_YEAR, selected: "industrializing", layer: "population", playing: false,
  timer: null, calibrationBundle: null, pendingCalibrationBundle: null, pendingWppSnapshot: null,
  incomeGroupByNumericId: null, paretoResults: null, uncertaintyResults: null
};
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
scene.background = new THREE.Color("#030813");
const camera = new THREE.PerspectiveCamera(38, 1, 1, 2600);
const cameraOrbitDistance = 3.65;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 135;
controls.maxDistance = 650;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.22;

scene.add(new THREE.AmbientLight(0x8ba9c4, 0.78));
scene.add(new THREE.HemisphereLight(0x79b8d7, 0x09111c, 0.38));
const keyLight = new THREE.DirectionalLight(0xffe5c6, 2.15);
keyLight.position.set(-3, 2, 4);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x327da7, 0.42);
fillLight.position.set(4, -1, -4);
scene.add(fillLight);

const earthGroup = new THREE.Group();
scene.add(earthGroup);

const earthTextureCanvas = document.createElement("canvas");
earthTextureCanvas.width = EARTH_TEXTURE_WIDTH;
earthTextureCanvas.height = EARTH_TEXTURE_HEIGHT;
const earthTextureContext = earthTextureCanvas.getContext("2d", { alpha: false });
if (!earthTextureContext) throw new Error("Equitas could not create the Earth texture canvas.");
const earthTexture = new THREE.CanvasTexture(earthTextureCanvas);
earthTexture.colorSpace = THREE.SRGBColorSpace;
earthTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const cloudTextureCanvas = document.createElement("canvas");
cloudTextureCanvas.width = EARTH_TEXTURE_WIDTH;
cloudTextureCanvas.height = EARTH_TEXTURE_HEIGHT;
const cloudTextureContext = cloudTextureCanvas.getContext("2d");
if (!cloudTextureContext) throw new Error("Equitas could not create the cloud texture canvas.");
drawCloudTexture(cloudTextureContext, { width: EARTH_TEXTURE_WIDTH, height: EARTH_TEXTURE_HEIGHT });
const cloudTexture = new THREE.CanvasTexture(cloudTextureCanvas);
cloudTexture.colorSpace = THREE.SRGBColorSpace;
cloudTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

// Country polygons come from the Natural Earth-derived world-atlas 1:110m dataset.
// They provide recognizable coastlines and national boundaries, not subnational precision.
const countries = feature(worldAtlas, worldAtlas.objects.countries).features;
// Country polygons stay neutral until a source snapshot supplies an explicit
// country income-group classification. This prevents a hand-curated guess from
// being presented as geographic economic evidence.
function countryRegion(country) {
  const id = String(country.id ?? "").padStart(3, "0");
  return state.incomeGroupByNumericId?.[id] ?? null;
}
for (const country of countries) {
  country.properties = { ...(country.properties || {}), equitasRegion: countryRegion(country) };
}

const globe = new ThreeGlobe()
  .showGlobe(true)
  .showAtmosphere(true)
  .atmosphereColor("#55a7d0")
  .atmosphereAltitude(0.105)
  .globeMaterial(new THREE.MeshPhongMaterial({
    map: earthTexture,
    color: 0xffffff,
    emissive: 0x04111a,
    shininess: 24,
    specular: 0x366a85
  }))
  .polygonsData(countries)
  .polygonCapColor(() => "#668b77")
  .polygonSideColor(() => "rgba(15,42,54,0.8)")
  .polygonStrokeColor(() => "rgba(190,218,202,0.72)")
  .polygonAltitude(0.004);
const GLOBE_RADIUS = globe.getGlobeRadius();
camera.position.set(0, 0, GLOBE_RADIUS * cameraOrbitDistance);
controls.minDistance = GLOBE_RADIUS * 1.35;
controls.maxDistance = GLOBE_RADIUS * 6.5;
earthGroup.add(globe);
const cloudLayer = new THREE.Mesh(
  new THREE.SphereGeometry(GLOBE_RADIUS * 1.014, 80, 80),
  new THREE.MeshBasicMaterial({
    map: cloudTexture,
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    side: THREE.FrontSide
  })
);
cloudLayer.renderOrder = 2;
earthGroup.add(cloudLayer);
globe.setPointOfView(camera);
controls.addEventListener("change", () => globe.setPointOfView(camera));

function seededRandom(seed) { let x=seed; return () => { x=(x*1664525+1013904223)%4294967296; return x/4294967296; }; }
const rand=seededRandom(41), starPositions=[];
for(let i=0;i<1400;i++){const r=GLOBE_RADIUS*(7+rand()*12),a=rand()*Math.PI*2,z=rand()*2-1,q=Math.sqrt(1-z*z);starPositions.push(r*q*Math.cos(a),r*z,r*q*Math.sin(a));}
const starGeo=new THREE.BufferGeometry();
starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xa8c6dc,size:1.8,transparent:true,opacity:.68})));

const regions=[
  {id:"advanced",lat:39,lon:-98,color:0x78d5b8},
  {id:"industrializing",lat:31,lon:108,color:0x75b9eb},
  {id:"labor_abundant",lat:19,lon:78,color:0xe6b76d}
];
const markers=new Map();
function latLon(lat,lon,r=GLOBE_RADIUS*1.025){
  const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;
  return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
}
for(const region of regions){
  const point=latLon(region.lat,region.lon);
  const marker=new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS*.025,18,14),new THREE.MeshBasicMaterial({color:region.color}));
  marker.position.copy(point);marker.userData.region=region.id;earthGroup.add(marker);
  const ring=new THREE.Mesh(new THREE.RingGeometry(GLOBE_RADIUS*.034,GLOBE_RADIUS*.041,36),new THREE.MeshBasicMaterial({color:region.color,side:THREE.DoubleSide,transparent:true,opacity:.8}));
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
  const countryColor=country=>{
    const regionId=country.properties.equitasRegion;
    const region=regionById[regionId];
    if(!region)return "#668b77";
    const value=getLayerValue(region,state.layer);
    const color=new THREE.Color().setHSL(.54-value*.42,.56,.31+value*.16);
    return "#"+color.getHexString();
  };
  drawEarthTexture(earthTextureContext,countries,{
    width:EARTH_TEXTURE_WIDTH,
    height:EARTH_TEXTURE_HEIGHT,
    colorForCountry:countryColor
  });
  earthTexture.needsUpdate=true;
  globe.polygonCapColor(countryColor);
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
  if (!reduceMotion) cloudLayer.rotation.y += 0.000035;
  for(const [id,marker] of markers){
    const active=id===state.selected;
    marker.ring.scale.setScalar(active?1.28:1);
    marker.ring.material.opacity = active ? 0.95 : 0.48;
  }
  renderer.render(scene,camera);
}
animate();

function updatePolicy(row,region){
  for(const [key,value] of [["redistribution",row.redistribution],["bargaining",row.bargaining],["legitimacy",row.legitimacy]]){
    $("policy-"+key).textContent=Math.round(value)+"%";
    $("bar-"+key).style.width=value+"%";
  }
  const government=region?.agents?.government;
  $("policy-change-probability").textContent=government?pct(government.policyChangeProbability):"—";
  $("policy-implementation-probability").textContent=government?pct(government.policyImplementationProbability):"—";
  $("policy-implementation-state").textContent=government
    ?pct(government.announcedPolicy)+" / "+pct(government.implementedPolicy)
    :"—";
  $("policy-implementation-backlog").textContent=government?pct(government.implementationBacklog):"—";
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
function updateLaborMarket(region){
  const market=region?.laborMarket;
  const host=$("labor-market-summary");
  host.replaceChildren();
  $("labor-market-employment").textContent=market?pct(market.employmentRate):"—";
  $("labor-market-vacancy").textContent=market?pct(market.vacancyRate):"—";
  $("labor-market-wage").textContent=market?market.wageIndex.toFixed(2)+" / 1.00":"—";
  $("labor-market-regional-employment").textContent=region?pct(region.employmentRatio):"—";
  $("labor-market-job-to-job").textContent=market?pct(market.jobToJobTransitionRate):"—";
  $("labor-market-cross-sector").textContent=market?pct(market.crossSectorTransitionRate):"—";
  $("labor-market-transition-cost").textContent=market?market.averageTransitionCost.toFixed(3):"—";
  $("labor-market-task-displacement").textContent=region?.agentSummary
    ?pct(region.agentSummary.workerEffectiveTaskDisplacement):"—";
  $("labor-market-human-complementarity").textContent=region?.agentSummary
    ?pct(region.agentSummary.workerHumanComplementarity):"—";
  if(!region)return;
  for(const sector of region.sectors){
    const row=document.createElement("div");
    row.className="sector-row";
    const name=document.createElement("span");
    name.className="sector-name";
    name.textContent=sector.name;
    const detail=document.createElement("span");
    detail.className="sector-detail";
    const taskProfile=market?.sectors?.[sector.id];
    detail.textContent=pct(sector.employmentRate)+" employed · "+pct(sector.vacancyRate)+
      " vacant · "+(taskProfile?.occupationLabel ?? "role proxy")+
      " · displacement "+(taskProfile?pct(taskProfile.averageTaskDisplacement):"—")+
      " · mobility in/out "+(taskProfile
        ? pct(taskProfile.crossSectorInflowMass / Math.max(1e-12, taskProfile.supply))
        : "—")+
      "/"+(taskProfile
        ? pct(taskProfile.crossSectorOutflowMass / Math.max(1e-12, taskProfile.supply))
        : "—");
    const bar=document.createElement("div");
    bar.className="sector-bar";
    const fill=document.createElement("i");
    fill.style.width=(sector.employmentRate*100).toFixed(1)+"%";
    bar.append(fill);
    row.append(name,detail,bar);
    host.append(row);
  }
}
function updateHouseholdFinance(region){
  const finance=region?.householdFinance;
  $("household-finance-net-worth").textContent=finance?finance.averageNetWorth.toFixed(2):"—";
  $("household-finance-assets").textContent=finance?finance.averageAssets.toFixed(2):"—";
  $("household-finance-debt").textContent=finance?finance.averageDebt.toFixed(2):"—";
  $("household-finance-leverage").textContent=finance?pct(finance.debtToAssets):"—";
  $("household-finance-saving").textContent=finance?finance.averageSavingsFlow.toFixed(2):"—";
  $("household-finance-mortgage").textContent=finance
    ?finance.averageMortgageOriginations.toFixed(2)+" / "+finance.averagePrincipalRepayment.toFixed(2)
    :"—";
}
function updateFirmFinance(region){
  const finance=region?.firmFinance;
  $("firm-finance-count").textContent=finance?String(finance.activeFirmCount):"—";
  $("firm-finance-debt").textContent=finance?(finance.debtToAssets*100).toFixed(1)+"%":"—";
  $("firm-finance-leverage").textContent=finance?finance.averageLeverage.toFixed(2)+"×":"—";
  $("firm-finance-risk").textContent=finance?pct(finance.averageDefaultRisk):"—";
  $("firm-finance-credit").textContent=finance?pct(finance.creditCapacity):"—";
  $("firm-finance-events").textContent=finance?finance.entriesThisYear+" / "+finance.defaultsThisYear:"—";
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
function updateAgePyramid(region){
  const host=$("age-pyramid-chart");
  const status=$("age-pyramid-status");
  const year=$("age-pyramid-year");
  host.replaceChildren();
  if(!region || !Array.isArray(region.ageBands) || region.ageBands.length!==21){
    year.textContent="WPP DATA REQUIRED";
    status.textContent="Detailed male/female cohorts are unavailable. Load a UN WPP 2024 age-sex snapshot in the calibration panel, then apply it with WDI.";
    return;
  }
  const ageYear=region.calibration ? region.calibration.ageStructureYear : null;
  const isHistorical=Number(ageYear)<=2023;
  year.textContent=(ageYear ? ageYear : "WPP")+" · "+(isHistorical?"HISTORICAL ESTIMATE":"PROJECTION");
  status.textContent="21 five-year cohorts · model year "+current().year+
    " · scaled to the WDI population total. Bars share one scale within this archetype.";
  const maximum=Math.max(1e-12,...region.ageBands.flatMap(band=>[band.male,band.female]));
  for(const band of [...region.ageBands].reverse()){
    const row=document.createElement("div");
    row.className="age-pyramid-row";
    const label=document.createElement("span");
    label.className="age-pyramid-label";
    label.textContent=band.ageGroupStart===100?"100+":band.ageGroupStart+"–"+(band.ageGroupStart+4);
    const maleTrack=document.createElement("div");
    maleTrack.className="age-pyramid-track age-pyramid-male";
    const male=document.createElement("i");
    male.style.width=(band.male/maximum*100).toFixed(2)+"%";
    maleTrack.append(male);
    const femaleTrack=document.createElement("div");
    femaleTrack.className="age-pyramid-track age-pyramid-female";
    const female=document.createElement("i");
    female.style.width=(band.female/maximum*100).toFixed(2)+"%";
    femaleTrack.append(female);
    row.title=label.textContent+" · male "+formatB(band.male)+" · female "+formatB(band.female);
    row.append(label,maleTrack,femaleTrack);
    host.append(row);
  }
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
  const referenceRow=state.referenceRows[state.year-BASE_YEAR];
  const referenceRegion=referenceRow?.regions.find(item=>item.id===region.id);
  for(const group of region.households){
    const row=document.createElement("div");
    row.className="household-row";
    const main=document.createElement("div");
    main.className="household-row-main";
    const name=document.createElement("span");
    name.textContent=group.name;
    const detail=document.createElement("strong");
    const shortfall=Math.max(0,region.povertyThreshold-group.consumptionIndex)/region.povertyThreshold;
    const povertyLabel=shortfall>0 ? " · "+pct(shortfall)+" below threshold" : " · above threshold";
    detail.textContent=group.consumptionIndex.toFixed(1)+" consumption · "+pct(group.employmentRate)+" employed"+povertyLabel+" · NW "+(Number.isFinite(group.netWorth)?group.netWorth.toFixed(1):"—")+" · debt/assets "+(Number.isFinite(group.debtToAssets)?pct(group.debtToAssets):"—");
    main.append(name,detail);
    row.append(main);
    const referenceGroup=referenceRegion?.households.find(item=>item.id===group.id);
    if(referenceGroup){
      const comparison=document.createElement("small");
      comparison.className="household-row-comparison";
      const consumptionDelta=group.consumptionIndex-referenceGroup.consumptionIndex;
      const employmentDelta=group.employmentRate-referenceGroup.employmentRate;
      const signed=value=>(value>0?"+":"")+value.toFixed(1);
      comparison.textContent="vs "+state.referenceScenario+" · consumption "+signed(consumptionDelta)+" · employment "+signed(employmentDelta*100)+" pp";
      comparison.classList.toggle("favorable",consumptionDelta>1e-8);
      comparison.classList.toggle("unfavorable",consumptionDelta< -1e-8);
      row.append(comparison);
    }
    householdHost.append(row);
  }
}
function updateEvolutionChart(){
  const variables=[
    {key:"ai",label:"A · AI capability",value:row=>row.ai,format:value=>value.toFixed(2)+"×",color:"series-a"},
    {key:"robots",label:"R · Task automation",value:row=>row.robots,format:pct,color:"series-r"},
    {key:"distribution",label:"D · Labor-share proxy",value:row=>row.laborShare,format:pct,color:"series-d"},
    {key:"population",label:"P · Population",value:row=>row.population,format:formatB,color:"series-p"},
    {key:"productivity",label:"Q · Productivity",value:row=>row.productivity,format:value=>value.toFixed(2)+"×",color:"series-q"},
    {key:"consumption",label:"C · Median consumption",value:row=>row.medianConsumptionIndex,format:value=>value.toFixed(1),color:"series-c"},
    {key:"poverty",label:"V · Poverty gap",value:row=>row.povertyGap,format:pct,color:"series-v"},
    {key:"institutions",label:"I · Legitimacy",value:row=>row.legitimacy,format:value=>value.toFixed(0)+"%",color:"series-i"}
  ];
  const width=900,height=250,left=48,right=12,top=18,bottom=18;
  const plotWidth=width-left-right,plotHeight=height-top-bottom;
  const xAt=index=>left+(index/Math.max(1,state.rows.length-1))*plotWidth;
  const legend=$("evolution-legend");
  legend.replaceChildren();
  const svg=$("evolution-chart");
  const tick=(fraction,label)=>'<text class="chart-tick-label" x="5" y="'+(top+plotHeight*fraction+3)+'">'+label+'</text>'+
    '<line class="chart-grid" x1="'+left+'" y1="'+(top+plotHeight*fraction)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*fraction)+'"></line>';
  const parts=[
    '<title>Each variable independently normalized to its own range between 2025 and 2075</title>',
    tick(0,"100"),
    tick(.5,"50"),
    tick(1,"0")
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
    const currentValue=values[state.year-BASE_YEAR];
    item.textContent=variable.label+" · "+variable.format(currentValue);
    item.title=variable.label+" at "+state.year+": "+variable.format(currentValue);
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
  for(const label of ["Outcome","Active","Base","Δ"]){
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
  $("poverty-total").textContent=pct(row.povertyGap);
  $("poverty-change").textContent="Poverty gap · headcount "+pct(row.povertyRate)+" · threshold "+row.povertyThreshold;
  $("employment-total").textContent=pct(row.employmentRate);
  $("employment-change").textContent="Employment / modeled labor supply";
  $("energy-total").textContent=pct(row.energyPressure);
  $("energy-change").textContent="Demand pressure on available supply";
  updateRegion();
  const selectedRegion=row.regions.find(r=>r.id===state.selected);
  updateAgePyramid(selectedRegion);
  updatePolicy(row,selectedRegion);
  updateLaborMarket(selectedRegion);
  updateFirmFinance(selectedRegion);
  updateHouseholdFinance(selectedRegion);
  updateComposition(selectedRegion);
  updateEvolutionChart();
  updateComparison(row);
  updateGlobe();
}
function selectRegion(id){
  state.selected=id;
  const row=current();
  const region=row.regions.find(r=>r.id===id);
  updateRegion();
  updateAgePyramid(region);
  updatePolicy(row,region);
  updateLaborMarket(region);
  updateFirmFinance(region);
  updateHouseholdFinance(region);
  updateComposition(region);
}

function setInsightTab(tabId){
  const buttons=[...document.querySelectorAll("[data-insight-tab]")];
  const panels=[...document.querySelectorAll(".insight-tab-panel")];
  for(const button of buttons){
    const active=button.dataset.insightTab===tabId;
    button.setAttribute("aria-selected",String(active));
    button.tabIndex=active?0:-1;
  }
  for(const panel of panels)panel.hidden=panel.id!=="panel-"+tabId;
}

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
  state.rows=runSimulation(state.config,{regionSeeds:state.calibrationBundle?.regionSeeds});
  state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario),{regionSeeds:state.calibrationBundle?.regionSeeds});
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
  const parameterSnapshot=JSON.stringify({
    config:state.config,
    calibration:state.calibrationBundle?.metadata || null
  });
  const dataSource=state.calibrationBundle
    ? (state.calibrationBundle.metadata.wpp
      ? "World Bank WDI + UN WPP age structure + Equitas synthetic mechanisms"
      : "World Bank WDI + Equitas synthetic mechanisms")
    : "synthetic-model";
  const uncertaintyLabel=state.calibrationBundle
    ? "parameter-uncertainty-not-quantified"
    : "not-quantified";
  const rows=[fields.join(",")];
  const append=(year,region,variable,value,unit,regionId=region.id,sectorId="",groupId="",variableClass="endogenous")=>{
    rows.push([
      simulationId,scenarioId,simulationId+"-"+year,year,regionId,sectorId,groupId,
      variable,value,unit,dataSource,variableClass,uncertaintyLabel,parameterSnapshot
    ].map(csvCell).join(","));
  };
  for(const yearRow of state.rows){
    for(const metric of [
      ["births",yearRow.flows.births,"billions"],
      ["deaths",yearRow.flows.deaths,"billions"],
      ["net_migration",yearRow.flows.netMigration,"billions"],
      ["poverty_threshold",yearRow.povertyThreshold,"synthetic-consumption-index"],
      ["poverty_rate",yearRow.povertyRate,"population-share"],
      ["poverty_gap",yearRow.povertyGap,"normalized-shortfall-share"]
    ]){
      rows.push([simulationId,scenarioId,simulationId+"-"+yearRow.year,yearRow.year,"global","","",metric[0],metric[1],metric[2],dataSource,"derived",uncertaintyLabel,parameterSnapshot].map(csvCell).join(","));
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
        poverty_gap:[region.povertyGap,"normalized-shortfall-share"],
        employment_rate:[region.employmentRatio,"share"],
        unemployment_rate:[region.unemploymentRate,"share"],
        labor_share:[region.laborShare,"share"],
        labor_share_target:[region.laborShareTarget,"share"],
        labor_market_employment_rate:[region.laborMarket?.employmentRate ?? "","share"],
        labor_market_vacancy_rate:[region.laborMarket?.vacancyRate ?? "","share"],
        labor_market_wage_index:[region.laborMarket?.wageIndex ?? "","0-1"],
        labor_market_job_to_job_transition_rate:[region.laborMarket?.jobToJobTransitionRate ?? "","share-of-continuing-employed-worker-representatives"],
        firm_active_count:[region.firmFinance?.activeFirmCount ?? "","representative-firms"],
        firm_entries_this_year:[region.firmFinance?.entriesThisYear ?? "","representative-firms"],
        firm_defaults_this_year:[region.firmFinance?.defaultsThisYear ?? "","representative-firms"],
        firm_average_leverage:[region.firmFinance?.averageLeverage ?? "","ratio"],
        firm_debt_to_assets:[region.firmFinance?.debtToAssets ?? "","share"],
        firm_cash_to_assets:[region.firmFinance?.cashToAssets ?? "","share"],
        firm_average_default_risk:[region.firmFinance?.averageDefaultRisk ?? "","share"],
        firm_average_financial_capacity:[region.firmFinance?.averageFinancialCapacity ?? "","share"],
        firm_credit_capacity:[region.firmFinance?.creditCapacity ?? "","share"],
        firm_loan_loss_rate:[region.firmFinance?.loanLossRate ?? "","share"],
        firm_default_loss:[region.firmFinance?.defaultLoss ?? "","synthetic-capital-index"],
        household_average_liquid_assets:[region.householdFinance?.averageLiquidAssets ?? "","synthetic-asset-index-per-person"],
        household_average_housing_assets:[region.householdFinance?.averageHousingAssets ?? "","synthetic-asset-index-per-person"],
        household_average_assets:[region.householdFinance?.averageAssets ?? "","synthetic-asset-index-per-person"],
        household_average_debt:[region.householdFinance?.averageDebt ?? "","synthetic-debt-index-per-person"],
        household_average_net_worth:[region.householdFinance?.averageNetWorth ?? "","synthetic-net-worth-index-per-person"],
        household_debt_to_assets:[region.householdFinance?.debtToAssets ?? "","share"],
        household_annual_savings:[region.householdFinance?.averageSavingsFlow ?? "","synthetic-income-index-per-person"],
        household_mortgage_originations:[region.householdFinance?.averageMortgageOriginations ?? "","synthetic-debt-index-per-person"],
        household_principal_repayment:[region.householdFinance?.averagePrincipalRepayment ?? "","synthetic-debt-index-per-person"],
        household_interest_income:[region.householdFinance?.averageInterestIncome ?? "","synthetic-income-index-per-person"],
        household_interest_expense:[region.householdFinance?.averageInterestExpense ?? "","synthetic-income-index-per-person"],
        household_debt_service_ratio:[region.householdFinance?.debtServiceRatio ?? "","share"],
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
        bargaining_power:[region.bargaining,"percent"],
        agent_household_mpc:[region.agentSummary?.householdMpc ?? "","share"],
        agent_labor_participation:[region.agentSummary?.laborParticipation ?? "","share"],
        agent_firm_automation:[region.agentSummary?.firmAutomation ?? "","share"],
        agent_firm_retained_earnings:[region.agentSummary?.firmRetention ?? "","share"],
        agent_capital_exit_pressure:[region.agentSummary?.capitalExitPressure ?? "","share"],
        agent_lobbying_pressure:[region.agentSummary?.lobbyingPressure ?? "","share"],
        agent_bargaining_power:[region.agentSummary?.bargainingPower ?? "","share"],
        agent_government_legitimacy:[region.agentSummary?.governmentLegitimacy ?? "","share"],
        agent_credit_capacity:[region.agentSummary?.creditCapacity ?? "","share"],
        agent_worker_skill:[region.agentSummary?.workerSkill ?? "","share"],
        agent_worker_displacement:[region.agentSummary?.displacement ?? "","share"],
        agent_worker_employment_rate:[region.agentSummary?.workerEmploymentRate ?? "","share"],
        agent_worker_vacancy_rate:[region.agentSummary?.workerVacancyRate ?? "","share"],
        agent_worker_job_to_job_transition_rate:[region.agentSummary?.workerJobToJobTransitionRate ?? "","share"],
        agent_worker_cross_sector_transition_rate:[region.agentSummary?.workerCrossSectorTransitionRate ?? "","share"],
        agent_worker_cross_sector_transition_mass:[region.agentSummary?.workerCrossSectorTransitionMass ?? "","regional-worker-mass"],
        agent_worker_average_transition_cost:[region.agentSummary?.workerAverageTransitionCost ?? "","synthetic-transition-cost-index"],
        agent_worker_ai_task_exposure:[region.agentSummary?.workerAiTaskExposure ?? "","synthetic-task-exposure-index"],
        agent_worker_robot_task_exposure:[region.agentSummary?.workerRobotTaskExposure ?? "","synthetic-task-exposure-index"],
        agent_worker_human_complementarity:[region.agentSummary?.workerHumanComplementarity ?? "","synthetic-task-complementarity-index"],
        agent_worker_gross_task_displacement:[region.agentSummary?.workerGrossTaskDisplacement ?? "","synthetic-displacement-index"],
        agent_worker_effective_task_displacement:[region.agentSummary?.workerEffectiveTaskDisplacement ?? "","synthetic-displacement-index"],
        agent_worker_search_intensity:[region.agentSummary?.workerSearchIntensity ?? "","share"],
        agent_policy_crisis:[region.agentSummary?.policyCrisis ?? "","share"],
        agent_policy_coalition_support:[region.agentSummary?.coalitionSupport ?? "","share"],
        agent_policy_implementation_cost:[region.agentSummary?.implementationCost ?? "","share"],
        agent_policy_change_probability:[region.agentSummary?.policyChangeProbability ?? "","share"],
        agent_policy_implementation_probability:[region.agentSummary?.policyImplementationProbability ?? "","share"],
        agent_policy_announced_level:[region.agentSummary?.announcedPolicy ?? "","share"],
        agent_policy_implemented_level:[region.agentSummary?.implementedPolicy ?? "","share"],
        agent_policy_backlog:[region.agentSummary?.implementationBacklog ?? "","share"],
        agent_group_employment_low_wealth:[region.agentSummary?.groupEmploymentLowWealth ?? "","share"],
        agent_group_employment_workers:[region.agentSummary?.groupEmploymentWorkers ?? "","share"],
        agent_group_employment_middle:[region.agentSummary?.groupEmploymentMiddle ?? "","share"],
        agent_group_employment_owners:[region.agentSummary?.groupEmploymentOwners ?? "","share"],
        agent_household_training:[region.agentSummary?.householdTraining ?? "","share"],
        agent_household_political_participation:[region.agentSummary?.householdPoliticalParticipation ?? "","share"],
        agent_firm_productivity:[region.agentSummary?.firmProductivity ?? "","relative-index"],
        agent_firm_labor_demand:[region.agentSummary?.firmLaborDemand ?? "","share"],
        agent_firm_research_investment:[region.agentSummary?.firmResearchInvestment ?? "","share"],
        agent_worker_wage_index:[region.agentSummary?.workerWageIndex ?? "","relative-index"],
        agent_owner_relocation:[region.agentSummary?.ownerRelocation ?? "","share"]
      };
      for(const [name,[value,unit]] of Object.entries(metrics))append(yearRow.year,region,name,value,unit);
      if(region.calibration){
        append(yearRow.year,region,"calibration_year",region.calibration.year,"year");
        append(yearRow.year,region,"calibrated_gdp_per_capita_2015_usd",region.calibration.gdpPerCapita2015Usd,"2015-US-dollars-per-person");
        append(yearRow.year,region,"calibration_birth_rate",region.birthRate,"births-per-1000");
        append(yearRow.year,region,"calibration_mortality_scale",region.mortalityScale,"relative-scale");
        append(yearRow.year,region,"calibration_energy_use_per_capita",region.calibration.energyUsePerCapita ?? "","kg-oil-equivalent-per-person");
      }
      for(const household of region.agents?.households ?? []){
        const householdMetrics={
          liquid_assets:[household.liquidAssets,"synthetic-asset-index"],
          housing_assets:[household.housingAssets,"synthetic-asset-index"],
          housing_debt:[household.housingDebt,"synthetic-debt-index"],
          consumer_debt:[household.consumerDebt,"synthetic-debt-index"],
          total_assets:[household.totalAssets,"synthetic-asset-index"],
          total_debt:[household.totalDebt,"synthetic-debt-index"],
          net_worth:[household.netWorth,"synthetic-net-worth-index"],
          debt_to_assets:[household.debtToAssets,"share"],
          income:[household.income,"synthetic-income-index"],
          disposable_income:[household.disposableIncome,"synthetic-income-index"],
          consumption:[household.consumption,"synthetic-consumption-index"],
          savings_flow:[household.savingsFlow,"synthetic-income-index"],
          mortgage_origination:[household.mortgageOrigination,"synthetic-debt-index"],
          principal_repayment:[household.principalRepayment,"synthetic-debt-index"],
          debt_service:[household.debtService,"synthetic-income-index"],
          net_worth_change:[household.netWorthChange,"synthetic-net-worth-index"]
        };
        for(const [name,[value,unit]] of Object.entries(householdMetrics)){
          append(yearRow.year,region,"household_"+name,value,unit,region.id,"",household.id);
        }
      }
      for(const firm of region.agents?.firms ?? []){
        const firmMetrics={
          market_share:[firm.marketShare,"share"],
          capital_stock:[firm.capitalStock,"synthetic-capital-index"],
          cash:[firm.cash,"synthetic-capital-index"],
          debt:[firm.debt,"synthetic-capital-index"],
          equity:[firm.equity,"synthetic-capital-index"],
          leverage:[firm.leverage,"ratio"],
          operating_margin:[firm.operatingMargin,"share"],
          interest_rate:[firm.interestRate,"annual-rate"],
          default_risk:[firm.defaultRisk,"share"],
          financial_capacity:[firm.financialCapacity,"share"],
          retained_earnings:[firm.retainedEarnings,"share"],
          research_investment:[firm.researchInvestment,"share"],
          labor_demand:[firm.laborDemand,"relative-index"],
          automation:[firm.automation,"share"]
        };
        for(const [name,[value,unit]] of Object.entries(firmMetrics)){
          append(yearRow.year,region,"firm_"+name,value,unit,region.id,firm.sectorId,firm.id);
        }
      }
      for(const sector of region.sectors){
        append(yearRow.year,region,"sector_output",sector.output,"synthetic-output-index",region.id,sector.id);
        append(yearRow.year,region,"sector_automation_adoption",sector.automationAdoption,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_employment_rate",sector.employmentRate,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_labor_fulfillment",sector.laborFulfillmentRate,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_job_vacancy_rate",sector.vacancyRate,"share",region.id,sector.id);
        const taskProfile=region.laborMarket?.sectors?.[sector.id];
        if(taskProfile){
          append(yearRow.year,region,"sector_cross_sector_inflow_mass",taskProfile.crossSectorInflowMass,"regional-worker-mass",region.id,sector.id);
          append(yearRow.year,region,"sector_cross_sector_outflow_mass",taskProfile.crossSectorOutflowMass,"regional-worker-mass",region.id,sector.id);
          append(yearRow.year,region,"sector_average_transition_cost",taskProfile.averageTransitionCost,"synthetic-transition-cost-index",region.id,sector.id);
          append(yearRow.year,region,"sector_occupation_profile",taskProfile.occupationId,"synthetic-role-proxy",region.id,sector.id);
          append(yearRow.year,region,"sector_occupation_label",taskProfile.occupationLabel,"synthetic-role-proxy-label",region.id,sector.id);
          append(yearRow.year,region,"sector_ai_task_exposure",taskProfile.averageAiTaskExposure,"synthetic-task-exposure-index",region.id,sector.id);
          append(yearRow.year,region,"sector_robot_task_exposure",taskProfile.averageRobotTaskExposure,"synthetic-task-exposure-index",region.id,sector.id);
          append(yearRow.year,region,"sector_human_complementarity",taskProfile.averageHumanComplementarity,"synthetic-task-complementarity-index",region.id,sector.id);
          append(yearRow.year,region,"sector_gross_task_displacement",taskProfile.averageGrossTaskDisplacement,"synthetic-displacement-index",region.id,sector.id);
          append(yearRow.year,region,"sector_effective_task_displacement",taskProfile.averageTaskDisplacement,"synthetic-displacement-index",region.id,sector.id);
        }
        append(yearRow.year,region,"sector_technical_feasibility",sector.technicalFeasibility,"share",region.id,sector.id);
        append(yearRow.year,region,"sector_energy_use",sector.energyUse,"synthetic-energy-index",region.id,sector.id);
        append(yearRow.year,region,"sector_capital_stock",sector.capitalStock,"synthetic-capital-index",region.id,sector.id);
      }
      for(const [flow,mass] of Object.entries(region.laborMarket?.crossSectorFlows ?? {})){
        append(yearRow.year,region,"cross_sector_worker_flow",mass,"regional-worker-mass",region.id,flow);
      }
      for(const group of region.households){
        append(yearRow.year,region,"household_income_per_person",group.incomeIndex,"synthetic-income-index",region.id,"",group.id);
        append(yearRow.year,region,"household_disposable_income_per_person",group.disposableIncomeIndex,"synthetic-income-index",region.id,"",group.id);
        append(yearRow.year,region,"household_consumption_per_person",group.consumptionIndex,"synthetic-consumption-index",region.id,"",group.id);
        append(yearRow.year,region,"household_service_access",group.serviceAccess,"share",region.id,"",group.id);
        append(yearRow.year,region,"household_employment_rate",group.employmentRate,"share",region.id,"",group.id);
        append(yearRow.year,region,"household_labor_income_share",group.laborIncomeShare,"share",region.id,"",group.id);
        append(yearRow.year,region,"household_wage_index",group.wageIndex,"relative-index",region.id,"",group.id);
        append(yearRow.year,region,"household_job_to_job_transition_rate",region.laborMarket?.groupJobToJobTransitionRates?.[group.id] ?? "","share-of-continuing-employed-worker-representatives",region.id,"",group.id);
        append(yearRow.year,region,"household_cross_sector_transition_rate",region.laborMarket?.groupCrossSectorTransitionRates?.[group.id] ?? "","share-of-group-worker-mass",region.id,"",group.id);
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
const presetLabels=Object.fromEntries(
  [...$("scenario").options].map(option=>[option.value,option.textContent.trim()])
);
function calibratedSeedOptions(){
  return {regionSeeds:state.calibrationBundle?.regionSeeds};
}
function applyIncomeMapToGlobe(incomeMap){
  const numericMap={};
  for(const [numeric,iso3] of Object.entries(isoNumericToAlpha3)){
    if(incomeMap[iso3])numericMap[numeric]=incomeMap[iso3];
  }
  state.incomeGroupByNumericId=numericMap;
  for(const country of countries){
    const numeric=String(country.id ?? "").padStart(3,"0");
    country.properties={...(country.properties||{}),equitasRegion:numericMap[numeric]||null};
  }
  globe.polygonsData(countries);
}
function clearIncomeMapFromGlobe(){
  state.incomeGroupByNumericId=null;
  for(const country of countries){
    country.properties={...(country.properties||{}),equitasRegion:countryRegion(country)};
  }
  globe.polygonsData(countries);
}
function updateCalibrationStatus(message,kind="info"){
  const node=$("calibration-status");
  node.textContent=message;
  node.dataset.state=kind;
}
function renderWppAgeComparison(bundle,mode="staged"){
  const node=$("wpp-age-comparison");
  if(!node)return;
  node.replaceChildren();
  if(!bundle?.metadata?.wpp)return;

  const heading=document.createElement("div");
  heading.className="wpp-comparison-heading";
  heading.textContent=(mode==="applied"?"APPLIED":"STAGED")+" COHORT SHARES · WPP VS WDI";
  node.append(heading);

  const table=document.createElement("table");
  table.className="wpp-comparison-table";
  const head=document.createElement("thead");
  const headerRow=document.createElement("tr");
  for(const label of ["Archetype","0–14","15–64","65+","WPP coverage"]){
    const cell=document.createElement("th");
    cell.textContent=label;
    headerRow.append(cell);
  }
  head.append(headerRow);
  table.append(head);

  const body=document.createElement("tbody");
  for(const seed of bundle.regionSeeds){
    const row=document.createElement("tr");
    const name=document.createElement("th");
    name.scope="row";
    name.textContent=seed.name;
    row.append(name);
    for(const cohort of ["children","working","older"]){
      const cell=document.createElement("td");
      const wppShare=seed.population>0?100*seed.age[cohort]/seed.population:0;
      const wdiShare=seed.calibration.wdiAgeShares?.[cohort];
      const delta=Number.isFinite(wdiShare)?100*(wppShare/100-wdiShare):null;
      cell.textContent=Number.isFinite(delta)
        ? wppShare.toFixed(1)+"% · WDI "+(100*wdiShare).toFixed(1)+"% · Δ "+(delta>=0?"+":"")+delta.toFixed(1)+" pp"
        : wppShare.toFixed(1)+"% · WDI —";
      row.append(cell);
    }
    const coverage=document.createElement("td");
    coverage.textContent=(100*seed.calibration.ageStructureCoverage).toFixed(1)+"% ("+
      seed.calibration.wppCoveredCountries+"/"+seed.calibration.wppTotalCountries+")";
    row.append(coverage);
    body.append(row);
  }
  table.append(body);
  node.append(table);
  const note=document.createElement("p");
  note.className="wpp-comparison-note";
  note.textContent="WPP shares are applied to WDI population totals. WDI percentages are shown as a comparison only; Δ is WPP minus WDI in percentage points.";
  node.append(note);
}
function renderHistoricalDemographicBacktest(dataset){
  const status=$("demographic-backtest-status");
  const host=$("demographic-backtest-results");
  if(!status||!host)return;
  host.replaceChildren();
  if(!dataset){
    status.textContent="Load a multi-year World Bank WDI snapshot (at least six annual observations) to run this diagnostic.";
    status.dataset.state="";
    return;
  }
  try{
    const result=runHistoricalDemographicBacktest(dataset,{minCoverage:.80});
    status.textContent=
      result.fromYear+"–"+result.toYear+" · "+result.regions.length+
      " income archetypes · overall mean absolute population error "+
      result.overall.meanAbsoluteErrorPercent.toFixed(2)+"%. "+
      "Observed population minus projection remains a combined migration/statistical-revision residual.";
    status.dataset.state="success";
    const table=document.createElement("table");
    table.className="demographic-backtest-table";
    const head=document.createElement("thead");
    const header=document.createElement("tr");
    for(const label of ["Archetype","Final projection error","Mean absolute error","RMSE"]){
      const cell=document.createElement("th");
      cell.textContent=label;
      header.append(cell);
    }
    head.append(header);
    table.append(head);
    const body=document.createElement("tbody");
    for(const region of result.regions){
      const row=document.createElement("tr");
      const name=document.createElement("th");
      name.scope="row";
      name.textContent=region.label;
      row.append(name);
      const values=[
        (region.finalProjectedErrorPercent>0?"+":"")+region.finalProjectedErrorPercent.toFixed(2)+"%",
        region.meanAbsoluteErrorPercent.toFixed(2)+"%",
        region.rootMeanSquaredErrorPercent.toFixed(2)+"%"
      ];
      for(const value of values){
        const cell=document.createElement("td");
        cell.textContent=value;
        row.append(cell);
      }
      body.append(row);
    }
    table.append(body);
    host.append(table);
    const note=document.createElement("p");
    note.className="demographic-backtest-note";
    note.textContent="Uses observed births/deaths from the prior year to advance population; no migration is fitted or added. Country groups follow the snapshot's current income classification for the entire backtest. This checks demographic accounting only, not the AI/automation/economic model.";
    host.append(note);
  }catch(error){
    status.textContent="Historical backtest unavailable: "+error.message;
    status.dataset.state="error";
  }
}
function rebuildPendingCalibrationBundle(wppSnapshot=null){
  if(!state.pendingCalibrationBundle)return;
  const dataset=state.pendingCalibrationBundle.dataset;
  const calibrationYear=Number(dataset.metadata.defaultCalibrationYear ?? Math.min(dataset.metadata.yearRange?.to ?? 2024,2024));
  const bundle=buildCalibratedRegionSeeds(dataset,{year:calibrationYear,minCoverage:.80,wppSnapshot});
  state.pendingCalibrationBundle={dataset,bundle};
  renderWppAgeComparison(bundle);
}
$("calibration-file").addEventListener("change",async event=>{
  const file=event.target.files?.[0];
  state.pendingCalibrationBundle=null;
  renderWppAgeComparison(null);
  $("apply-calibration").disabled=true;
  if(!file){
    if(state.pendingWppSnapshot){
      $("wpp-calibration-status").textContent="UN WPP snapshot loaded; choose a WDI snapshot to evaluate archetype coverage.";
      $("wpp-calibration-status").dataset.state="";
    }
    renderHistoricalDemographicBacktest(null);
    updateCalibrationStatus("No WDI file selected.");
    return;
  }
  try{
    if(file.size>150*1024*1024)throw new Error("The JSON snapshot exceeds the 150 MB browser import limit.");
    const dataset=JSON.parse(await file.text());
    const validation=validateWdiSnapshot(dataset);
    const checksum=await verifyWdiSnapshotChecksum(dataset);
    if(!checksum.valid)throw new Error("Snapshot SHA-256 verification failed. Download the file again from the importer or restore the unchanged original snapshot.");
    renderHistoricalDemographicBacktest(dataset);
    const calibrationYear=Number(dataset.metadata.defaultCalibrationYear ?? Math.min(dataset.metadata.yearRange?.to ?? 2024,2024));
    const bundle=buildCalibratedRegionSeeds(dataset,{year:calibrationYear,minCoverage:.80,wppSnapshot:state.pendingWppSnapshot});
    state.pendingCalibrationBundle={dataset,bundle};
    renderWppAgeComparison(bundle);
    $("apply-calibration").disabled=false;
    const population=bundle.regionSeeds.reduce((total,seed)=>total+seed.population,0);
    updateCalibrationStatus(
      "SHA-256 verified. Validated "+validation.countries+" countries and "+validation.observations.toLocaleString()+
      " observations. Calibrating year "+calibrationYear+"; classified population "+population.toFixed(2)+
      "B. Core indicator coverage ≥80% in all three groups. Review optional fallbacks, then apply.",
      "success"
    );
    if(state.pendingWppSnapshot){
      $("wpp-calibration-status").textContent=
        "UN WPP age-sex schedule validated for "+state.pendingWppSnapshot.metadata.year+
        "; population-weighted coverage passed in all three WDI archetypes. The January 2026 Togo correction "+
        (state.pendingWppSnapshot.metadata.interimUpdate?.applied?"is included.":"is not marked as applied.");
      $("wpp-calibration-status").dataset.state="success";
    }
  }catch(error){
    if(state.pendingWppSnapshot){
      $("wpp-calibration-status").textContent="UN WPP snapshot retained; load a valid WDI snapshot to re-evaluate coverage.";
      $("wpp-calibration-status").dataset.state="";
    }
    updateCalibrationStatus("Import rejected: "+error.message,"error");
  }
});
$("wpp-calibration-file").addEventListener("change",async event=>{
  const file=event.target.files?.[0];
  state.pendingWppSnapshot=null;
  if(!file){
    rebuildPendingCalibrationBundle(null);
    renderWppAgeComparison(state.pendingCalibrationBundle?.bundle ?? null);
    $("wpp-calibration-status").textContent="No UN WPP age-sex snapshot selected. WDI age-share indicators will be used.";
    $("wpp-calibration-status").dataset.state="";
    return;
  }
  try{
    if(file.size>80*1024*1024)throw new Error("The WPP JSON snapshot exceeds the 80 MB browser import limit.");
    const dataset=JSON.parse(await file.text());
    const validation=validateWppAgeSexSnapshot(dataset);
    const checksum=await verifyWppAgeSexSnapshotChecksum(dataset);
    if(!checksum.valid)throw new Error("WPP snapshot SHA-256 verification failed. Re-run the WPP importer and use the unchanged output file.");
    if(state.pendingCalibrationBundle)rebuildPendingCalibrationBundle(dataset);
    state.pendingWppSnapshot=dataset;
    renderWppAgeComparison(state.pendingCalibrationBundle?.bundle ?? null);
    $("wpp-calibration-status").textContent=
      "SHA-256 verified. UN WPP 2024 Medium age-sex schedule: "+validation.countries+
      " country/area records, "+validation.observations.toLocaleString()+" age groups, year "+
      validation.year+" (1 July; "+(2025-validation.year)+"-year lag to model start). The January 2026 Togo correction "+
      (dataset.metadata.interimUpdate?.applied?"is included.":"is not marked as applied.")+
      (state.pendingCalibrationBundle?" Coverage passed for all three WDI income archetypes.":" Load a WDI snapshot to evaluate archetype coverage.");
  }catch(error){
    state.pendingWppSnapshot=null;
    try{rebuildPendingCalibrationBundle(null);}catch{}
    renderWppAgeComparison(state.pendingCalibrationBundle?.bundle ?? null);
    $("wpp-calibration-status").textContent="WPP import rejected: "+error.message;
    $("wpp-calibration-status").dataset.state="error";
  }
});
$("apply-calibration").addEventListener("click",()=>{
  if(!state.pendingCalibrationBundle)return;
  state.calibrationBundle=state.pendingCalibrationBundle.bundle;
  const wpp=state.calibrationBundle.metadata.wpp;
  renderWppAgeComparison(state.calibrationBundle,"applied");
  applyIncomeMapToGlobe(buildIncomeGroupMap(state.pendingCalibrationBundle.dataset));
  state.pendingCalibrationBundle=null;
  state.pendingWppSnapshot=null;
  $("wpp-calibration-file").value="";
  $("wpp-calibration-status").textContent=wpp
    ? "Applied UN WPP age-sex distribution for "+wpp.year+"; interim Togo correction "+(wpp.interimUpdate?.applied?"included.":"not marked as applied.")
    : "WPP not applied; WDI age-share indicators used.";
  $("wpp-calibration-status").dataset.state="success";
  state.paretoResults=null;
  state.uncertaintyResults=null;
  state.rows=runSimulation(state.config,calibratedSeedOptions());
  state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario),calibratedSeedOptions());
  const fallbacks=state.calibrationBundle.regionSeeds.flatMap(seed=>seed.calibration.explicitSyntheticFallbacks.map(item=>seed.name+": "+item));
  const ageSource=wpp
    ? " Age cohorts use UN WPP 2024 Medium ("+wpp.year+", "+wpp.observationStatus+")."
    : " Age cohorts use World Bank WDI age-share indicators.";
  updateCalibrationStatus(
    "Applied World Bank WDI "+state.calibrationBundle.metadata.year+
    " initialization for model start "+state.calibrationBundle.metadata.simulationStartYear+
    " (initialization lag "+state.calibrationBundle.metadata.initializationLagYears+" year(s)). Population totals, births, deaths and relative GDP per capita use WDI."+ageSource+" AI and institutional mechanisms remain model assumptions."+
    (fallbacks.length?" Explicit fallbacks: "+fallbacks.join("; "):" No optional fallback was required."),
    "success"
  );
  render();
});
$("clear-calibration").addEventListener("click",()=>{
  state.calibrationBundle=null;
  renderWppAgeComparison(null);
  state.pendingCalibrationBundle=null;
  state.pendingWppSnapshot=null;
  $("calibration-file").value="";
  $("wpp-calibration-file").value="";
  $("wpp-calibration-status").textContent="No UN WPP age-sex snapshot loaded. WDI age-share indicators will be used.";
  $("wpp-calibration-status").dataset.state="";
  $("apply-calibration").disabled=true;
  clearIncomeMapFromGlobe();
  state.paretoResults=null;
  state.uncertaintyResults=null;
  state.rows=runSimulation(state.config);
  state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario));
  updateCalibrationStatus("Synthetic initialization restored. Imported data are not used until you apply a snapshot.");
  render();
});

function renderParetoExplorer(result){
  const svg=$("pareto-chart");
  const width=900,height=310,left=68,right=28,top=22,bottom=48;
  const plotWidth=width-left-right,plotHeight=height-top-bottom;
  const xValues=result.results.map(item=>item.metrics.medianConsumptionIndex);
  const yValues=result.results.map(item=>item.metrics.povertyRate*100);
  const xMin=Math.min(...xValues),xMax=Math.max(...xValues);
  const yMin=Math.min(...yValues),yMax=Math.max(...yValues);
  const xPad=(xMax-xMin)*.12||1,yPad=(yMax-yMin)*.12||1;
  const x0=xMin-xPad,x1=xMax+xPad,y0=yMin-yPad,y1=yMax+yPad;
  const x=value=>left+(value-x0)/(x1-x0)*plotWidth;
  const y=value=>top+(1-(value-y0)/(y1-y0))*plotHeight;
  const parts=[
    '<title>Scenario projection: median consumption and poverty; Pareto status uses seven objectives</title>',
    '<line class="pareto-grid" x1="'+left+'" y1="'+(top+plotHeight*.25)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.25)+'"></line>',
    '<line class="pareto-grid" x1="'+left+'" y1="'+(top+plotHeight*.5)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.5)+'"></line>',
    '<line class="pareto-grid" x1="'+left+'" y1="'+(top+plotHeight*.75)+'" x2="'+(width-right)+'" y2="'+(top+plotHeight*.75)+'"></line>',
    '<text class="pareto-y-label" x="14" y="'+(top+plotHeight/2)+'" transform="rotate(-90 14 '+(top+plotHeight/2)+')">Poverty proxy (%) · lower is better</text>',
    '<text class="pareto-x-label" x="'+(left+plotWidth/2)+'" y="'+(height-8)+'" text-anchor="middle">Median household consumption index · higher is better</text>'
  ];
  for(const item of result.results){
    const px=x(item.metrics.medianConsumptionIndex);
    const py=y(item.metrics.povertyRate*100);
    const klass=item.isPareto?"pareto-frontier-point":"pareto-dominated-point";
    parts.push('<circle class="'+klass+'" cx="'+px.toFixed(2)+'" cy="'+py.toFixed(2)+'" r="'+(item.isPareto?7:5)+'"><title>'+item.label+
      (item.isPareto?" · Pareto efficient":" · dominated")+
      " · median "+item.metrics.medianConsumptionIndex.toFixed(1)+
      " · poverty "+(item.metrics.povertyRate*100).toFixed(1)+"%</title></circle>");
    parts.push('<text class="pareto-point-label" x="'+(px+8).toFixed(2)+'" y="'+(py-7).toFixed(2)+'">'+item.id+'</text>');
  }
  parts.push('<text class="pareto-range" x="'+left+'" y="'+(height-28)+'">'+x0.toFixed(0)+'</text>');
  parts.push('<text class="pareto-range" x="'+(width-right)+'" y="'+(height-28)+'" text-anchor="end">'+x1.toFixed(0)+'</text>');
  svg.innerHTML=parts.join("");
  $("pareto-status").textContent=result.results.length+" presets evaluated at "+result.results[0].year+
    ". "+result.frontier.length+" are non-dominated across seven objectives; "+result.dominated.length+
    " are dominated. "+(state.calibrationBundle?"Initialization: World Bank WDI "+state.calibrationBundle.metadata.year+".":"Initialization: synthetic defaults.");
  const list=$("pareto-results");
  list.replaceChildren();
  for(const item of [...result.frontier,...result.dominated]){
    const row=document.createElement("div");
    row.className="pareto-result "+(item.isPareto?"is-frontier":"is-dominated");
    const title=document.createElement("strong");
    title.textContent=item.label;
    const detail=document.createElement("span");
    detail.textContent=(item.isPareto?"Pareto-efficient":"Dominated by "+item.dominators.join(", "))+
      " · median "+item.metrics.medianConsumptionIndex.toFixed(1)+
      " · bottom 20% "+item.metrics.bottom20Consumption.toFixed(1)+
      " · poverty "+(item.metrics.povertyRate*100).toFixed(1)+"%";
    row.append(title,detail);
    list.append(row);
  }
}
$("run-pareto").addEventListener("click",()=>{
  $("run-pareto").disabled=true;
  try{
    state.paretoResults=evaluateScenarioPresets({
      year:state.year,
      regionSeeds:state.calibrationBundle?.regionSeeds,
      labels:presetLabels
    });
    renderParetoExplorer(state.paretoResults);
  }catch(error){
    $("pareto-status").textContent="Pareto evaluation failed: "+error.message;
  }finally{
    $("run-pareto").disabled=false;
  }
});

function renderUncertainty(analysis){
  const labels=[
    ["medianConsumptionIndex","Median consumption index",false],
    ["bottom20Consumption","Bottom 20% consumption",false],
    ["povertyRate","Poverty proxy",true],
    ["employmentRate","Employment rate",true],
    ["laborShare","Labor share",true],
    ["legitimacy","Institutional legitimacy",true],
    ["energyPressure","Energy pressure",true]
  ];
  const host=$("uncertainty-summary");
  host.replaceChildren();
  const header=document.createElement("div");
  header.className="uncertainty-row uncertainty-header";
  for(const value of ["Outcome","P10","Median","P90"]){
    const cell=document.createElement("span");cell.textContent=value;header.append(cell);
  }
  host.append(header);
  for(const [key,label,isPercent] of labels){
    const summary=analysis.summary[key];
    const scale=isPercent?100:1;
    const unit=isPercent?"%":"";
    const row=document.createElement("div");
    row.className="uncertainty-row";
    const title=document.createElement("span");title.textContent=label;
    const values=[summary.p10,summary.p50,summary.p90].map(value=>{
      const cell=document.createElement("strong");
      cell.textContent=(value*scale).toFixed(1)+unit;
      return cell;
    });
    row.append(title,...values);host.append(row);
  }
  $("uncertainty-status").textContent=analysis.sampleCount+" reproducible Latin-hypercube draws · year "+
    analysis.year+" · seed "+analysis.seed+" · "+analysis.ranges.length+
    " uncertain parameters. These intervals describe parameter sensitivity, not future event probabilities.";
}
$("run-uncertainty").addEventListener("click",()=>{
  $("run-uncertainty").disabled=true;
  try{
    state.uncertaintyResults=runParameterUncertainty(state.config,{
      sampleCount:24,
      seed:20261222+state.year,
      year:state.year,
      regionSeeds:state.calibrationBundle?.regionSeeds
    });
    renderUncertainty(state.uncertaintyResults);
  }catch(error){
    $("uncertainty-status").textContent="Parameter experiment failed: "+error.message;
  }finally{
    $("run-uncertainty").disabled=false;
  }
});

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
  state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario),{regionSeeds:state.calibrationBundle?.regionSeeds});
  render();
});
$("step-back").addEventListener("click",()=>{stop();state.year=Math.max(BASE_YEAR,state.year-1);render();});
$("step-forward").addEventListener("click",()=>{stop();state.year=Math.min(END_YEAR,state.year+1);render();});
document.querySelectorAll(".region-option").forEach(button=>button.addEventListener("click",()=>selectRegion(button.dataset.region)));
const insightTabs=[...document.querySelectorAll("[data-insight-tab]")];
for(const [index,button] of insightTabs.entries()){
  button.addEventListener("click",()=>setInsightTab(button.dataset.insightTab));
  button.addEventListener("keydown",event=>{
    if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
    event.preventDefault();
    const direction=event.key==="ArrowRight"?1:-1;
    const next=insightTabs[(index+direction+insightTabs.length)%insightTabs.length];
    next.focus();
    setInsightTab(next.dataset.insightTab);
  });
}
setInsightTab("region");
$("reset").addEventListener("click",()=>{
  stop();$("scenario").value="baseline";
  for(const [key,value] of Object.entries(DEFAULTS)){
    const id=key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());
    if($(id))$(id).value=value;
  }
  state.year=BASE_YEAR;
  state.referenceScenario="baseline";
  $("compare-scenario").value="baseline";
  state.referenceRows=runSimulation(scenarioConfig("baseline"),calibratedSeedOptions());
  setConfigFromControls();
});
state.referenceRows=runSimulation(scenarioConfig(state.referenceScenario),{regionSeeds:state.calibrationBundle?.regionSeeds});
state.rows=runSimulation(state.config,{regionSeeds:state.calibrationBundle?.regionSeeds});render();
