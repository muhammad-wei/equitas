export const EARTH_TEXTURE_WIDTH = 2048;
export const EARTH_TEXTURE_HEIGHT = 1024;

export function projectEquirectangular(longitude, latitude, width, height) {
  return {
    x: (Number(longitude) + 180) / 360 * width,
    y: (90 - Number(latitude)) / 180 * height
  };
}

export function unwrapLongitudeRing(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return [];
  const result = [];
  let previousLongitude = Number(ring[0][0]);
  if (!Number.isFinite(previousLongitude) || !Number.isFinite(Number(ring[0][1]))) return [];
  result.push([previousLongitude, Number(ring[0][1])]);
  for (let index = 1; index < ring.length; index++) {
    let longitude = Number(ring[index][0]);
    const latitude = Number(ring[index][1]);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) continue;
    while (longitude - previousLongitude > 180) longitude -= 360;
    while (longitude - previousLongitude < -180) longitude += 360;
    result.push([longitude, latitude]);
    previousLongitude = longitude;
  }
  return result.length >= 3 ? result : [];
}

function drawGraticule(context, width, height) {
  context.save();
  context.lineWidth = 1;
  context.strokeStyle = "rgba(130, 185, 202, 0.16)";
  context.beginPath();
  for (let longitude = -150; longitude <= 180; longitude += 30) {
    const x = (longitude + 180) / 360 * width;
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  for (let latitude = -60; latitude <= 60; latitude += 30) {
    const y = (90 - latitude) / 180 * height;
    context.moveTo(0, y);
    context.lineTo(width, y);
  }
  context.stroke();
  context.restore();
}

function polygonSets(geometry) {
  if (!geometry || !Array.isArray(geometry.coordinates)) return [];
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

function traceRingCopies(context, ring, width, height) {
  const points = unwrapLongitudeRing(ring);
  if (!points.length) return false;
  for (const shift of [-360, 0, 360]) {
    const first = projectEquirectangular(points[0][0] + shift, points[0][1], width, height);
    context.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index++) {
      const point = projectEquirectangular(points[index][0] + shift, points[index][1], width, height);
      context.lineTo(point.x, point.y);
    }
    context.closePath();
  }
  return true;
}

/**
 * Paint a self-contained equirectangular Earth texture from bundled GeoJSON.
 * No remote imagery, network request or cross-origin texture is required.
 */
export function drawEarthTexture(context, countries, options = {}) {
  const width = Number(options.width || EARTH_TEXTURE_WIDTH);
  const height = Number(options.height || EARTH_TEXTURE_HEIGHT);
  const colorForCountry = options.colorForCountry || (() => "#668b77");
  if (!context || !Array.isArray(countries) || !(width > 0) || !(height > 0)) {
    throw new Error("Earth texture needs a 2D context, country features and positive dimensions.");
  }

  context.clearRect(0, 0, width, height);
  const ocean = context.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#0b2d42");
  ocean.addColorStop(0.5, "#15465b");
  ocean.addColorStop(1, "#0a263a");
  context.fillStyle = ocean;
  context.fillRect(0, 0, width, height);
  drawGraticule(context, width, height);

  context.save();
  context.beginPath();
  context.rect(0, 0, width, height);
  context.clip();
  let renderedCountries = 0;
  let renderedPolygons = 0;
  for (const country of countries) {
    const sets = polygonSets(country && country.geometry);
    if (!sets.length) continue;
    const fill = colorForCountry(country) || "#668b77";
    for (const rings of sets) {
      if (!Array.isArray(rings) || !rings.length) continue;
      context.beginPath();
      let validRingCount = 0;
      for (const ring of rings) {
        if (traceRingCopies(context, ring, width, height)) validRingCount++;
      }
      if (!validRingCount) continue;
      context.fillStyle = fill;
      context.fill("evenodd");
      context.strokeStyle = "rgba(190, 218, 202, 0.72)";
      context.lineWidth = 1.15;
      context.stroke();
      renderedPolygons++;
    }
    renderedCountries++;
  }
  context.restore();

  // A subtle polar vignette makes the sphere read as a lit planet, not a flat map.
  const polar = context.createLinearGradient(0, 0, 0, height);
  polar.addColorStop(0, "rgba(4, 17, 29, 0.25)");
  polar.addColorStop(0.18, "rgba(4, 17, 29, 0)");
  polar.addColorStop(0.82, "rgba(4, 17, 29, 0)");
  polar.addColorStop(1, "rgba(4, 17, 29, 0.30)");
  context.fillStyle = polar;
  context.fillRect(0, 0, width, height);

  return { width, height, renderedCountries, renderedPolygons };
}
