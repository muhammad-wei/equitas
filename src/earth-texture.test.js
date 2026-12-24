import test from "node:test";
import assert from "node:assert/strict";
import {
  drawCloudTexture, drawEarthTexture, projectEquirectangular, unwrapLongitudeRing
} from "./earth-texture.js";

function mockContext() {
  const calls = { fills: 0, strokes: 0, moves: 0, lines: 0, clips: 0, rects: 0, ellipses: 0 };
  const gradient = { addColorStop() {} };
  return {
    calls,
    clearRect() {},
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
    ellipse() { calls.ellipses++; },
    fillRect() { calls.rects++; },
    save() {},
    restore() {},
    beginPath() {},
    moveTo() { calls.moves++; },
    lineTo() { calls.lines++; },
    closePath() {},
    rect() {},
    clip() { calls.clips++; },
    fill() { calls.fills++; },
    stroke() { calls.strokes++; }
  };
}

test("equirectangular projection maps world bounds to texture bounds", () => {
  assert.deepEqual(projectEquirectangular(-180, 90, 2048, 1024), { x: 0, y: 0 });
  assert.deepEqual(projectEquirectangular(180, -90, 2048, 1024), { x: 2048, y: 1024 });
  assert.deepEqual(projectEquirectangular(0, 0, 360, 180), { x: 180, y: 90 });
});

test("antimeridian rings unwrap along the short path instead of crossing the whole map", () => {
  const ring = unwrapLongitudeRing([[170, -10], [-170, -10], [-175, 10], [170, -10]]);
  assert.equal(ring.length, 4);
  assert.deepEqual(ring.map(point => point[0]), [170, 190, 185, 170]);
  for (let index = 1; index < ring.length; index++) {
    assert.ok(Math.abs(ring[index][0] - ring[index - 1][0]) <= 180);
  }
});

test("Earth texture paints an ocean, graticule, country fills and outlines from GeoJSON", () => {
  const context = mockContext();
  const countries = [
    {
      geometry: {
        type: "Polygon",
        coordinates: [[[-10, 0], [10, 0], [10, 20], [-10, 20], [-10, 0]]]
      }
    },
    {
      geometry: {
        type: "MultiPolygon",
        coordinates: [
          [[[20, 0], [30, 0], [30, 10], [20, 10], [20, 0]]],
          [[[40, 0], [50, 0], [50, 10], [40, 10], [40, 0]]]
        ]
      }
    }
  ];
  const result = drawEarthTexture(context, countries, {
    width: 360,
    height: 180,
    colorForCountry: () => "#7aa58a"
  });
  assert.equal(result.renderedCountries, 2);
  assert.equal(result.renderedPolygons, 3);
  assert.ok(context.calls.fills >= 3);
  assert.ok(context.calls.strokes >= 3);
  assert.ok(context.calls.moves >= 9);
  assert.ok(context.calls.rects >= 2);
});

test("Earth texture handles empty and unsupported GeoJSON features without throwing", () => {
  const context = mockContext();
  const result = drawEarthTexture(context, [
    { geometry: null },
    { geometry: { type: "Point", coordinates: [0, 0] } }
  ], { width: 100, height: 50 });
  assert.equal(result.renderedCountries, 0);
  assert.equal(result.renderedPolygons, 0);
});


test("cloud envelope generation is deterministic and remains a separate transparent texture", () => {
  const firstContext = mockContext();
  const secondContext = mockContext();
  const options = { width: 512, height: 256, clusterCount: 24, seed: 41 };
  const first = drawCloudTexture(firstContext, options);
  const second = drawCloudTexture(secondContext, options);
  assert.deepEqual(first, second);
  assert.equal(first.width, 512);
  assert.equal(first.height, 256);
  assert.equal(first.cloudSystems, 24);
  assert.ok(first.puffCount > 100);
  assert.ok(firstContext.calls.ellipses > 100);
  assert.ok(firstContext.calls.fills > 100);
});
