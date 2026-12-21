// Pre-renders the Europe / North Atlantic base map used by the site (run once, output committed).
// node tools/make_map.mjs  (needs world-atlas, topojson-client, d3-geo)
import fs from "fs";
import { feature } from "topojson-client";
import { geoConicConformal, geoPath, geoGraticule10 } from "d3-geo";

const W = 760, H = 680;
const topo = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const countries = feature(topo, topo.objects.countries).features;
const ISO = { 250: "FRA", 826: "GBR", 276: "DEU", 616: "POL", 528: "NLD", 380: "ITA", 300: "GRC", 642: "ROU",
  804: "UKR", 752: "SWE", 578: "NOR", 208: "DNK", 246: "FIN", 233: "EST", 428: "LVA", 440: "LTU", 56: "BEL", 724: "ESP", 620: "PRT" };
const projection = geoConicConformal().parallels([40, 65]).rotate([-12, 0]).center([0, 53.5]).scale(1120).translate([W / 2, H / 2]).clipExtent([[0, 0], [W, H]]);
const path = geoPath(projection);
const box = { x0: -2, y0: -2, x1: W + 2, y1: H + 2 };
const out = [];
for (const f of countries) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  if (x1 < box.x0 || x0 > box.x1 || y1 < box.y0 || y0 > box.y1 || !isFinite(x0)) continue;
  const d = path(f);
  if (!d) continue;
  out.push({ id: ISO[+f.id] || null, d: d.replace(/\.\d+/g, "") });
}
const navies = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const points = {};
for (const [code, [lon, lat]] of Object.entries(navies)) points[code] = projection([lon, lat]).map((v) => Math.round(v));
const graticule = path(geoGraticule10()).replace(/\.\d+/g, "");
fs.writeFileSync(process.argv[4], JSON.stringify({ width: W, height: H, countries: out, points, graticule }));
console.log(out.length, "shapes", Object.keys(points).length, "points");
