// Giao diện Đề luyện AI20K (hub + trình làm Luyện kiến thức / Luyện đề đầy đủ rubric & mã đề)
import {
  AI20K_REF_URL,
  DGNL_EXAMS,
  CD_EXAMS,
  CD_GROUPS,
  getExamMeta,
  findExamByCode,
  makeExamCode,
  buildExamAttempt,
  parseSmartNumber,
  checkSmartNumber,
  checkStdoutAnswer,
} from './data/ai20k.js';
import {
  loadState,
  getCurrentUser,
  getAi20kState,
  saveAi20kState,
  clearAi20kMode,
  formatDuration,
} from './storage.js';
import { escapeHtml, highlightPython, showToast } from './components.js';
import { gradeWithAi, getAiGraderMode } from './aiGrader.js';
import { iconSvg } from './icons.js';

function formatRichPrompt(text = '') {
  // Hỗ trợ code fence ```python ... ```, inline `code`, và số mũ toán học ^(…)
  const parts = String(text).split(/(```[\s\S]*?```)/g);
  return parts.map((chunk) => {
    if (chunk.startsWith('```')) {
      const lines = chunk.replace(/^```(\w+)?\n?/, '').replace(/```$/, '');
      return `<div class="khung-code" style="margin:12px 0"><pre><code>${highlightPython(lines.trimEnd())}</code></pre></div>`;
    }
    return escapeHtml(chunk)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\^\(([^)]+)\)/g, '<sup>$1</sup>')
      .replace(/\n/g, '<br>');
  }).join('');
}

function fmtPts(n) {
  const rounded = Math.round(n * 100) / 100;
  return String(rounded).replace('.', ',');
}

function isAutoGraded(q) {
  return q.type === 'mcq' || q.type === 'number' || q.type === 'stdout';
}

function isQuestionCorrect(q, ans) {
  if (ans === undefined || ans === null || String(ans).trim() === '') return false;
  if (q.type === 'mcq') return Number(ans) === q.answer;
  if (q.type === 'number') return checkSmartNumber(String(ans), q);
  if (q.type === 'stdout') return checkStdoutAnswer(String(ans), q.answer);
  return false;
}

function getCardStatusHtml(examId) {
  const s = loadState();
  const rec = s.ai20k?.[examId] || {};
  const bits = [];
  if (rec.exam?.submitted) {
    bits.push(`<span class="nhan dung">Đã nộp ${fmtPts(rec.exam.totalScore || 0)}/100</span>`);
  }
  if (rec.knowledge?.doneCount > 0) {
    bits.push(`<span class="nhan">Kiến thức: ${rec.knowledge.doneCount}/${rec.knowledge.totalCount} (${rec.knowledge.firstCorrectCount || 0} đúng lần đầu)</span>`);
  }
  if (!bits.length) return `<span class="mo" style="font-size:.86rem">Chưa làm</span>`;
  return bits.join(' ');
}

