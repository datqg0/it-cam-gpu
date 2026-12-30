// Toàn bộ các trang (views) của IT cầm GPU
import { TRACKS, MODULES, getModule, getModulesByTrack } from './data/curriculum.js';
import { getLabs, labUrl } from './data/labs.js';
import { getLessonContent } from './data/lessons.js';
import { getPracticeDetail } from './data/practices.js';
import { ROADMAP_STAGES } from './data/roadmap.js';
import { DGNL_EXAMS, CD_EXAMS } from './data/ai20k.js';
import { generateQuiz, isNumericAnswerCorrect } from './data/quiz.js';
import {
  loadState,
  getCurrentUser,
  getLeaderboardRows,
  getActivitySummary,
  formatDuration,
} from './storage.js';
import { iconSvg } from './icons.js';
import {
  escapeHtml,
  renderModuleSwitcher,
  renderHeroAttentionWidget,
  renderCodeBlock,
  renderAvatar,
  renderGoogleIcon,
  renderLabChip,
} from './components.js';
import {
  getGoogleClientId,
  hasBuiltInClientId,
  getAiGraderEndpoint,
  hasBuiltInAiEndpoint,
  getAiByokSettings,
} from './config.js';
import { getSyncStatus } from './googleSync.js';
import { getAiGraderMode } from './aiGrader.js';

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
      <p>22 học phần · 1 đồ án · 18 đề AI20K — chọn bất kỳ mục nào để bắt đầu.</p>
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
    // Sơ đồ mạch chỉ có 12 ô: các bài từ 13 trở đi xếp thành hàng thẻ bên dưới
    if (L.length > 12) {
      mapHtml += `<div class="ds-hp" style="margin-top:20px">${L.slice(12).map((l) => `
        <a class="the" href="#/hp/${mod.id}/bai/${l.n}" style="text-decoration:none;color:var(--muc);display:grid;gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span style="color:var(--xanh)">${iconSvg(l.icon, 'lk')}</span>
            <span class="nhan">${state.passedLessons[`${mod.id}/${l.n}`]?.passed ? 'Đã đạt' : `Bài mở rộng ${l.n}`}</span>
          </div>
          <h4 style="font-size:1.1rem">${escapeHtml(l.title)}</h4>
        </a>
      `).join('')}</div>`;
    }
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

    ${getLabs(mod.id).length ? `
    <section style="margin-bottom:44px">
      <div class="tua-muc">
        <h2>Lab thật trên GitHub AI20K</h2>
        <p>Repo lab của chương trình VinUni AI20K, mở trong tab mới. Nội dung và điều kiện sử dụng thuộc về tác giả từng repo.</p>
      </div>
      <div class="ds-hp">${getLabs(mod.id).map((lab) => `
        <a class="the" href="${labUrl(lab.repo)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:var(--muc);display:grid;gap:8px">
          <h4 style="font-size:1.05rem">${escapeHtml(lab.title)} ↗</h4>
          <span class="mo" style="font-size:.85rem;overflow-wrap:anywhere">${escapeHtml(lab.repo)}</span>
        </a>
      `).join('')}</div>
    </section>` : ''}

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

  const [openingHtml = '', ...sectionsHtml] = sections.map((sec) => {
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
  });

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

        ${openingHtml}

        <div class="hop-ket-qua">
          <h3>Học xong bạn sẽ</h3>
          <ul>${outcomes.map((o) => `<li><span>${escapeHtml(o)}</span></li>`).join('')}</ul>
        </div>

        ${sectionsHtml.join('')}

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
export function renderLeaderboardRowsHtml(rows, mode = 'score', modId = 'ai01') {
  const user = getCurrentUser();
  const list = rows.map((r) => {
    if (r.primary !== undefined) return r;
    const isMe = Boolean(user && r.name && r.name === user.name && !r.isDemo);
    if (mode === 'progress') {
      return {
        ...r,
        isMe: r.isMe ?? isMe,
        primary: `${r.lessonsDone || 0} bài`,
        secondary: `${r.roundsDone || 0} vòng thi`,
        timeText: r.totalTimeSec ? formatDuration(r.totalTimeSec) : '—',
      };
    }
    if (mode === 'module') {
      const mod = getModule(modId);
      const pm = r.perModule?.[mod.id];
      return {
        ...r,
        isMe: r.isMe ?? isMe,
        primary: pm ? String(pm.score) : '0',
        secondary: pm ? `${mod.code} · đã thi` : `${mod.code} · chưa thi`,
        timeText: pm ? formatDuration(pm.timeSec) : '—',
      };
    }
    return {
      ...r,
      isMe: r.isMe ?? isMe,
      primary: String(r.totalScore || 0),
      secondary: `${r.roundsDone || 0} vòng, ${r.modulesTouched || 0} học phần`,
      timeText: r.totalTimeSec ? formatDuration(r.totalTimeSec) : '—',
    };
  });

  if (!list.length) {
    return `<tr><td colspan="4" class="mo" style="text-align:center;padding:24px">Chưa có học viên nào hoàn thành bài thi ở mục này.</td></tr>`;
  }

  return list.map((r, i) => {
    const rank = i + 1;
    const medalCls = rank === 1 ? 'h1' : rank === 2 ? 'h2' : rank === 3 ? 'h3' : '';
    const tag = r.isMe
      ? '<span class="nhan">Bạn</span>'
      : (r.isDemo ? '<span class="nhan" style="background:var(--nhat);color:var(--mo)">mẫu</span>' : '');
    return `
      <tr class="${r.isMe ? 'cua-toi' : ''}">
        <td style="width:76px"><span class="huy-chuong ${medalCls}">${rank}</span></td>
        <td>
          <div class="nguoi-choi">
            ${renderAvatar(r.name, r.avatarColor, r.picture || '')}
            <div>
              <div class="ten">${escapeHtml(r.name)} ${tag}</div>
              <div class="phu">${escapeHtml(r.secondary)}</div>
            </div>
          </div>
        </td>
        <td class="diem-xh" style="width:120px">${escapeHtml(r.primary)}</td>
        <td class="so mo" style="width:110px">${escapeHtml(r.timeText)}</td>
      </tr>
    `;
  }).join('');
}

