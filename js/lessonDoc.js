// Đọc file bài học js/content/<học phần>.txt và dựng thành HTML
import { renderFigure } from './figures.js';
import { escapeHtml, renderCodeBlock } from './components.js';

const cache = new Map();

export async function loadModuleContent(modId) {
  if (cache.has(modId)) return;
  const res = await fetch(new URL(`./content/${modId}.txt`, import.meta.url));
  if (!res.ok) throw new Error(`Không tải được content/${modId}.txt (HTTP ${res.status})`);
  cache.set(modId, parseModule(await res.text()));
}

export function getLessonDoc(modId, num) {
  return cache.get(modId)?.[num] || null;
}

function tex(source, display) {
  if (!window.katex) return escapeHtml(source);
  return window.katex.renderToString(source, { displayMode: display, throwOnError: false, strict: 'ignore' });
}

// Công thức $...$, `code`, **đậm** trong một dòng chữ
export function inline(str) {
  return String(str).split(/(`[^`]*`|(?<!\\)\$(?:\\.|[^$\\])+\$)/g).map((part) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    if (part.startsWith('$') && part.endsWith('$') && part.length > 1) return tex(part.slice(1, -1), false);
    return escapeHtml(part.replace(/\\\$/g, '$')).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }).join('');
}

export function parseModule(source) {
  const lessons = {};
  for (const chunk of source.replace(/\r/g, '').split(/^=== /m).slice(1)) {
    const [first, ...lines] = chunk.split('\n');
    lessons[Number(first)] = parseLesson(lines);
  }
  return lessons;
}

function parseLesson(lines) {
  const doc = { outcomes: [], sections: [] };
  let section = null;
  let i = 0;
  const push = (html) => { if (section) section.html += html; };
  const takeUntil = (end) => {
    const out = [];
    while (i < lines.length && lines[i].trim() !== end) out.push(lines[i++]);
    i += 1;
    return out;
  };
  const takeWhile = (test) => {
    const out = [];
    while (i < lines.length && test(lines[i])) out.push(lines[i++]);
    return out;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    if (line.startsWith('@goal ')) {
      doc.outcomes.push(line.slice(6).trim()); i += 1;
    } else if (line.startsWith('## ')) {
      section = { id: `muc-${doc.sections.length + 1}`, heading: `${doc.sections.length + 1}. ${line.slice(3).trim()}`, html: '' };
      doc.sections.push(section); i += 1;
    } else if (line.startsWith('$$')) {
      let body = line.slice(2);
      i += 1;
      if (body.trim().endsWith('$$')) body = body.trim().slice(0, -2);
      else body = [body, ...takeUntil('$$')].join('\n');
      const note = lines[i]?.startsWith('> ') ? lines[i++].slice(2) : '';
      push(`<div class="cong-thuc">${tex(body.trim(), true)}${note ? `<span class="chu-thich">${inline(note)}</span>` : ''}</div>`);
    } else if (line.startsWith('~~~')) {
      const [lang, filename = ''] = line.slice(3).trim().split(/\s+/);
      i += 1;
      const content = takeUntil('~~~').join('\n');
      if (lang === 'out') push(`<div class="ket-qua-chay"><span>Kết quả chạy</span><pre>${escapeHtml(content)}</pre></div>`);
      else push(renderCodeBlock({ lang: 'python', filename, content }));
    } else if (line.startsWith('!fig ')) {
      const [kind, ...cap] = line.slice(5).split('|');
      i += 1;
      const figure = takeUntil('!end');
      try {
        push(renderFigure(kind.trim(), figure, cap.join('|').trim()));
      } catch (e) {
        console.error('Hình lỗi:', cap.join('|'), e);
      }
    } else if (line.startsWith('|')) {
      const rows = takeWhile((l) => l.startsWith('|')).map((l) => l.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|')));
      const [head, ...body] = rows;
      push(`<div class="bang-boc"><table class="bang"><thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else if (line.startsWith('- ')) {
      push(`<ul class="ds-bai">${takeWhile((l) => l.startsWith('- ')).map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
    } else if (line.startsWith('?? ')) {
      const q = line.slice(3); i += 1;
      const a = takeWhile((l) => l.startsWith('=> ')).map((l) => `<p>${inline(l.slice(3))}</p>`).join('');
      push(`<details class="tu-kiem-tra"><summary>${inline(q)}</summary><div>${a}</div></details>`);
    } else if (line.startsWith('!! ')) {
      push(`<div class="luu-y">${inline(line.slice(3))}</div>`); i += 1;
    } else {
      const para = [line]; i += 1;
      para.push(...takeWhile((l) => l.trim() && !/^(## |\$\$|~~~|!fig |\||- |\?\? |!! |@goal )/.test(l)));
      push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return doc;
}