export function renderAi20kHubView(filter = 'all') {
  const showDgnl = filter === 'all' || filter === 'dgnl';
  const showCd = filter === 'all' || filter === 'cd';

  const milestone1 = DGNL_EXAMS.filter((e) => e.milestone === 'Mốc 1 tháng');
  const milestone3 = DGNL_EXAMS.filter((e) => e.milestone === 'Mốc 3 tháng');

  const renderDgnlCards = (list) => list.map((e) => `
    <article class="the the-hp">
      <div class="dau-hp">
        <span class="ma-hp">${e.label}</span>
        <h4>${escapeHtml(e.title)}</h4>
      </div>
      <div class="so-hp" style="font-size:.88rem">
        ${e.weights.map((w) => `<span><b>${w.pct}</b> ${escapeHtml(w.name)}</span>`).join('')}
      </div>
      <p class="mo" style="font-size:.9rem">${escapeHtml(e.totalMeta)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${getCardStatusHtml(e.id)}</div>
      <div class="chan-hp" style="gap:10px">
        <a class="nut phu nho" href="#/ai20k/${e.id}?mode=knowledge">Luyện kiến thức</a>
        <a class="nut vang nho" href="#/ai20k/${e.id}?mode=exam">Luyện đề</a>
      </div>
    </article>
  `).join('');

  const cdSectionsHtml = CD_GROUPS.map((g) => {
    const exams = g.ids.map((id) => CD_EXAMS.find((c) => c.id === id)).filter(Boolean);
    const gridCls = exams.length === 1 ? 'ds-hp mot-cot' : 'ds-hp';
    return `
      <section class="chang">
        <h3>${escapeHtml(g.title)}</h3>
        <div class="${gridCls}">
          ${exams.map((c) => `
            <article class="the the-hp">
              <div class="dau-hp">
                <span class="ma-hp">${c.label}</span>
                <h4>${escapeHtml(c.title)}</h4>
              </div>
              <p class="mota-hp">${escapeHtml(c.desc)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${getCardStatusHtml(c.id)}</div>
              <div class="chan-hp" style="gap:10px">
                <a class="nut phu nho" href="#/ai20k/${c.id}?mode=knowledge">Luyện kiến thức</a>
                <a class="nut vang nho" href="#/ai20k/${c.id}?mode=exam">Luyện đề</a>
                ${c.relatedHref ? `<a class="chu-nut" style="min-height:36px;font-size:.88rem;margin-left:auto" href="${c.relatedHref}">Bài đọc →</a>` : ''}
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;
  }).join('');

  return `
    <div class="dau-trang-hp" style="margin-bottom:20px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
        <span class="nhan toi-mau">AI20K · ĐGNL</span>
        <span class="nhan">Trắc nghiệm · Điền số · Output · Tự luận/Code</span>
      </div>
      <h1>Đề luyện ĐGNL — AI Thực Chiến</h1>
      <p>Gồm <b>6 đề tổng hợp ĐGNL</b> (Module A–D) và <b>12 chuyên đề theo thang Bloom</b> (Nhận biết → Vận dụng cao). Hỗ trợ hai chế độ <b>Luyện kiến thức</b> (chấm ngay, giải thích từng phương án) và <b>Luyện đề</b> (bấm giờ, tự chấm Rubric, mã đề chia sẻ).</p>
    </div>

    <div class="luu-y" style="margin-bottom:24px">
      Bộ câu hỏi luyện tập trên trang này được biên soạn nguyên bản để đồng bộ cùng bài giảng <b>IT cầm GPU</b> (lưu cục bộ trên trình duyệt). Bạn cũng có thể mở trực tiếp bộ đề tham khảo gốc 18 đề / 720 câu tại <a href="${AI20K_REF_URL}" target="_blank" rel="noreferrer">Đề luyện AI20K (hieubui2409)</a>.
    </div>

    <form class="the hang-mo-ma" id="ai20k-code-form">
      <label for="ai20k-code-input" style="font-weight:700;white-space:nowrap">Mở theo mã đề:</label>
      <input id="ai20k-code-input" type="text" placeholder="vd: BANAI-CD01-4821 hoặc DGNL01-0000" aria-label="Nhập mã đề AI20K">
      <button type="submit" class="nut nho">Mở đề →</button>
    </form>

    <div class="tabs">
      <a class="tab-nut ${filter === 'all' ? 'chon' : ''}" href="#/ai20k" style="display:inline-flex;align-items:center;text-decoration:none">Tất cả (18 đề)</a>
      <a class="tab-nut ${filter === 'dgnl' ? 'chon' : ''}" href="#/ai20k?loc=dgnl" style="display:inline-flex;align-items:center;text-decoration:none">Đề tổng hợp ĐGNL (6)</a>
      <a class="tab-nut ${filter === 'cd' ? 'chon' : ''}" href="#/ai20k?loc=cd" style="display:inline-flex;align-items:center;text-decoration:none">Chuyên đề CĐ (12)</a>
    </div>

    ${showDgnl ? `
      <div class="tua-muc" style="margin-top:8px">
        <h2>Đề tổng hợp ĐGNL</h2>
        <p>Chia thành 4 module A–D (Toán, Lập trình & Dữ liệu, AI & Sản phẩm AI, Logic & Đạo đức).</p>
      </div>
      <section class="chang">
        <h3>Mốc 1 tháng</h3>
        <div class="ds-hp">${renderDgnlCards(milestone1)}</div>
      </section>
      <section class="chang">
        <h3>Mốc 3 tháng</h3>
        <div class="ds-hp">${renderDgnlCards(milestone3)}</div>
      </section>
    ` : ''}

    ${showCd ? `
      <div class="tua-muc" style="margin-top:24px">
        <h2>12 chuyên đề theo thang Bloom</h2>
        <p>Độ khó tăng dần qua 4 phần: Nhận biết · Thông hiểu · Vận dụng · Vận dụng cao.</p>
      </div>
      ${cdSectionsHtml}
    ` : ''}
  `;
}

export function mountAi20kHubHandlers() {
  const form = document.getElementById('ai20k-code-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = document.getElementById('ai20k-code-input').value.trim();
    const found = findExamByCode(raw);
    if (!found) {
      showToast('Mã đề chưa đúng định dạng (vd: BANAI-CD01-4821 hoặc DGNL01-0000).');
      return;
    }
    location.hash = `#/ai20k/${found.examId}?mode=knowledge&code=${encodeURIComponent(found.code)}`;
  });
}

