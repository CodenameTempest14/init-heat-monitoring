// Diagrams for the paper, drawn as plain SVG (black and white, prints well). Each entry: { title, w, h, svg }.
// Facts come from the repo: hardware/schematic.html (Rev B), firmware/init, supabase/migrations, web/src.
import { readFileSync } from 'node:fs';
const F = 'font-family="Arial, Helvetica, sans-serif"';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const box = (x, y, w, h, lines, o = {}) => {
  const ls = Array.isArray(lines) ? lines : [lines];
  const fs = o.fs || 13;
  const top = y + h / 2 - ((ls.length - 1) * (fs + 3)) / 2 + fs / 3;
  const t = ls.map((l, i) => `<text x="${x + w / 2}" y="${top + i * (fs + 3)}" text-anchor="middle" font-size="${fs}" ${o.bold && i === 0 ? 'font-weight="700"' : ''} ${F}>${esc(l)}</text>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${o.fill || '#fff'}" stroke="#000" stroke-width="1.6" ${o.dash ? 'stroke-dasharray="6 4"' : ''}/>${t}`;
};
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.fs || 12}" text-anchor="${o.a || 'middle'}" ${o.bold ? 'font-weight="700"' : ''} ${o.fill ? `fill="${o.fill}"` : ''} ${F}>${esc(s)}</text>`;
const line = (pts, o = {}) => {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return `<path d="${d}" fill="none" stroke="${o.c || '#000'}" stroke-width="${o.w || 1.8}" ${o.dash ? 'stroke-dasharray="6 4"' : ''} ${o.arrow ? 'marker-end="url(#ah)"' : ''}/>`;
};
const defs = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#000"/></marker></defs>';
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${defs}<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
const diamond = (cx, cy, w, h, lines) => {
  const ls = Array.isArray(lines) ? lines : [lines];
  const t = ls.map((l, i) => `<text x="${cx}" y="${cy + 4 + (i - (ls.length - 1) / 2) * 14}" text-anchor="middle" font-size="12" ${F}>${esc(l)}</text>`).join('');
  return `<polygon points="${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}" fill="#fff" stroke="#000" stroke-width="1.6"/>${t}`;
};

// 1. System block diagram
const blocks = (() => {
  const w = 900, h = 400;
  let s = '';
  s += box(20, 40, 190, 150, ['Room monitor (device)', 'ESP32 DevKit', 'DHT22 sensor', 'OLED display'], { bold: true, dash: true });
  s += box(20, 230, 190, 60, ['USB power bank', '5 V, powers the device'], {});
  s += line([[115, 230], [115, 192]], { arrow: true });
  s += box(300, 40, 190, 80, ['Wi-Fi hotspot', '(pocket router or phone)'], {});
  s += box(300, 190, 190, 100, ['Supabase (cloud)', 'Postgres database', 'upload function, rules', 'Singapore region'], { bold: true });
  s += box(590, 40, 190, 80, ['Web app (PWA)', 'Vercel static hosting'], { bold: true });
  s += box(590, 190, 190, 100, ['Phone or computer', 'students, teachers,', 'admin (signed in)'], {});
  s += line([[210, 90], [298, 80]], { arrow: true });
  s += text(254, 70, 'Wi-Fi');
  s += line([[395, 122], [395, 188]], { arrow: true });
  s += text(430, 160, 'HTTPS', { a: 'start' });
  s += text(430, 175, 'upload', { a: 'start' });
  s += line([[490, 240], [588, 240]], { arrow: true });
  s += text(540, 232, 'reads', {});
  s += line([[685, 192], [685, 122]], { arrow: true });
  s += text(700, 160, 'page files', { a: 'start' });
  s += line([[210, 70], [210, 70]]);
  s += text(450, 340, 'The device only sends. The public only reads. Settings are changed only by a signed-in admin.', { fs: 13 });
  return { w, h, svg: wrap(w, h, s) };
})();

