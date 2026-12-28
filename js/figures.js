// Vẽ hình minh hoạ SVG từ mô tả ngắn trong file bài học (khối !fig ... !end)
const W = 440;
const COLORS = ['#2563eb', '#f59e0b', '#15803d', '#b91c1c', '#7c3aed', '#0e7490'];
const INK = '#0f172a';
const DIM = '#475569';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function wrap(text, maxChars) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function text(x, y, str, { size = 13, fill = INK, anchor = 'middle', weight = 500 } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(str)}</text>`;
}

function box(x, y, w, h, color, fill = '#fff') {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${color}" stroke-width="2"/>`;
}

function arrow(x1, y1, x2, y2, color = DIM) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d) => `${(x2 - 7 * Math.cos(a + d)).toFixed(1)},${(y2 - 7 * Math.sin(a + d)).toFixed(1)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2"/><polygon points="${x2},${y2} ${p(0.45)} ${p(-0.45)}" fill="${color}"/>`;
}

// Một ô: "Tiêu đề :: chú thích"
function node(x, y, w, raw, color) {
  const [title, sub = ''] = raw.split('::').map((s) => s.trim());
  const t = wrap(title, Math.floor((w - 14) / 7.4));
  const s = sub ? wrap(sub, Math.floor((w - 14) / 6.2)) : [];
  const h = 16 + t.length * 17 + s.length * 14;
  const draw = (height) => {
    const top = y + (height - h) / 2 + 20;
    return box(x, y, w, height, color)
      + t.map((l, i) => text(x + w / 2, top + i * 17, l, { weight: 700 })).join('')
      + s.map((l, i) => text(x + w / 2, top + t.length * 17 + i * 14 - 2, l, { size: 11.5, fill: DIM })).join('');
  };
  return { h, draw };
}

// flow: mỗi dòng là một bước; "A || B" đặt song song
function flow(lines) {
  let y = 4;
  let out = '';
  lines.forEach((line, row) => {
    const parts = line.split('||').map((s) => s.trim());
    const gap = 10;
    const w = parts.length === 1 ? 360 : (W - 8 - gap * (parts.length - 1)) / parts.length;
    const nodes = parts.map((p, i) => node(parts.length === 1 ? 40 : 4 + i * (w + gap), y, w, p, COLORS[row % COLORS.length]));
    const h = Math.max(...nodes.map((n) => n.h));
    out += nodes.map((n) => n.draw(h)).join('');
    y += h;
    if (row < lines.length - 1) {
      out += arrow(W / 2, y + 2, W / 2, y + 22);
      y += 24;
    }
  });
  return { h: y + 4, body: out };
}

// cycle: các bước lặp lại, mũi tên quay về đầu
function cycle(lines) {
  const f = flow(lines);
  const mid = (f.h - 4) / 2;
  const loop = `<path d="M400 ${f.h - 28} C436 ${f.h - 30}, 436 ${mid}, 432 ${mid} L432 40 C432 26, 420 24, 408 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="6 4"/><polygon points="401,24 410,19 410,29" fill="#f59e0b"/>`;
  return { h: f.h, body: f.body + loop };
}

// bars: "nhãn = giá trị" (tuỳ chọn "nhãn = giá trị ; chữ hiển thị"), @unit, @log
function bars(lines) {
  const unit = lines.find((l) => l.startsWith('@unit'))?.slice(5).trim() || '';
  const log = lines.some((l) => l.trim() === '@log');
  const items = lines.filter((l) => !l.startsWith('@')).map((l) => {
    const i = l.lastIndexOf('=');
    const [num, shown] = l.slice(i + 1).split(';').map((s) => s.trim());
    return { label: l.slice(0, i).trim(), v: Number(num), shown };
  });
  const scale = (v) => (log ? Math.log10(1 + v) : v);
  const max = Math.max(...items.map((i) => scale(Math.abs(i.v))), 1e-9);
  let y = 4;
  let out = '';
  items.forEach((it, idx) => {
    const lab = wrap(it.label, 58);
    lab.forEach((l, i) => { out += text(4, y + 13 + i * 15, l, { anchor: 'start', size: 12.5 }); });
    y += lab.length * 15 + 4;
    const w = Math.max(3, (scale(Math.abs(it.v)) / max) * 320);
    out += `<rect x="4" y="${y}" width="${w.toFixed(1)}" height="15" rx="5" fill="${COLORS[idx % COLORS.length]}"/>`;
    out += text(w + 12, y + 12, it.shown || `${it.v.toLocaleString('vi-VN')} ${unit}`.trim(), { anchor: 'start', weight: 700, size: 12.5 });
    y += 24;
  });
  return { h: y + 2, body: out };
}