export function renderLeaderboardView(mode = 'score', modId = 'ai01') {
  const rows = getLeaderboardRows(mode, modId);
  const examMods = MODULES.filter((m) => m.rounds.length > 0);
  const colLabel = mode === 'progress' ? 'Tiến độ' : 'Điểm';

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
        <tbody id="xh-tbody">${renderLeaderboardRowsHtml(rows, mode, modId)}</tbody>
      </table>
    </div>
    <p class="mo" id="xh-note" style="margin-top:12px;font-size:.88rem">Đang hiển thị dữ liệu cục bộ; sẽ tự cập nhật từ Neon Postgres khi DB sẵn sàng.</p>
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

function renderSyncBadgeHtml() {
  const st = getSyncStatus();
  if (st.state === 'synced') {
    return `<span class="nhan dung"><span class="cham-sync ok"></span>Đã lưu Neon DB${st.lastSyncAt ? ` · ${escapeHtml(st.lastSyncAt)}` : ''}</span>`;
  }
  if (st.state === 'syncing') {
    return `<span class="nhan"><span class="cham-sync dang"></span>Đang đồng bộ Neon DB…</span>`;
  }
  if (st.state === 'expired') {
    return `<span class="nhan vang"><span class="cham-sync cho"></span>Cần đăng nhập Google 1 lần để cấp refresh token</span>`;
  }
  if (st.state === 'error') {
    return `<span class="nhan sai"><span class="cham-sync loi"></span>${escapeHtml(st.error || 'Lỗi đồng bộ')}</span>`;
  }
  if (st.state === 'unconfigured') {
    return `<span class="nhan vang">Chưa gắn Google Client ID</span>`;
  }
  return `<span class="nhan">Sẵn sàng đồng bộ</span>`;
}

// 9. ĐĂNG NHẬP / ĐĂNG KÝ
export function renderAuthView(tab = 'dang-nhap', nextRoute = '#/') {
  const user = getCurrentUser();
  const clientId = getGoogleClientId();

  if (user) {
    const isGoogle = user.authType === 'google';
    const st = getSyncStatus();
    return `
      <div class="the hop-vao" style="text-align:center">
        <div style="display:grid;justify-items:center;margin-bottom:14px">${renderAvatar(user.name, user.avatarColor, user.picture)}</div>
        <h1>Xin chào, ${escapeHtml(user.name)}</h1>
        ${isGoogle ? `
          <p class="mo" style="font-size:.92rem;margin:4px 0 12px">${escapeHtml(user.email || '')}</p>
          <div style="margin-bottom:18px" id="auth-sync-badge">${renderSyncBadgeHtml()}</div>
          <p class="mo-ta">Đăng nhập Google 1 lần — web dùng <b>Access Token (15 phút)</b> tự làm mới ngầm bằng <b>Refresh Token xoay vòng (180 ngày)</b> lưu trong <b>Neon Postgres</b>.</p>
          <div class="hang-nut" style="justify-content:center;margin-bottom:12px">
            ${st.state === 'expired'
              ? `<button type="button" class="nut vang nho" id="btn-google-reconnect">${renderGoogleIcon()} Kết nối lại Google</button>`
              : `<button type="button" class="nut phu nho" id="btn-google-sync">Đồng bộ Neon DB ngay</button>`
            }
          </div>
        ` : `
          <p class="mo-ta">Bạn đang dùng tài khoản cục bộ trên trình duyệt này. Muốn đồng bộ sang máy khác? Đăng xuất rồi chọn <b>Đăng nhập bằng Google</b>.</p>
        `}
        <div class="hang-nut" style="justify-content:center">
          <a class="nut" href="#/tai-khoan">Xem hồ sơ học tập →</a>
          <a class="nut phu" href="${escapeHtml(nextRoute)}">Tiếp tục học</a>
          <button type="button" class="nut phu" id="btn-logout">Đăng xuất</button>
        </div>
      </div>
    `;
  }

  const isReg = tab === 'dang-ky';
  return `
    <div class="the hop-vao">
      <h1>${isReg ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
      <p class="mo-ta">Đăng nhập Google để tự lưu tiến trình lên <b>Neon Postgres</b> qua backend Vercel (đổi máy vẫn giữ nguyên &amp; lên bảng xếp hạng thật).</p>

      <div id="auth-error" class="loi-form" hidden></div>

      <button type="button" class="nut-google" id="btn-google-login" data-next="${escapeHtml(nextRoute)}" ${clientId ? '' : 'title="Chưa gắn Google Client ID"'}>
        ${renderGoogleIcon()}
        <span>Đăng nhập bằng Google (Lưu Cloud)</span>
      </button>
      ${clientId ? '' : `
        <p class="luu-y" style="margin-top:12px;font-size:.87rem;padding:12px 14px">
          Chưa gắn <code>GOOGLE_CLIENT_ID</code>. Chủ web có thể dán vào <code>js/config.js</code> hoặc test nhanh ở mục <a href="#/du-lieu">Dữ liệu cá nhân</a> (có hướng dẫn chi tiết từng bước).
        </p>
      `}

      <div class="chia-dong"><span>hoặc tài khoản cục bộ</span></div>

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

// 9b. HỒ SƠ HỌC TẬP (#/tai-khoan)
export function renderProfileView() {
  const s = loadState();
  const user = s.user;
  if (!user) return renderAuthView('dang-nhap', '#/tai-khoan');

  const isGoogle = user.authType === 'google';
  const st = getSyncStatus();

  const totalLessons = MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
  const totalLabs = MODULES.reduce((acc, m) => acc + m.practices.length, 0);
  const readCount = Object.keys(s.readLessons || {}).filter((k) => s.readLessons[k]).length;
  const passedCount = Object.values(s.passedLessons || {}).filter((v) => v?.passed).length;
  const labsDone = Object.keys(s.doneLabs || {}).filter((k) => s.doneLabs[k]).length;
  const roadDone = ROADMAP_STAGES.filter((r) => !!s.doneRoadmap?.[String(r.step)]).length;

  const examEntries = Object.entries(s.examResults || {});
  const totalScore = examEntries.reduce((acc, [, v]) => acc + (Number(v?.bestScore) || 0), 0);
  const roundsDone = examEntries.length;
  const passedPct = totalLessons ? Math.round((passedCount / totalLessons) * 100) : 0;
  const labsPct = totalLabs ? Math.round((labsDone / totalLabs) * 100) : 0;
  const act = getActivitySummary(s, 52);

  const heatmapColsHtml = act.weeks.map((col, wIdx) => `
    <div class="hm-col">
      <span class="hm-month">${escapeHtml(act.monthLabels[wIdx] || '')}</span>
      ${col.map((cell) => {
        if (cell.isFuture) return `<span class="hm-cell future" aria-hidden="true"></span>`;
        const desc = `${cell.dateLabel} · ${cell.count} hoạt động${cell.isToday ? ' (hôm nay)' : ''}`;
        return `<button type="button" class="hm-cell lv${cell.level}${cell.isToday ? ' today' : ''}" data-hm-desc="${escapeHtml(desc)}" aria-label="${escapeHtml(desc)}"></button>`;
      }).join('')}
    </div>
  `).join('');

  const maxWeekVal = Math.max(4, ...act.last7Days.map((d) => d.count));
  const weekBarsHtml = act.last7Days.map((d) => {
    const h = d.count ? Math.max(12, Math.round((d.count / maxWeekVal) * 100)) : 4;
    return `
      <div class="wk-col" title="${escapeHtml(`${d.shortDate} · ${d.count} hoạt động`)}">
        <span class="wk-val">${d.count || ''}</span>
        <div class="wk-track"><span class="wk-bar ${d.count ? 'co' : ''}" style="height:${h}%"></span></div>
        <span class="wk-day">${escapeHtml(d.label)}</span>
      </div>
    `;
  }).join('');

  const modRows = MODULES.map((m) => {
    const lTotal = m.lessons.length;
    const lPassed = m.lessons.filter((l) => !!s.passedLessons?.[`${m.id}/${l.n}`]?.passed).length;
    const lRead = m.lessons.filter((l) => !!s.readLessons?.[`${m.id}/${l.n}`]).length;
    const pTotal = m.practices.length;
    const pDone = m.practices.filter((p) => !!s.doneLabs?.[`${m.id}/${p.num}`]).length;
    const rTotal = m.rounds.length;
    const rDone = m.rounds.filter((r) => !!s.examResults?.[`${m.id}/${r.round}`]).length;
    const maxItems = lTotal + pTotal + rTotal;
    const doneItems = lPassed + pDone + rDone;
    const pct = maxItems ? Math.round((doneItems / maxItems) * 100) : 0;
    const status = doneItems > 0 && doneItems >= maxItems ? 'done'
      : (lRead > 0 || doneItems > 0) ? 'active' : 'new';
    return { mod: m, lTotal, lPassed, lRead, pTotal, pDone, rTotal, rDone, pct, status };
  });

  const activeModsCount = modRows.filter((r) => r.status === 'active').length;
  const doneModsCount = modRows.filter((r) => r.status === 'done').length;

  const modsHtml = modRows.map((r) => `
    <a class="hs-mod" href="#/hp/${r.mod.id}" data-mod-status="${r.status}">
      <div class="hs-mod-top">
        <span class="ma-hp">${r.mod.code}</span>
        <strong>${escapeHtml(r.mod.title)}</strong>
        <span class="hs-mod-pct">${r.pct}%</span>
      </div>
      <div class="hs-bar" aria-hidden="true"><span style="width:${r.pct}%"></span></div>
      <div class="hs-mod-meta">
        <span>Luyện đạt <b>${r.lPassed}/${r.lTotal}</b></span>
        <span>Thực hành <b>${r.pDone}/${r.pTotal}</b></span>
        ${r.rTotal ? `<span>Vòng thi <b>${r.rDone}/${r.rTotal}</b></span>` : '<span>Không có vòng thi</span>'}
      </div>
    </a>
  `).join('');

  // Đề luyện AI20K
  const allAi20k = [...DGNL_EXAMS, ...CD_EXAMS];
  const dgnlDone = DGNL_EXAMS.filter((e) => s.ai20k?.[e.id]?.exam?.submitted || s.ai20k?.[e.id]?.knowledge?.doneCount > 0).length;
  const cdDone = CD_EXAMS.filter((e) => s.ai20k?.[e.id]?.exam?.submitted || s.ai20k?.[e.id]?.knowledge?.doneCount > 0).length;
  const ai20kActivity = [];
  allAi20k.forEach((e) => {
    const rec = s.ai20k?.[e.id] || {};
    if (rec.exam?.submitted) {
      ai20kActivity.push({
        id: e.id,
        label: e.label,
        title: e.title,
        mode: 'exam',
        badge: `<span class="nhan dung">${String(Math.round((rec.exam.totalScore || 0) * 100) / 100).replace('.', ',')}/100</span>`,
        meta: 'Đã nộp đề',
        savedAt: rec.exam.savedAt || 0,
      });
    } else if (rec.exam?.doneCount > 0) {
      ai20kActivity.push({
        id: e.id,
        label: e.label,
        title: e.title,
        mode: 'exam',
        badge: `<span class="nhan vang">Đang làm ${rec.exam.doneCount}/${rec.exam.totalCount || '?'}</span>`,
        meta: 'Luyện đề',
        savedAt: rec.exam.savedAt || 0,
      });
    }
    if (rec.knowledge?.doneCount > 0) {
      ai20kActivity.push({
        id: e.id,
        label: e.label,
        title: e.title,
        mode: 'knowledge',
        badge: `<span class="nhan">${rec.knowledge.doneCount}/${rec.knowledge.totalCount || '?'} câu</span>`,
        meta: 'Luyện kiến thức',
        savedAt: rec.knowledge.savedAt || 0,
      });
    }
  });
  ai20kActivity.sort((a, b) => b.savedAt - a.savedAt);

  const badges = [
    { icon: 'doc', title: 'Bước đầu', desc: 'Mở ≥ 1 bài học', ok: readCount >= 1 },
    { icon: 'check', title: 'Chắc kiến thức', desc: 'Luyện đạt ≥ 3 bài', ok: passedCount >= 3 },
    { icon: 'flash', title: 'Chuỗi 3 ngày', desc: 'Học liên tục 3 ngày', ok: act.longestStreak >= 3 },
    { icon: 'trophy', title: 'Tuần vàng', desc: 'Học liên tục 7 ngày', ok: act.longestStreak >= 7 },
    { icon: 'cpu', title: 'Thực chiến', desc: 'Xong ≥ 1 bài thực hành', ok: labsDone >= 1 },
    { icon: 'speed', title: 'Thử lửa', desc: 'Nộp ≥ 1 vòng thi', ok: roundsDone >= 1 },
    { icon: 'bulb', title: 'AI20K Ready', desc: 'Làm ≥ 1 đề AI20K', ok: dgnlDone + cdDone >= 1 },
    { icon: 'rocket', title: 'Kiến trúc sư AI', desc: 'Xong ≥ 3 chặng lộ trình', ok: roadDone >= 3 },
  ];
  const badgesUnlocked = badges.filter((b) => b.ok).length;
  const badgesHtml = badges.map((b) => `
    <div class="hs-badge ${b.ok ? 'mo-khoa' : ''}" title="${escapeHtml(b.desc)}">
      <span class="hs-badge-ic">${iconSvg(b.icon, 'ic')}</span>
      <div>
        <strong>${escapeHtml(b.title)}</strong>
        <small>${escapeHtml(b.desc)}</small>
      </div>
    </div>
  `).join('');

  // Lộ trình RAG + Agent
  const roadmapHtml = ROADMAP_STAGES.map((r) => {
    const ok = !!s.doneRoadmap?.[String(r.step)];
    return `<a class="hs-chip ${ok ? 'xong' : ''}" href="#/lo-trinh" title="${escapeHtml(r.title)}">${ok ? '✓ ' : ''}Chặng ${r.step}</a>`;
  }).join('');

  // Kết quả vòng thi
  const examRows = examEntries
    .map(([key, res]) => {
      const [modId, roundStr] = key.split('/');
      const mod = getModule(modId);
      const roundObj = mod.rounds.find((x) => String(x.round) === roundStr);
      return { mod, roundNum: Number(roundStr) || 1, roundTitle: roundObj?.title || `Vòng ${roundStr}`, res };
    })
    .sort((a, b) => (b.res.bestScore || 0) - (a.res.bestScore || 0) || (a.res.bestTimeSec || 99999) - (b.res.bestTimeSec || 99999));

  return `
    <div class="hs-wrap">
      <section class="the hs-dau">
        <div class="hs-user">
          <div class="hs-avatar">${renderAvatar(user.name, user.avatarColor, user.picture)}</div>
          <div class="hs-user-info">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <h1>${escapeHtml(user.name)}</h1>
              <span class="nhan ${isGoogle ? '' : 'vang'}">${isGoogle ? 'Google' : 'Cục bộ'}</span>
            </div>
            <p class="mo">${isGoogle ? escapeHtml(user.email || '') : 'Tài khoản lưu trên trình duyệt này'}</p>
            ${isGoogle ? `<div id="profile-sync-badge" style="margin-top:8px">${renderSyncBadgeHtml()}</div>` : ''}
          </div>
        </div>
        <div class="hang-nut">
          ${isGoogle
            ? (st.state === 'expired'
              ? `<button type="button" class="nut vang nho" id="btn-google-reconnect">${renderGoogleIcon()} Đăng nhập lại (1 lần)</button>`
              : `<button type="button" class="nut phu nho" id="btn-google-sync">Đồng bộ Neon DB</button>`)
            : `<a class="nut vang nho" href="#/du-lieu">Nâng cấp lưu Cloud</a>`
          }
          <a class="nut phu nho" href="#/du-lieu">Dữ liệu &amp; AI Key</a>
          <button type="button" class="nut phu nho" id="btn-logout">Đăng xuất</button>
        </div>
      </section>

      <section class="hs-stats" aria-label="Tổng quan tiến độ">
        <div class="the hs-stat">
          <span class="mo">Bài đã mở đọc</span>
          <strong>${readCount}<small>/${totalLessons}</small></strong>
          <div class="hs-bar" aria-hidden="true"><span style="width:${totalLessons ? Math.round((readCount / totalLessons) * 100) : 0}%"></span></div>
        </div>
        <div class="the hs-stat">
          <span class="mo">Bài luyện đạt (≥80%)</span>
          <strong>${passedCount}<small>/${totalLessons}</small></strong>
          <div class="hs-bar vang" aria-hidden="true"><span style="width:${passedPct}%"></span></div>
        </div>
        <div class="the hs-stat">
          <span class="mo">Thực hành hoàn thành</span>
          <strong>${labsDone}<small>/${totalLabs}</small></strong>
          <div class="hs-bar dung" aria-hidden="true"><span style="width:${labsPct}%"></span></div>
        </div>
        <div class="the hs-stat">
          <span class="mo">Tổng điểm vòng thi</span>
          <strong>${totalScore}</strong>
          <span class="hs-sub">${roundsDone} vòng đã thi · ${roadDone}/${ROADMAP_STAGES.length} chặng lộ trình</span>
        </div>
      </section>

      <section class="the hs-sec">
        <div class="hs-sec-dau">
          <div>
            <h2>Bản đồ nhiệt học tập</h2>
            <p class="mo" style="font-size:.9rem"><b>${act.activeDays}</b> ngày đã học · <b>${act.last30Total}</b> hoạt động trong 30 ngày qua · Hôm nay: <b>${act.todayCount}</b></p>
          </div>
          <div class="hm-streaks">
            <span class="nhan ${act.currentStreak > 0 ? 'vang' : ''}">Chuỗi hiện tại: ${act.currentStreak} ngày</span>
            <span class="nhan ${act.longestStreak > 0 ? 'dung' : ''}">Kỷ lục: ${act.longestStreak} ngày</span>
          </div>
        </div>
        <div class="hm-wrap">
          <div class="hm-days" aria-hidden="true">
            <span></span><span>T2</span><span></span><span>T4</span><span></span><span>T6</span><span></span>
          </div>
          <div class="hm-scroll" tabindex="0" aria-label="Biểu đồ heatmap 52 tuần gần nhất">
            <div class="hm-grid">${heatmapColsHtml}</div>
          </div>
        </div>
        <div class="hm-foot">
          <span class="mo" id="hm-detail">${act.activeDays === 0 ? 'Hoạt động mới từ hôm nay (đọc bài, luyện tập, thực hành, thi thử, AI20K) sẽ tự tô màu bản đồ.' : 'Rê chuột hoặc bấm vào một ô để xem số hoạt động của ngày đó.'}</span>
          <div class="hm-legend" aria-hidden="true">
            <span>Ít</span>
            <span class="hm-cell lv0"></span>
            <span class="hm-cell lv1"></span>
            <span class="hm-cell lv2"></span>
            <span class="hm-cell lv3"></span>
            <span class="hm-cell lv4"></span>
            <span>Nhiều</span>
          </div>
        </div>
      </section>

      <div class="hs-grid-2">
        <section class="the hs-sec">
          <div class="hs-sec-dau">
            <div>
              <h2>Nhịp học 7 ngày qua</h2>
              <p class="mo" style="font-size:.9rem">Tổng <b>${act.last7Days.reduce((a, b) => a + b.count, 0)}</b> hoạt động tuần gần nhất</p>
            </div>
          </div>
          <div class="wk-chart">${weekBarsHtml}</div>
        </section>

        <section class="the hs-sec">
          <div class="hs-sec-dau">
            <div>
              <h2>Huy hiệu thành tựu</h2>
              <p class="mo" style="font-size:.9rem">Đã mở khoá <b>${badgesUnlocked}/${badges.length}</b> huy hiệu</p>
            </div>
          </div>
          <div class="hs-badges">${badgesHtml}</div>
        </section>
      </div>

      <section class="the hs-sec">
        <div class="hs-sec-dau">
          <div>
            <h2>Tiến độ từng học phần</h2>
            <p class="mo" style="font-size:.9rem">${activeModsCount} đang học · ${doneModsCount} hoàn thành / ${MODULES.length} học phần</p>
          </div>
          <div class="hs-filters" role="tablist" aria-label="Lọc học phần">
            <button type="button" class="tab-nut chon" data-hs-filter="all">Tất cả</button>
            <button type="button" class="tab-nut" data-hs-filter="active">Đang học</button>
            <button type="button" class="tab-nut" data-hs-filter="done">Xong</button>
          </div>
        </div>
        <div class="hs-mods" id="hs-mods-list">${modsHtml}</div>
        <p class="mo" id="hs-mods-empty" style="text-align:center;padding:18px 0" hidden>Chưa có học phần nào ở mục này. Bắt đầu từ <a href="#/">Khoá học</a> nhé!</p>
      </section>

      <div class="hs-grid-2">
        <section class="the hs-sec">
          <div class="hs-sec-dau">
            <div>
              <h2>Đề luyện AI20K</h2>
              <p class="mo" style="font-size:.9rem">ĐGNL: <b>${dgnlDone}/${DGNL_EXAMS.length}</b> · Chuyên đề: <b>${cdDone}/${CD_EXAMS.length}</b></p>
            </div>
            <a class="nut phu nho" href="#/ai20k">Mở kho đề →</a>
          </div>
          ${ai20kActivity.length ? `
            <div class="hs-list">
              ${ai20kActivity.slice(0, 6).map((item) => `
                <a class="hs-list-row" href="#/ai20k/${item.id}?mode=${item.mode}">
                  <div>
                    <span class="ma-hp">${escapeHtml(item.label)}</span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <span class="mo" style="font-size:.82rem">· ${item.meta}</span>
                  </div>
                  ${item.badge}
                </a>
              `).join('')}
            </div>
          ` : `<p class="mo" style="font-size:.94rem">Bạn chưa làm đề AI20K nào. Vào <a href="#/ai20k">AI20K</a> để luyện kiến thức hoặc thi thử có AI chấm bài tự luận.</p>`}
        </section>

        <section class="the hs-sec">
          <div class="hs-sec-dau">
            <div>
              <h2>Lộ trình RAG + Agent</h2>
              <p class="mo" style="font-size:.9rem">Hoàn thành <b>${roadDone}/${ROADMAP_STAGES.length}</b> chặng thực chiến</p>
            </div>
            <a class="nut phu nho" href="#/lo-trinh">Xem lộ trình →</a>
          </div>
          <div class="hs-road">${roadmapHtml}</div>
          <div class="hs-shortcuts" style="margin-top:16px">
            <a href="#/xep-hang"><span>${iconSvg('trophy', 'ic')}</span> Bảng xếp hạng</a>
            <a href="#/du-lieu"><span>${iconSvg('shield', 'ic')}</span> Dữ liệu &amp; AI Key</a>
            <a href="#/lien-he"><span>${iconSvg('doc', 'ic')}</span> Báo lỗi / góp ý</a>
          </div>
        </section>
      </div>

      <section class="the hs-sec">
        <div class="hs-sec-dau">
          <div>
            <h2>Kết quả vòng thi</h2>
            <p class="mo" style="font-size:.9rem">${roundsDone ? `Đã ghi nhận ${roundsDone} vòng thi.` : 'Chưa có vòng thi nào được nộp.'}</p>
          </div>
          <a class="nut vang nho" href="#/vong-thi">Vào vòng thi →</a>
        </div>
        ${examRows.length ? `
          <div class="bang-xh" style="border:0;box-shadow:none;background:transparent">
            <table>
              <thead>
                <tr><th>Học phần / Vòng</th><th>Điểm cao nhất</th><th>Thời gian</th><th>Lượt</th><th>Trạng thái</th></tr>
              </thead>
              <tbody>
                ${examRows.map((x) => `
                  <tr>
                    <td><a href="#/vong-thi/${x.mod.id}" style="text-decoration:none;color:var(--muc)"><b>${x.mod.code}</b> · ${escapeHtml(x.roundTitle)}</a></td>
                    <td class="diem-xh">${x.res.bestScore}/100</td>
                    <td class="so mo">${formatDuration(x.res.bestTimeSec || 0)}</td>
                    <td class="so mo">${x.res.attempts || 0}/10</td>
                    <td><span class="nhan ${x.res.passed ? 'dung' : 'sai'}">${x.res.passed ? 'Đạt' : 'Chưa đạt'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `<p class="mo" style="font-size:.94rem">Chọn một học phần ở <a href="#/vong-thi">Vòng thi</a> để làm bài bấm giờ và ghi điểm lên bảng xếp hạng thật trên Neon Postgres.</p>`}
      </section>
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
  let scope = '';

  if (isExam) {
    const r = mod.rounds.find((x) => x.round === Number(id)) || mod.rounds[0];
    title = `${mod.code} · ${r.title}`;
    subtitle = `Nội dung ${r.scope} · ${r.questions} câu · cần ${r.pass}/100`;
    count = r.questions;
    minutes = r.minutes;
    passScore = r.pass;
    scope = r.scope;
  } else {
    const l = mod.lessons.find((x) => x.n === Number(id)) || mod.lessons[0];
    title = `Luyện tập · Bài ${l.n}`;
    subtitle = `${mod.code}: ${l.title} · Bộ số #${String(seed).slice(-4)} · Đạt 80% để qua bài`;
    count = 5;
    passScore = 80;
  }

  const questions = generateQuiz(mod.id, Number(id), count, seed, scope);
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
  const user = s.user;
  const readCount = Object.keys(s.readLessons).length;
  const passedCount = Object.values(s.passedLessons).filter((v) => v.passed).length;
  const examCount = Object.keys(s.examResults).length;
  const clientId = getGoogleClientId();
  const builtIn = hasBuiltInClientId();

  return `
    <div class="dau-trang-hp" style="margin-bottom:24px">
      <h1>Dữ liệu cá nhân &amp; Đồng bộ Neon DB</h1>
      <p>Tiến trình được cache cục bộ trong <code>localStorage</code> để mở nhanh/offline. Khi đăng nhập Google, dữ liệu tự đồng bộ trực tiếp lên <b>Neon Postgres</b> qua backend Vercel.</p>
    </div>

    <div style="display:grid;gap:22px;max-width:760px">
      <div class="the" style="display:grid;gap:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2 style="font-size:1.3rem">Đồng bộ Neon Postgres</h2>
          <div id="privacy-sync-badge">${renderSyncBadgeHtml()}</div>
        </div>
        <div class="hang-nut">
          ${user?.authType === 'google' ? `
            <button type="button" class="nut nho" id="btn-google-sync">Đồng bộ ngay</button>
            <button type="button" class="nut phu nho" id="btn-google-reconnect">${renderGoogleIcon()} Kết nối lại Google</button>
            <button type="button" class="nut nguy nho" id="btn-delete-cloud">Xoá dữ liệu Neon DB</button>
          ` : `
            <button type="button" class="nut-google" style="width:auto;padding:0 20px" id="btn-google-login" data-next="#/du-lieu">
              ${renderGoogleIcon()}
              <span>Đăng nhập bằng Google</span>
            </button>
          `}
        </div>

        <div class="hop-google-cfg">
          <label for="google-client-id-input" style="font-weight:700;font-size:.93rem">
            Google OAuth Client ID ${builtIn ? '<span class="nhan dung">Đã gắn trong js/config.js</span>' : '<span class="nhan vang">Cấu hình thử trên trình duyệt</span>'}
          </label>
          <p class="mo" style="font-size:.88rem">Muốn bật cho mọi người dùng GitHub Pages, dán Client ID vào <code>js/config.js</code> rồi push lên GitHub. Ô bên dưới giúp bạn test nhanh ngay trên trình duyệt này.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <input id="google-client-id-input" type="text" placeholder="1234567890-abcdef.apps.googleusercontent.com" value="${escapeHtml(clientId)}" ${builtIn ? 'disabled' : ''}>
            ${builtIn ? '' : `
              <button type="button" class="nut nho" id="btn-save-client-id">Lưu Client ID</button>
              ${clientId ? `<button type="button" class="nut phu nho" id="btn-clear-client-id">Xoá</button>` : ''}
            `}
          </div>
        </div>

        <details class="goi-y-sd" style="margin-top:4px">
          <summary><span>Hướng dẫn lấy Google Client ID miễn phí (3 phút)</span></summary>
          <div class="noi-goi-y" style="font-size:.93rem">
            <ol style="margin-left:20px;display:grid;gap:8px;list-style:decimal">
              <li style="list-style:decimal">Vào <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer">Google Cloud Console</a> → tạo project mới (vd: <code>it-cam-gpu</code>).</li>
              <li style="list-style:decimal">Vào <b>OAuth consent screen / Google Auth Platform</b> → chọn <b>External</b> → chỉ cần 3 quyền cơ bản: <code>openid</code>, <code>email</code>, <code>profile</code> (không cần bật Drive API) → thêm Gmail vào <b>Test users</b> hoặc bấm <b>Publish app</b>.</li>
              <li style="list-style:decimal">Vào <b>Credentials → + Create Credentials → OAuth client ID → Web application</b>. Ở mục <b>Authorized JavaScript origins</b> thêm:<br><code>https://datqg0.github.io</code><br><code>http://127.0.0.1:4173</code><br><code>http://localhost:4173</code></li>
              <li style="list-style:decimal">Copy <b>Client ID</b> (không cần Client Secret) dán vào ô trên để test hoặc vào <code>js/config.js</code> rồi <code>git push</code>!</li>
            </ol>
          </div>
        </details>
      </div>

      <div class="the" style="display:grid;gap:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2 style="font-size:1.3rem">Chấm bài bằng AI (Gemini / Groq)</h2>
          <span class="nhan ${getAiGraderMode().ready ? 'dung' : 'vang'}">${escapeHtml(getAiGraderMode().label)}</span>
        </div>
        <div class="luu-y" style="font-size:.9rem;padding:12px 14px">
          <b>Kiến trúc an toàn:</b> Frontend chạy trên GitHub Pages, backend chấm AI chạy riêng trên <b>Vercel Functions</b> (<code>it-cam-gpu-api</code>). API key <code>GEMINI_API_KEY</code> / <code>GROQ_API_KEY</code> chỉ đặt trong <b>Vercel Environment Variables</b> (không bao giờ đưa lên GitHub).
          <br><i>Hoặc:</i> học viên tự dán API key cá nhân (BYOK) bên dưới để chấm thẳng từ trình duyệt. <i>(Kiro là AI IDE, không cung cấp REST API key công khai để nhúng web.)</i>
        </div>

        <div class="hop-google-cfg">
          <label for="ai-endpoint-input" style="font-weight:700;font-size:.93rem">
            Vercel Backend API ${hasBuiltInAiEndpoint() ? '<span class="nhan dung">Đã gắn trong js/config.js</span>' : '<span class="mo" style="font-weight:500">(dùng chung cho mọi học viên)</span>'}
          </label>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <input id="ai-endpoint-input" type="url" placeholder="https://it-cam-gpu-api.vercel.app/api/grade" value="${escapeHtml(getAiGraderEndpoint())}" ${hasBuiltInAiEndpoint() ? 'disabled' : ''}>
            ${hasBuiltInAiEndpoint() ? '' : `
              <button type="button" class="nut nho" id="btn-save-ai-endpoint">Lưu URL</button>
              ${getAiGraderEndpoint() ? `<button type="button" class="nut phu nho" id="btn-clear-ai-endpoint">Xoá</button>` : ''}
            `}
          </div>
        </div>

        <div class="hop-google-cfg">
          <strong style="font-size:.93rem">Hoặc dùng API Key cá nhân (BYOK — lưu cục bộ trên máy này)</strong>
          <div class="ai-cfg-grid">
            <div class="truong" style="margin:0">
              <label for="ai-provider-select">Ưu tiên</label>
              <select id="ai-provider-select">
                <option value="gemini" ${getAiByokSettings().provider === 'gemini' ? 'selected' : ''}>Gemini (gemini-3.5-flash-lite)</option>
                <option value="groq" ${getAiByokSettings().provider === 'groq' ? 'selected' : ''}>Groq (openai/gpt-oss-120b)</option>
              </select>
            </div>
            <div class="truong" style="margin:0">
              <label for="ai-gemini-key">Gemini API Key (<a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">lấy miễn phí</a>)</label>
              <input id="ai-gemini-key" type="password" placeholder="AIza..." value="${escapeHtml(getAiByokSettings().geminiKey)}" autocomplete="off">
            </div>
            <div class="truong" style="margin:0">
              <label for="ai-groq-key">Groq API Key (<a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">lấy miễn phí</a>)</label>
              <input id="ai-groq-key" type="password" placeholder="gsk_..." value="${escapeHtml(getAiByokSettings().groqKey)}" autocomplete="off">
            </div>
          </div>
          <div class="hang-nut" style="margin-top:4px">
            <button type="button" class="nut nho" id="btn-save-ai-byok">Lưu API Key trên trình duyệt</button>
            ${(getAiByokSettings().geminiKey || getAiByokSettings().groqKey) ? `<button type="button" class="nut phu nho" id="btn-clear-ai-byok">Xoá key</button>` : ''}
          </div>
        </div>
      </div>

      <div class="the" style="display:grid;gap:18px">
        <h2 style="font-size:1.25rem">Dữ liệu cục bộ hiện tại</h2>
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