// 2. Wiring schematic (Rev B, 38-pin ESP32). Power and ground are drawn as net labels so no wires cross.
const wiring = (() => {
  const w = 900, h = 440;
  let s = '';
  const label = (x, y, t) => text(x, y, t, { fs: 11, bold: true });
  s += box(360, 40, 220, 270, [], {});
  s += text(470, 62, 'ESP32 DevKit (38-pin)', { bold: true, fs: 13 });
  s += text(372, 114, 'GPIO 4', { a: 'start' });
  s += text(372, 194, 'GPIO 21 (SDA)', { a: 'start' });
  s += text(372, 234, 'GPIO 22 (SCL)', { a: 'start' });
  s += text(372, 284, '3V3 and GND pins: the power nets', { a: 'start', fs: 10 });
  s += box(20, 70, 170, 110, ['DHT22 (4-pin)', 'pin 1 VCC, pin 2 DATA', 'pin 3 not used, pin 4 GND'], { bold: true, fs: 12 });
  s += line([[190, 110], [360, 110]]);
  s += text(320, 102, 'DATA', { fs: 11 });
  s += line([[275, 110], [275, 80]]);
  s += box(255, 48, 40, 32, '4.7-10 k', { fs: 9, r: 3 });
  s += line([[275, 48], [275, 34]]);
  s += label(275, 28, '3V3');
  s += label(105, 200, 'VCC to 3V3, GND to GND');
  s += box(20, 220, 170, 130, ['OLED 0.96 in', 'SSD1306 128x64', 'I2C address 0x3C', 'GND, VCC, SCK, SDA'], { bold: true, fs: 12 });
  s += line([[190, 190], [360, 190]]);
  s += text(275, 182, 'SDA', { fs: 11 });
  s += line([[190, 230], [360, 230]]);
  s += text(275, 222, 'SCL (SCK)', { fs: 11 });
  s += label(105, 372, 'VCC to 3V3, GND to GND');
  s += box(680, 230, 190, 100, ['USB power bank', 'ROMOSS Sense 8P+', '30 000 mAh, 5 V out'], { bold: true });
  s += line([[680, 280], [582, 280]], { arrow: true });
  s += text(631, 272, '5 V USB', { fs: 11 });
  s += text(470, 296, '(USB-C port)', { fs: 10 });
  s += box(680, 60, 190, 90, ['Reserved', 'GPIO 33: OLED wake button', '(not built yet)'], { dash: true, fs: 12 });
  s += text(450, 410, 'The OLED is powered from the board (3.3 V). No battery pack, converter, fuse or switch (design Rev B, D-008).', { fs: 12 });
  return { w, h, svg: wrap(w, h, s) };
})();

// 3. Firmware flowchart
const flow = (() => {
  const w = 900, h = 560;
  let s = '';
  s += box(330, 10, 240, 40, 'Power on / restart', { r: 20 });
  s += line([[450, 50], [450, 70]], { arrow: true });
  s += box(330, 70, 240, 44, ['Start OLED, read saved Wi-Fi,', 'record reset reason'], {});
  s += line([[450, 114], [450, 134]], { arrow: true });
  s += diamond(450, 175, 260, 70, ['Joined saved Wi-Fi', 'within 20 s?']);
  s += text(590, 168, 'no', {});
  s += line([[580, 175], [680, 175]], { arrow: true });
  s += box(680, 150, 200, 50, ['Open "Init-Setup" page', '(own Wi-Fi, password)'], {});
  s += line([[880, 175], [895, 175], [895, 30], [572, 30]], { arrow: true });
  s += text(760, 22, 'Wi-Fi saved: restart', { fs: 11 });
  s += text(462, 232, 'yes', { a: 'start' });
  s += line([[450, 210], [450, 250]], { arrow: true });
  s += box(330, 250, 240, 44, ['Read DHT22 every 5 s', '(sensor needs 2 s between reads)'], {});
  s += line([[450, 294], [450, 314]], { arrow: true });
  s += diamond(450, 355, 240, 70, ['Reading valid?']);
  s += text(590, 348, 'no', {});
  s += line([[570, 355], [680, 355]], { arrow: true });
  s += box(680, 335, 200, 40, 'Sensor error screen', {});
  s += line([[450, 390], [450, 410]], { arrow: true });
  s += text(462, 404, 'yes', { a: 'start' });
  s += box(330, 410, 240, 44, ['Show on OLED, add to', 'queue (up to 50, oldest first)'], {});
  s += line([[450, 454], [450, 474]], { arrow: true });
  s += box(330, 474, 240, 56, ['Every 60 s (interval): send queue', 'by HTTPS, check certificate,', 'keep the interval and room in reply'], {});
  s += line([[330, 502], [150, 502], [150, 275], [328, 275]], { arrow: true });
  s += text(150, 520, 'repeat forever (no deep sleep, D-018)', { fs: 11 });
  return { w, h, svg: wrap(w, h, s) };
})();