let figureId = 0;

// plot: "tên = biểu thức JS theo x", @x a b nhãn, @y nhãn, @logx, @logy, @ymax
function plot(lines) {
  const opt = {};
  const series = [];
  for (const l of lines) {
    if (l.startsWith('@')) {
      const [k, ...rest] = l.slice(1).split(' ');
      opt[k] = rest.join(' ');
    } else {
      const i = l.lastIndexOf(' = ') + 1;
      series.push({
        name: l.slice(0, i).trim(),
        // Biểu thức chỉ đến từ file bài học đi kèm trang
        fn: new Function('x', `const {abs,exp,log,log2,log10,sqrt,pow,min,max,cos,sin,PI,floor,ceil,tanh}=Math; return (${l.slice(i + 1)});`),
      });
    }
  }
  const [a, b, ...xl] = (opt.x || '0 1').split(' ');
  const x0 = Number(a);
  const x1 = Number(b);
  const logx = 'logx' in opt;
  const logy = 'logy' in opt;
  const ty = (v) => (logy ? Math.log10(v) : v);
  const data = series.map((s) => Array.from({ length: 161 }, (_, i) => {
    const t = i / 160;
    const x = logx ? x0 * (x1 / x0) ** t : x0 + (x1 - x0) * t;
    return [t, ty(s.fn(x))];
  }));
  const ys = data.flat().map((p) => p[1]).filter(Number.isFinite);
  let lo = opt.ymin !== undefined ? Number(opt.ymin) : Math.min(...ys, logy ? Infinity : 0);
  let hi = opt.ymax !== undefined ? Number(opt.ymax) : Math.max(...ys);
  if (hi - lo < 1e-9) hi = lo + 1;
  // Mốc trục y là số tròn; đường vượt khung bị cắt thay vì ép phẳng
  const rough = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  let step = mag * [1, 2, 2.5, 5, 10].find((m) => m * mag >= rough);
  if (logy) step = Math.max(1, Math.ceil(rough));
  lo = opt.ymin !== undefined ? lo : Math.floor(lo / step) * step;
  const count = Math.ceil((hi - lo) / step - 1e-9);
  hi = lo + count * step;
  const clip = `cat-${(figureId += 1)}`;
  const L = 52; const R = 420; const T = 24; const B = 220;
  const px = (t) => L + t * (R - L);
  const py = (v) => B - ((Math.min(hi + 4 * (hi - lo), Math.max(lo - 4 * (hi - lo), v)) - lo) / (hi - lo)) * (B - T);
  const fmt = (v) => {
    if (v !== 0 && (Math.abs(v) >= 100000 || Math.abs(v) < 0.001)) return v.toExponential(0);
    return String(Number(v.toPrecision(3))).replace('.', ',');
  };
  let out = `<clipPath id="${clip}"><rect x="${L}" y="${T - 2}" width="${R - L + 2}" height="${B - T + 4}"/></clipPath>`;
  for (let i = 0; i <= count; i += 1) {
    const v = lo + i * step;
    out += `<line x1="${L}" x2="${R}" y1="${py(v)}" y2="${py(v)}" stroke="#dbe5f5"/>`;
    out += text(L - 6, py(v) + 4, logy ? `1e${Math.round(v)}` : fmt(v), { size: 11, fill: DIM, anchor: 'end' });
  }
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    const xv = logx ? x0 * (x1 / x0) ** t : x0 + (x1 - x0) * t;
    out += text(px(t), B + 15, fmt(xv), { size: 11, fill: DIM });
  }
  out += `<path d="M${L} ${T}V${B}H${R}" fill="none" stroke="${DIM}" stroke-width="1.5"/>`;
  data.forEach((pts, k) => {
    const d = pts.filter((p) => Number.isFinite(p[1])).map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join('');
    out += `<path clip-path="url(#${clip})" d="${d}" fill="none" stroke="${COLORS[k % COLORS.length]}" stroke-width="2.6" ${k >= 2 ? 'stroke-dasharray="7 3"' : ''}/>`;
  });
  if (opt.y) out += text(4, 12, opt.y, { size: 12, fill: DIM, anchor: 'start', weight: 700 });
  if (xl.length) out += text((L + R) / 2, B + 32, xl.join(' '), { size: 12, fill: DIM, weight: 700 });
  let y = B + 52;
  series.forEach((s, k) => {
    out += `<rect x="${L}" y="${y - 9}" width="16" height="5" rx="2" fill="${COLORS[k % COLORS.length]}"/>`;
    out += text(L + 24, y - 2, s.name, { size: 12, anchor: 'start' });
    y += 18;
  });
  return { h: y - 8, body: out };
}

