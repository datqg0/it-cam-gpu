// Thành phần giao diện dùng chung
import { TRACKS, getModulesByTrack } from './data/curriculum.js';
import { iconSvg } from './icons.js';

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Tokenizer 1 lượt tránh hỏng thẻ HTML khi tô màu Python
export function highlightPython(code = '') {
  const keywords = new Set([
    'def', 'class', 'return', 'import', 'from', 'if', 'else', 'elif',
    'for', 'in', 'with', 'as', 'True', 'False', 'None', 'and', 'or', 'not',
    'assert', 'super', 'self', 'pass', 'continue', 'break', 'lambda', 'yield',
  ]);
  const pattern = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;

  let out = '';
  let last = 0;
  let m;
  while ((m = pattern.exec(code)) !== null) {
    out += escapeHtml(code.slice(last, m.index));
    const [full, comment, str, num, word] = m;
    if (comment) out += `<span class="tok-com">${escapeHtml(comment)}</span>`;
    else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
    else if (num) out += `<span class="tok-num">${escapeHtml(num)}</span>`;
    else if (word) {
      if (keywords.has(word)) out += `<span class="tok-kw">${escapeHtml(word)}</span>`;
      else if (code[m.index + full.length] === '(') out += `<span class="tok-fn">${escapeHtml(word)}</span>`;
      else out += escapeHtml(word);
    }
    last = m.index + full.length;
  }
  out += escapeHtml(code.slice(last));
  return out;
}