// 4. Upload sequence
const seq = (() => {
  const w = 900, h = 440;
  let s = '';
  const xs = [100, 330, 570, 800];
  const names = ['Device (ESP32)', 'Supabase function', 'Database', 'Web app'];
  xs.forEach((x, i) => {
    s += box(x - 75, 10, 150, 36, names[i], { bold: true, fs: 12 });
    s += line([[x, 46], [x, 420]], { dash: true, w: 1.2 });
  });
  const msg = (y, x1, x2, t) => line([[xs[x1], y], [xs[x2], y]], { arrow: true }) + text((xs[x1] + xs[x2]) / 2, y - 6, t, { fs: 11 });
  s += msg(80, 0, 1, 'POST readings + device key (HTTPS)');
  s += text(330, 98, 'check key, ranges, rate (rejects whole call if bad)', { fs: 10 });
  s += msg(130, 1, 2, 'add offsets, compute heat index, insert');
  s += msg(180, 2, 1, 'saved');
  s += msg(220, 1, 0, 'reply: interval_s and room name');
  s += msg(280, 3, 2, 'GET latest, history, school_day (public key)');
  s += msg(330, 2, 3, 'rows (read only)');
  s += text(570, 380, 'An admin, signed in, may update only the five settings and the room.', { fs: 11 });
  return { w, h, svg: wrap(w, h, s) };
})();

// 5. Database
const db = (() => {
  const w = 900, h = 420;
  let s = '';
  s += box(20, 30, 250, 150, ['devices', 'id, name, room (default Unassigned)', 'key_hash (SHA-256), created_at', 'last_seen_at'], { bold: true, fs: 12 });
  s += box(330, 30, 250, 190, ['readings', 'device_id, recorded_at, received_at', 'temp_c, rh_pct, heat_index_c', 'temp_offset_c, rh_offset_pct', 'room (copied at upload)'], { bold: true, fs: 12 });
  s += box(640, 30, 240, 150, ['readings_hourly', 'device, hour, room', 'averages, minimums, maximums', 'time of each hourly maximum'], { bold: true, fs: 12 });
  s += box(20, 250, 250, 130, ['settings (one row per device)', 'interval_s 60-3600', 'temp and humidity offsets', 'alert level and quiet time'], { bold: true, fs: 12 });
  s += box(330, 270, 250, 100, ['device_health', 'Wi-Fi signal, reset reason,', 'firmware version; admins list'], { bold: true, fs: 12 });
  s += box(640, 230, 240, 140, ['Public functions', 'history, school_day', 'readings_hourly, readings_span', 'device_status view'], { bold: true, fs: 12 });
  s += line([[270, 90], [328, 90]], { arrow: true });
  s += text(300, 82, '1 to many', { fs: 10 });
  s += line([[580, 100], [638, 100]], { arrow: true });
  s += text(610, 92, 'summed', { fs: 10 });
  s += line([[145, 182], [145, 248]], { arrow: true });
  s += line([[580, 320], [638, 300]], { arrow: true });
  return { w, h, svg: wrap(w, h, s) };
})();

// 6. Web app routes
const routes = (() => {
  const w = 900, h = 450;
  let s = '';
  s += box(330, 20, 240, 60, ['Home (#)', 'temperature, humidity, heat index,', 'PAGASA level, online/offline'], { bold: true, fs: 12 });
  s += box(20, 150, 190, 70, ['History', '24 h and 7 d charts + table'], { fs: 12 });
  s += box(230, 150, 190, 70, ['School day (#school)', 'time in each level'], { fs: 12 });
  s += box(440, 150, 190, 70, ['What does this mean?', '(#heat) levels and advice'], { fs: 12 });
  s += box(650, 150, 230, 70, ['Admin (#admin), signed in', 'room, interval, offsets'], { bold: true, fs: 12 });
  s += box(650, 270, 230, 60, ['Admin guide (#guide)', 'how to change each setting'], { fs: 12 });
  [115, 325, 535].forEach((x) => { s += line([[450, 80], [x, 148]], { arrow: true }); });
  s += line([[560, 80], [765, 148]], { arrow: true, dash: true });
  s += line([[765, 222], [765, 268]], { arrow: true });
  s += box(20, 270, 400, 60, ['Readings table (F-24): from-to calendar,', 'hourly averages, CSV; under the History charts'], { fs: 12 });
  s += box(440, 270, 190, 60, ['Heat alerts (#alerts)', 'turn phone alerts on or off'], { fs: 12 });
  s += line([[520, 80], [640, 112], [640, 245], [560, 268]], { arrow: true }); // through the gap between #heat and #admin
  s += box(20, 370, 400, 60, ['Kiosk (#kiosk): whole-screen numbers', 'for a hallway TV or projector'], { fs: 12 });
  s += box(440, 370, 190, 60, ['QR poster (#poster)', 'printable, for a door'], { fs: 12 });
  s += box(650, 370, 230, 60, ['English / Filipino switch', 'on the Room line (home, school, alerts)'], { fs: 12 });
  return { w, h, svg: wrap(w, h, s) };
})();