// compare: "# Tiêu đề cột" rồi các dòng ý
function compare(lines) {
  const cols = [];
  for (const l of lines) {
    if (l.startsWith('#')) cols.push({ title: l.slice(1).trim(), items: [] });
    else cols[cols.length - 1].items.push(l);
  }
  const gap = 8;
  const w = (W - 8 - gap * (cols.length - 1)) / cols.length;
  const chars = Math.floor((w - 14) / 6.3);
  const built = cols.map((c) => {
    const title = wrap(c.title, Math.floor((w - 10) / 7.4));
    return { title, items: c.items.map((i) => wrap(i, chars)) };
  });
  const headH = Math.max(...built.map((c) => c.title.length)) * 17 + 14;
  const h = headH + Math.max(...built.map((c) => c.items.reduce((s, i) => s + i.length * 14 + 10, 0))) + 10;
  const body = built.map((c, i) => {
    const x = 4 + i * (w + gap);
    const color = COLORS[i % COLORS.length];
    let s = box(x, 4, w, h, color) + `<rect x="${x + 1}" y="5" width="${w - 2}" height="${headH}" rx="9" fill="${color}" opacity=".13"/>`;
    c.title.forEach((l, j) => { s += text(x + w / 2, 24 + j * 17, l, { weight: 800 }); });
    let y = headH + 22;
    c.items.forEach((item) => {
      item.forEach((l, j) => { s += text(x + w / 2, y + j * 14, l, { size: 11.5 }); });
      y += item.length * 14 + 10;
    });
    return s;
  }).join('');
  return { h: h + 8, body };
}

