import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DEFAULTS, runSimulation, scenarioConfig, getLayerValue, BASE_YEAR, END_YEAR } from "./simulation.js";
import "./styles.css";

const $ = (id) => document.getElementById(id);
const state = { config: { ...DEFAULTS }, rows: [], year: BASE_YEAR, selected: "asia", layer: "population", playing: false, timer: null };
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const layerNames = { population: "POPULATION DENSITY INDEX", ai: "AI CAPABILITY INDEX", robotics: "ROBOTICS DEPLOYMENT", prosperity: "MEDIAN CONSUMPTION INDEX", inequality: "WEALTH CONCENTRATION INDEX", energy: "ENERGY PRESSURE INDEX" };
const formatB = n => n.toFixed(2).replace(/0$/, "") + "B";
const pct = n => Math.round(n * 100) + "%";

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
controls.enableDamping = true; controls.dampingFactor = 0.055; controls.minDistance = 2.5; controls.maxDistance = 6.5;
controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = 0.28;
scene.add(new THREE.AmbientLight(0x8ba9c4, 1.35));
const keyLight = new THREE.DirectionalLight(0xb7e3f4, 2.4); keyLight.position.set(-3, 2, 4); scene.add(keyLight);
const rimLight = new THREE.PointLight(0x3289ad, 22, 8); rimLight.position.set(2, -1, -3); scene.add(rimLight);
const earthGroup = new THREE.Group(); scene.add(earthGroup);
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 56), new THREE.MeshPhongMaterial({ color: 0x17394b, emissive: 0x061a27, shininess: 18, specular: 0x28556c, transparent: true, opacity: 0.96 }));
earthGroup.add(sphere);
const wire = new THREE.Mesh(new THREE.SphereGeometry(1.006, 36, 24), new THREE.MeshBasicMaterial({ color: 0x3d7185, wireframe: true, transparent: true, opacity: 0.13 }));
earthGroup.add(wire);
const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.075, 64, 48), new THREE.MeshBasicMaterial({ color: 0x327d9d, side: THREE.BackSide, transparent: true, opacity: 0.13 }));
earthGroup.add(atmosphere);

function seededRandom(seed) { let x = seed; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }
const rand = seededRandom(41);
const starPositions = [];
for (let i=0;i<950;i++){const r=7+rand()*12, a=rand()*Math.PI*2, z=rand()*2-1, q=Math.sqrt(1-z*z);starPositions.push(r*q*Math.cos(a),r*z,r*q*Math.sin(a));}
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x8ba9bd,size:.018,transparent:true,opacity:.65})));