// 7. Heat alert flow (P05-03, supabase/migrations/20261108120000_push_alerts.sql, supabase/functions/send-alert)
const phones = (list, pw) => {
  const img = (n) => 'data:image/jpeg;base64,' + readFileSync(new URL('./data/screens/' + n + '.jpg', import.meta.url)).toString('base64');
  const gap = 10, w = 600, x0 = (w - (list.length * pw + (list.length - 1) * gap)) / 2;
  const ph = list.map(([n]) => Math.round((pw * dims[n][1]) / dims[n][0]));
  const h = Math.max(...ph) + 50;
  let s = '';
  list.forEach(([n, cap], i) => {
    const x = x0 + i * (pw + gap);
    s += `<image href="${img(n)}" x="${x}" y="4" width="${pw}" height="${ph[i]}"/><rect x="${x}" y="4" width="${pw}" height="${ph[i]}" fill="none" stroke="#000" stroke-width="1"/>` + text(x + pw / 2, Math.max(...ph) + 28, cap, { fs: 12 });
  });
  return { w, h, svg: wrap(w, h, s) };
};
// pixel sizes of the screenshot files in paper/data/screens (width, height)
const dims = { 'home-online': [420, 847], 'home-offline': [420, 847], alerts: [420, 847], charts: [400, 1026], readings: [400, 1073], school: [400, 1108], heat: [400, 1179], guide: [400, 1179], 'admin-signin': [400, 866], admin: [400, 974] };
const phone1 = phones([['home-online', '(a) Live card, online'], ['home-offline', '(b) Offline'], ['charts', '(c) History charts']], 190);
const phone2 = phones([['readings', '(a) Readings table'], ['school', '(b) School day summary'], ['alerts', '(c) Heat alerts']], 190);
const phone3 = phones([['heat', '(a) What the heat index means'], ['guide', '(b) Admin guide']], 190);
const phone4 = phones([['admin-signin', '(a) Admin sign-in'], ['admin', '(b) Admin, signed in']], 190);

const alertSeq = (() => {
  const w = 900, h = 470;
  let s = '';
  const xs = [90, 270, 460, 650, 820];
  const names = ['Device', 'Database', 'send-alert', 'Push service', 'Phone'];
  xs.forEach((x, i) => {
    s += box(x - 70, 10, 140, 36, names[i], { bold: true, fs: 12 });
    s += line([[x, 46], [x, 450]], { dash: true, w: 1.2 });
  });
  // White halo behind each label so the dashed lifelines never cut through the words.
  const lbl = (x, y, t, fs = 11) => `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="middle" stroke="#fff" stroke-width="5" paint-order="stroke" ${F}>${esc(t)}</text>`;
  const msg = (y, x1, x2, t) => line([[xs[x1], y], [xs[x2], y]], { arrow: true }) + lbl((xs[x1] + xs[x2]) / 2, y - 7, t);
  s += msg(80, 4, 3, '1. subscribe (on a tap)');
  s += msg(120, 4, 1, '2. push_subscribe: push address and keys, no name');
  s += msg(170, 0, 1, '3. readings upload');
  s += lbl(270, 196, '4. trigger: rounded heat index >= alert level (default 42 °C)', 10);
  s += lbl(270, 210, 'and quiet time passed (default 60 min)? then save an alert', 10);
  s += msg(250, 1, 2, '5. alert id + secret');
  s += msg(290, 2, 1, '6. read alert, phones');
  s += msg(330, 2, 3, '7. encrypted, signed');
  s += msg(370, 3, 4, '8. notification');
  s += msg(410, 2, 1, '9. write sent / failed');
  s += lbl(450, 444, 'Example notification: "Heat index 43 °C (Danger) in Room 204." Phones that are gone are removed.', 11);
  return { w, h, svg: wrap(w, h, s) };
})();

