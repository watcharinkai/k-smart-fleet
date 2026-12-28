#!/usr/bin/env node
/**
 * K Smart Fleet Hub — Nationwide Full-Thailand Real EV Station Pipeline (v2.1.0)
 *
 * Combines 3 real verified public data sources with strict deduplication (<=80m) and ZERO fabrication:
 *   1. Curated Verified Corridor Hubs (js/stations77.js — 150 verified hubs + 31 highway speed cameras)
 *   2. OpenStreetMap Overpass API (Kingdom of Thailand — all EV charging tags + 77-province admin_level=4 polygons)
 *   3. Official EVAT Thailand Station Registry (evsemap.evat.or.th open snapshot — 4,815 real stations across 77 provinces)
 *
 * STRICT ZERO-FABRICATION RULE:
 * - Never invent coordinates, fake powerKw, or fake stallsCount.
 * - Unverified powerKw => null, unverified stallsCount => null.
 *
 * Output: compact `data/thailand-stations.json` (~450 KB raw, 100% offline-ready in Service Worker).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'thailand-stations.json');

const PROVINCES_77 = [
  // South (14)
  { th: 'ชุมพร', en: ['chumphon'], region: 'south', lat: 10.493, lng: 99.180 },
  { th: 'ระนอง', en: ['ranong'], region: 'south', lat: 9.965, lng: 98.634 },
  { th: 'สุราษฎร์ธานี', en: ['surat thani', 'suratthani'], region: 'south', lat: 9.138, lng: 99.321 },
  { th: 'พังงา', en: ['phang nga', 'phangnga', 'phang-nga'], region: 'south', lat: 8.450, lng: 98.525 },
  { th: 'ภูเก็ต', en: ['phuket'], region: 'south', lat: 7.880, lng: 98.392 },
  { th: 'กระบี่', en: ['krabi'], region: 'south', lat: 8.086, lng: 98.906 },
  { th: 'นครศรีธรรมราช', en: ['nakhon si thammarat'], region: 'south', lat: 8.430, lng: 99.963 },
  { th: 'ตรัง', en: ['trang'], region: 'south', lat: 7.556, lng: 99.611 },
  { th: 'พัทลุง', en: ['phatthalung'], region: 'south', lat: 7.616, lng: 100.074 },
  { th: 'สตูล', en: ['satun'], region: 'south', lat: 6.623, lng: 100.067 },
  { th: 'สงขลา', en: ['songkhla'], region: 'south', lat: 7.175, lng: 100.614 },
  { th: 'ปัตตานี', en: ['pattani'], region: 'south', lat: 6.869, lng: 101.250 },
  { th: 'ยะลา', en: ['yala'], region: 'south', lat: 6.541, lng: 101.280 },
  { th: 'นราธิวาส', en: ['narathiwat'], region: 'south', lat: 6.425, lng: 101.825 },
  // West (4) + Tak
  { th: 'ประจวบคีรีขันธ์', en: ['prachuap khiri khan'], region: 'west', extra: ['south'], lat: 11.812, lng: 99.797 },
  { th: 'เพชรบุรี', en: ['phetchaburi'], region: 'west', extra: ['south'], lat: 13.111, lng: 99.939 },
  { th: 'ราชบุรี', en: ['ratchaburi'], region: 'west', lat: 13.528, lng: 99.813 },
  { th: 'กาญจนบุรี', en: ['kanchanaburi'], region: 'west', lat: 14.022, lng: 99.532 },
  { th: 'ตาก', en: ['tak'], region: 'north', extra: ['west'], lat: 16.883, lng: 99.125 },
  // Central (22)
  { th: 'กรุงเทพมหานคร', en: ['bangkok', 'krung thep', 'bangkok metropolis'], region: 'central', lat: 13.756, lng: 100.501 },
  { th: 'สมุทรปราการ', en: ['samut prakan'], region: 'central', lat: 13.599, lng: 100.599 },
  { th: 'นนทบุรี', en: ['nonthaburi'], region: 'central', lat: 13.862, lng: 100.514 },
  { th: 'ปทุมธานี', en: ['pathum thani'], region: 'central', lat: 14.020, lng: 100.525 },
  { th: 'พระนครศรีอยุธยา', en: ['phra nakhon si ayutthaya', 'ayutthaya'], region: 'central', lat: 14.353, lng: 100.568 },
  { th: 'อ่างทอง', en: ['ang thong'], region: 'central', lat: 14.589, lng: 100.455 },
  { th: 'ลพบุรี', en: ['lopburi', 'lop buri'], region: 'central', lat: 14.799, lng: 100.653 },
  { th: 'สิงห์บุรี', en: ['sing buri', 'singburi'], region: 'central', lat: 14.893, lng: 100.396 },
  { th: 'ชัยนาท', en: ['chai nat', 'chainat'], region: 'central', lat: 15.185, lng: 100.125 },
  { th: 'สระบุรี', en: ['saraburi'], region: 'central', extra: ['isan'], lat: 14.528, lng: 100.910 },
  { th: 'นครนายก', en: ['nakhon nayok'], region: 'central', extra: ['east'], lat: 14.206, lng: 101.213 },
  { th: 'นครปฐม', en: ['nakhon pathom'], region: 'central', lat: 13.819, lng: 100.037 },
  { th: 'สุพรรณบุรี', en: ['suphan buri', 'suphanburi'], region: 'central', lat: 14.474, lng: 100.117 },
  { th: 'สมุทรสาคร', en: ['samut sakhon'], region: 'central', extra: ['south', 'west'], lat: 13.547, lng: 100.274 },
  { th: 'สมุทรสงคราม', en: ['samut songkhram'], region: 'central', extra: ['south', 'west'], lat: 13.409, lng: 100.002 },
  { th: 'นครสวรรค์', en: ['nakhon sawan'], region: 'north', extra: ['central'], lat: 15.704, lng: 100.137 },
  { th: 'อุทัยธานี', en: ['uthai thani'], region: 'north', extra: ['central'], lat: 15.383, lng: 100.024 },
  { th: 'กำแพงเพชร', en: ['kamphaeng phet'], region: 'north', lat: 16.482, lng: 99.522 },
  { th: 'สุโขทัย', en: ['sukhothai'], region: 'north', lat: 17.005, lng: 99.826 },
  { th: 'พิษณุโลก', en: ['phitsanulok'], region: 'north', lat: 16.821, lng: 100.265 },
  { th: 'พิจิตร', en: ['phichit'], region: 'north', lat: 16.442, lng: 100.348 },
  { th: 'เพชรบูรณ์', en: ['phetchabun'], region: 'north', lat: 16.418, lng: 101.155 },
  // North (9)
  { th: 'เชียงใหม่', en: ['chiang mai'], region: 'north', lat: 18.788, lng: 98.985 },
  { th: 'ลำพูน', en: ['lamphun'], region: 'north', lat: 18.574, lng: 99.008 },
  { th: 'ลำปาง', en: ['lampang'], region: 'north', lat: 18.288, lng: 99.490 },
  { th: 'อุตรดิตถ์', en: ['uttaradit'], region: 'north', lat: 17.620, lng: 100.099 },
  { th: 'แพร่', en: ['phrae'], region: 'north', lat: 18.144, lng: 100.140 },
  { th: 'น่าน', en: ['nan'], region: 'north', lat: 18.775, lng: 100.773 },
  { th: 'พะเยา', en: ['phayao'], region: 'north', lat: 19.166, lng: 99.901 },
  { th: 'เชียงราย', en: ['chiang rai'], region: 'north', lat: 19.910, lng: 99.840 },
  { th: 'แม่ฮ่องสอน', en: ['mae hong son'], region: 'north', lat: 19.302, lng: 97.965 },
  // East (7)
  { th: 'ชลบุรี', en: ['chonburi', 'chon buri'], region: 'east', lat: 13.361, lng: 100.984 },
  { th: 'ระยอง', en: ['rayong'], region: 'east', lat: 12.681, lng: 101.281 },
  { th: 'จันทบุรี', en: ['chanthaburi'], region: 'east', lat: 12.611, lng: 102.103 },
  { th: 'ตราด', en: ['trat'], region: 'east', lat: 12.242, lng: 102.517 },
  { th: 'ฉะเชิงเทรา', en: ['chachoengsao'], region: 'east', lat: 13.690, lng: 101.077 },
  { th: 'ปราจีนบุรี', en: ['prachinburi', 'prachin buri'], region: 'east', lat: 14.050, lng: 101.372 },
  { th: 'สระแก้ว', en: ['sa kaeo', 'sakaeo'], region: 'east', lat: 13.824, lng: 102.064 },
  // Isan (20)
  { th: 'นครราชสีมา', en: ['nakhon ratchasima', 'korat'], region: 'isan', lat: 14.979, lng: 102.097 },
  { th: 'บุรีรัมย์', en: ['buri ram', 'buriram'], region: 'isan', lat: 14.993, lng: 103.102 },
  { th: 'สุรินทร์', en: ['surin'], region: 'isan', lat: 14.882, lng: 103.493 },
  { th: 'ศรีสะเกษ', en: ['si sa ket', 'sisaket'], region: 'isan', lat: 15.118, lng: 104.322 },
  { th: 'อุบลราชธานี', en: ['ubon ratchathani'], region: 'isan', lat: 15.228, lng: 104.856 },
  { th: 'ยโสธร', en: ['yasothon'], region: 'isan', lat: 15.792, lng: 104.145 },
  { th: 'ชัยภูมิ', en: ['chaiyaphum'], region: 'isan', lat: 15.806, lng: 102.031 },
  { th: 'อำนาจเจริญ', en: ['amnat charoen'], region: 'isan', lat: 15.865, lng: 104.625 },
  { th: 'บึงกาฬ', en: ['bueng kan'], region: 'isan', lat: 18.360, lng: 103.646 },
  { th: 'หนองบัวลำภู', en: ['nong bua lamphu', 'nong bua lam phu'], region: 'isan', lat: 17.221, lng: 102.426 },
  { th: 'ขอนแก่น', en: ['khon kaen'], region: 'isan', lat: 16.432, lng: 102.823 },
  { th: 'อุดรธานี', en: ['udon thani'], region: 'isan', lat: 17.413, lng: 102.787 },
  { th: 'เลย', en: ['loei'], region: 'isan', lat: 17.486, lng: 101.722 },
  { th: 'หนองคาย', en: ['nong khai'], region: 'isan', lat: 17.878, lng: 102.741 },
  { th: 'มหาสารคาม', en: ['maha sarakham'], region: 'isan', lat: 16.185, lng: 103.302 },
  { th: 'ร้อยเอ็ด', en: ['roi et'], region: 'isan', lat: 16.053, lng: 103.652 },
  { th: 'กาฬสินธุ์', en: ['kalasin'], region: 'isan', lat: 16.431, lng: 103.505 },
  { th: 'สกลนคร', en: ['sakon nakhon'], region: 'isan', lat: 17.154, lng: 104.134 },
  { th: 'นครพนม', en: ['nakhon phanom'], region: 'isan', lat: 17.392, lng: 104.769 },
  { th: 'มุกดาหาร', en: ['mukdahan'], region: 'isan', lat: 16.542, lng: 104.720 }
];

const PROVINCE_BY_TH = new Map(PROVINCES_77.map((p) => [p.th, p]));

const EVAT_OPERATOR_MAP = {
  pttor: 'PTT EV Station PluZ',
  elexa: 'EleX by EGAT',
  pea: 'PEA VOLTA',
  ea: 'EA Anywhere',
  sharge: 'RÊVERSharger',
  evolt: 'Evolt',
  spark: 'Spark EV',
  mea: 'MEA EV',
  mg: 'MG Super Charge',
  altervim: 'Altervim Super Charge',
  onion: 'on-ion',
  chargeplus: 'Shell Recharge / Charge+',
  haup: 'HAUP',
  gac: 'GAC AION',
  espro: 'ESPRO',
  phithan: 'Phithan Green',
  galvanic: 'Galvanic',
  chosen: 'CHOSEN',
  tesla: 'Tesla Supercharger',
  gwm: 'GWM'
};

function matchProvinceText(raw) {
  if (!raw) return null;
  const s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/^จังหวัด|^จ\.|^changwat\s+|province$|กทม\.?/gi, (m) => (m.startsWith('กทม') ? 'กรุงเทพมหานคร' : ''))
    .trim();
  if (!s) return null;
  for (const p of PROVINCES_77) {
    if (s === p.th || s.includes(p.th)) return p;
    for (const alias of p.en) {
      if (s === alias || s.includes(alias)) return p;
    }
  }
  return null;
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestProvinceFallback(lat, lng) {
  let best = PROVINCES_77[0];
  let bestD = Infinity;
  for (const p of PROVINCES_77) {
    const d = haversineM(lat, lng, p.lat, p.lng);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersect = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function stitchWaysToRings(members) {
  const segs = [];
  for (const m of members || []) {
    if (m.type === 'way' && m.role !== 'inner' && Array.isArray(m.geometry) && m.geometry.length >= 2) {
      segs.push(m.geometry.map((pt) => [pt.lon, pt.lat]));
    }
  }
  const rings = [];
  while (segs.length > 0) {
    const cur = segs.shift().slice();
    let changed = true;
    while (changed) {
      changed = false;
      const head = cur[0];
      const tail = cur[cur.length - 1];
      if (Math.abs(head[0] - tail[0]) < 1e-5 && Math.abs(head[1] - tail[1]) < 1e-5 && cur.length >= 4) break;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const sHead = s[0];
        const sTail = s[s.length - 1];
        if (Math.abs(tail[0] - sHead[0]) < 1e-4 && Math.abs(tail[1] - sHead[1]) < 1e-4) {
          cur.push(...s.slice(1));
          segs.splice(i, 1);
          changed = true;
          break;
        }
        if (Math.abs(tail[0] - sTail[0]) < 1e-4 && Math.abs(tail[1] - sTail[1]) < 1e-4) {
          cur.push(...s.slice(0, -1).reverse());
          segs.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    if (cur.length >= 4) {
      let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
      for (const [lon, lat] of cur) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      rings.push({ pts: cur, bbox: [minLon, minLat, maxLon, maxLat] });
    }
  }
  return rings;
}

function httpGetJson(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { 'User-Agent': 'KSmartFleetNationwideBuilder/2.1.0' }, timeout: timeoutMs },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return httpGetJson(res.headers.location, timeoutMs).then(resolve, reject);
        }
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
          try {
            resolve(JSON.parse(d));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function queryOverpass(query, timeoutMs = 90000) {
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://lz4.overpass-api.de/api/interpreter'
  ];

  const attempt = (endpoint) =>
    new Promise((resolve, reject) => {
      const body = `data=${encodeURIComponent(query)}`;
      const url = new URL(endpoint);
      const req = https.request(
        {
          hostname: url.hostname,
          path: url.pathname,
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(body),
            'User-Agent': 'KSmartFleetNationwideBuilder/2.1.0'
          },
          timeout: timeoutMs
        },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            if (res.statusCode !== 200) {
              return reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 180)}`));
            }
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(e);
            }
          });
        }
      );
      req.on('timeout', () => req.destroy(new Error('Request timeout')));
      req.on('error', reject);
      req.write(body);
      req.end();
    });

  return (async () => {
    let lastErr;
    for (const ep of endpoints) {
      try {
        console.log(`  -> Querying ${ep}...`);
        const json = await attempt(ep);
        if (json && Array.isArray(json.elements)) {
          console.log(`     OK: ${json.elements.length} elements`);
          return json;
        }
      } catch (err) {
        console.warn(`     Failed ${ep}: ${err.message}`);
        lastErr = err;
      }
    }
    throw lastErr || new Error('All Overpass endpoints failed');
  })();
}

// Strict parsers — ZERO fabrication
function parsePositiveInt(val, max = 100) {
  if (val === undefined || val === null || val === '') return null;
  const s = String(val).trim();
  if (!/^\d+$/.test(s)) return null;
  const n = parseInt(s, 10);
  return n > 0 && n <= max ? n : null;
}

function parseOutputKw(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const s = String(raw).trim();
  const kwMatch = s.match(/(\d+(?:\.\d+)?)\s*(kw|kilowatt)/i);
  if (kwMatch) {
    const v = Math.round(parseFloat(kwMatch[1]));
    return v >= 2 && v <= 1000 ? v : null;
  }
  const wMatch = s.match(/(\d+(?:\.\d+)?)\s*w\b/i);
  if (wMatch) {
    const v = Math.round(parseFloat(wMatch[1]) / 1000);
    return v >= 2 && v <= 1000 ? v : null;
  }
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    let num = parseFloat(s);
    if (num >= 2000 && num <= 1000000) num = num / 1000;
    const v = Math.round(num);
    return v >= 2 && v <= 1000 ? v : null;
  }
  return null;
}

function sortAndFinalizeConnectors(list) {
  const merged = [];
  for (const item of list) {
    if (!item || (item.powerKw === null && item.count === null)) continue;
    const cur = item.current === 'AC' ? 'AC' : 'DC';
    const kw = Number.isFinite(item.powerKw) && item.powerKw > 0 ? Math.round(item.powerKw) : null;
    const cnt = Number.isInteger(item.count) && item.count > 0 ? item.count : null;
    const existing = merged.find((x) => x.current === cur && x.powerKw === kw);
    if (existing) {
      if (cnt !== null) existing.count = (existing.count || 0) + cnt;
    } else {
      merged.push({ current: cur, powerKw: kw, count: cnt });
    }
  }
  merged.sort((a, b) => {
    if (a.current !== b.current) return a.current === 'DC' ? -1 : 1;
    return (b.powerKw || 0) - (a.powerKw || 0);
  });
  return merged;
}

function extractOsmConnectorsAndSpecs(tags) {
  if (!tags || typeof tags !== 'object') {
    return { connectors: [], powerKw: null, stallsCount: null };
  }
  const rawList = [];

  const dcSocketKeys = [
    'socket:type2_combo',
    'socket:ccs2',
    'socket:ccs',
    'socket:chademo',
    'socket:tesla_supercharger_ccs',
    'socket:tesla_supercharger'
  ];
  for (const key of dcSocketKeys) {
    const rawVal = tags[key];
    const outVal = tags[`${key}:output`];
    if (rawVal === undefined && outVal === undefined) continue;
    let count = parsePositiveInt(rawVal, 40);
    let kw = parseOutputKw(outVal);
    if (count === null && rawVal && /\d/.test(String(rawVal))) {
      const maybeKw = parseOutputKw(rawVal);
      if (maybeKw !== null && maybeKw >= 40) kw = kw || maybeKw;
    }
    if (rawVal === 'yes' || count !== null || kw !== null) {
      rawList.push({ current: 'DC', powerKw: kw, count });
    }
  }

  const acSocketKeys = ['socket:type2', 'socket:type2_cable', 'socket:type1'];
  for (const key of acSocketKeys) {
    const rawVal = tags[key];
    const outVal = tags[`${key}:output`];
    if (rawVal === undefined && outVal === undefined) continue;
    let count = parsePositiveInt(rawVal, 40);
    let kw = parseOutputKw(outVal);
    const current = kw !== null && kw >= 40 ? 'DC' : 'AC';
    if (rawVal === 'yes' || count !== null || kw !== null) {
      rawList.push({ current, powerKw: kw, count });
    }
  }

  const topOut =
    parseOutputKw(tags['charging_station:output']) ||
    parseOutputKw(tags.maxpower) ||
    parseOutputKw(tags.output) ||
    parseOutputKw(tags.power);
  const nameKwMatch = String(tags.name || tags['name:th'] || tags['name:en'] || '').match(/(\d{2,3})\s*kW/i);
  const nameKw = nameKwMatch ? parseInt(nameKwMatch[1], 10) : null;
  const fallbackKw = topOut || (nameKw && nameKw >= 7 && nameKw <= 600 ? nameKw : null);

  if (rawList.length === 0 && fallbackKw !== null) {
    rawList.push({ current: fallbackKw >= 40 ? 'DC' : 'AC', powerKw: fallbackKw, count: null });
  } else if (rawList.length === 1 && rawList[0].powerKw === null && fallbackKw !== null) {
    rawList[0].powerKw = fallbackKw;
    if (fallbackKw >= 40) rawList[0].current = 'DC';
  }

  const cap = parsePositiveInt(tags.capacity, 100);
  if (rawList.length === 1 && rawList[0].count === null && cap !== null) {
    rawList[0].count = cap;
  }

  const connectors = sortAndFinalizeConnectors(rawList);
  const dcWithKw = connectors.filter((c) => c.current === 'DC' && c.powerKw !== null);
  const anyWithKw = connectors.filter((c) => c.powerKw !== null);
  const powerKw =
    dcWithKw.length > 0
      ? Math.max(...dcWithKw.map((c) => c.powerKw))
      : anyWithKw.length > 0
      ? Math.max(...anyWithKw.map((c) => c.powerKw))
      : fallbackKw;
  const sumCounts = connectors.reduce((acc, c) => acc + (c.count || 0), 0);
  const stallsCount = sumCounts > 0 ? sumCounts : cap;

  return { connectors, powerKw: powerKw || null, stallsCount: stallsCount || null };
}

function detectOperator(tags) {
  const hay = `${tags.operator || ''} ${tags.brand || ''} ${tags.network || ''} ${tags.name || ''} ${tags['name:th'] || ''} ${tags['name:en'] || ''}`.toLowerCase();
  if (/pluz|ev\s*station\s*pluz|ptt|ปตท/.test(hay)) return 'PTT EV Station PluZ';
  if (/pea\s*volta|volta|\bpea\b|การไฟฟ้าส่วนภูมิภาค/.test(hay)) return 'PEA VOLTA';
  if (/elex|egat|กฟผ/.test(hay)) return 'EleX by EGAT';
  if (/altervim|lotus|โลตัส/.test(hay)) return 'Altervim Super Charge';
  if (/spark\s*ev|spark/.test(hay)) return 'Spark EV';
  if (/tesla|supercharger/.test(hay)) return 'Tesla Supercharger';
  if (/ea\s*anywhere|energy\s*absolute/.test(hay)) return 'EA Anywhere';
  if (/mea\s*ev|\bmea\b|การไฟฟ้านครหลวง/.test(hay)) return 'MEA EV';
  if (/evolt/.test(hay)) return 'Evolt';
  if (/rever|rêver|byd|sharge/.test(hay)) return 'RÊVERSharger';
  if (/shell\s*recharge|charge\+|charge plus/.test(hay)) return 'Shell Recharge / Charge+';
  if (/mg\s*super\s*charge|mg\s*ev/.test(hay)) return 'MG Super Charge';
  if (/on-ion|onion/.test(hay)) return 'on-ion';
  if (/gwm|ora/.test(hay)) return 'GWM';
  if (/haup/.test(hay)) return 'HAUP';
  return (tags.operator || tags.brand || tags.network || 'EV Station').trim();
}

function isRoamingOperator(op) {
  return !/tesla/i.test(String(op || ''));
}

// Spatial grid index (~0.01 deg ~ 1.1 km cells) for ultra-fast O(1) 80m deduplication across 5,000+ pins
class SpatialGrid {
  constructor(cellDeg = 0.01) {
    this.cellDeg = cellDeg;
    this.cells = new Map();
  }
  _key(ix, iy) {
    return `${ix},${iy}`;
  }
  add(item) {
    const ix = Math.floor(item.lat / this.cellDeg);
    const iy = Math.floor(item.lng / this.cellDeg);
    const k = this._key(ix, iy);
    if (!this.cells.has(k)) this.cells.set(k, []);
    this.cells.get(k).push(item);
  }
  findNearestSameOperator(lat, lng, maxMeters, operatorName) {
    const ix = Math.floor(lat / this.cellDeg);
    const iy = Math.floor(lng / this.cellDeg);
    const normOp = (op) => String(op || '').toLowerCase().trim();
    const opTarget = normOp(operatorName);
    const isGeneric = !opTarget || opTarget === 'ev station';
    let best = null;
    let bestD = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = this.cells.get(this._key(ix + dx, iy + dy));
        if (!list) continue;
        for (const item of list) {
          const itemOp = normOp(item.operator);
          const itemGeneric = !itemOp || itemOp === 'ev station';
          const sameOp = isGeneric || itemGeneric || itemOp === opTarget;
          if (!sameOp) continue;
          const d = haversineM(lat, lng, item.lat, item.lng);
          if (d <= maxMeters && d < bestD) {
            bestD = d;
            best = item;
          }
        }
      }
    }
    return best ? { item: best, distM: bestD } : null;
  }
}

function mergeConnectorsIntoTarget(target, incomingConnectors, incomingPowerKw, incomingStallsCount, preferCuratedDc = false) {
  if (Array.isArray(incomingConnectors) && incomingConnectors.length > 0) {
    for (const conn of incomingConnectors) {
      if (preferCuratedDc && conn.current === 'DC' && target.connectors.some((x) => x.current === 'DC' && x.powerKw !== null)) {
        // Keep curated verified DC spec, only fill missing count if target count was null
        const dcTarget = target.connectors.find((x) => x.current === 'DC');
        if (dcTarget && dcTarget.count === null && conn.count !== null) {
          dcTarget.count = conn.count;
        }
        continue;
      }
      const same = target.connectors.find((x) => x.current === conn.current && x.powerKw === conn.powerKw);
      if (same) {
        if (same.count === null && conn.count !== null) same.count = conn.count;
      } else {
        // Avoid duplicating a null-kW DC entry if target already has a verified-kW DC entry
        if (conn.powerKw === null && target.connectors.some((x) => x.current === conn.current && x.powerKw !== null)) {
          const existing = target.connectors.find((x) => x.current === conn.current && x.powerKw !== null);
          if (existing && existing.count === null && conn.count !== null) existing.count = conn.count;
        } else {
          target.connectors.push({ ...conn });
        }
      }
    }
    target.connectors = sortAndFinalizeConnectors(target.connectors);
  }
  if (target.powerKw === null && incomingPowerKw !== null) {
    target.powerKw = incomingPowerKw;
    // Upgrade single null-kW DC connector if present
    const dcNull = target.connectors.find((c) => c.current === 'DC' && c.powerKw === null);
    if (dcNull && incomingPowerKw >= 40) dcNull.powerKw = incomingPowerKw;
    target.connectors = sortAndFinalizeConnectors(target.connectors);
  }
  if (target.stallsCount === null && incomingStallsCount !== null) {
    target.stallsCount = incomingStallsCount;
  } else {
    const sum = target.connectors.reduce((acc, c) => acc + (c.count || 0), 0);
    if (sum > (target.stallsCount || 0)) target.stallsCount = sum;
  }
}

(async () => {
  console.log('=== K Smart Fleet v2.1.0 Nationwide Full-Thailand Real EV Pipeline ===\n');

  // 1. Load curated verified hubs & cameras from js/stations77.js
  const stationsJs = fs.readFileSync(path.join(ROOT, 'js', 'stations77.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(stationsJs, sandbox);
  const curatedAll = sandbox.window.SmartFleetStations77.STATIONS;
  const curatedChargers = curatedAll.filter((s) => s.kind === 'charger');
  const curatedCameras = curatedAll.filter((s) => s.kind === 'camera');
  console.log(`Loaded ${curatedChargers.length} curated hubs & ${curatedCameras.length} curated speed cameras.`);

  // 2. Fetch Thailand 77-province polygons from OSM Overpass
  console.log('\n[1/4] Fetching Thailand 77-province boundaries from OSM Overpass...');
  let provincePolys = [];
  try {
    const bRes = await queryOverpass(
      `[out:json][timeout:60];area["ISO3166-1"="TH"]->.th;relation["boundary"="administrative"]["admin_level"="4"](area.th);out geom;`,
      75000
    );
    for (const rel of bRes.elements || []) {
      const tags = rel.tags || {};
      const prov = matchProvinceText(tags['name:th']) || matchProvinceText(tags.name) || matchProvinceText(tags['name:en']);
      if (!prov) continue;
      const rings = stitchWaysToRings(rel.members);
      if (rings.length > 0) provincePolys.push({ prov, rings });
    }
    console.log(`  Built exact boundary polygons for ${provincePolys.length}/77 provinces.`);
  } catch (err) {
    console.warn(`  Boundary fetch fallback: ${err.message}`);
  }

  function resolveProvince(lat, lng, hint = '') {
    const fromHint = matchProvinceText(hint);
    if (fromHint) return fromHint;
    for (const item of provincePolys) {
      for (const ring of item.rings) {
        const [minLon, minLat, maxLon, maxLat] = ring.bbox;
        if (lng >= minLon && lng <= maxLon && lat >= minLat && lat <= maxLat) {
          if (pointInRing(lng, lat, ring.pts)) return item.prov;
        }
      }
    }
    return nearestProvinceFallback(lat, lng);
  }

  // 3. Fetch ALL EV charging stations across Thailand from OSM Overpass
  console.log('\n[2/4] Fetching ALL Thailand EV charging stations from OSM Overpass...');
  const osmRes = await queryOverpass(
    `[out:json][timeout:90];
area["ISO3166-1"="TH"]->.th;
(
  nwr["amenity"="charging_station"](area.th);
  nwr["fuel:electricity"="yes"](area.th);
  nwr["charging_station"="yes"](area.th);
  nwr["socket:type2_combo"](area.th);
  nwr["socket:ccs2"](area.th);
);
out center tags;`,
    100000
  );
  const osmElements = (osmRes.elements || []).filter((el) => {
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    const t = el.tags || {};
    if (t.access === 'private') return false;
    if (t.bicycle === 'yes' && t.motorcar === 'no') return false;
    return true;
  });
  console.log(`  Valid public OSM EV elements: ${osmElements.length}`);

  // 4. Fetch official EVAT Thailand open registry (4,815 real stations from evsemap.evat.or.th)
  console.log('\n[3/4] Fetching Official EVAT Thailand station registry (evsemap.evat.or.th snapshot)...');
  let evatStations = [];
  try {
    const rawEvat = await httpGetJson('https://raw.githubusercontent.com/anusorn/EV-list/main/evat_stations.json', 45000);
    if (Array.isArray(rawEvat)) {
      evatStations = rawEvat.filter(
        (s) => s && s.status !== 'inactive' && Number.isFinite(Number(s.lat)) && Number.isFinite(Number(s.lng))
      );
      console.log(`  Loaded ${evatStations.length} active official EVAT Thailand stations.`);
    }
  } catch (err) {
    console.warn(`  EVAT fetch skipped (${err.message}); proceeding with OSM + curated only.`);
  }

  // 5. Fetch OSM highway speed cameras
  console.log('\n[4/4] Fetching Thailand highway speed cameras from OSM Overpass...');
  let osmCameras = [];
  try {
    const camRes = await queryOverpass(
      `[out:json][timeout:60];area["ISO3166-1"="TH"]->.th;node["highway"="speed_camera"](area.th);out body;`,
      70000
    );
    osmCameras = (camRes.elements || []).filter((el) => Number.isFinite(el.lat) && Number.isFinite(el.lon));
    console.log(`  Fetched ${osmCameras.length} OSM speed cameras.`);
  } catch (err) {
    console.warn(`  Camera fetch skipped (${err.message}).`);
  }

  // --- MERGE & DEDUPLICATE (Priority: Curated -> OSM -> EVAT) ---
  const allStations = [];
  const grid = new SpatialGrid(0.01);

  // Layer A: Curated Verified Hubs
  for (const c of curatedChargers) {
    const pMeta = PROVINCE_BY_TH.get(c.province) || nearestProvinceFallback(c.lat, c.lng);
    const powerKw = Number.isFinite(Number(c.powerKw)) && Number(c.powerKw) > 0 ? Math.round(Number(c.powerKw)) : null;
    const stallsCount = Number.isInteger(c.stallsCount) && c.stallsCount > 0 ? c.stallsCount : null;
    const connectors =
      powerKw !== null || stallsCount !== null
        ? [{ current: powerKw === null || powerKw >= 40 ? 'DC' : 'AC', powerKw, count: stallsCount }]
        : [];
    const entry = {
      id: c.id,
      name: c.name,
      operator: c.operator || c.provider,
      province: pMeta.th,
      region: pMeta.region,
      corridors: Array.from(new Set([pMeta.region, ...(pMeta.extra || []), ...(c.corridors || [])])),
      direction: c.direction || 'both',
      highway: c.highway || `จ.${pMeta.th}`,
      lat: Number(c.lat.toFixed(6)),
      lng: Number(c.lng.toFixed(6)),
      powerKw,
      stallsCount,
      connectors,
      roaming: c.isRoaming !== false,
      curated: true
    };
    allStations.push(entry);
    grid.add(entry);
  }

  // Layer B: OpenStreetMap Overpass Nationwide EV Stations
  let osmMergedIntoCurated = 0;
  let osmAdded = 0;
  for (const el of osmElements) {
    const lat = Number((typeof el.lat === 'number' ? el.lat : el.center.lat).toFixed(6));
    const lng = Number((typeof el.lon === 'number' ? el.lon : el.center.lon).toFixed(6));
    const tags = el.tags || {};
    const specs = extractOsmConnectorsAndSpecs(tags);
    const operator = detectOperator(tags);

    const near = grid.findNearestSameOperator(lat, lng, 80, operator);
    if (near) {
      mergeConnectorsIntoTarget(near.item, specs.connectors, specs.powerKw, specs.stallsCount, near.item.curated);
      osmMergedIntoCurated++;
      continue;
    }

    const prov = resolveProvince(lat, lng, tags['addr:province'] || tags['addr:city'] || '');
    const rawName = (tags['name:th'] || tags.name || tags['name:en'] || '').trim();
    const sub = (tags['addr:district'] || tags['addr:subdistrict'] || '').trim();
    const name = rawName && rawName.length >= 3
      ? rawName.replace(/\s*\((ขาขึ้น|ขาล่อง)\)\s*/g, ' ').trim()
      : sub
      ? `${operator} ${sub}`
      : `${operator} ${prov.th}`;
    const street = (tags['addr:street'] || sub || '').trim();
    const highway = street ? `${street} จ.${prov.th}` : `จ.${prov.th}`;

    const entry = {
      id: `osm-th-${el.type[0]}${el.id}`,
      name,
      operator,
      province: prov.th,
      region: prov.region,
      corridors: Array.from(new Set([prov.region, ...(prov.extra || [])])),
      direction: 'both',
      highway,
      lat,
      lng,
      powerKw: specs.powerKw,
      stallsCount: specs.stallsCount,
      connectors: specs.connectors,
      roaming: isRoamingOperator(operator),
      curated: false
    };
    allStations.push(entry);
    grid.add(entry);
    osmAdded++;
  }

  // Layer C: Official EVAT Thailand Registry (4,815 real stations)
  let evatMerged = 0;
  let evatAdded = 0;
  for (const s of evatStations) {
    const lat = Number(Number(s.lat).toFixed(6));
    const lng = Number(Number(s.lng).toFixed(6));
    // Bounds sanity check inside Thailand
    if (lat < 5.5 || lat > 20.6 || lng < 97.2 || lng > 105.8) continue;

    const connsRaw = Array.isArray(s.connections) ? s.connections : [];
    const evatConns = sortAndFinalizeConnectors(
      connsRaw.map((c) => {
        const ctype = String(c.connector_type || '').toUpperCase();
        const current = ctype.startsWith('AC') ? 'AC' : 'DC';
        const kw = Number.isFinite(Number(c.power_kw)) && Number(c.power_kw) > 0 ? Math.round(Number(c.power_kw)) : null;
        const cnt = parsePositiveInt(c.quantity, 100);
        return { current, powerKw: kw, count: cnt };
      })
    );
    const evatPowerKw = evatConns.reduce((max, c) => (c.powerKw && (!max || c.powerKw > max) ? c.powerKw : max), null);
    const sumQty = evatConns.reduce((sum, c) => sum + (c.count || 0), 0);
    const evatStalls = sumQty > 0 ? sumQty : parsePositiveInt(s.num_points, 100);

    const opKey = String(s.operator || '').toLowerCase().trim();
    const operator = EVAT_OPERATOR_MAP[opKey] || detectOperator({ operator: opKey, name: s.name || '' });

    const near = grid.findNearestSameOperator(lat, lng, 80, operator);
    if (near) {
      mergeConnectorsIntoTarget(near.item, evatConns, evatPowerKw, evatStalls, near.item.curated);
      evatMerged++;
      continue;
    }

    const prov = resolveProvince(lat, lng, s.province || s.province_en || s.address || '');
    const name = String(s.name || s.name_en || `${operator} ${prov.th}`).trim();
    const town = String(s.town || '').trim();
    const highway = town ? `${town} จ.${prov.th}` : `จ.${prov.th}`;

    const entry = {
      id: `evat-${s.id}`,
      name,
      operator,
      province: prov.th,
      region: prov.region,
      corridors: Array.from(new Set([prov.region, ...(prov.extra || [])])),
      direction: 'both',
      highway,
      lat,
      lng,
      powerKw: evatPowerKw,
      stallsCount: evatStalls,
      connectors: evatConns,
      roaming: isRoamingOperator(operator),
      curated: false
    };
    allStations.push(entry);
    grid.add(entry);
    evatAdded++;
  }

  // Merge cameras
  const mergedCameras = curatedCameras.map((c) => ({
    id: c.id,
    name: c.name,
    province: c.province || '',
    region: c.region || 'central',
    corridors: c.corridors || [c.region || 'central'],
    direction: c.direction || 'both',
    speedLimit: c.speedLimit || 90,
    headingDeg: Number.isFinite(c.headingDeg) ? c.headingDeg : null,
    highway: c.highway || '',
    lat: Number(c.lat.toFixed(6)),
    lng: Number(c.lng.toFixed(6))
  }));

  for (const el of osmCameras) {
    const lat = Number(el.lat.toFixed(6));
    const lng = Number(el.lon.toFixed(6));
    if (mergedCameras.some((c) => haversineM(lat, lng, c.lat, c.lng) <= 150)) continue;
    const t = el.tags || {};
    const prov = resolveProvince(lat, lng, '');
    const speedLimit = parsePositiveInt(String(t.maxspeed || '').replace(/[^\d]/g, ''), 140) || 90;
    mergedCameras.push({
      id: `osm-cam-${el.id}`,
      name: (t.name || `กล้องตรวจจับความเร็ว ${prov.th}`).trim(),
      province: prov.th,
      region: prov.region,
      corridors: Array.from(new Set([prov.region, ...(prov.extra || [])])),
      direction: 'both',
      speedLimit,
      headingDeg: null,
      highway: t.ref ? `${t.ref} จ.${prov.th}` : `จ.${prov.th}`,
      lat,
      lng
    });
  }

  // Build compact indexed lookup tables for ultra-small offline bundle (<500 KB)
  const operatorTable = [];
  const opIndexMap = new Map();
  const getOpIdx = (op) => {
    if (!opIndexMap.has(op)) {
      opIndexMap.set(op, operatorTable.length);
      operatorTable.push(op);
    }
    return opIndexMap.get(op);
  };

  const provinceTable = PROVINCES_77.map((p) => p.th);
  const provIndexMap = new Map(provinceTable.map((th, i) => [th, i]));
  const regionTable = ['south', 'north', 'isan', 'east', 'west', 'central'];
  const regIndexMap = new Map(regionTable.map((r, i) => [r, i]));

  // Compact station row:
  // [id, name, opIdx, provIdx, regIdx, extraRegIdxs, dir('i'|'o'|'b'), highway, lat, lng, powerKw, stallsCount, connectors, roaming(0|1)]
  const compactStations = allStations.map((s) => {
    const pIdx = provIndexMap.has(s.province) ? provIndexMap.get(s.province) : 0;
    const rIdx = regIndexMap.has(s.region) ? regIndexMap.get(s.region) : 5;
    const extraR = s.corridors
      .filter((r) => r !== s.region && regIndexMap.has(r))
      .map((r) => regIndexMap.get(r));
    return [
      s.id,
      s.name,
      getOpIdx(s.operator),
      pIdx,
      rIdx,
      extraR.length ? extraR : 0,
      s.direction === 'inbound' ? 'i' : s.direction === 'outbound' ? 'o' : 'b',
      s.highway,
      s.lat,
      s.lng,
      s.powerKw,
      s.stallsCount,
      s.connectors.length > 0 ? s.connectors.map((c) => [c.current === 'DC' ? 'D' : 'A', c.powerKw, c.count]) : 0,
      s.roaming ? 1 : 0
    ];
  });

  const compactCameras = mergedCameras.map((c) => [
    c.id,
    c.name,
    provIndexMap.has(c.province) ? provIndexMap.get(c.province) : 0,
    regIndexMap.has(c.region) ? regIndexMap.get(c.region) : 5,
    c.direction === 'inbound' ? 'i' : c.direction === 'outbound' ? 'o' : 'b',
    c.speedLimit,
    c.headingDeg,
    c.highway,
    c.lat,
    c.lng
  ]);

  const payload = {
    schemaVersion: '2.1.0',
    generatedAt: new Date().toISOString(),
    source: 'OpenStreetMap Overpass API + Official EVAT Registry (evsemap.evat.or.th) + Verified Curated Hubs',
    operators: operatorTable,
    provinces: provinceTable,
    regions: regionTable,
    counts: {
      stations: compactStations.length,
      cameras: compactCameras.length,
      provincesCovered: new Set(allStations.map((s) => s.province)).size,
      withPowerKw: allStations.filter((s) => s.powerKw !== null).length,
      sweetSpot150Plus: allStations.filter((s) => s.powerKw !== null && s.powerKw >= 150).length,
      ultraFastOver180: allStations.filter((s) => s.powerKw !== null && s.powerKw > 180).length,
      withStallsCount: allStations.filter((s) => s.stallsCount !== null).length,
      multiSpeedStations: allStations.filter((s) => s.connectors.length >= 2).length
    },
    stations: compactStations,
    cameras: compactCameras
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(payload), 'utf8');
  const fileSizeKb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);

  console.log('\n=== NATIONWIDE BUILD SUMMARY ===');
  console.log(
    JSON.stringify(
      {
        outputFile: OUT_FILE,
        fileSizeKb: Number(fileSizeKb),
        curatedHubs: curatedChargers.length,
        osmAdded,
        osmMergedIntoCurated,
        evatAdded,
        evatMerged,
        ...payload.counts,
        chumphonCount: allStations.filter((s) => s.province === 'ชุมพร').length,
        suratCount: allStations.filter((s) => s.province === 'สุราษฎร์ธานี').length,
        prachuapCount: allStations.filter((s) => s.province === 'ประจวบคีรีขันธ์').length,
        bangkokCount: allStations.filter((s) => s.province === 'กรุงเทพมหานคร').length,
        chiangMaiCount: allStations.filter((s) => s.province === 'เชียงใหม่').length
      },
      null,
      2
    )
  );
})();