// matrix: các hàng số cách nhau bởi khoảng trắng; @cols, @rows (phân tách bằng |)
function matrix(lines) {
  const get = (k) => lines.find((l) => l.startsWith(k))?.slice(k.length).split('|').map((s) => s.trim().replace(/_/g, ' '));
  const colsL = get('@cols');
  const rowsL = get('@rows');
  const rows = lines.filter((l) => !l.startsWith('@')).map((l) => l.trim().split(/\s+/));
  const n = Math.max(...rows.map((r) => r.length));
  const left = rowsL ? 96 : 8;
  const long = colsL?.some((c) => c.length > 8);
  const cw = Math.min(long ? 100 : 64, (W - left - 8) / n);
  const ch = Math.min(38, cw);
  const x0 = rowsL ? left : (W - cw * n) / 2;
  const heads = (colsL || []).map((c) => wrap(c, Math.max(4, Math.floor(cw / 6.6))));
  const y0 = colsL ? 10 + Math.max(...heads.map((h) => h.length)) * 14 : 6;
  const nums = rows.flat().map((v) => Math.abs(parseFloat(v.replace(',', '.')))).filter(Number.isFinite);
  const max = Math.max(...nums, 1e-9);
  let out = '';
  heads.forEach((h, j) => h.forEach((l, i) => { out += text(x0 + j * cw + cw / 2, y0 - 9 - (h.length - 1 - i) * 14, l, { size: 11.5, fill: DIM, weight: 700 }); }));
  rows.forEach((r, i) => {
    if (rowsL) out += text(x0 - 8, y0 + i * ch + ch / 2 + 4, rowsL[i] || '', { size: 11.5, fill: DIM, anchor: 'end', weight: 700 });
    r.forEach((v, j) => {
      const num = Math.abs(parseFloat(v.replace(',', '.')));
      const alpha = Number.isFinite(num) ? 0.06 + 0.62 * (num / max) : 0;
      out += `<rect x="${x0 + j * cw + 1}" y="${y0 + i * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="5" fill="${Number.isFinite(num) ? `rgba(37,99,235,${alpha.toFixed(2)})` : '#e2e8f0'}"/>`;
      if (cw >= 22) out += text(x0 + j * cw + cw / 2, y0 + i * ch + ch / 2 + 4, v.replace(/_/g, ' '), { size: cw < 40 ? 10.5 : 12, fill: alpha > 0.45 ? '#fff' : INK, weight: 700 });
    });
  });
  return { h: y0 + rows.length * ch + 6, body: out };
}

// gantt: "tên hàng : bắt_đầu-kết_thúc nhãn , bắt_đầu-kết_thúc nhãn"
function gantt(lines) {
  const axis = lines.find((l) => l.startsWith('@x'))?.slice(2).trim() || '';
  const rows = lines.filter((l) => !l.startsWith('@')).map((l) => {
    const i = l.indexOf(':');
    return {
      name: l.slice(0, i).trim(),
      segs: l.slice(i + 1).split(',').map((s) => {
        const m = s.trim().match(/^([\d.]+)-([\d.]+)\s*(.*)$/);
        return { a: Number(m[1]), b: Number(m[2]), label: m[3] };
      }),
    };
  });
  const max = Math.max(...rows.flatMap((r) => r.segs.map((s) => s.b)));
  const L = 92;
  const sx = (v) => L + (v / max) * (W - L - 6);
  let y = 4;
  let out = '';
  rows.forEach((r) => {
    out += text(L - 8, y + 19, r.name, { anchor: 'end', size: 12, weight: 700 });
    r.segs.forEach((s) => {
      const idle = s.label === '-';
      const color = idle ? '#cbd5e1' : COLORS[[...s.label].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
      out += `<rect x="${sx(s.a) + 1}" y="${y}" width="${Math.max(2, sx(s.b) - sx(s.a) - 2)}" height="28" rx="5" fill="${color}"/>`;
      if (!idle && s.label && sx(s.b) - sx(s.a) > s.label.length * 6) out += text((sx(s.a) + sx(s.b)) / 2, y + 18, s.label, { size: 11, fill: '#fff', weight: 700 });
    });
    y += 36;
  });
  out += arrow(L, y + 4, W - 6, y + 4);
  if (axis) out += text((L + W) / 2, y + 22, axis, { size: 12, fill: DIM });
  return { h: y + 28, body: out };
}

const KINDS = { flow, cycle, bars, plot, compare, matrix, gantt };

// svg: phần tử SVG viết tay (chỉ từ file bài học đi kèm trang), "@h 200" đặt chiều cao
function raw(lines) {
  const hLine = lines.find((l) => l.startsWith('@h '));
  return { h: hLine ? Number(hLine.slice(3)) : 220, body: lines.filter((l) => !l.startsWith('@')).join('') };
}
KINDS.svg = raw;

export function renderFigure(kind, lines, caption) {
  const draw = KINDS[kind];
  const body = lines.filter((l) => l.trim());
  if (!draw) return '';
  const { h, body: svg } = draw(body);
  return `<figure class="hinh"><svg viewBox="0 0 ${W} ${Math.ceil(h)}" role="img" aria-label="${esc(caption)}">${svg}</svg><figcaption>${esc(caption)}</figcaption></figure>`;
}