// Figure 7: the 24-hour run as line graphs (hourly values from data/hourly.json). Two panels on one shared time axis, never
// two scales on one axis: top = degrees Celsius (heat index and temperature), bottom = relative humidity. Black and white:
// the two lines differ by line style and by a direct label, so it still reads when printed or photocopied.
const hourlyChart = (() => {
  const rows = JSON.parse(readFileSync(new URL('./data/hourly.json', import.meta.url), 'utf8')).filter((r) => r.n >= 30); // the last hour has 4 readings: not drawn
  const w = 640, h = 560, L = 62, R = 24;
  const pw = w - L - R, X = (i) => L + (i * pw) / (rows.length - 1);
  const panel = (top, bot, lo, hi, step, label) => {
    const Y = (v) => bot - ((v - lo) * (bot - top)) / (hi - lo);
    let g = '';
    for (let v = lo; v <= hi + 1e-9; v += step) g += `<line x1="${L}" y1="${Y(v)}" x2="${w - R}" y2="${Y(v)}" stroke="#ccc" stroke-width="0.8"/>` + text(L - 8, Y(v) + 4, v, { a: 'end', fs: 11 });
    g += `<line x1="${L}" y1="${top}" x2="${L}" y2="${bot}" stroke="#000" stroke-width="1.2"/><line x1="${L}" y1="${bot}" x2="${w - R}" y2="${bot}" stroke="#000" stroke-width="1.2"/>`;
    g += `<text transform="translate(16 ${(top + bot) / 2}) rotate(-90)" text-anchor="middle" font-size="12" ${F}>${esc(label)}</text>`;
    return { g, Y };
  };
  // ticks every 3 hours, midnight marked
  const hr = (r) => +r.hour_manila.slice(11, 13);
  const ticks = (bot) => rows.map((r, i) => (hr(r) % 3 === 0 ? `<line x1="${X(i)}" y1="${bot}" x2="${X(i)}" y2="${bot + 5}" stroke="#000" stroke-width="1"/>` + text(X(i), bot + 19, String(hr(r)).padStart(2, '0') + ':00', { fs: 11 }) : '')).join('');
  const mid = rows.findIndex((r) => hr(r) === 0);
  let s = '';
  // top panel: heat index and temperature, degrees Celsius
  const A = panel(70, 290, 26, 46, 4, 'Degrees Celsius (°C)');
  s += A.g;
  for (const [v, t] of [[33, 'Extreme caution starts at 33'], [42, 'Danger starts at 42']]) s += `<line x1="${L}" y1="${A.Y(v)}" x2="${w - R}" y2="${A.Y(v)}" stroke="#555" stroke-width="1.1" stroke-dasharray="2 3"/>` + text(w - R - 4, A.Y(v) - 5, t, { a: 'end', fs: 11, fill: '#333' });
  const hi = rows.map((r, i) => [X(i), A.Y(+r.hi_max)]);
  const tp = rows.map((r, i) => [X(i), A.Y(+r.temp_avg)]);
  s += line(tp, { w: 1.8, dash: true }) + line(hi, { w: 2.4 });
  s += hi.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#000" stroke="#fff" stroke-width="1.5"/>`).join('');
  // direct labels (end of the lines are crowded, so they sit at points with free space)
  const iMax = rows.reduce((m, r, i) => (+r.hi_max > +rows[m].hi_max ? i : m), 0);
  s += text(X(iMax) - 8, A.Y(+rows[iMax].hi_max) - 8, `Highest: ${rows[iMax].hi_max} °C at ${String(hr(rows[iMax])).padStart(2, '0')}:00`, { a: 'end', fs: 11, bold: true });
  // bottom panel: relative humidity, per cent
  const B = panel(350, 480, 50, 80, 10, 'Relative humidity (%)');
  s += B.g + line(rows.map((r, i) => [X(i), B.Y(+r.rh_avg)]), { w: 2 });
  s += text(L + 8, B.Y(80) + 14, 'Relative humidity (hourly mean)', { a: 'start', fs: 11 });
  // midnight marker through both panels
  if (mid > 0) s += `<line x1="${X(mid)}" y1="70" x2="${X(mid)}" y2="480" stroke="#888" stroke-width="1" stroke-dasharray="1 4"/>` + text(X(mid) + 4, 64, '3 November', { a: 'start', fs: 11 }) + text(X(mid) - 4, 64, '2 November', { a: 'end', fs: 11 });
  s += ticks(480) + text(L + pw / 2, 520, 'Hour of the day (Philippine time)', { fs: 12 });
  // legend (two series in the top panel): line sample + words
  s += `<line x1="${L}" y1="26" x2="${L + 34}" y2="26" stroke="#000" stroke-width="2.4"/><circle cx="${L + 17}" cy="26" r="3" fill="#000" stroke="#fff" stroke-width="1.5"/>` + text(L + 42, 30, 'Heat index (highest in the hour)', { a: 'start', fs: 12 });
  s += `<line x1="${L + 250}" y1="26" x2="${L + 284}" y2="26" stroke="#000" stroke-width="1.8" stroke-dasharray="6 4"/>` + text(L + 292, 30, 'Temperature (mean of the hour)', { a: 'start', fs: 12 });
  return { w, h, svg: wrap(w, h, s) };
})();

