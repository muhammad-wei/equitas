import * as THREE from "three";
import ThreeGlobe from "three-globe";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DEFAULTS, runSimulation, scenarioConfig, getLayerValue, BASE_YEAR, END_YEAR } from "./simulation.js";
import "./styles.css";

const $ = id => document.getElementById(id);
const state = { config: { ...DEFAULTS }, rows: [], year: BASE_YEAR, selected: "asia", layer: "population", playing: false, timer: null };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const layerNames = {
  population: "POPULATION DENSITY INDEX", ai: "AI CAPABILITY INDEX",
  robotics: "ROBOTICS TASK PENETRATION", prosperity: "PROSPERITY PROXY",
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
function getCoordinates(geometry, points=[]) {
  if (!geometry) return points;
  const walk = value => {
    if (typeof value?.[0] === "number" && typeof value?.[1] === "number") points.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
  };
  walk(geometry.coordinates);
  return points;
}
function countryRegion(country) {
  const coords = getCoordinates(country.geometry);
  if (!coords.length) return "asia";
  const lon = coords.reduce((s,p)=>s+p[0],0)/coords.length;
  if (lon < -30) return "americas";
  if (lon > 60) return "asia";
  return "europe";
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
  {id:"asia",lat:27,lon:112,color:0x78d5b8},
  {id:"europe",lat:28,lon:23,color:0x75b9eb},
  {id:"americas",lat:13,lon:-91,color:0xe6b76d}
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
    const region=regionById[country.properties.equitasRegion];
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
  $("region-prosperity").textContent=Math.round(region.prosperity)+" / 100";
  document.querySelectorAll(".region-option").forEach(button=>button.classList.toggle("active",button.dataset.region===state.selected));
}
function render(){
  const row=current(),base=state.rows[0];
  $("model-year").textContent=row.year;$("globe-year").textContent=row.year;$("year").value=row.year;
  $("population-total").textContent=formatB(row.population);
  $("population-change").textContent=(row.population-base.population>=0?"+":"")+(row.population-base.population).toFixed(2)+"B since 2025";
  $("ai-total").textContent=row.ai.toFixed(2)+"×";
  $("ai-change").textContent=((row.ai/base.ai-1)*100).toFixed(0)+"% vs baseline";
  $("robotics-total").textContent=pct(row.robots);
  $("robotics-change").textContent="Task penetration · illustrative";
  $("consumption-total").textContent=Math.round(row.prosperity)+"/100";
  $("consumption-change").textContent="Prosperity proxy · not USD";
  updateRegion();updatePolicy(row);updateGlobe();
}
function selectRegion(id){state.selected=id;updateRegion();}

function setConfigFromControls(){
  state.config={
    aiGrowth:+$("ai-growth").value,robotics:+$("robotics").value,
    redistribution:+$("redistribution").value,bargaining:+$("bargaining").value,
    fertility:+$("fertility").value,migration:+$("migration").value,
    taskSubstitution:+$("task-substitution").value,scenario:$("scenario").value
  };
  const displays={
    "ai-growth-value":state.config.aiGrowth.toFixed(1)+"%",
    "robotics-value":state.config.robotics.toFixed(1)+"%",
    "redistribution-value":Math.round(state.config.redistribution),
    "bargaining-value":Math.round(state.config.bargaining),
    "fertility-value":(state.config.fertility<0?"−":"+")+state.config.fertility.toFixed(1)+"‰",
    "migration-value":(state.config.migration<0?"−":"+")+Math.abs(state.config.migration).toFixed(1)+"‰",
    "task-substitution-value":state.config.taskSubstitution.toFixed(2)
  };
  for(const [id,value] of Object.entries(displays))$(id).textContent=value;
  state.rows=runSimulation(state.config);render();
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
const controlIds=["ai-growth","robotics","redistribution","bargaining","fertility","migration","task-substitution"];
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
$("step-back").addEventListener("click",()=>{stop();state.year=Math.max(BASE_YEAR,state.year-1);render();});
$("step-forward").addEventListener("click",()=>{stop();state.year=Math.min(END_YEAR,state.year+1);render();});
document.querySelectorAll(".region-option").forEach(button=>button.addEventListener("click",()=>selectRegion(button.dataset.region)));
$("reset").addEventListener("click",()=>{
  stop();$("scenario").value="baseline";
  for(const [key,value] of Object.entries(DEFAULTS)){
    const id=key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());
    if($(id))$(id).value=value;
  }
  state.year=BASE_YEAR;setConfigFromControls();
});
state.rows=runSimulation(state.config);render();
