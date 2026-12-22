// Pre-renders the Europe / North Atlantic base map used by the site (run by hand, output committed).
//
//   node tools/make_map.mjs <countries-50m.json> <emodnet-dir> site/map.json
//
// Needs world-atlas, topojson-client and d3-geo. The marine layers come from EMODnet Human
// Activities (open EU data, attribution required), downloaded as GeoJSON with WFS requests:
//   https://ows.emodnet-humanactivities.eu/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature
//     &TYPENAMES=emodnet:<layer>&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326
// Layers: telecom cables (bshcontiscables, cicacables, shomcables, sigcables, maltacables,
// ukfibrecables), power cables (pcablesbshcontis, pcablesshom, pcablesnve), pipelines, windfarms.
import fs from "fs";
import path from "path";
import { feature } from "topojson-client";
import { geoConicConformal, geoPath, geoGraticule10 } from "d3-geo";

const [, , topoFile, emodDir, outFile] = process.argv;
const W = 760, H = 720;
const projection = geoConicConformal().parallels([40, 65]).rotate([-10, 0]).center([0, 52.5])
  .scale(1000).translate([W / 2, H / 2]).clipExtent([[0, 0], [W, H]]);
const pathGen = geoPath(projection);
const round = (d) => (d || "").replace(/(\d)\.\d+/g, "$1");

// --- Countries ------------------------------------------------------------------------------
const topo = JSON.parse(fs.readFileSync(topoFile, "utf8"));
const ISO = { 250: "FRA", 826: "GBR", 276: "DEU", 616: "POL", 528: "NLD", 380: "ITA", 300: "GRC", 642: "ROU",
  804: "UKR", 752: "SWE", 578: "NOR", 208: "DNK", 246: "FIN", 233: "EST", 428: "LVA", 440: "LTU", 56: "BEL",
  724: "ESP", 620: "PRT" };
const countries = [];
for (const f of feature(topo, topo.objects.countries).features) {
  const [[x0, y0], [x1, y1]] = pathGen.bounds(f);
  if (!isFinite(x0) || x1 < -2 || x0 > W + 2 || y1 < -2 || y0 > H + 2) continue;
  const d = round(pathGen(f));
  if (d) countries.push({ id: ISO[+f.id] || null, d });
}

// --- Navy markers (hand-placed so markers sit on land, away from each other) -----------------
const MARKERS = { FRA: [2.4, 46.8], GBR: [-1.8, 53.2], DEU: [10.2, 51.0], POL: [19.5, 52.2], NLD: [5.6, 52.3],
  ITA: [12.5, 42.8], GRC: [22.0, 39.3], ROU: [25.0, 45.8], UKR: [31.0, 49.0], SWE: [16.5, 60.5],
  NOR: [7.5, 62.5], DNK: [9.3, 56.2], FIN: [26.0, 62.5], PRT: [-8.0, 39.8], BEL: [4.5, 50.6], ESP: [-3.7, 40.2] };
const points = {};
for (const [code, ll] of Object.entries(MARKERS)) points[code] = projection(ll).map(Math.round);

// --- Marine layers --------------------------------------------------------------------------
// Douglas-Peucker on projected coordinates: keeps the map file small without visible change.
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function lineLayer(files, filter = () => true, tol = 1.2) {
  let d = "";
  for (const file of files) {
    const p = path.join(emodDir, `${file}.json`);
    if (!fs.existsSync(p)) { console.warn("missing", p); continue; }
    for (const f of JSON.parse(fs.readFileSync(p, "utf8")).features) {
      if (!f.geometry || !filter(f.properties || {})) continue;
      const lines = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates;
      for (const line of lines) {
        const proj = line.map((c) => projection(c)).filter((xy) => xy && isFinite(xy[0]));
        const inside = proj.filter(([x, y]) => x >= 0 && y >= 0 && x <= W && y <= H);
        if (inside.length < 2) continue;
        const s = simplify(proj, tol).map(([x, y]) => [Math.round(x), Math.round(y)]);
        const dedup = s.filter((xy, i) => i === 0 || xy[0] !== s[i - 1][0] || xy[1] !== s[i - 1][1]);
        if (dedup.length < 2) continue;
        d += "M" + dedup.map((xy) => xy.join(",")).join("L");
      }
    }
  }
  return d;
}
const live = (p) => !/abandon|dismantl|decommission|planned|proposed/i.test(`${p.status || ""}`);
const layers = {
  telecom: lineLayer(["bshcontiscables", "cicacables", "shomcables", "sigcables", "maltacables", "ukfibrecables"], live),
  power: lineLayer(["pcablesbshcontis", "pcablesshom", "pcablesnve"], live),
  pipelines: lineLayer(["pipelines"], (p) => live(p) && !/land/i.test(p.medium || "")),
};
const windfarms = [];
const wf = path.join(emodDir, "windfarms.json");
if (fs.existsSync(wf)) {
  for (const f of JSON.parse(fs.readFileSync(wf, "utf8")).features) {
    if (!/production|construction/i.test(f.properties.status || "")) continue;
    const xy = projection(f.geometry.coordinates);
    if (xy && xy[0] >= 0 && xy[1] >= 0 && xy[0] <= W && xy[1] <= H) windfarms.push(xy.map(Math.round));
  }
}

// Naval bases and test ranges where an underwater drone is bought, tested or operated.
const BASES = [
  ["Toulon", 5.93, 43.11], ["Brest", -4.49, 48.38], ["Cherbourg", -1.62, 49.65], ["Portsmouth", -1.11, 50.8],
  ["Devonport", -4.18, 50.38], ["Faslane", -4.82, 56.07], ["Den Helder", 4.76, 52.96], ["Zeebrugge", 3.2, 51.33],
  ["Kiel", 10.14, 54.36], ["Eckernförde", 9.84, 54.47], ["Wilhelmshaven", 8.12, 53.52], ["Gdynia", 18.55, 54.53],
  ["Karlskrona", 15.59, 56.16], ["Haakonsvern", 5.24, 60.33], ["Frederikshavn", 10.54, 57.44], ["Upinniemi", 24.36, 60.0],
  ["Tallinn", 24.75, 59.44], ["Liepāja", 21.0, 56.51], ["Klaipėda", 21.13, 55.71], ["Lisbonne (Alfeite)", -9.13, 38.67],
  ["Tróia (REPMUS)", -8.88, 38.48], ["Rota", -6.35, 36.62], ["Carthagène", -0.98, 37.6], ["Ferrol", -8.23, 43.48],
  ["La Spezia", 9.83, 44.1], ["Tarente", 17.22, 40.47], ["Salamine", 23.47, 37.96], ["Constanța", 28.65, 44.17],
];
const bases = BASES.map(([name, lon, lat]) => ({ name, xy: projection([lon, lat]).map(Math.round) }))
  .filter(({ xy }) => xy[0] >= 0 && xy[1] >= 0 && xy[0] <= W && xy[1] <= H);

const graticule = round(pathGen(geoGraticule10()));
fs.writeFileSync(outFile, JSON.stringify({ width: W, height: H, countries, points, graticule, layers, windfarms, bases,
  attribution: "Câbles, gazoducs et parcs éoliens : EMODnet Human Activities (Union européenne)" }));
console.log(countries.length, "shapes,", Object.keys(points).length, "markers,", bases.length, "bases,", windfarms.length, "wind farms");
for (const [k, v] of Object.entries(layers)) console.log(" ", k, Math.round(v.length / 1024), "KB");
console.log(" total", Math.round(fs.statSync(outFile).size / 1024), "KB");