export function showToast(msg) {
  const host = document.getElementById('toast-vung');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .25s ease, transform .25s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

export function renderModuleSwitcher(activeMod, targetPrefix = '#/hp/') {
  const groups = TRACKS.map((t) => {
    const mods = getModulesByTrack(t.id);
    const links = mods.map((m) => {
      const current = m.id === activeMod.id ? ' aria-current="page"' : '';
      const href = targetPrefix === '#/vong-thi/'
        ? (m.rounds.length ? `#/vong-thi/${m.id}` : `#/hp/${m.id}`)
        : `${targetPrefix}${m.id}`;
      return `<a href="${href}"${current}><b>${m.code}</b><span>${escapeHtml(m.title)}</span></a>`;
    }).join('');
    return `<div class="nhom-menu"><h4>${escapeHtml(t.title)}</h4>${links}</div>`;
  }).join('');

  return `
    <details class="chon-hp">
      <summary>
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:1em;height:1em;color:var(--xanh)"><path d="M6 9l6 6 6-6"/></svg>
        <span class="ma-nho">${activeMod.code}</span>
        <span>${escapeHtml(activeMod.title)}</span>
        <span class="doi-chu">Đổi học phần</span>
      </summary>
      <div class="menu-hp" role="menu">${groups}</div>
    </details>
  `;
}

export function renderHeroAttentionWidget(active = false) {
  return `
    <button type="button" class="cong-tac" id="hero-switch" aria-pressed="${active ? 'true' : 'false'}" aria-label="Bật hoặc tắt luồng Attention minh hoạ">
      <svg viewBox="0 0 440 236" role="img" aria-label="Sơ đồ minh hoạ Attention bật tắt">
        <!-- Dây nối nền -->
        <path class="day-tinh" d="M68 118 V66 H156 M248 66 H366 V92 M366 164 V196 H68 V142"/>
        <!-- Dòng tín hiệu chạy khi bật -->
        <path class="day-dong" d="M68 118 V66 H248 H366 V92 M366 164 V196 H68 V142"/>

        <!-- Nguồn Q·Kᵀ (bên trái, hoàn toàn tách khỏi thanh trọng số) -->
        <g>
          <line x1="44" y1="118" x2="92" y2="118" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"/>
          <line x1="54" y1="142" x2="82" y2="142" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
          <text x="98" y="114" fill="#cbd5e1" font-family="Baloo 2, sans-serif" font-size="13.5" font-weight="700">Q·Kᵀ</text>
          <text x="98" y="135" fill="#f8fafc" font-family="Baloo 2, sans-serif" font-size="16" font-weight="800">dₖ=64</text>
          <text x="98" y="153" fill="#94a3b8" font-family="Be Vietnam Pro, sans-serif" font-size="11.5" font-weight="600">÷ 8</text>
        </g>

        <!-- Công tắc Softmax -->
        <g class="can-gat">
          <line x1="162" y1="66" x2="240" y2="66" stroke="#3b82f6" stroke-width="8" stroke-linecap="round"/>
        </g>
        <circle cx="162" cy="66" r="7" fill="#0f172a" stroke="#e2e8f0" stroke-width="4"/>
        <circle cx="242" cy="66" r="7" fill="#0f172a" stroke="#e2e8f0" stroke-width="4"/>
        <text x="202" y="96" text-anchor="middle" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">softmax</text>

        <!-- Thanh trọng số mini giữa mạch (rộng rãi, không đè chữ) -->
        <g class="thanh-trong" transform="translate(174, 120)">
          <text x="0" y="11" fill="#94a3b8" font-family="Be Vietnam Pro, sans-serif" font-size="11" font-weight="600">con</text>
          <rect x="34" y="2" width="12" height="10" rx="3" fill="#60a5fa"/>
          <text x="52" y="11" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="10">0,12</text>

          <text x="0" y="29" fill="#f8fafc" font-family="Be Vietnam Pro, sans-serif" font-size="11" font-weight="700">bơi</text>
          <rect x="34" y="20" width="54" height="10" rx="3" fill="#fbbf24"/>
          <text x="94" y="29" fill="#fde68a" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">0,76</text>

          <text x="0" y="47" fill="#94a3b8" font-family="Be Vietnam Pro, sans-serif" font-size="11" font-weight="600">nước</text>
          <rect x="34" y="38" width="12" height="10" rx="3" fill="#60a5fa"/>
          <text x="52" y="47" fill="#cbd5e1" font-family="JetBrains Mono, monospace" font-size="10">0,12</text>
        </g>

        <!-- Đèn / Head Output bên phải -->
        <g>
          <circle class="vong-sang" cx="366" cy="126" r="48" fill="#fbbf24" opacity="0.22"/>
          <circle class="vong-sang" cx="366" cy="126" r="34" fill="#fbbf24" opacity="0.34"/>
          <path class="loi-den" d="M366 90a27 27 0 0 0-15 50c3 2.5 5 6.2 5 10h20c0-3.8 2-7.5 5-10a27 27 0 0 0-15-50z"/>
          <line x1="356" y1="157" x2="376" y2="157" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
          <line x1="359" y1="165" x2="373" y2="165" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
          <!-- Lõi dây tóc biểu tượng neuron -->
          <path d="M356 126h6l3.5-8 4 16 3.5-8h4" fill="none" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
      </svg>
      <div class="chu-switch" id="hero-switch-text">${
        active
          ? 'Attention bật: token <span>“cá”</span> gán trọng số <span>0,76</span> cho <span>“bơi”</span>.'
          : 'Luồng forward đang ngắt. Bấm để bật Attention.'
      }</div>
    </button>
  `;
}

export function renderCodeBlock(codeObj) {
  const { lang = 'python', filename, content } = codeObj;
  const highlighted = lang === 'py' || lang === 'python'
    ? highlightPython(content)
    : escapeHtml(content);
  return `
    <div class="khung-code">
      <div class="dau-code">
        <span>${escapeHtml(filename || lang)}</span>
        <button type="button" class="nut-chep" data-copy-code="1">Chép code</button>
      </div>
      <pre data-raw="${escapeHtml(content)}"><code>${highlighted}</code></pre>
    </div>
  `;
}

export function renderAvatar(name, colorIdx = 0, picture = '') {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  if (picture && /^https:\/\//i.test(picture)) {
    return `<span class="mat mau${colorIdx % 6} co-anh" aria-hidden="true"><img src="${escapeHtml(picture)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()"><b>${escapeHtml(initial)}</b></span>`;
  }
  return `<span class="mat mau${colorIdx % 6}" aria-hidden="true">${escapeHtml(initial)}</span>`;
}

export function renderGoogleIcon() {
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="flex:none">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>`;
}

export function renderLabChip(modId, lab, done = false) {
  const devIcon = lab.needGpu ? iconSvg('cpu', 'ic') : iconSvg('laptop', 'ic');
  return `
    <a class="ic-the ${done ? 'xong' : ''}" href="#/thuc-hanh/${modId}/${lab.num}">
      <div class="chan-dau">
        <span class="ma-th">${escapeHtml(lab.code)}</span>
        <span class="den-tt" aria-label="${done ? 'Đã hoàn thành' : 'Chưa làm'}"></span>
      </div>
      <strong>${escapeHtml(lab.title)}</strong>
      <div class="meta-th">${escapeHtml(lab.hours)}, ${escapeHtml(lab.after)}</div>
      <div class="thiet-bi ${lab.needGpu ? 'gpu' : ''}">${devIcon}<span>${escapeHtml(lab.device)}</span></div>
    </a>
  `;
}
