import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("./main.js", import.meta.url), "utf8");
const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

test("ThreeGlobe world scale, camera and regional markers use the same radius", () => {
  assert.match(main, /const GLOBE_RADIUS = globe\.getGlobeRadius\(\)/);
  assert.match(main, /camera\.position\.set\(0, 0, GLOBE_RADIUS \* cameraOrbitDistance\)/);
  assert.match(main, /controls\.minDistance = GLOBE_RADIUS \* 1\.35/);
  assert.match(main, /r=GLOBE_RADIUS\*1\.025/);
  assert.match(main, /SphereGeometry\(GLOBE_RADIUS\*\.025/);
  assert.match(main, /RingGeometry\(GLOBE_RADIUS\*\.034,GLOBE_RADIUS\*\.041/);
  assert.match(main, /const camera = new THREE\.PerspectiveCamera\(38, 1, 1, 2600\)/);
});

test("the procedural Earth texture is actually connected to the globe material", () => {
  assert.match(main, /drawEarthTexture, drawCloudTexture, EARTH_TEXTURE_WIDTH, EARTH_TEXTURE_HEIGHT[\s\S]*from "\.\/earth-texture\.js"/);
  assert.match(main, /getContext\("2d", \{ alpha: false \}\)/);
  assert.match(main, /new THREE\.CanvasTexture\(earthTextureCanvas\)/);
  assert.match(main, /map: earthTexture/);
  assert.match(main, /drawEarthTexture\(earthTextureContext,countries/);
  assert.match(main, /earthTexture\.needsUpdate=true/);
});

test("the Earth viewport gives the planet sufficient space and keeps it responsive", () => {
  assert.match(css, /\.globe-frame\{height:520px/);
  assert.match(css, /#globe\{position:absolute;inset:0;height:100%;width:100%/);
  assert.match(css, /@media\(max-width:760px\)\{\s*\.globe-frame\{height:clamp\(300px,88vw,420px\)\}/);
});


test("the Earth uses a separate animated transparent cloud shell and directional daylight", () => {
  assert.match(main, /drawCloudTexture\(cloudTextureContext/);
  assert.match(main, /new THREE\.CanvasTexture\(cloudTextureCanvas\)/);
  assert.match(main, /new THREE\.SphereGeometry\(GLOBE_RADIUS \* 1\.014, 80, 80\)/);
  assert.match(main, /cloudLayer\.rotation\.y \+= 0\.000035/);
  assert.match(main, /new THREE\.HemisphereLight/);
  assert.match(main, /new THREE\.DirectionalLight\(0xffe5c6, 2\.15\)/);
  assert.doesNotMatch(main, /new THREE\.PointLight\(0x3289ad, 22, 8\)/);
});