// ===== TRÌNH CHẠY ĐỀ AI20K (Luyện kiến thức & Luyện đề) =====
export function mountAi20kRunner(container, { examId, mode = 'knowledge', forcedCode = '' }) {
  const meta = getExamMeta(examId) || CD_EXAMS[0];
  const isExam = mode === 'exam';
  const saved = getAi20kState(meta.id, mode);
  const user = getCurrentUser();

  let code = forcedCode || saved?.code || makeExamCode(user?.name || 'HOCVIEN', meta);
  let state = (saved && (!forcedCode || saved.code === forcedCode))
    ? { ...saved }
    : {
        code,
        answers: {},
        graded: {},       // knowledge mode: q.id -> true
        firstCorrect: {}, // knowledge mode: q.id -> bool
        rubric: {},       // q.id -> { [idx]: bool }
        aiFeedback: {},   // q.id -> { provider, model, earned, maxPoints, summary, missing, suggestion, gradedAt }
        submitted: false,
        elapsedSec: 0,
        timerStarted: false,
      };

  let attempt = buildExamAttempt(meta.id, state.code);
  let submitArmed = false;
  let timerId = null;

  const stopTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  };

  const startTimer = () => {
    if (timerId || state.submitted) return;
    timerId = setInterval(() => {
      state.elapsedSec = (state.elapsedSec || 0) + 1;
      const clock = document.getElementById('ai20k-clock');
      const remain = Math.max(0, meta.minutes * 60 - state.elapsedSec);
      if (clock) {
        clock.textContent = formatDuration(remain);
        if (remain <= 300) clock.classList.add('gap');
      }
      if (remain <= 0) {
        stopTimer();
        state.submitted = true;
        persist();
        showToast('Hết giờ! Hệ thống đã tự nộp bài.');
        render();
        return;
      }
      persist();
    }, 1000);
  };

  const computeScores = () => {
    let total = 0;
    const perSec = {};
    for (const sec of attempt.sections) {
      let earned = 0;
      let maxPts = 0;
      for (const q of sec.questions) {
        maxPts += q.points;
        if (isAutoGraded(q)) {
          if (isQuestionCorrect(q, state.answers[q.id])) earned += q.points;
        } else if (q.rubric) {
          const checks = state.rubric[q.id] || {};
          q.rubric.forEach((r, idx) => {
            if (checks[idx]) earned += r.points;
          });
        }
      }
      perSec[sec.key] = { earned: Math.round(earned * 100) / 100, maxPts: Math.round(maxPts * 100) / 100 };
      total += earned;
    }
    return { total: Math.round(total * 100) / 100, perSec };
  };

  const persist = () => {
    const autoQs = attempt.allQuestions.filter(isAutoGraded);
    const doneCount = attempt.allQuestions.filter((q) => {
      const v = state.answers[q.id];
      return v !== undefined && v !== null && String(v).trim() !== '';
    }).length;
    const firstCorrectCount = autoQs.filter((q) => state.firstCorrect[q.id] === true).length;
    const scores = computeScores();
    saveAi20kState(meta.id, mode, {
      ...state,
      doneCount,
      totalCount: attempt.allQuestions.length,
      firstCorrect: state.firstCorrect,
      firstCorrectCount,
      totalScore: scores.total,
    });
  };

  const renderDetailBlock = (q) => {
    if (!q.detail) return '';
    return `
      <details class="goi-y-sd" style="margin-top:12px;padding:12px 16px">
        <summary><span style="font-size:.93rem">Giải thích chi tiết</span></summary>
        <div class="noi-goi-y" style="font-size:.93rem">
          ${q.detail.keyIdea ? `<p><b>Ý chính:</b> ${escapeHtml(q.detail.keyIdea)}</p>` : ''}
          ${q.detail.steps ? `<div><b>Từng bước:</b><ul>${q.detail.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>` : ''}
          ${q.detail.trap ? `<p><b>Bẫy thường gặp:</b> ${escapeHtml(q.detail.trap)}</p>` : ''}
          ${q.detail.readMore ? `<p><a href="${q.detail.readMore.href}">Đọc thêm: ${escapeHtml(q.detail.readMore.label)} →</a></p>` : ''}
        </div>
      </details>
    `;
  };

  const renderRubricBlock = (q, showRubric) => {
    if (!showRubric) return '';
    const checks = state.rubric[q.id] || {};
    const earned = (q.rubric || []).reduce((acc, r, idx) => acc + (checks[idx] ? r.points : 0), 0);
    const aiInfo = state.aiFeedback?.[q.id];
    const graderMode = getAiGraderMode();
    return `
      <div class="rubric-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <strong>Chấm theo rubric (tự tick hoặc dùng AI)</strong>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button type="button" class="nut-ai" data-ai-grade="${q.id}" title="${escapeHtml(graderMode.label)}">
              ✨ Chấm bằng AI
            </button>
            <span class="nhan ${earned > 0 ? 'dung' : ''}">${fmtPts(earned)} / ${fmtPts(q.points)} điểm</span>
          </div>
        </div>
        ${aiInfo ? `
          <div class="ai-feedback">
            <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <strong>Nhận xét AI (${escapeHtml(aiInfo.provider)} · ${escapeHtml(aiInfo.model)})</strong>
              <span class="mo" style="font-size:.82rem">${escapeHtml(aiInfo.gradedAt || '')}</span>
            </div>
            <p>${escapeHtml(aiInfo.summary)}</p>
            ${aiInfo.missing?.length ? `<p style="margin-top:6px"><b>Ý còn thiếu:</b> ${aiInfo.missing.map(escapeHtml).join('; ')}</p>` : ''}
            ${aiInfo.suggestion ? `<p style="margin-top:6px"><b>Gợi ý sửa:</b> ${escapeHtml(aiInfo.suggestion)}</p>` : ''}
          </div>
        ` : ''}
        <div style="display:grid;gap:8px">
          ${(q.rubric || []).map((r, idx) => `
            <label class="muc-rubric">
              <input type="checkbox" data-rubric-q="${q.id}" data-rubric-idx="${idx}" ${checks[idx] ? 'checked' : ''}>
              <span>${escapeHtml(r.label)} <b>(+${fmtPts(r.points)} đ)</b></span>
            </label>
          `).join('')}
        </div>
        ${q.guidance ? `<p class="mo" style="margin-top:10px;font-size:.9rem"><b>Định hướng:</b> ${escapeHtml(q.guidance)}</p>` : ''}
        ${q.sampleAnswer ? `<div style="margin-top:10px"><strong style="font-size:.92rem">Bài mẫu:</strong>${
          q.type === 'code'
            ? `<div class="khung-code" style="margin-top:6px"><pre><code>${highlightPython(q.sampleAnswer)}</code></pre></div>`
            : `<p style="margin-top:4px;font-size:.93rem;line-height:1.65">${escapeHtml(q.sampleAnswer)}</p>`
        }</div>` : ''}
      </div>
    `;
  };

  const render = () => {
    const scores = computeScores();
    const autoQs = attempt.allQuestions.filter(isAutoGraded);
    const doneCount = attempt.allQuestions.filter((q) => {
      const v = state.answers[q.id];
      return v !== undefined && v !== null && String(v).trim() !== '';
    }).length;
    const firstRight = autoQs.filter((q) => state.firstCorrect[q.id] === true).length;
    const remainSec = Math.max(0, meta.minutes * 60 - (state.elapsedSec || 0));
    const blankCount = attempt.allQuestions.length - doneCount;

    const topBarRight = isExam
      ? (state.submitted
          ? `<span class="nhan dung" style="font-size:.95rem;padding:8px 14px">Đã nộp · ${fmtPts(scores.total)}/100</span>`
          : `
            <div class="dong-ho ${remainSec <= 300 ? 'gap' : ''}" id="ai20k-clock">${formatDuration(remainSec)}</div>
            ${!state.timerStarted ? `<button type="button" class="nut phu nho" id="ai20k-start-timer">Bắt đầu giờ</button>` : ''}
            <button type="button" class="nut vang nho" id="ai20k-submit">${submitArmed ? `Còn ${blankCount} trống · Bấm lại để nộp` : 'Nộp bài'}</button>
          `)
      : `<span class="nhan" style="font-size:.9rem">${doneCount}/${attempt.allQuestions.length} đã làm · ${firstRight}/${autoQs.length} đúng lần đầu</span>`;

    const scorecardsHtml = (isExam && state.submitted) ? `
      <div class="luoi-kq-sd" style="margin:20px 0">
        <div class="the-kq-sd noi"><span>Tổng điểm</span><strong>${fmtPts(scores.total)} / 100</strong></div>
        ${attempt.sections.map((sec) => {
          const sc = scores.perSec[sec.key];
          return `<div class="the-kq-sd"><span>${escapeHtml(sec.title.split('—')[0].trim())}</span><strong>${fmtPts(sc.earned)} / ${fmtPts(sc.maxPts)}</strong></div>`;
        }).join('')}
      </div>
      <p class="mo" style="font-size:.92rem;margin-bottom:16px">Trắc nghiệm & điền đáp án được chấm tự động. Với câu Tự luận / Code, tick vào các tiêu chí rubric bên dưới để cộng điểm trực tiếp.</p>
    ` : '';

    const sectionsHtml = attempt.sections.map((sec) => {
      const qsHtml = sec.questions.map((q) => {
        const val = state.answers[q.id];
        const showFeedback = isExam ? state.submitted : !!state.graded[q.id];
        const correct = isQuestionCorrect(q, val);
        const typeLabel = q.type === 'mcq' ? 'Trắc nghiệm'
          : q.type === 'number' ? 'Điền số'
          : q.type === 'stdout' ? 'Điền kết quả'
          : q.type === 'code' ? 'Code viết tay' : 'Tự luận';

        const tableHtml = q.table
          ? `<div class="bang-boc"><table class="bang"><thead><tr>${q.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
          : '';

        let inputHtml = '';
        if (q.type === 'mcq') {
          inputHtml = `<div class="ds-lua-chon">${q.options.map((opt, idx) => {
            const cls = ['lua-chon'];
            const picked = val !== undefined && val !== null && Number(val) === idx;
            if (showFeedback) {
              if (idx === q.answer) cls.push('dung');
              else if (picked) cls.push('sai');
            } else if (picked) {
              cls.push('chon');
            }
            const note = (showFeedback && q.optionNotes?.[idx])
              ? `<div style="font-size:.86rem;font-weight:500;margin-top:4px;opacity:.92">${escapeHtml(q.optionNotes[idx])}</div>`
              : '';
            return `
              <button type="button" class="${cls.join(' ')}" style="align-items:flex-start" data-q-pick="${q.id}" data-opt="${idx}" ${(isExam && state.submitted) ? 'disabled' : ''}>
                <span class="ky-tu-lc">${'ABCD'[idx]}</span>
                <span style="flex:1">${escapeHtml(opt)}${note}</span>
              </button>
            `;
          }).join('')}</div>`;
        } else if (q.type === 'number') {
          const parsed = parseSmartNumber(String(val ?? ''));
          inputHtml = `
            <div class="o-nhap-so">
              <input type="text" data-q-num="${q.id}" placeholder="vd: 11/15, 0,733 hoặc 25%" value="${escapeHtml(val ?? '')}" ${(isExam && state.submitted) ? 'disabled' : ''}>
              ${q.unit ? `<span style="font-weight:700;color:var(--mo)">${escapeHtml(q.unit)}</span>` : ''}
              ${!isExam ? `<button type="button" class="nut nho" data-q-check="${q.id}">Kiểm tra</button>` : ''}
            </div>
            <div class="mo" id="preview-${q.id}" style="font-size:.88rem">${
              val ? (parsed.valid ? `Máy đọc là: <b>${escapeHtml(parsed.display)}</b>` : '<span style="color:var(--sai)">Chưa đọc được số — thử 0,5 hoặc 1/2 hoặc 25%</span>') : 'Chấp nhận dấu phẩy/chấm thập phân, phân số (1/4) và phần trăm (25%).'
            }</div>
          `;
        } else if (q.type === 'stdout') {
          inputHtml = `
            <textarea class="o-code-nhap" data-q-text="${q.id}" rows="3" placeholder="Gõ đúng kết quả in ra..." ${(isExam && state.submitted) ? 'disabled' : ''}>${escapeHtml(val ?? '')}</textarea>
            ${!isExam ? `<div><button type="button" class="nut nho" data-q-check="${q.id}">Kiểm tra</button></div>` : ''}
          `;
        } else {
          inputHtml = `
            <textarea class="${q.type === 'code' ? 'o-code-nhap' : 'o-tu-luan'}" data-q-text="${q.id}" rows="5" placeholder="${q.type === 'code' ? 'Viết code Python/SQL như trên giấy...' : 'Viết câu trả lời theo ý chính...'}" ${(isExam && state.submitted) ? 'disabled' : ''}>${escapeHtml(val ?? '')}</textarea>
            ${!isExam ? `<div><button type="button" class="nut phu nho" data-q-check="${q.id}">${showFeedback ? 'Ẩn rubric & bài mẫu' : 'Xem bài mẫu & rubric'}</button></div>` : ''}
          `;
        }

        let feedbackHtml = '';
        if (showFeedback && isAutoGraded(q)) {
          const expected = q.type === 'mcq'
            ? `${'ABCD'[q.answer]}. ${q.options[q.answer]}`
            : (q.sampleDisplay || `${q.answer} ${q.unit || ''}`.trim());
          feedbackHtml = `
            <div class="giai-thich ${correct ? 'dung' : 'sai'}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <strong>${correct ? '✓ Chính xác!' : `✗ Chưa đúng. Đáp án: ${escapeHtml(expected)}`}</strong>
                ${!isExam ? `<button type="button" class="chu-nut" style="min-height:28px;font-size:.86rem" data-q-retry="${q.id}">Thử lại câu này</button>` : ''}
              </div>
              ${renderDetailBlock(q)}
            </div>
          `;
        }

        return `
          <article class="the the-cau ai20k-q" id="q-${q.id}">
            <div class="nhan-cau">
              <span class="mo" style="font-size:.86rem;font-weight:700">Câu ${q.index} · ${q.id} · ${fmtPts(q.points)} điểm · ${typeLabel} · ${q.bloom}</span>
              ${!isExam && showFeedback && isAutoGraded(q) ? `<span class="nhan ${correct ? 'dung' : 'sai'}">${correct ? 'Đúng' : 'Sai'}</span>` : ''}
            </div>
            <div style="font-size:1.05rem;font-weight:700;line-height:1.58">${formatRichPrompt(q.prompt)}</div>
            ${tableHtml}
            ${inputHtml}
            ${feedbackHtml}
            ${!isAutoGraded(q) ? renderRubricBlock(q, showFeedback) : ''}
          </article>
        `;
      }).join('');

      return `
        <section style="margin-top:30px">
          <h2 style="font-size:1.42rem;margin-bottom:14px;color:var(--xanh-dam)">${escapeHtml(sec.title)}</h2>
          <div style="display:grid;gap:18px">${qsHtml}</div>
        </section>
      `;
    }).join('');

    const pct = attempt.allQuestions.length ? Math.round((doneCount / attempt.allQuestions.length) * 100) : 0;
    container.innerHTML = `
      <div class="thanh-de-ai20k">
        <a class="nut phu nho" href="#/ai20k">← Danh sách</a>
        <div class="thanh-tien-do" aria-hidden="true"><i style="width:${pct}%"></i></div>
        <div class="hang-nut" style="gap:8px">${topBarRight}</div>
      </div>

      <div class="dau-trang-hp" style="margin:22px 0 12px">
        <h1>${meta.label} · ${escapeHtml(meta.title)}</h1>
        <p style="margin-bottom:12px">
          ${isExam ? `Luyện đề: ${meta.minutes} phút, nộp bài mới xem đáp án và giải thích.` : 'Luyện kiến thức: không tính giờ, chọn xong biết đúng/sai và xem giải thích ngay.'}
        </p>
        <div class="hang-nut" style="gap:10px">
          <span class="nhan toi-mau">Mã đề: ${escapeHtml(state.code)}</span>
          <button type="button" class="nut phu nho" id="ai20k-copy-code">Chép mã đề</button>
          <button type="button" class="nut phu nho" id="ai20k-reset">Làm lại từ đầu</button>
          <a class="chu-nut" href="#/ai20k/${meta.id}?mode=${isExam ? 'knowledge' : 'exam'}">Chuyển sang ${isExam ? 'Luyện kiến thức' : 'Luyện đề'} →</a>
        </div>
      </div>

      ${scorecardsHtml}
      ${sectionsHtml}
    `;

    bindHandlers();
  };

  const bindHandlers = () => {
    document.getElementById('ai20k-copy-code')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.code);
        showToast(`Đã chép mã đề ${state.code}`);
      } catch {
        showToast(`Mã đề của bạn: ${state.code}`);
      }
    });

    document.getElementById('ai20k-reset')?.addEventListener('click', () => {
      stopTimer();
      clearAi20kMode(meta.id, mode);
      state = {
        code: makeExamCode(user?.name || 'HOCVIEN', meta),
        answers: {},
        graded: {},
        firstCorrect: {},
        rubric: {},
        aiFeedback: {},
        submitted: false,
        elapsedSec: 0,
        timerStarted: false,
      };
      attempt = buildExamAttempt(meta.id, state.code);
      submitArmed = false;
      render();
      showToast('Đã tạo mã đề mới và làm lại từ đầu.');
    });

    document.getElementById('ai20k-start-timer')?.addEventListener('click', () => {
      if (timerId || state.submitted) return;
      state.timerStarted = true;
      persist();
      startTimer();
      render();
    });

    document.getElementById('ai20k-submit')?.addEventListener('click', () => {
      const doneCount = attempt.allQuestions.filter((q) => {
        const v = state.answers[q.id];
        return v !== undefined && v !== null && String(v).trim() !== '';
      }).length;
      const blankCount = attempt.allQuestions.length - doneCount;
      if (blankCount > 0 && !submitArmed) {
        submitArmed = true;
        render();
        setTimeout(() => { submitArmed = false; }, 5000);
        return;
      }
      stopTimer();
      state.submitted = true;
      submitArmed = false;
      persist();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('Đã nộp bài! Kéo xuống để xem giải thích & tự chấm rubric.');
    });

    // MCQ click
    container.querySelectorAll('[data-q-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qPick;
        const opt = Number(btn.dataset.opt);
        const q = attempt.allQuestions.find((x) => x.id === qid);
        state.answers[qid] = opt;
        if (!isExam) {
          if (state.firstCorrect[qid] === undefined) {
            state.firstCorrect[qid] = isQuestionCorrect(q, opt);
          }
          state.graded[qid] = true;
        }
        persist();
        render();
      });
    });

    // Numeric fill-in live preview
    container.querySelectorAll('[data-q-num]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const qid = inp.dataset.qNum;
        state.answers[qid] = inp.value;
        const prev = document.getElementById(`preview-${qid}`);
        if (prev) {
          const p = parseSmartNumber(inp.value);
          prev.innerHTML = inp.value.trim()
            ? (p.valid ? `Máy đọc là: <b>${escapeHtml(p.display)}</b>` : '<span style="color:var(--sai)">Chưa đọc được số — thử 0,5 hoặc 1/2 hoặc 25%</span>')
            : 'Chấp nhận dấu phẩy/chấm thập phân, phân số (1/4) và phần trăm (25%).';
        }
        persist();
      });
    });

    // Text/code input
    container.querySelectorAll('[data-q-text]').forEach((ta) => {
      ta.addEventListener('input', () => {
        state.answers[ta.dataset.qText] = ta.value;
        persist();
      });
    });

    // Check / toggle rubric button (knowledge mode)
    container.querySelectorAll('[data-q-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qCheck;
        const q = attempt.allQuestions.find((x) => x.id === qid);
        if (!isAutoGraded(q)) {
          state.graded[qid] = !state.graded[qid];
        } else {
          if (state.firstCorrect[qid] === undefined) {
            state.firstCorrect[qid] = isQuestionCorrect(q, state.answers[qid]);
          }
          state.graded[qid] = true;
        }
        persist();
        render();
      });
    });

    // Retry single question
    container.querySelectorAll('[data-q-retry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qRetry;
        delete state.graded[qid];
        delete state.answers[qid];
        persist();
        render();
      });
    });

    // Rubric checkbox self-grading (giữ nguyên vị trí cuộn, không nhảy trang)
    container.querySelectorAll('[data-rubric-q]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const y = window.scrollY;
        const qid = cb.dataset.rubricQ;
        const idx = Number(cb.dataset.rubricIdx);
        if (!state.rubric[qid]) state.rubric[qid] = {};
        state.rubric[qid][idx] = cb.checked;
        persist();
        render();
        window.scrollTo({ top: y });
      });
    });

    // Chấm Tự luận / Code bằng AI (Worker Proxy hoặc BYOK Gemini/Groq)
    container.querySelectorAll('[data-ai-grade]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const qid = btn.dataset.aiGrade;
        const q = attempt.allQuestions.find((x) => x.id === qid);
        if (!q) return;
        const ans = state.answers[qid] || '';
        const y = window.scrollY;
        btn.disabled = true;
        btn.textContent = 'Đang chấm…';
        const res = await gradeWithAi(q, ans);
        if (!res.ok) {
          btn.disabled = false;
          btn.textContent = '✨ Chấm bằng AI';
          showToast(res.error);
          return;
        }
        state.rubric[qid] = {};
        res.result.rubricChecks.forEach((checked, i) => {
          state.rubric[qid][i] = checked;
        });
        if (!state.aiFeedback) state.aiFeedback = {};
        state.aiFeedback[qid] = res.result;
        persist();
        render();
        window.scrollTo({ top: y });
        showToast(`AI chấm xong: ${fmtPts(res.result.earned)}/${fmtPts(res.result.maxPoints)} điểm (bạn vẫn chỉnh tay được).`);
      });
    });
  };

  // Bài đã nộp: tính lại điểm để sửa số cũ đã lưu
  if (state.submitted) persist();
  // Đang thi dở: chạy tiếp đồng hồ (tạm dừng trong lúc rời trang)
  if (isExam && state.timerStarted) startTimer();

  render();
  // Return cleanup function for router
  return stopTimer;
}