const regions = [
 {id:"asia",lat:27,lon:112,color:0x78d5b8},
 {id:"europe",lat:28,lon:23,color:0x75b9eb},
 {id:"americas",lat:13,lon:-91,color:0xe6b76d}
];
const markers = new Map();
function latLon(lat,lon,r=1.018){const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));}
for(const r of regions){
 const p=latLon(r.lat,r.lon);
 const marker=new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),new THREE.MeshBasicMaterial({color:r.color}));
 marker.position.copy(p); marker.userData.region=r.id; earthGroup.add(marker);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.035,.041,32),new THREE.MeshBasicMaterial({color:r.color,side:THREE.DoubleSide,transparent:true,opacity:.8}));
 ring.position.copy(p.clone().multiplyScalar(1.004)); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),p.clone().normalize()); ring.userData.region=r.id; earthGroup.add(ring);
 markers.set(r.id,{marker,ring});
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
renderer.domElement.addEventListener("pointerdown",e=>{const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects([...markers.values()].map(x=>x.marker));if(hits.length){selectRegion(hits[0].object.userData.region);}});
function resize(){const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(host);resize();
function animate(){requestAnimationFrame(animate);controls.update();for(const [id,m] of markers){const active=id===state.selected;m.ring.scale.setScalar(active?1.3:1);m.ring.material.opacity=active ? 0.95 : 0.55;}renderer.render(scene,camera);}
animate();

function current(){return state.rows[state.year-BASE_YEAR];}
function updateGlobe(){for(const r of current().regions){const m=markers.get(r.id).marker;const v=getLayerValue(r,state.layer);const color=new THREE.Color().setHSL(.53-v*.43,.55,.34+v*.27);m.material.color.copy(color);m.scale.setScalar(.85+v*.75);} $("globe-layer-name").textContent=layerNames[state.layer];}
function updatePolicy(row){
 const values=[["redistribution",row.redistribution],["bargaining",row.bargaining],["legitimacy",row.legitimacy]];
 for(const [key,value] of values){$(`policy-${key}`).textContent=Math.round(value)+"%";$(`bar-${key}`).style.width=value+"%";}
 const event=row.redistribution>70?"Broad redistribution capacity has emerged in this scenario.":row.inequality>.66?"High wealth concentration is creating institutional pressure.":row.legitimacy<42?"Institutional legitimacy is under significant stress.":row.robots>.55?"Rapid robotics deployment is reshaping labor demand.":"Institutional settings are adapting gradually; no major transition threshold has been crossed.";
 $("policy-event").lastElementChild.textContent=event;
}
function updateRegion(){
 const row=current(),r=row.regions.find(x=>x.id===state.selected);if(!r)return;
 $("region-name").textContent=r.name;$("region-description").textContent=r.description;
 $("region-pop").textContent=formatB(r.population);$("region-ai").textContent=r.ai.toFixed(2)+"×";
 $("region-robots").textContent=pct(r.robots);$("region-prosperity").textContent=Math.round(r.prosperity)+" / 100";
 document.querySelectorAll(".region-option").forEach(b=>b.classList.toggle("active",b.dataset.region===state.selected));
}
function render(){
 const row=current(),base=state.rows[0];
 state.year=row.year;
 $("model-year").textContent=row.year;$("globe-year").textContent=row.year;$("year").value=row.year;
 $("population-total").textContent=formatB(row.population);$("population-change").textContent=(row.population-base.population>=0?"+":"")+(row.population-base.population).toFixed(2)+"B since 2025";
 $("ai-total").textContent=row.ai.toFixed(2)+"×";$("ai-change").textContent=((row.ai/base.ai-1)*100).toFixed(0)+"% vs baseline";
 $("robotics-total").textContent=pct(row.robots);$("robotics-change").textContent="Task penetration · illustrative";
 $("consumption-total").textContent=Math.round(row.prosperity)+"/100";$("consumption-change").textContent="Prosperity proxy · not USD";
 updateRegion();updatePolicy(row);updateGlobe();
}
function selectRegion(id){state.selected=id;updateRegion();}
function setConfigFromControls(){
 state.config={aiGrowth:+$("ai-growth").value,robotics:+$("robotics").value,redistribution:+$("redistribution").value,bargaining:+$("bargaining").value,fertility:+$("fertility").value,scenario:$("scenario").value};
 for(const key of ["aiGrowth","robotics","redistribution","bargaining","fertility"]){const el=$(key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase()));$(key.replace(/[A-Z]/g,m=>"-"+m.toLowerCase())+"-value").textContent=key==="aiGrowth"||key==="robotics"?state.config[key].toFixed(1)+"%":key==="fertility"?(state.config[key]<0?"−":"+")+state.config[key].toFixed(1)+"%":Math.round(state.config[key]);}
 state.rows=runSimulation(state.config);render();
}
function stop(){state.playing=false;clearInterval(state.timer);state.timer=null;$("play").textContent="▶ Play evolution";}
function play(){if(state.playing){stop();return;}if(state.year>=END_YEAR)state.year=BASE_YEAR;state.playing=true;$("play").textContent="Ⅱ Pause";state.timer=setInterval(()=>{if(state.year>=END_YEAR){stop();return;}state.year++;render();},reduceMotion?900:420);}
for(const id of ["ai-growth","robotics","redistribution","bargaining","fertility"]){$(id).addEventListener("input",setConfigFromControls);}
$("scenario").addEventListener("change",()=>{const p=scenarioConfig($("scenario").value);for(const [k,v] of Object.entries(p)){const id=k.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());if($(id))$(id).value=v;}setConfigFromControls();});
$("layer").addEventListener("change",e=>{state.layer=e.target.value;updateGlobe();});
$("year").addEventListener("input",e=>{stop();state.year=+e.target.value;render();});
$("play").addEventListener("click",play);
$("step-back").addEventListener("click",()=>{stop();state.year=Math.max(BASE_YEAR,state.year-1);render();});
$("step-forward").addEventListener("click",()=>{stop();state.year=Math.min(END_YEAR,state.year+1);render();});
document.querySelectorAll(".region-option").forEach(b=>b.addEventListener("click",()=>selectRegion(b.dataset.region)));
$("reset").addEventListener("click",()=>{stop();$("scenario").value="baseline";for(const [k,v] of Object.entries(DEFAULTS)){const id=k.replace(/[A-Z]/g,m=>"-"+m.toLowerCase());if($(id))$(id).value=v;}state.year=BASE_YEAR;setConfigFromControls();});
state.rows=runSimulation(state.config);render();
