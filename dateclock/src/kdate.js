// 한국 음력 변환 + 공휴일 (2020 ~ 2050)
// 음력 달 길이 표: korean_lunar_calendar_js (MIT License, Copyright (c) 2022 Jinil Lee)의 한국천문연구원 기준 자료에서 2020~2050년만 옮겨 왔어요.
(function (root) {
  const BASE = 2020, LAST = 2050;
  const DATA = [0xc3004b95,0x82c406aa,0x82c60ad5,0x830026b5,0xc2c404b6,0x83006a6e,0x82c60a57,0x82c40527,0xc2fe56a6,0x82c60d93,0x82c405aa,0x83003b6a,0xc2c6096d,0x8300b4af,0x82c404ae,0x82c40a4d,0xc3016d0d,0x82c40d25,0x82c40d52,0x83005dd4,0xc2c60b6a,0x82c6096d,0x8300255b,0x82c4049b,0xc3007a57,0x82c40a4b,0x82c40b25,0x83015b25,0xc2c406d4,0x82c60ada,0x830138b6];
  const v = (y) => DATA[y - BASE];
  const yearDays = (y) => (v(y) >> 17) & 0x1ff;
  const leapMonth = (y) => (v(y) >> 12) & 0xf;
  const monthDays = (y, m, leap) => (leap ? (v(y) >> 16) & 1 : (v(y) >> (12 - m)) & 1) ? 30 : 29;
  const dn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
  const D0 = dn(2020, 1, 25);                                    // 2020년 음력 1월 1일
  const fromDn = (n) => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

  function toLunar(y, m, d) {                                     // 양력 → 음력
    let n = dn(y, m, d) - D0; if (n < 0) return null;
    for (let ly = BASE; ly <= LAST; ly++) {
      const yd = yearDays(ly); if (n >= yd) { n -= yd; continue; }
      const lm = leapMonth(ly);
      for (let mo = 1; mo <= 12; mo++) {
        let md = monthDays(ly, mo, false); if (n < md) return { y: ly, m: mo, d: n + 1, leap: false }; n -= md;
        if (lm === mo) { md = monthDays(ly, mo, true); if (n < md) return { y: ly, m: mo, d: n + 1, leap: true }; n -= md; }
      }
    }
    return null;
  }
  function lunarToDn(ly, lm, ld) {                                // 음력(평달) → 날짜 번호
    if (ly < BASE || ly > LAST) return null;
    let n = D0; for (let y = BASE; y < ly; y++) n += yearDays(y);
    const leap = leapMonth(ly);
    for (let mo = 1; mo < lm; mo++) { n += monthDays(ly, mo, false); if (leap === mo) n += monthDays(ly, mo, true); }
    return n + ld - 1;
  }

  const ELECTIONS = { "2026-06-03": "지방선거일", "2028-04-12": "국회의원 선거일" };
  const cache = {};
  const key = (o) => `${o.y}-${String(o.m).padStart(2, "0")}-${String(o.d).padStart(2, "0")}`;
  function holidays(year) {                                       // "YYYY-MM-DD" → 이름
    if (cache[year]) return cache[year];
    const groups = [];                                            // { days:[날짜 번호], name, sub: "A"(토·일·겹침) | "L"(설·추석: 일·겹침) | "" }
    const fix = (m, d, name, sub) => groups.push({ days: [dn(year, m, d)], name, sub });
    fix(1, 1, "신정", "");
    const ny = lunarToDn(year, 1, 1); if (ny != null) groups.push({ days: [ny - 1, ny, ny + 1], name: "설날", sub: "L" });
    fix(3, 1, "삼일절", "A");
    if (year >= 2026) fix(5, 1, "노동절", "A");
    fix(5, 5, "어린이날", "A");
    const bd = lunarToDn(year, 4, 8); if (bd != null) groups.push({ days: [bd], name: "부처님오신날", sub: "A" });
    fix(6, 6, "현충일", "");
    if (year >= 2026) fix(7, 17, "제헌절", "A");
    fix(8, 15, "광복절", "A");
    const cs = lunarToDn(year, 8, 15); if (cs != null) groups.push({ days: [cs - 1, cs, cs + 1], name: "추석", sub: "L" });
    fix(10, 3, "개천절", "A");
    fix(10, 9, "한글날", "A");
    fix(12, 25, "성탄절", "A");
    for (const [k, name] of Object.entries(ELECTIONS)) if (+k.slice(0, 4) === year) { const [a, b, c] = k.split("-").map(Number); fix(b, c, name, ""); }

    const map = new Map();                                        // 날짜 번호 → [이름]
    const add = (n, name) => { if (!map.has(n)) map.set(n, []); map.get(n).push(name); };
    groups.forEach((g) => g.days.forEach((n) => add(n, g.name)));
    const wd = (n) => new Date(n * 864e5).getUTCDay();
    groups.sort((a, b) => a.days[0] - b.days[0]);
    for (const g of groups) {                                     // 대체공휴일
      if (!g.sub) continue;
      let need = 0;
      for (const n of g.days) {
        const others = map.get(n).filter((x) => x !== g.name && !x.startsWith("대체")).length > 0;
        if (g.sub === "L" ? (wd(n) === 0 || others) : (wd(n) === 0 || wd(n) === 6 || others)) need++;
      }
      let n = g.days[g.days.length - 1];
      while (need > 0) { n++; if (wd(n) !== 0 && wd(n) !== 6 && !map.has(n)) { add(n, "대체공휴일"); need--; } }
    }
    const out = {}; for (const [n, names] of map) { const o = fromDn(n); if (o.y === year) out[key(o)] = [...new Set(names)].join(" · "); }
    return (cache[year] = out);
  }
  const holidayName = (y, m, d) => holidays(y)[key({ y, m, d })] || "";
  const api = { toLunar, holidays, holidayName };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KDATE = api;
})(this);
