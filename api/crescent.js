/**
 * Will the new crescent be seen from Sri Lanka on a given evening?
 *
 * Used only when ACJU's month has ended after 29 days and ACJU has not yet
 * published the next one: that day is either day 30 of the old month (crescent
 * not sighted) or day 1 of the new one (sighted), and nothing ACJU serves says
 * which. The answer here is a *prediction*, stored as provisional and replaced
 * as soon as ACJU publishes.
 *
 * Method: Yallop's q-test (NAO Technical Note 69, 1997) evaluated at Colombo,
 * with low-precision sun and moon positions (Meeus, Astronomical Algorithms,
 * ch. 25 and the main terms of ch. 47 — a few arcseconds, far finer than the
 * criterion needs). No dependencies.
 *
 * Threshold: calibrated on ACJU's own decisions for the 12 month-ends from
 * Rajab 1447 to Jumada al-Thani 1448 (see LOGIC-HISTORY.md). Sighted evenings
 * had q ≥ 0.29, not-sighted ones q ≤ 0.22, apart from one evening (2026-07-15,
 * q 0.78) that was presumably clouded out — weather cannot be predicted.
 */

const RAD = Math.PI / 180;
const sin = (x) => Math.sin(x * RAD);
const cos = (x) => Math.cos(x * RAD);
const norm = (x) => ((x % 360) + 360) % 360;

const COLOMBO = { lat: 6.9271, lon: 79.8612, utcOffsetHours: 5.5 };
const VISIBLE_Q = 0.25;

function julianDay(ms) {
  return ms / 86400000 + 2440587.5;
}

function sunEcliptic(JD) {
  const T = (JD - 2451545) / 36525;
  const L0 = norm(280.46646 + 36000.76983 * T);
  const M = norm(357.52911 + 35999.05029 * T);
  const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);
  const omega = 125.04 - 1934.136 * T;
  return { lon: L0 + C - 0.00569 - 0.00478 * sin(omega), lat: 0 };
}

// Meeus table 47.A — [D, M, M', F, Σl coefficient, Σr coefficient]
const MOON_LR = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884]
];
// Meeus table 47.B — [D, M, M', F, Σb coefficient]
const MOON_B = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794]
];

function moonEcliptic(JD) {
  const T = (JD - 2451545) / 36525;
  const Lp = norm(218.3164477 + 481267.88123421 * T);
  const D = norm(297.8501921 + 445267.1114034 * T);
  const M = norm(357.5291092 + 35999.0502909 * T);
  const Mp = norm(134.9633964 + 477198.8675055 * T);
  const F = norm(93.2720950 + 483202.0175233 * T);
  const E = 1 - 0.002516 * T;
  const eFactor = (m) => (Math.abs(m) === 2 ? E * E : Math.abs(m) === 1 ? E : 1);

  let sl = 0, sr = 0, sb = 0;
  for (const [d, m, mp, f, cl, cr] of MOON_LR) {
    const arg = d * D + m * M + mp * Mp + f * F;
    sl += cl * eFactor(m) * sin(arg);
    sr += cr * eFactor(m) * cos(arg);
  }
  for (const [d, m, mp, f, cb] of MOON_B) {
    sb += cb * eFactor(m) * sin(d * D + m * M + mp * Mp + f * F);
  }
  return { lon: Lp + sl / 1e6, lat: sb / 1e6, distKm: 385000.56 + sr / 1000 };
}

function altitudeOf({ lon, lat }, JD, site) {
  const T = (JD - 2451545) / 36525;
  const eps = 23.439291 - 0.0130042 * T;
  const ra = Math.atan2(sin(lon) * cos(eps) - Math.tan(lat * RAD) * sin(eps), cos(lon)) / RAD;
  const dec = Math.asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)) / RAD;
  const gmst = norm(280.46061837 + 360.98564736629 * (JD - 2451545) + 0.000387933 * T * T);
  const hourAngle = gmst + site.lon - ra;
  return Math.asin(sin(site.lat) * sin(dec) + cos(site.lat) * cos(dec) * cos(hourAngle)) / RAD;
}

function sky(JD, site) {
  const sun = sunEcliptic(JD);
  const moon = moonEcliptic(JD);
  const moonAltGeo = altitudeOf(moon, JD, site);
  const parallax = Math.asin(6378.14 / moon.distKm) / RAD;
  return {
    sunAlt: altitudeOf(sun, JD, site),
    moonAltGeo,
    moonAltTopo: moonAltGeo - parallax * cos(moonAltGeo),
    parallax,
    arcl: Math.acos(cos(moon.lat) * cos(moon.lon - sun.lon)) / RAD
  };
}

/** First time in [from, to] (Julian days) where f falls through zero, or null. */
function setsBetween(f, from, to) {
  const step = 2 / 1440;
  let prev = f(from);
  for (let t = from + step; t <= to; t += step) {
    const value = f(t);
    if (prev > 0 && value <= 0) {
      let lo = t - step, hi = t;
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (f(mid) > 0) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    }
    prev = value;
  }
  return null;
}

/**
 * Yallop's q for the evening of a calendar date (year, month 1–12, day).
 * Returns { q, lagMinutes } — q is -Infinity when the moon sets before the sun.
 */
function crescentQ(year, month, day, site = COLOMBO) {
  const localNoonJD = julianDay(Date.UTC(year, month - 1, day, 12) - site.utcOffsetHours * 3600000);

  const sunset = setsBetween((t) => sky(t, site).sunAlt + 0.833, localNoonJD, localNoonJD + 0.5);
  if (sunset === null) throw new Error('could not find sunset');
  const moonset = setsBetween((t) => {
    const s = sky(t, site);
    return s.moonAltTopo + 0.5667 + 0.2725 * s.parallax;  // upper limb, with refraction
  }, sunset - 0.25, sunset + 0.5);

  const lagMinutes = moonset !== null && moonset > sunset ? (moonset - sunset) * 1440 : 0;
  if (lagMinutes <= 0) return { q: -Infinity, lagMinutes: 0 };

  // Yallop's "best time": sunset + 4/9 of the lag.
  const s = sky(sunset + (4 / 9) * lagMinutes / 1440, site);
  const arcv = s.moonAltGeo - s.sunAlt;
  const semiDiameter = 0.27245 * s.parallax * 60;  // arcmin
  const topoSemiDiameter = semiDiameter * (1 + sin(s.moonAltGeo) * sin(s.parallax));
  const W = topoSemiDiameter * (1 - cos(s.arcl));
  const q = (arcv - (11.8371 - 6.3226 * W + 0.7319 * W ** 2 - 0.1018 * W ** 3)) / 10;
  return { q, lagMinutes };
}

/** Predict whether ACJU sights the crescent on the evening of the given local date. */
function predictSighting(date) {
  const { q, lagMinutes } = crescentQ(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return { sighted: q >= VISIBLE_Q, q, lagMinutes };
}

module.exports = { crescentQ, predictSighting, VISIBLE_Q };
