// Toàn bộ các trang (views) của IT cầm GPU
import { TRACKS, MODULES, getModule, getModulesByTrack } from './data/curriculum.js';
import { getLessonContent } from './data/lessons.js';
import { getPracticeDetail } from './data/practices.js';
import { ROADMAP_STAGES } from './data/roadmap.js';
import { generateQuiz, isNumericAnswerCorrect } from './data/quiz.js';
import {
  loadState,
  getCurrentUser,
  getLeaderboardRows,
  formatDuration,
} from './storage.js';
import { iconSvg } from './icons.js';
import {
  escapeHtml,
  renderModuleSwitcher,
  renderHeroAttentionWidget,
  renderCodeBlock,
  renderAvatar,
  renderLabChip,
} from './components.js';

// 1. TRANG CHỦ
export function renderHomeView() {
  const state = loadState();
  const user = state.user;

  const tracksHtml = TRACKS.map((track) => {
    const mods = getModulesByTrack(track.id);
    const gridCls = mods.length === 1 ? 'ds-hp mot-cot' : 'ds-hp';

    const cards = mods.map((m) => {
      const miniTiles = m.lessons.map((l) => {
        const done = !!state.passedLessons[`${m.id}/${l.n}`]?.passed;
        return `<a class="o-lk ${done ? 'co' : ''}" href="#/hp/${m.id}/bai/${l.n}" title="${escapeHtml(`Bài ${l.n}: ${l.title}`)}">${iconSvg(l.icon, 'lk')}</a>`;
      }).join('');

      const roundsNote = m.roundsCount > 0
        ? `${m.roundsCount} vòng thi đang mở`
        : 'Không có vòng thi';

      const searchBlob = `${m.code} ${m.title} ${m.desc} ${m.lessons.map((l) => l.title).join(' ')}`.toLowerCase();

      return `
        <article class="the the-hp" data-mod-track="${track.id}" data-search="${escapeHtml(searchBlob)}">
          <div class="dau-hp">
            <span class="ma-hp">${m.code}</span>
            <h4>${escapeHtml(m.title)}</h4>
          </div>
          <p class="mota-hp">${escapeHtml(m.desc)} ${escapeHtml(m.prereq)}</p>
          <div class="day-lk" aria-label="Danh sách nhanh các bài của ${m.code}">
            ${miniTiles}
          </div>
          <div class="so-hp">
            <span><b>${m.lessons.length}</b> ${m.unitLabel}</span>
            <span><b>${m.questionsCount}</b> câu hỏi</span>
            <span><b>${m.practices.length}</b> ${m.practiceLabel}</span>
          </div>
          <div class="chan-hp">
            <a class="nut phu nho" href="#/hp/${m.id}">Xem học phần ${iconSvg('arrowR', 'ic')}</a>
            <span class="tt-vong">${roundsNote}</span>
          </div>
        </article>
      `;
    }).join('');

    return `
      <section class="chang" data-track-sec="${track.id}" aria-labelledby="track-${track.id}">
        <h3 id="track-${track.id}">${escapeHtml(track.title)}</h3>
        <div class="${gridCls}">${cards}</div>
      </section>
    `;
  }).join('');

  return `
    <section class="mo-dau">
      <div>
        <h1>Học AI nâng cao.<br>Thi từng vòng.</h1>
        <p class="dan">Đọc bài, tự tay code PyTorch, luyện tập chấm ngay và thi từng vòng có xếp hạng. Mỗi người một bộ số, nên điểm là của chính bạn.</p>
        <div class="hang-nut">
          <a class="nut" href="#/hp/ai01/bai/1">Vào bài 1 ${iconSvg('arrowR', 'ic')}</a>
          ${
            user
              ? `<a class="nut phu" href="#/hp/ai03">Mở Transformer (AI03)</a>`
              : `<a class="nut phu" href="#/vao?tab=dang-ky">Tạo tài khoản</a>`
          }
        </div>
      </div>
      <div>${renderHeroAttentionWidget(false)}</div>
    </section>

    <div class="luu-y">
      Trang này tổng hợp kiến thức AI nâng cao theo hướng tự học và thực chiến từ kỹ sư phần mềm. Nội dung luôn được cập nhật, có thể có chỗ chưa chuẩn. Thấy chỗ sai, bạn <a href="#/lien-he">báo giúp nhé</a>.
    </div>

    <div class="cap-noi-bat">
      <a class="the lo-trinh-dau" href="#/lo-trinh">
        <div class="bieu-tuong">${iconSvg('chip', 'ic')}</div>
        <div class="chu">
          <span class="phu-de">Lộ trình làm thật</span>
          <strong>Build hệ thống RAG + Agent qua 7 chặng</strong>
          <span class="mo-ta">Hướng dẫn chi tiết từ bộ golden set tới guardrails production.</span>
        </div>
        <span class="mui" aria-hidden="true">→</span>
      </a>

      <a class="the lo-trinh-dau noi-vang" href="#/ai20k">
        <div class="bieu-tuong">${iconSvg('check', 'ic')}</div>
        <div class="chu">
          <span class="phu-de">Luyện thi ĐGNL · AI20K</span>
          <strong>6 đề ĐGNL &amp; 12 chuyên đề Bloom</strong>
          <span class="mo-ta">Trắc nghiệm, Điền số, Output, Tự luận/Code + tự chấm Rubric.</span>
        </div>
        <span class="mui" aria-hidden="true">→</span>
      </a>
    </div>

    <div class="tua-muc">
      <h2>Các học phần</h2>
      <p>19 học phần · 1 đồ án · 18 đề AI20K — chọn bất kỳ mục nào để bắt đầu.</p>
    </div>

    <div class="thanh-loc-hp">
      <div class="o-tim-hp">
        ${iconSvg('search', 'ic')}
        <input id="tim-hp-input" type="search" placeholder="Tìm nhanh: RoPE, LoRA, RAG, ACL, KV Cache..." aria-label="Tìm học phần hoặc bài học">
      </div>
      <div class="chip-track-wrap" role="group" aria-label="Lọc theo nhóm học phần">
        <button type="button" class="tab-nut chon" data-track-filter="all">Tất cả</button>
        ${TRACKS.map((t) => `<button type="button" class="tab-nut" data-track-filter="${t.id}">${escapeHtml(t.title.split('&')[0].trim())}</button>`).join('')}
      </div>
    </div>

    <div id="home-catalogue">
      ${tracksHtml}
      <div id="home-empty" class="the" hidden style="text-align:center;padding:36px 24px">
        <p style="font-weight:700;font-size:1.05rem;margin-bottom:8px">Không tìm thấy học phần hoặc bài học phù hợp.</p>
        <button type="button" class="nut phu nho" id="btn-reset-home-filter">Xoá bộ lọc</button>
      </div>
    </div>

    <section class="cach" aria-label="Cách học">
      <div>
        <h3>Đọc</h3>
        <p>Bài giảng rõ bản chất toán, có code PyTorch ngắn gọn, bảng so sánh và lỗi hay gặp. Xem được cả khi chưa có tài khoản.</p>
      </div>
      <div>
        <h3>Luyện</h3>
        <p>Nhập đáp số hoặc chọn đáp án, biết đúng sai ngay. Đạt 80% số câu là qua bài. Đổi bộ số để làm lại bao nhiêu lần cũng được.</p>
      </div>
      <div>
        <h3>Thi</h3>
        <p>Mỗi vòng có đồng hồ đếm ngược, lấy điểm cao nhất của bạn. Bằng điểm thì ai làm nhanh hơn đứng trên bảng xếp hạng.</p>
      </div>
    </section>
  `;
}