// Figure 1: where the selected classroom's school is. OpenStreetMap tiles (zoom 16) joined into data/abuno-map.png; the pin is
// drawn on top at the school's coordinates (10.29246 N, 123.98739 E, from the OpenStreetMap entry "Abuno High School").
const mapImg = readFileSync(new URL('./data/abuno-map.png', import.meta.url)).toString('base64');
const mapFig = { w: 768, h: 506, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="506" viewBox="0 0 768 506"><rect width="768" height="506" fill="#fff"/><image href="data:image/png;base64,${mapImg}" x="0" y="0" width="768" height="480"/><rect x="0.75" y="0.75" width="766.5" height="478.5" fill="none" stroke="#000" stroke-width="1.5"/><path d="M311 241 C297 219 289 208 289 196 A22 22 0 1 1 333 196 C333 208 325 219 311 241 Z" fill="#fff" stroke="#000" stroke-width="2.5"/><circle cx="311" cy="196" r="8" fill="#000"/><rect x="342" y="170" width="168" height="26" fill="#fff" stroke="#000" stroke-width="1.5"/><text x="426" y="188" text-anchor="middle" font-size="15" font-weight="700" ${F}>Abuno High School</text><text x="384" y="499" text-anchor="middle" font-size="12" ${F}>Abuno, Pajac, Lapu-Lapu City. Map data © OpenStreetMap contributors (ODbL).</text></svg>` };

// ---- Enclosure (draft 8, enclosure/init_case.scad). Numbers below are the model's own values; the check script of the build
// compares them with an OpenSCAD echo (see paper/README.md). X = length (port end at 0), Y = width (0 = front), Z = up. mm.
const C = (() => {
  const wall = 3.2, floor = 3.2, lid = 2.4, gap = 0.6, vest = 30, rear = 12, bank = [167, 80, 33.3], innerY = 86, bayH = 30;
  const outX = vest + bank[0] + 2 * gap + rear + 2 * wall, outY = innerY + 2 * wall, baseH = floor + bank[2] + 2 * gap;
  const bayX = 48.05 + 60, bayOutX = bayX + 2 * wall, bay0 = outX - bayOutX, yb0 = wall + innerY - 0.6 - bank[1];
  return { wall, floor, lid, gap, vest, bank, outX, outY, baseH, bayOutX, bay0, yb0, totalH: baseH + lid + bayH + lid, bayZ0: baseH + lid,
    armOut: 70, armZ: 18, tube: [18.3, 9.3], pod: [40, 26, 16], foot: [3, 36, 24], esp: [48.05, 25.3], espX: bay0 + wall + 30, espY: wall + (innerY - 25.3) / 2,
    scr: [22, 67.4], scrX: wall + vest + gap + 9.9 };
})();
const caseImg = readFileSync(new URL('./data/enclosure-3d.png', import.meta.url)).toString('base64');
const case3d = { w: 960, h: 520, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="520" viewBox="0 0 960 520"><rect width="960" height="520" fill="#fff"/>
<image href="data:image/png;base64,${caseImg}" x="15" y="30" width="930" height="397"/>
<text x="480" y="22" text-anchor="middle" font-size="15" font-weight="700" ${F}>Init case, 3D model with transparent walls (draft 8)</text>
<g font-size="13" ${F}><rect x="60" y="445" width="840" height="62" fill="#fff" stroke="#000" stroke-width="1.2"/>
<rect x="76" y="458" width="16" height="12" fill="#222"/><text x="98" y="469">Power bank (167 x 80 x 33.3)</text>
<rect x="300" y="458" width="16" height="12" fill="#0a7d3b"/><text x="322" y="469">ESP32 board (schematic position)</text>
<rect x="560" y="458" width="16" height="12" fill="#c0392b"/><text x="582" y="469">DHT22 in the sensor pod</text>
<text x="76" y="496">Case body ${f1(C.outX)} x ${f1(C.outY)} x ${f1(C.totalH)} mm (length x width x height); the arm adds 70 mm behind the rear end. The inside parts are drawn schematically.</text></g></svg>` };
function f1(n) { return (Math.round(n * 10) / 10).toString(); }
const caseDims = (() => {
  const S = 2.55, X0 = 85, W = 980, FT = 70; // px per mm, left margin, width, top margin of the front view
  const frontBase = FT + C.totalH * S; // y pixel of z = 0 in the front view
  const topBottom = frontBase + 150 + C.outY * S; // y pixel of y = 0 in the top view
  const px = (x) => X0 + x * S, fz = (z) => frontBase - z * S, ty = (y) => topBottom - y * S;
  const H = Math.round(topBottom + 95);
  const R = (x, y, w, h, st) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" ${st}/>`;
  const sh = 'fill="#5b7a99" fill-opacity="0.13" stroke="#000" stroke-width="1.8"';
  const dash = (c) => `fill="${c}" fill-opacity="0.35" stroke="#333" stroke-width="1.3" stroke-dasharray="6 4"`;
  const T = (x, y, s, o = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="12.5" text-anchor="middle" ${F} ${o}>${esc(s)}</text>`;
  const hd = (x1, x2, y, s, ext) => `<g stroke="#000" stroke-width="1"><line x1="${f1(x1)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y)}"/><line x1="${f1(x1)}" y1="${f1(y - 5)}" x2="${f1(x1)}" y2="${f1(y + 5)}"/><line x1="${f1(x2)}" y1="${f1(y - 5)}" x2="${f1(x2)}" y2="${f1(y + 5)}"/>${ext ? `<line x1="${f1(x1)}" y1="${f1(ext)}" x2="${f1(x1)}" y2="${f1(y)}" stroke-dasharray="2 3" stroke-width=".7"/><line x1="${f1(x2)}" y1="${f1(ext)}" x2="${f1(x2)}" y2="${f1(y)}" stroke-dasharray="2 3" stroke-width=".7"/>` : ''}</g>${T((x1 + x2) / 2, y - 6, s, 'font-weight="700"')}`;
  const vd = (y1, y2, x, s, ext) => `<g stroke="#000" stroke-width="1"><line x1="${f1(x)}" y1="${f1(y1)}" x2="${f1(x)}" y2="${f1(y2)}"/><line x1="${f1(x - 5)}" y1="${f1(y1)}" x2="${f1(x + 5)}" y2="${f1(y1)}"/><line x1="${f1(x - 5)}" y1="${f1(y2)}" x2="${f1(x + 5)}" y2="${f1(y2)}"/>${ext ? `<line x1="${f1(ext)}" y1="${f1(y1)}" x2="${f1(x)}" y2="${f1(y1)}" stroke-dasharray="2 3" stroke-width=".7"/><line x1="${f1(ext)}" y1="${f1(y2)}" x2="${f1(x)}" y2="${f1(y2)}" stroke-dasharray="2 3" stroke-width=".7"/>` : ''}</g><text transform="translate(${f1(x - 7)} ${f1((y1 + y2) / 2)}) rotate(-90)" font-size="12.5" text-anchor="middle" font-weight="700" ${F}>${esc(s)}</text>`;
  const podX = C.outX + C.armOut - 1, armEnd = podX + C.pod[0];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  // ---- FRONT VIEW (the side with the OLED), x to the right, z up
  s += T(W / 2, 24, 'Front view (looking at the OLED wall), walls drawn transparent, parts inside dashed. Sizes in mm', 'font-weight="700" font-size="14"');
  s += R(px(0), fz(C.baseH), C.outX * S, C.baseH * S, sh) + R(px(0), fz(C.baseH + C.lid), C.outX * S, C.lid * S, sh) + R(px(C.bay0), fz(C.totalH), C.bayOutX * S, (C.totalH - C.bayZ0) * S, sh);
  s += R(px(C.outX), fz(C.armZ + C.foot[2] / 2), C.foot[0] * S, C.foot[2] * S, sh) + R(px(C.outX + C.foot[0]), fz(C.armZ + C.tube[1] / 2), (C.armOut - C.foot[0]) * S, C.tube[1] * S, sh) + R(px(podX), fz(C.armZ + 10), C.pod[0] * S, C.pod[2] * S, sh);
  s += R(px(C.wall + C.vest + C.gap), fz(C.floor + C.gap + C.bank[2]), C.bank[0] * S, C.bank[2] * S, dash('#222')) + T(px(C.wall + C.vest + C.gap + C.bank[0] / 2), fz(C.baseH / 2) + 4, 'power bank 167 x 33.3');
  s += R(px(C.espX), fz(C.bayZ0 + 4.6), C.esp[0] * S, 1.6 * S + 2, dash('#0a7d3b')) + T(px(C.espX + C.esp[0] / 2), fz(C.bayZ0 + 4.6) - 8, 'ESP32 board');
  s += R(px(podX + 8), fz(C.armZ + 7), 25 * S, 6.1 * S, dash('#c0392b')) + T(px(podX + C.pod[0] / 2), fz(C.armZ + 10) - 6, 'DHT22 pod');
  s += T(px(C.outX - C.bayOutX / 2), fz(C.totalH) + 16, 'electronics bay', 'font-size="11.5"');
  s += hd(px(0), px(C.outX), frontBase + 34, f1(C.outX) + ' length of the case', frontBase) + hd(px(C.bay0), px(C.outX), frontBase + 66, f1(C.bayOutX) + ' bay', frontBase + 34) + hd(px(C.outX), px(armEnd), frontBase + 98, 'arm and pod: ' + f1(armEnd - C.outX), fz(C.armZ - 8)) + hd(px(0), px(armEnd), frontBase + 130, f1(armEnd) + ' overall with the arm', frontBase + 98);
  s += vd(fz(C.baseH), fz(0), px(0) - 26, f1(C.baseH) + ' base', px(0)) + vd(fz(C.totalH), fz(0), px(0) - 54, f1(C.totalH) + ' total height', px(C.bay0));
  // ---- TOP VIEW (front at the bottom), x to the right, y up the page
  const tTop = ty(C.outY) - 40;
  s += T(W / 2, tTop, 'Top view (lid on, front at the bottom), walls transparent, parts inside dashed. Sizes in mm', 'font-weight="700" font-size="14"');
  s += R(px(0), ty(C.outY), C.outX * S, C.outY * S, sh) + R(px(C.bay0), ty(C.outY), C.bayOutX * S, C.outY * S, sh);
  s += R(px(C.wall + C.vest + C.gap), ty(C.yb0 + C.bank[1]), C.bank[0] * S, C.bank[1] * S, dash('#222')) + T(px(C.wall + C.vest + C.gap + 52), ty(C.yb0 + C.bank[1] / 2) + 4, 'power bank 167 x 80');
  s += R(px(C.scrX), ty(C.yb0 + C.bank[1] / 2 + C.scr[1] / 2), C.scr[0] * S, C.scr[1] * S, 'fill="#fff" stroke="#000" stroke-width="1.4"') + `<text transform="translate(${f1(px(C.scrX + C.scr[0] / 2) + 4)} ${f1(ty(C.yb0 + C.bank[1] / 2))}) rotate(-90)" font-size="11.5" text-anchor="middle" ${F}>bank screen window</text>`;
  s += R(px(C.espX), ty(C.espY + C.esp[1]), C.esp[0] * S, C.esp[1] * S, dash('#0a7d3b')) + T(px(C.espX + C.esp[0] / 2), ty(C.espY + C.esp[1] / 2) + 4, 'ESP32');
  s += R(px(C.outX), ty(C.outY / 2 + C.foot[1] / 2), C.foot[0] * S, C.foot[1] * S, sh) + R(px(C.outX + C.foot[0]), ty(C.outY / 2 + C.tube[0] / 2), (C.armOut - C.foot[0]) * S, C.tube[0] * S, sh) + R(px(podX), ty(C.outY / 2 + C.pod[1] / 2), C.pod[0] * S, C.pod[1] * S, sh) + R(px(podX + 7.5), ty(C.outY / 2 + 7.5), 25 * S, 15 * S, dash('#c0392b'));
  s += T(px(C.outX - C.bayOutX / 2), ty(C.outY) - 8 + C.outY * S * 0 + 0, '', '') + T(px(C.bay0 + C.bayOutX / 2), ty(C.outY) + 16, 'electronics bay ' + f1(C.bayOutX) + ' x ' + f1(C.outY), 'font-size="11.5"');
  s += hd(px(0), px(C.outX), ty(0) + 34, f1(C.outX) + ' length', ty(0)) + hd(px(C.bay0), px(C.outX), ty(0) + 66, f1(C.bayOutX) + ' bay', ty(0) + 34) + hd(px(C.outX), px(armEnd), ty(0) + 66, '70 arm + pod', ty(C.outY / 2 - C.pod[1] / 2));
  s += vd(ty(C.outY), ty(0), px(0) - 26, f1(C.outY) + ' width', px(0)) ;
  s += `<text x="${W / 2}" y="${H - 14}" text-anchor="middle" font-size="12" ${F}>Walls ${C.wall}, floor ${C.floor}, lid ${C.lid}. Sizes are the model's values (draft 8); the case is printed in PETG.</text></svg>`;
  return { w: W, h: H, svg: s };
})();

export const diagrams = {
  map: { title: 'Location of Abuno High School, the school of the selected classroom (Abuno, Pajac, Lapu-Lapu City)', ...mapFig },
  blocks: { title: 'System block diagram of Init', ...blocks },
  case3d: { title: 'The Init case as a 3D model with transparent walls, showing the inside', ...case3d },
  casedims: { title: 'Dimensioned front view and top view of the Init case (millimetres)', ...caseDims },
  wiring: { title: 'Wiring schematic of the room monitor (Rev B)', ...wiring },
  flow: { title: 'Firmware flowchart', ...flow },
  seq: { title: 'Upload and read sequence between device, cloud and web app', ...seq },
  db: { title: 'Database tables and functions', ...db },
  routes: { title: 'Pages of the web app', ...routes },
  phone1: { title: 'Home page of the web app on an Android phone, light mode (5 November 2026)', ...phone1 },
  phone2: { title: 'Readings table, school day summary and heat alerts pages', ...phone2 },
  phone3: { title: 'Help pages: what the heat index means and the admin guide', ...phone3 },
  phone4: { title: 'Admin page: sign-in and settings (test account)', ...phone4 },
  alerts: { title: 'Heat alert sequence from an upload to a notification on a phone', ...alertSeq },
  hourly: { title: 'Heat index, temperature and relative humidity in the 24-hour run (hourly values, 2 to 3 November 2026)', ...hourlyChart },
};