// 2. BẢN ĐỒ HỌC PHẦN (Sơ đồ mạch rắn + bo thực hành)
export function renderModuleView(modId) {
  const state = loadState();
  const mod = getModule(modId);

  const renderLessonCard = (lesson, opts = {}) => {
    const k = `${mod.id}/${lesson.n}`;
    const isPassed = !!state.passedLessons[k]?.passed;
    const isRead = !!state.readLessons[k];
    const dots = Array.from({ length: 8 }, (_, idx) => {
      const cls = isPassed ? (idx < 8 ? 'co' : '') : (isRead && idx < 3 ? 'doc' : '');
      return `<i class="${cls}"></i>`;
    }).join('');
    const connectors = [];
    if (opts.right) connectors.push(`<span class="ngang phai ${isPassed ? 'song' : ''}" aria-hidden="true"></span>`);
    if (opts.left) connectors.push(`<span class="ngang trai ${isPassed ? 'song' : ''}" aria-hidden="true"></span>`);
    if (opts.downMob) connectors.push(`<span class="doc-mob ${isPassed ? 'song' : ''}" aria-hidden="true"></span>`);

    const styleOrder = opts.order != null ? `style="--mob-order:${opts.order}"` : '';
    const extraCls = [lesson.n === 1 ? 'dau-mach' : '', isPassed ? 'dat' : ''].filter(Boolean).join(' ');

    return `
      <a class="o ${extraCls}" href="#/hp/${mod.id}/bai/${lesson.n}" ${styleOrder}>
        <div class="lk-wrap">${iconSvg(lesson.icon, 'lk')}</div>
        <div class="so-bai">${mod.isCapstone ? `Mốc ${lesson.n}` : `Bài ${lesson.n}`}</div>
        <div class="ten-bai">${escapeHtml(lesson.title)}</div>
        <div class="vach" aria-hidden="true">${dots}</div>
        ${connectors.join('')}
      </a>
    `;
  };

  const renderRoundCard = (r, opts = {}) => {
    const res = state.examResults[`${mod.id}/${r.round}`];
    const passed = !!res?.passed;
    const statusText = passed
      ? `Đã đạt (${res.bestScore}/100)`
      : (res ? `Cao nhất ${res.bestScore}/100` : 'Đang mở');
    const connectors = [];
    if (opts.right) connectors.push(`<span class="ngang phai ${passed ? 'song' : ''}" aria-hidden="true"></span>`);
    if (opts.left) connectors.push(`<span class="ngang trai ${passed ? 'song' : ''}" aria-hidden="true"></span>`);
    if (opts.down) connectors.push(`<span class="doc ${passed ? 'song' : ''}" aria-hidden="true"></span>`);
    if (opts.downMob) connectors.push(`<span class="doc-mob ${passed ? 'song' : ''}" aria-hidden="true"></span>`);
    const styleOrder = opts.order != null ? `style="--mob-order:${opts.order}"` : '';

    return `
      <a class="o vong ${passed ? 'dat-vong' : ''}" href="#/thi/${mod.id}/${r.round}" ${styleOrder}>
        ${iconSvg('trophy', 'cup ic')}
        <div class="de-vong">${r.questions} câu, ${r.minutes} phút</div>
        <div class="ten-vong">${escapeHtml(r.title)}</div>
        <div class="mo-vong">${statusText}</div>
        ${connectors.join('')}
      </a>
    `;
  };

  let mapHtml = '';
  if (mod.isCapstone || mod.lessons.length < 12) {
    mapHtml = `<div class="ds-hp" style="margin-bottom:24px">${mod.lessons.map((l) => `
      <a class="the" href="#/hp/${mod.id}/bai/${l.n}" style="text-decoration:none;color:var(--muc);display:grid;gap:10px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="color:var(--xanh)">${iconSvg(l.icon, 'lk')}</span>
          <span class="nhan">${escapeHtml(l.time)}</span>
        </div>
        <h4 style="font-size:1.15rem">${escapeHtml(l.title)}</h4>
        <span class="mo" style="font-size:.92rem">Mở hướng dẫn mốc ${l.n} →</span>
      </a>
    `).join('')}</div>`;
  } else {
    const L = mod.lessons;
    const R = mod.rounds;
    const finalRes = state.examResults[`${mod.id}/${R[3].round}`];
    const finalPassed = !!finalRes?.passed;

    // Hàng 1: L->R (1,2,3,4,V1) | Hàng 2: R->L (V2,8,7,6,5) | Hàng 3: L->R (9,10,11,12,V3) | Cuối (col 3-5)
    mapHtml = `
      <div class="mach">
        ${renderLessonCard(L[0], { right: true, downMob: true, order: 1 })}
        ${renderLessonCard(L[1], { right: true, downMob: true, order: 2 })}
        ${renderLessonCard(L[2], { right: true, downMob: true, order: 3 })}
        ${renderLessonCard(L[3], { right: true, downMob: true, order: 4 })}
        ${renderRoundCard(R[0], { down: true, downMob: true, order: 5 })}

        ${renderRoundCard(R[1], { down: true, downMob: true, order: 10 })}
        ${renderLessonCard(L[7], { left: true, downMob: true, order: 9 })}
        ${renderLessonCard(L[6], { left: true, downMob: true, order: 8 })}
        ${renderLessonCard(L[5], { left: true, downMob: true, order: 7 })}
        ${renderLessonCard(L[4], { left: true, downMob: true, order: 6 })}

        ${renderLessonCard(L[8], { right: true, downMob: true, order: 11 })}
        ${renderLessonCard(L[9], { right: true, downMob: true, order: 12 })}
        ${renderLessonCard(L[10], { right: true, downMob: true, order: 13 })}
        ${renderLessonCard(L[11], { right: true, downMob: true, order: 14 })}
        ${renderRoundCard(R[2], { down: true, downMob: true, order: 15 })}

        <a class="o cuoi ${finalPassed ? 'sang' : ''}" href="#/thi/${mod.id}/${R[3].round}" style="--mob-order:16">
          ${iconSvg('bulb', 'lk')}
          <div>
            <h3>${escapeHtml(R[3].title)}</h3>
            <p>${R[3].questions} câu, ${R[3].minutes} phút, cần ${R[3].pass}/100. ${finalPassed ? 'Bạn đã vượt qua vòng cuối!' : 'Qua thi đèn sáng và ghi điểm xếp hạng.'}</p>
          </div>
        </a>
      </div>
    `;
  }

  const labsHtml = mod.practices.map((lab) => {
    const done = !!state.doneLabs[`${mod.id}/${lab.num}`];
    return renderLabChip(mod.id, lab, done);
  }).join('');

  const passedLessonCount = mod.lessons.filter((l) => state.passedLessons[`${mod.id}/${l.n}`]?.passed).length;
  const doneLabCount = mod.practices.filter((p) => state.doneLabs[`${mod.id}/${p.num}`]).length;
  const modPct = mod.lessons.length ? Math.round((passedLessonCount / mod.lessons.length) * 100) : 0;

  return `
    ${renderModuleSwitcher(mod, '#/hp/')}

    <div class="dau-trang-hp">
      <h1>${escapeHtml(mod.title)}</h1>
      <p>${escapeHtml(mod.desc)} ${escapeHtml(mod.prereq)}</p>
      <div class="tien-do-hp">
        <div class="thanh-tien-do"><i style="width:${modPct}%"></i></div>
        <span><b>${passedLessonCount}/${mod.lessons.length}</b> ${mod.unitLabel} đã đạt · <b>${doneLabCount}/${mod.practices.length}</b> ${mod.practiceLabel}</span>
      </div>
      <div class="hang-nut">
        <a class="nut" href="#/hp/${mod.id}/bai/1">Vào bài 1 ${iconSvg('arrowR', 'ic')}</a>
        ${mod.rounds.length ? `<a class="nut phu" href="#/vong-thi/${mod.id}">Xem các vòng thi</a>` : ''}
      </div>
    </div>

    <section class="mach-wrap">
      <div class="tua-muc">
        <h2>${mod.lessons.length} ${mod.unitLabel} học</h2>
        <p>${mod.isCapstone ? 'Hoàn thành lần lượt từng mốc và lưu hồ sơ.' : 'Mỗi bài là một khối tính toán. Đạt bài nào, dây tín hiệu sáng qua bài đó.'}</p>
      </div>
      ${mapHtml}
    </section>

    <section style="margin-bottom:44px">
      <div class="tua-muc">
        <h2>${mod.isCapstone ? 'Hồ sơ nộp' : 'Thực hành'}</h2>
        <p>${mod.practices.length} ${mod.practiceLabel} làm tận tay, có đo số liệu thật. Làm lúc nào cũng được, không tính vào điểm thi.</p>
      </div>
      <div class="board">
        <div class="ds-th">${labsHtml}</div>
      </div>
    </section>

    <div class="the tai-de-cuong">
      <div>
        <strong>Đọc ngoại tuyến hoặc lưu đề cương</strong>
        <p>${mod.lessons.length} ${mod.unitLabel}, ${mod.practices.length} ${mod.practiceLabel} và cấu trúc vòng thi của học phần ${mod.code}. Xuất file Markdown hoặc in PDF gọn gàng.</p>
      </div>
      <div class="hang-nut">
        <button type="button" class="nut phu nho" data-export-md="${mod.id}">${iconSvg('download', 'ic')} Tải đề cương (.md)</button>
        <button type="button" class="nut phu nho" data-print-page="1">In / Lưu PDF</button>
      </div>
    </div>
  `;
}

// 3. TRANG ĐỌC BÀI HỌC
export function renderLessonView(modId, num) {
  const data = getLessonContent(modId, num);
  const { mod, lesson, outcomes, sections, extensions } = data;
  const state = loadState();
  const passedInfo = state.passedLessons[`${mod.id}/${lesson.n}`];

  const tocLinks = sections.map((sec, idx) =>
    `<a href="javascript:void(0)" data-scroll-to="${sec.id}" class="${idx === 0 ? 'dang' : ''}">${escapeHtml(sec.heading)}</a>`
  ).join('');

  const sectionsHtml = sections.map((sec) => {
    if (sec.html !== undefined) return `<section id="${sec.id}"><h2>${escapeHtml(sec.heading)}</h2>${sec.html}</section>`;
    const bodyHtml = (sec.body || []).map((p) => `<p>${p}</p>`).join('');
    const bulletsHtml = sec.bullets
      ? `<ul class="ds-bai">${sec.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`
      : '';
    const formulaHtml = sec.formula
      ? `<div class="cong-thuc">${escapeHtml(sec.formula)}${sec.formulaNote ? `<span class="chu-thich">${escapeHtml(sec.formulaNote)}</span>` : ''}</div>`
      : '';
    const tableHtml = sec.table
      ? `<div class="bang-boc"><table class="bang"><thead><tr>${sec.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : '';
    const codeHtml = sec.code ? renderCodeBlock(sec.code) : '';

    return `<section id="${sec.id}"><h2>${escapeHtml(sec.heading)}</h2>${bodyHtml}${bulletsHtml}${formulaHtml}${tableHtml}${codeHtml}</section>`;
  }).join('');

  const extHtml = (extensions || []).map((e) => `
    <details>
      <summary><span>${escapeHtml(e.title)}</span><span class="mo-link">Xem hướng dẫn</span></summary>
      <div class="noi-mo-rong">${escapeHtml(e.text)}</div>
    </details>
  `).join('');

  const prevLesson = lesson.n > 1 ? mod.lessons[lesson.n - 2] : null;
  const nextLesson = lesson.n < mod.lessons.length ? mod.lessons[lesson.n] : null;

  return `
    <div class="bai">
      <aside class="muc-luc" aria-label="Trong bài này">
        <h4>Trong bài này</h4>
        <nav id="toc-nav">${tocLinks}</nav>
      </aside>

      <article class="noi-bai">
        <div class="duong-dan">
          <a href="#/">Khoá học</a>
          <span>/</span>
          <a href="#/hp/${mod.id}">${mod.code} · ${escapeHtml(mod.title)}</a>
          <span>/</span>
          <span>Bài ${lesson.n}</span>
        </div>

        <div class="muc-luc-mob">
          <details>
            <summary>Trong bài này (${sections.length} mục)</summary>
            <nav>${tocLinks}</nav>
          </details>
        </div>

        <div class="dau-bai">
          <div class="o-bieu-tuong-bai">${iconSvg(lesson.icon, 'lk')}</div>
          <div>
            <h1>${escapeHtml(lesson.title)}</h1>
            <p class="thong-tin">
              ${mod.code}, bài ${lesson.n}/${mod.lessons.length}. Khoảng ${escapeHtml(lesson.time)} gồm cả luyện tập.
              ${passedInfo?.passed ? `<span class="nhan dung" style="margin-left:8px">Đã đạt ${passedInfo.bestScore}%</span>` : ''}
            </p>
          </div>
        </div>

        <div class="hop-ket-qua">
          <h3>Học xong bạn sẽ</h3>
          <ul>${outcomes.map((o) => `<li><span>${escapeHtml(o)}</span></li>`).join('')}</ul>
        </div>

        ${sectionsHtml}

        <div class="keu-goi-luyen">
          <div>
            <h3>Đọc xong rồi, thử sức thôi</h3>
            <p>Bộ 5 câu hỏi đổi số riêng cho bạn. Đạt 80% để thắp sáng ô bài ${lesson.n} trên bản đồ ${mod.code}.</p>
          </div>
          <a class="nut vang" href="#/luyen/${mod.id}/${lesson.n}">Luyện tập ${iconSvg('arrowR', 'ic')}</a>
        </div>

        ${extHtml ? `<h3 style="font-size:1.25rem;margin-top:16px">Bài mở rộng</h3><div class="mo-rong">${extHtml}</div>` : ''}

        <div class="chuyen-bai">
          ${prevLesson ? `<a class="nut phu nho" href="#/hp/${mod.id}/bai/${prevLesson.n}">← Bài ${prevLesson.n}</a>` : `<a class="nut phu nho" href="#/hp/${mod.id}">← Bản đồ ${mod.code}</a>`}
          ${nextLesson ? `<a class="nut nho" href="#/hp/${mod.id}/bai/${nextLesson.n}">Bài ${nextLesson.n}: ${escapeHtml(nextLesson.title.slice(0, 26))}${nextLesson.title.length > 26 ? '…' : ''} →</a>` : `<a class="nut nho" href="#/hp/${mod.id}">Về bản đồ ${mod.code} →</a>`}
        </div>
      </article>
    </div>
  `;
}

// 4. DANH SÁCH THỰC HÀNH TOÀN SITE
export function renderPracticeIndexView(filter = 'all') {
  const state = loadState();
  const chips = [
    { id: 'all', label: 'Tất cả' },
    { id: 'cpu', label: 'Chỉ cần máy tính' },
    { id: 'gpu', label: 'Cần GPU / Colab' },
  ];

  const groupsHtml = MODULES.map((m) => {
    const labs = m.practices.filter((p) => {
      if (filter === 'cpu') return !p.needGpu;
      if (filter === 'gpu') return p.needGpu;
      return true;
    });
    if (!labs.length) return '';
    return `
      <section class="nhom-th">
        <h2><span class="ma-hp">${m.code}</span> ${escapeHtml(m.title)}</h2>
        <div class="board">
          <div class="ds-th">${labs.map((lab) => renderLabChip(m.id, lab, !!state.doneLabs[`${m.id}/${lab.num}`])).join('')}</div>
        </div>
      </section>
    `;
  }).join('');

  return `
    <div class="dau-trang-hp" style="margin-bottom:24px">
      <h1>Thực hành</h1>
      <p>Toàn bộ bài thực hành code, đo VRAM/latency và ablation theo từng học phần. Bạn có thể lọc những bài chỉ cần laptop cá nhân để bắt đầu ngay.</p>
    </div>

    <div class="luoi-loc">
      ${chips.map((c) => `<a class="tab-nut ${filter === c.id ? 'chon' : ''}" href="#/thuc-hanh${c.id === 'all' ? '' : '?loc=' + c.id}" style="display:inline-flex;align-items:center;text-decoration:none">${c.label}</a>`).join('')}
    </div>

    ${groupsHtml}
  `;
}

// 5. CHI TIẾT BÀI THỰC HÀNH
export function renderPracticeDetailView(modId, num) {
  const state = loadState();
  const { mod, lab, goal, svg, steps, solution, hasCalculator } = getPracticeDetail(modId, num);
  const done = !!state.doneLabs[`${mod.id}/${lab.num}`];

  const calcHtml = hasCalculator ? `
    <section class="may-tinh-sd" id="sd-calculator" aria-label="Máy tính ước lượng tải AI System Design">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <h3>Máy tính ước lượng tải &amp; GPU (trực tiếp)</h3>
        <span class="nhan">Đổi số để thấy kết quả ngay</span>
      </div>
      <div class="luoi-nhap-sd">
        <div class="o-sd"><label for="sd-dau">DAU (người/ngày)</label><input id="sd-dau" type="number" min="1000" step="50000" value="1000000"></div>
        <div class="o-sd"><label for="sd-req">Request / người / ngày</label><input id="sd-req" type="number" min="1" max="500" value="6"></div>
        <div class="o-sd"><label for="sd-out">Output tokens TB</label><input id="sd-out" type="number" min="10" max="8000" step="10" value="300"></div>
        <div class="o-sd"><label for="sd-peak">Hệ số cao điểm (×)</label><input id="sd-peak" type="number" min="1" max="15" step="0.5" value="3.5"></div>
        <div class="o-sd"><label for="sd-cache">Cache hit (%)</label><input id="sd-cache" type="number" min="0" max="95" step="5" value="20"></div>
        <div class="o-sd"><label for="sd-gtps">Tok/s mỗi GPU</label><input id="sd-gtps" type="number" min="100" step="100" value="2500"></div>
        <div class="o-sd"><label for="sd-util">Mức sử dụng an toàn (%)</label><input id="sd-util" type="number" min="30" max="95" step="5" value="70"></div>
        <div class="o-sd"><label for="sd-price">Giá thuê GPU ($/giờ)</label><input id="sd-price" type="number" min="0.2" step="0.1" value="2.5"></div>
      </div>
      <div class="luoi-kq-sd">
        <div class="the-kq-sd"><span>Avg QPS</span><strong id="kq-avg-qps">—</strong></div>
        <div class="the-kq-sd"><span>Peak QPS</span><strong id="kq-peak-qps">—</strong></div>
        <div class="the-kq-sd"><span>Output tok/s hiệu dụng</span><strong id="kq-tps">—</strong></div>
        <div class="the-kq-sd noi"><span>Số GPU tối thiểu</span><strong id="kq-gpus">—</strong></div>
        <div class="the-kq-sd noi"><span>Chi phí ước tính / tháng</span><strong id="kq-cost">—</strong></div>
      </div>
      <div class="dong-goi-y-calc" id="kq-insight"></div>
    </section>
  ` : '';

  const solutionHtml = solution ? `
    <details class="goi-y-sd">
      <summary><span>Gợi ý &amp; lời giải tham khảo</span></summary>
      <div class="noi-goi-y">
        <ul>${solution.map((item) => `<li>${item}</li>`).join('')}</ul>
      </div>
    </details>
  ` : '';

  return `
    <div class="duong-dan">
      <a href="#/thuc-hanh">← Danh sách thực hành</a>
      <span>/</span>
      <a href="#/hp/${mod.id}">${mod.code}</a>
      <span>/</span>
      <span>${lab.code}</span>
    </div>

    <div class="dau-bai" style="margin-top:10px">
      <div class="o-bieu-tuong-bai" style="background:var(--muc);box-shadow:0 5px 0 #020617;color:#fcd34d">${iconSvg('cpu', 'lk')}</div>
      <div>
        <h1>${escapeHtml(lab.code)} · ${escapeHtml(lab.title)}</h1>
        <p class="thong-tin">
          ${mod.code} · Làm khoảng ${escapeHtml(lab.hours)} (${escapeHtml(lab.after)}) ·
          <span class="nhan ${lab.needGpu ? 'vang' : ''}">${escapeHtml(lab.device)}</span>
        </p>
      </div>
    </div>

    <div class="hop-ket-qua">
      <h3>Mục tiêu</h3>
      <p style="margin:0">${escapeHtml(goal)}</p>
    </div>

    <div class="so-do-th">${svg}</div>

    ${calcHtml}

    <h2 style="font-size:1.5rem;margin-bottom:8px">Các bước thực hiện</h2>
    <div class="buoc-th">
      ${steps.map((s, idx) => `
        <div class="the the-buoc">
          <div class="so-buoc">${idx + 1}</div>
          <div>
            <h3>${escapeHtml(s.title)}</h3>
            <p>${s.desc}</p>
          </div>
        </div>
      `).join('')}
    </div>

    ${solutionHtml}

    <div class="hang-nut" style="margin-top:28px">
      <button type="button" class="nut ${done ? 'phu' : 'vang'}" data-toggle-lab="${mod.id}/${lab.num}">
        ${done ? '✓ Đã hoàn thành thực hành (bấm để bỏ)' : 'Đánh dấu đã hoàn thành'}
      </button>
      <a class="nut phu" href="#/hp/${mod.id}">Về bản đồ ${mod.code}</a>
    </div>
  `;
}

// 6. VÒNG THI
export function renderExamListView(modId = 'ai01') {
  const state = loadState();
  let mod = getModule(modId);
  if (!mod.rounds.length) mod = getModule('ai01');

  const cards = mod.rounds.map((r) => {
    const res = state.examResults[`${mod.id}/${r.round}`];
    const left = Math.max(0, 10 - (res?.attempts || 0));
    return `
      <div class="the the-vong ${r.isFinal ? 'vong-cuoi' : ''}">
        <div>
          <h3>${escapeHtml(r.title)}</h3>
          <div class="thong-so">
            <span>Nội dung <b>${escapeHtml(r.scope)}</b></span>
            <span>Đề <b>${r.questions} câu, ${r.minutes} phút</b></span>
            <span>Qua vòng <b>${r.pass}/100</b></span>
            <span>Còn <b>${left}/10 lượt</b></span>
            ${res ? `<span class="nhan ${res.passed ? 'dung' : 'vang'}">Cao nhất ${res.bestScore}/100</span>` : ''}
          </div>
        </div>
        ${left > 0 ? `<a class="nut vang" href="#/thi/${mod.id}/${r.round}">Vào thi</a>` : `<span class="nhan">Đã hết lượt</span>`}
      </div>
    `;
  }).join('');

  return `
    ${renderModuleSwitcher(mod, '#/vong-thi/')}

    <div class="dau-trang-hp" style="margin-bottom:20px">
      <h1>Vòng thi</h1>
      <p>Mọi vòng đều mở, muốn thi vòng nào trước cũng được. Đồng hồ chạy ngay khi bấm vào thi. Chuẩn bị giấy nháp hoặc máy tính bỏ túi rồi hãy bắt đầu.</p>
    </div>

    <div class="ds-vong">${cards}</div>
  `;
}

// 7. XẾP HẠNG
export function renderLeaderboardView(mode = 'score', modId = 'ai01') {
  const rows = getLeaderboardRows(mode, modId);
  const examMods = MODULES.filter((m) => m.rounds.length > 0);
  const colLabel = mode === 'progress' ? 'Tiến độ' : 'Điểm';

  const bodyRows = rows.map((r, i) => {
    const rank = i + 1;
    const medalCls = rank === 1 ? 'h1' : rank === 2 ? 'h2' : rank === 3 ? 'h3' : '';
    return `
      <tr class="${r.isMe ? 'cua-toi' : ''}">
        <td style="width:76px"><span class="huy-chuong ${medalCls}">${rank}</span></td>
        <td>
          <div class="nguoi-choi">
            ${renderAvatar(r.name, r.avatarColor)}
            <div>
              <div class="ten">${escapeHtml(r.name)} ${r.isMe ? '<span class="nhan">Bạn</span>' : '<span class="nhan" style="background:var(--nhat);color:var(--mo)">mẫu</span>'}</div>
              <div class="phu">${escapeHtml(r.secondary)}</div>
            </div>
          </div>
        </td>
        <td class="diem-xh" style="width:120px">${escapeHtml(r.primary)}</td>
        <td class="so mo" style="width:110px">${escapeHtml(r.timeText)}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="dau-trang-hp" style="margin-bottom:12px">
      <h1>Xếp hạng tổng</h1>
      <p>Cộng điểm cao nhất của mọi vòng thi ở mọi học phần, nên thi càng nhiều càng dễ lên cao. Bằng điểm thì ai làm nhanh hơn đứng trên.</p>
    </div>

    <div class="tabs" role="tablist">
      <a class="tab-nut ${mode === 'score' ? 'chon' : ''}" href="#/xep-hang?tab=score" style="display:inline-flex;align-items:center;text-decoration:none">Điểm thi</a>
      <a class="tab-nut ${mode === 'progress' ? 'chon' : ''}" href="#/xep-hang?tab=progress" style="display:inline-flex;align-items:center;text-decoration:none">Tiến độ học</a>
      <a class="tab-nut ${mode === 'module' ? 'chon' : ''}" href="#/xep-hang?tab=module&hp=${modId}" style="display:inline-flex;align-items:center;text-decoration:none">Từng học phần</a>
    </div>

    ${mode === 'module' ? `
      <div class="hang-chon-hp">
        <label for="xh-hp-select" style="font-weight:700">Chọn học phần:</label>
        <select id="xh-hp-select">
          ${examMods.map((m) => `<option value="${m.id}" ${m.id === modId ? 'selected' : ''}>${m.code} · ${escapeHtml(m.title)}</option>`).join('')}
        </select>
      </div>
    ` : ''}

    <div class="bang-xh">
      <table>
        <thead>
          <tr><th>Hạng</th><th>Học viên</th><th>${colLabel}</th><th>Thời gian</th></tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>
    <p class="mo" style="margin-top:12px;font-size:.88rem">Dữ liệu hiện lưu cục bộ trên trình duyệt của bạn. Các dòng gắn nhãn “mẫu” để minh hoạ thang điểm.</p>
  `;
}

// 8. LỘ TRÌNH LÀM THẬT (RAG + AGENT)
export function renderRoadmapView() {
  const state = loadState();
  const stagesHtml = ROADMAP_STAGES.map((st) => {
    const done = !!state.doneRoadmap[String(st.step)];
    return `
      <div class="chang-xe ${done ? 'xong' : ''}">
        <div class="so-chang">${st.step}</div>
        <div class="the noi-chang">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="phu-chang">${escapeHtml(st.tag)}</span>
            <button type="button" class="chu-nut" style="min-height:28px;font-size:.88rem" data-toggle-road="${st.step}">
              ${done ? '✓ Đã xong chặng này' : 'Đánh dấu hoàn thành'}
            </button>
          </div>
          <h3>${escapeHtml(st.title)}</h3>
          <p class="mo">${escapeHtml(st.desc)}</p>
          <p class="mo" style="font-size:.92rem">${escapeHtml(st.time)}</p>
          <details>
            <summary>+ ${st.prereqs.length} bài đọc trước &amp; thực hành</summary>
            <div class="ds-lien-ket">
              ${st.prereqs.map((p) => `<a class="chip-bai" href="${p.href}">${escapeHtml(p.label)}</a>`).join('')}
            </div>
          </details>
          <p style="font-size:.95rem"><strong>Qua chặng khi:</strong> ${escapeHtml(st.pass)}</p>
          <div><a class="nut nho" href="${st.cta.href}">${escapeHtml(st.cta.label)}</a></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="dau-trang-hp" style="margin-bottom:20px">
      <h1>Làm hệ thống RAG + Agent</h1>
      <p>Bảy chặng, đi từ một bộ 30 câu hỏi kiểm chứng tới trợ lý RAG + Agent chạy nhanh, ít ảo giác và chống được prompt injection.</p>
    </div>

    <div class="luu-y">
      Mỗi chặng đều có tiêu chí đo cụ thể thay vì chạy demo cảm tính. Gặp chỗ nào cần làm rõ hoặc phát hiện lỗi code, bạn <a href="#/lien-he">báo giúp nhé</a>.
    </div>

    <div class="ds-chang-xe">${stagesHtml}</div>
  `;
}

// 9. ĐĂNG NHẬP / ĐĂNG KÝ
export function renderAuthView(tab = 'dang-nhap', nextRoute = '#/') {
  const user = getCurrentUser();
  if (user) {
    return `
      <div class="the hop-vao" style="text-align:center">
        <div style="display:grid;justify-items:center;margin-bottom:14px">${renderAvatar(user.name, user.avatarColor)}</div>
        <h1>Xin chào, ${escapeHtml(user.name)}</h1>
        <p class="mo-ta">Bạn đang đăng nhập cục bộ trên trình duyệt này. Mọi tiến độ bài học, bài luyện và vòng thi đều được lưu tự động.</p>
        <div class="hang-nut" style="justify-content:center">
          <a class="nut" href="${escapeHtml(nextRoute)}">Tiếp tục học →</a>
          <button type="button" class="nut phu" id="btn-logout">Đăng xuất</button>
        </div>
      </div>
    `;
  }

  const isReg = tab === 'dang-ky';
  return `
    <div class="the hop-vao">
      <h1>${isReg ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
      <p class="mo-ta">Lưu cục bộ trên trình duyệt (localStorage), không cần email hay server — tạo trong 2 giây để ghi điểm và xếp hạng.</p>

      <div id="auth-error" class="loi-form" hidden></div>

      <form id="auth-form" data-mode="${isReg ? 'register' : 'login'}" data-next="${escapeHtml(nextRoute)}">
        <div class="truong">
          <label for="auth-name">Biệt danh</label>
          <input id="auth-name" name="nickname" type="text" required minlength="2" maxlength="24" autocomplete="username" placeholder="ví dụ: minh_ml">
        </div>
        <div class="truong">
          <label for="auth-pass">Mật khẩu</label>
          <div class="o-mk">
            <input id="auth-pass" name="password" type="password" required minlength="4" autocomplete="${isReg ? 'new-password' : 'current-password'}" placeholder="ít nhất 4 ký tự">
            <button type="button" class="nut-mat" id="toggle-pass" aria-label="Hiện hoặc ẩn mật khẩu">${iconSvg('eye', 'ic')}</button>
          </div>
        </div>
        <button type="submit" class="nut" style="width:100%;margin-top:6px">${isReg ? 'Tạo tài khoản & bắt đầu' : 'Đăng nhập'}</button>
      </form>

      <div style="margin-top:16px;text-align:center;display:grid;gap:10px">
        <button type="button" class="nut phu nho" id="btn-guest" style="width:100%">Dùng nhanh tài khoản khách (ban_ai)</button>
        <p class="mo" style="font-size:.92rem">
          ${isReg
            ? `Đã có tài khoản? <a href="#/vao?tab=dang-nhap&ve=${encodeURIComponent(nextRoute)}">Đăng nhập</a>`
            : `Chưa có tài khoản? <a href="#/vao?tab=dang-ky&ve=${encodeURIComponent(nextRoute)}">Tạo tài khoản</a>`
          }
        </p>
      </div>
    </div>
  `;
}

// 10. TRÌNH CHẠY LUYỆN TẬP & THI (LIVE INTERACTIVE)
export function renderQuizRunnerShell({ mode, modId, id, seed }) {
  const mod = getModule(modId);
  const isExam = mode === 'exam';
  let title;
  let subtitle;
  let count;
  let minutes = 0;
  let passScore = 80;

  if (isExam) {
    const r = mod.rounds.find((x) => x.round === Number(id)) || mod.rounds[0];
    title = `${mod.code} · ${r.title}`;
    subtitle = `Nội dung ${r.scope} · ${r.questions} câu · cần ${r.pass}/100`;
    count = r.questions;
    minutes = r.minutes;
    passScore = r.pass;
  } else {
    const l = mod.lessons.find((x) => x.n === Number(id)) || mod.lessons[0];
    title = `Luyện tập · Bài ${l.n}`;
    subtitle = `${mod.code}: ${l.title} · Bộ số #${String(seed).slice(-4)} · Đạt 80% để qua bài`;
    count = 5;
    passScore = 80;
  }

  const questions = generateQuiz(mod.id, Number(id), count, seed);
  return {
    questions,
    passScore,
    minutes,
    html: `
      <div class="khung-thi" id="quiz-root">
        <div class="duong-dan">
          <a href="${isExam ? `#/vong-thi/${mod.id}` : `#/hp/${mod.id}/bai/${id}`}">← Quay lại</a>
          <span>/</span>
          <span>${escapeHtml(title)}</span>
        </div>

        <div class="dau-thi">
          <div>
            <h1 style="font-size:1.75rem">${escapeHtml(title)}</h1>
            <p class="mo" style="font-size:.94rem">${escapeHtml(subtitle)}</p>
          </div>
          <div class="hang-nut">
            ${isExam ? `<div class="dong-ho" id="exam-timer">${formatDuration(minutes * 60)}</div>` : `<button type="button" class="nut phu nho" id="btn-reseed">Đổi bộ số</button>`}
          </div>
        </div>

        <div class="dieu-huong-cau" id="quiz-nav"></div>
        <div id="quiz-stage"></div>
      </div>
    `,
  };
}

// 11. DỮ LIỆU CÁ NHÂN
export function renderPrivacyView() {
  const s = loadState();
  const readCount = Object.keys(s.readLessons).length;
  const passedCount = Object.values(s.passedLessons).filter((v) => v.passed).length;
  const examCount = Object.keys(s.examResults).length;
  return `
    <div class="dau-trang-hp" style="margin-bottom:24px">
      <h1>Dữ liệu cá nhân</h1>
      <p>Toàn bộ tài khoản, tiến độ đọc bài, điểm luyện tập và kết quả thi của bạn được lưu trực tiếp trong <code>localStorage</code> trên trình duyệt này — không gửi đi bất kỳ máy chủ bên ngoài nào.</p>
    </div>
    <div class="the" style="max-width:680px;display:grid;gap:18px">
      <div class="so-hp">
        <span><b>${readCount}</b> bài đã mở</span>
        <span><b>${passedCount}</b> bài luyện đạt</span>
        <span><b>${examCount}</b> vòng thi đã lưu</span>
      </div>
      <div class="hang-nut">
        <button type="button" class="nut phu" id="btn-export-json">${iconSvg('download', 'ic')} Xuất tiến độ (.json)</button>
        <button type="button" class="nut nguy" id="btn-clear-data">Xoá toàn bộ dữ liệu cục bộ</button>
      </div>
    </div>
  `;
}

// 12. LIÊN HỆ / BÁO LỖI
export function renderContactView() {
  return `
    <div class="dau-trang-hp" style="margin-bottom:24px">
      <h1>Liên hệ &amp; báo lỗi</h1>
      <p>Thấy công thức chưa chuẩn, đoạn code PyTorch lệch shape hoặc câu hỏi chấm sai? Gửi ghi chú tại đây để tạo bản sao gọn gàng báo lại.</p>
    </div>
    <div class="the" style="max-width:640px">
      <form id="contact-form">
        <div class="truong">
          <label for="c-loc">Bài học hoặc học phần</label>
          <input id="c-loc" type="text" placeholder="ví dụ: AI03 · Bài 3 · Scaled Dot-Product Attention" required>
        </div>
        <div class="truong">
          <label for="c-msg">Mô tả chỗ chưa đúng hoặc góp ý</label>
          <textarea id="c-msg" rows="5" placeholder="Mô tả ngắn gọn lỗi bạn gặp..." required></textarea>
        </div>
        <button type="submit" class="nut">Tạo bản báo lỗi &amp; chép vào clipboard</button>
      </form>
    </div>
  `;
}
