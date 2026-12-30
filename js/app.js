// Bộ định tuyến (hash router), gắn sự kiện tương tác và vòng chạy quiz/exam
import { getModule } from './data/curriculum.js';
import { isNumericAnswerCorrect } from './data/quiz.js';
import {
  getCurrentUser,
  loadState,
  registerAccount,
  loginAccount,
  quickGuestLogin,
  logoutAccount,
  onProgressSaved,
  markLessonRead,
  recordLessonPractice,
  toggleLabDone,
  toggleRoadmapDone,
  recordExamResult,
  formatDuration,
  exportProgressJson,
  clearAllData,
} from './storage.js';
import { loadModuleContent } from './lessonDoc.js';
import { escapeHtml, showToast, renderAvatar } from './components.js';
import { iconSvg } from './icons.js';
import {
  renderHomeView,
  renderModuleView,
  renderLessonView,
  renderPracticeIndexView,
  renderPracticeDetailView,
  renderExamListView,
  renderLeaderboardView,
  renderLeaderboardRowsHtml,
  renderRoadmapView,
  renderAuthView,
  renderProfileView,
  renderQuizRunnerShell,
  renderPrivacyView,
  renderContactView,
} from './views.js';
import {
  renderAi20kHubView,
  mountAi20kHubHandlers,
  mountAi20kRunner,
} from './ai20kView.js';
import {
  signInWithGoogle,
  syncWithNeon,
  reconnectGoogleSync,
  scheduleCloudSync,
  deleteCloudProgress,
  fetchCloudLeaderboard,
  clearGoogleToken,
  hasGoogleToken,
  preloadGoogle,
  getSyncStatus,
  onSyncStatusChange,
} from './googleSync.js';
import {
  setClientIdOverride,
  isValidClientId,
  setAiGraderEndpointOverride,
  saveAiByokSettings,
  clearAiByokSettings,
} from './config.js';

let activeTimerId = null;
let scrollSpyCleanup = null;
let ai20kCleanup = null;

function stopTimers() {
  if (activeTimerId) {
    clearInterval(activeTimerId);
    activeTimerId = null;
  }
  if (scrollSpyCleanup) {
    scrollSpyCleanup();
    scrollSpyCleanup = null;
  }
  if (ai20kCleanup) {
    ai20kCleanup();
    ai20kCleanup = null;
  }
}

// Dải nhắc khi tự động lưu Neon DB đang dừng (phiên Google chỉ sống khoảng 1 giờ)
function updateSyncBanner() {
  let bar = document.getElementById('thanh-sync');
  const user = getCurrentUser();
  const st = user?.authType === 'google' ? getSyncStatus() : null;
  if (!st || (st.state !== 'expired' && st.state !== 'error')) {
    bar?.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'thanh-sync';
    bar.className = 'thanh-sync';
    bar.setAttribute('role', 'status');
    document.querySelector('header.dau').after(bar);
  }
  bar.innerHTML = '<span>Cần xác thực Google 1 lần để cấp refresh token 180 ngày (tự gia hạn &amp; đồng bộ Neon DB).</span><button type="button" class="nut vang nho">Đăng nhập lại (1 lần)</button>';
  bar.querySelector('button').addEventListener('click', async () => {
    const res = await reconnectGoogleSync();
    if (!res.ok) {
      showToast(res.error || 'Không kết nối lại được.');
      return;
    }
    showToast('Đã nối lại và lưu lên Neon DB!');
    if (res.changed) refreshAfterPull();
  });
}

// Vẽ lại trang khi Neon DB có dữ liệu mới, trừ lúc đang làm bài
async function refreshAfterPull() {
  if (/^#\/(thi|luyen|ai20k)/.test(location.hash)) return;
  const y = window.scrollY;
  await renderRoute();
  window.scrollTo(0, y);
}

let lastPullAt = 0;
async function pullFromCloud() {
  if (getCurrentUser()?.authType !== 'google' || !hasGoogleToken()) return;
  lastPullAt = Date.now();
  const res = await syncWithNeon();
  if (res.changed) refreshAfterPull();
}

function updateHeaderAuth() {
  updateSyncBanner();
  const host = document.getElementById('o-tai-khoan');
  if (!host) return;
  const user = getCurrentUser();
  if (user) {
    const isGoogle = user.authType === 'google';
    const st = isGoogle ? getSyncStatus() : null;
    const dotCls = st?.state === 'synced' ? 'ok'
      : st?.state === 'syncing' ? 'dang'
      : st?.state === 'expired' ? 'cho'
      : st?.state === 'error' ? 'loi' : '';
    const dotTitle = st?.state === 'synced' ? `Đã đồng bộ Neon DB ${st.lastSyncAt || ''}`
      : st?.state === 'syncing' ? 'Đang đồng bộ lên Neon DB...'
      : st?.state === 'expired' ? 'Phiên Google hết hạn — bấm để kết nối lại'
      : st?.state === 'error' ? (st.error || 'Lỗi đồng bộ Neon DB') : '';
    host.innerHTML = `
      <a class="toi" href="#/tai-khoan" title="${escapeHtml(dotTitle || `Xem hồ sơ ${user.name}`)}">
        ${renderAvatar(user.name, user.avatarColor, user.picture)}
        <b>${escapeHtml(user.name)}</b>
        ${isGoogle && dotCls ? `<span class="cham-sync ${dotCls}" aria-hidden="true"></span>` : ''}
      </a>
    `;
  } else {
    host.innerHTML = `<a class="nut phu nho" href="#/vao">Đăng nhập</a>`;
  }
}

// Tự động đồng bộ tiến trình lên Neon Postgres mỗi khi có thay đổi
onProgressSaved(() => scheduleCloudSync(1800));
onSyncStatusChange(() => {
  updateHeaderAuth();
  const authBadge = document.getElementById('auth-sync-badge');
  const privBadge = document.getElementById('privacy-sync-badge');
  const profileBadge = document.getElementById('profile-sync-badge');
  if (authBadge || privBadge || profileBadge) {
    const st = getSyncStatus();
    const html = st.state === 'synced'
      ? `<span class="nhan dung"><span class="cham-sync ok"></span>Đã lưu Neon DB${st.lastSyncAt ? ` · ${escapeHtml(st.lastSyncAt)}` : ''}</span>`
      : st.state === 'syncing'
      ? `<span class="nhan"><span class="cham-sync dang"></span>Đang đồng bộ Neon DB…</span>`
      : st.state === 'expired'
      ? `<span class="nhan vang"><span class="cham-sync cho"></span>Cần đăng nhập Google 1 lần để cấp refresh token</span>`
      : st.state === 'error'
      ? `<span class="nhan sai"><span class="cham-sync loi"></span>${escapeHtml(st.error || 'Lỗi đồng bộ')}</span>`
      : st.state === 'unconfigured'
      ? `<span class="nhan vang">Chưa gắn Google Client ID</span>`
      : `<span class="nhan">Sẵn sàng đồng bộ</span>`;
    if (authBadge) authBadge.innerHTML = html;
    if (privBadge) privBadge.innerHTML = html;
    if (profileBadge) profileBadge.innerHTML = html;
  }
});

function updateActiveNav(navKey) {
  document.querySelectorAll('.muc-chinh a[data-nav]').forEach((a) => {
    if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = new URLSearchParams(queryPart);
  return { path, params, full: `#${raw}` };
}

function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function mountLessonScrollSpy() {
  const tocLinks = Array.from(document.querySelectorAll('#toc-nav a[data-scroll-to]'));
  const sections = tocLinks
    .map((a) => document.getElementById(a.dataset.scrollTo))
    .filter(Boolean);
  if (!sections.length) return;

  const onScroll = () => {
    const y = window.scrollY + 140;
    let activeId = sections[0].id;
    for (const s of sections) {
      if (s.offsetTop <= y) activeId = s.id;
    }
    tocLinks.forEach((a) => {
      a.classList.toggle('dang', a.dataset.scrollTo === activeId);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  scrollSpyCleanup = () => window.removeEventListener('scroll', onScroll);
}

function mountQuizSession({ mode, modId, id, seed, session }) {
  const { questions, passScore, minutes } = session;
  const isExam = mode === 'exam';
  const navEl = document.getElementById('quiz-nav');
  const stageEl = document.getElementById('quiz-stage');
  const timerEl = document.getElementById('exam-timer');

  const answers = questions.map(() => null);
  const graded = questions.map(() => false); // practice mode grades immediately
  let cur = 0;
  let finished = false;
  const startedAt = Date.now();
  let remainingSec = minutes * 60;

  const isCorrect = (idx) => {
    const q = questions[idx];
    const ans = answers[idx];
    if (ans === null || ans === '') return false;
    if (q.type === 'number') return isNumericAnswerCorrect(String(ans), q.answer, q.tol);
    return Number(ans) === q.answer;
  };

  const renderNav = () => {
    navEl.innerHTML = questions.map((_, i) => {
      const cls = ['nut-cau'];
      if (!finished && i === cur) cls.push('dang');
      if (finished || graded[i]) {
        cls.push(isCorrect(i) ? 'dung' : 'sai');
      } else if (answers[i] !== null && answers[i] !== '') {
        cls.push('da-tra');
      }
      return `<button type="button" class="${cls.join(' ')}" data-jump="${i}">${i + 1}</button>`;
    }).join('');
  };

  const finishSession = () => {
    if (finished) return;
    finished = true;
    stopTimers();
    const correctCount = questions.reduce((acc, _, i) => acc + (isCorrect(i) ? 1 : 0), 0);
    const score100 = Math.round((correctCount / questions.length) * 100);
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const passed = score100 >= passScore;

    if (isExam) {
      recordExamResult(modId, Number(id), score100, elapsedSec, passScore);
    } else {
      recordLessonPractice(modId, Number(id), score100);
    }

    renderNav();
    const mod = getModule(modId);
    stageEl.innerHTML = `
      <div class="the ket-qua-thi ${passed ? 'dat' : 'chua'}">
        <span class="nhan ${passed ? 'dung' : 'sai'}">${passed ? 'Đã đạt' : 'Chưa đạt'}</span>
        <div class="diem-lon">${score100}/100</div>
        <p style="font-size:1.05rem">Bạn trả lời đúng <strong>${correctCount}/${questions.length}</strong> câu trong <strong>${formatDuration(elapsedSec)}</strong>.</p>
        <p class="mo">${
          isExam
            ? 'Điểm cao nhất đã được cập nhật lên bảng xếp hạng cục bộ của bạn.'
            : (passed ? `Ô bài ${id} đã sáng màu vàng trên bản đồ ${mod.code}.` : 'Thử đổi bộ số để luyện lại cho vững nhé!')
        }</p>
        <div class="hang-nut" style="margin-top:8px;justify-content:center">
          ${isExam
            ? `<a class="nut" href="#/xep-hang">Xem bảng xếp hạng →</a><a class="nut phu" href="#/vong-thi/${modId}">Về danh sách vòng thi</a>`
            : `<button type="button" class="nut vang" id="btn-retry-quiz">Đổi bộ số làm lại</button><a class="nut phu" href="#/hp/${modId}">Về bản đồ ${mod.code}</a>`
          }
        </div>
      </div>

      <div style="margin-top:24px;display:grid;gap:12px">
        <h3 style="font-size:1.2rem">Xem lại lời giải</h3>
        ${questions.map((q, i) => {
          const ok = isCorrect(i);
          const expected = q.type === 'number' ? `${q.answer} ${q.unit || ''}`.trim() : q.options[q.answer];
          return `
            <div class="giai-thich ${ok ? 'dung' : 'sai'}">
              <strong>Câu ${i + 1}: ${ok ? 'Đúng' : 'Chưa đúng'} — ${escapeHtml(q.prompt)}</strong>
              <div>Đáp án đúng: <b>${escapeHtml(expected)}</b>. ${escapeHtml(q.explain)}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const retry = document.getElementById('btn-retry-quiz');
    if (retry) {
      retry.addEventListener('click', () => {
        const nextSeed = Date.now() + Math.floor(Math.random() * 9999);
        const main = document.getElementById('noi-dung');
        const nextSession = renderQuizRunnerShell({ mode, modId, id, seed: nextSeed });
        main.innerHTML = nextSession.html;
        mountQuizSession({ mode, modId, id, seed: nextSeed, session: nextSession });
      });
    }
  };

  const renderQuestion = () => {
    renderNav();
    const q = questions[cur];
    const isGraded = graded[cur];
    const ok = isCorrect(cur);

    let bodyHtml = '';
    if (q.type === 'number') {
      bodyHtml = `
        <div class="o-nhap-so">
          <input id="num-input" type="text" inputmode="decimal" placeholder="Nhập số (vd: 12,5)" value="${answers[cur] !== null ? escapeHtml(String(answers[cur])) : ''}" ${isGraded ? 'disabled' : ''}>
          ${q.unit ? `<span style="font-weight:700;color:var(--mo)">${escapeHtml(q.unit)}</span>` : ''}
          ${!isExam && !isGraded ? `<button type="button" class="nut nho" id="btn-check-num">Kiểm tra</button>` : ''}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="ds-lua-chon">
          ${q.options.map((opt, idx) => {
            const cls = ['lua-chon'];
            if (isGraded) {
              if (idx === q.answer) cls.push('dung');
              else if (Number(answers[cur]) === idx) cls.push('sai');
            } else if (answers[cur] !== null && Number(answers[cur]) === idx) {
              cls.push('chon');
            }
            return `
              <button type="button" class="${cls.join(' ')}" data-pick="${idx}" ${isGraded ? 'disabled' : ''}>
                <span class="ky-tu-lc">${'ABCD'[idx]}</span>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    }

    const feedbackHtml = isGraded
      ? `<div class="giai-thich ${ok ? 'dung' : 'sai'}"><strong>${ok ? 'Chính xác!' : `Chưa đúng. Đáp án: ${escapeHtml(q.type === 'number' ? `${q.answer} ${q.unit || ''}`.trim() : q.options[q.answer])}`}</strong>${escapeHtml(q.explain)}</div>`
      : '';

    const isLast = cur === questions.length - 1;
    stageEl.innerHTML = `
      <div class="the the-cau">
        <div class="nhan-cau">
          <span class="nhan">Câu ${cur + 1}/${questions.length}</span>
          <span class="nhan vang">${escapeHtml(q.tag)}</span>
        </div>
        <h2>${escapeHtml(q.prompt)}</h2>
        ${bodyHtml}
        ${feedbackHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-top:6px">
          <button type="button" class="nut phu nho" id="btn-prev-q" ${cur === 0 ? 'disabled' : ''}>← Câu trước</button>
          <div class="hang-nut">
            ${!isLast ? `<button type="button" class="nut nho" id="btn-next-q">Câu tiếp →</button>` : ''}
            <button type="button" class="nut ${isLast || isExam ? 'vang' : 'phu nho'}" id="btn-submit-quiz">${isExam ? 'Nộp bài thi' : 'Chấm & lưu điểm'}</button>
          </div>
        </div>
      </div>
    `;

    // Bind handlers
    stageEl.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        answers[cur] = Number(btn.dataset.pick);
        if (!isExam) graded[cur] = true;
        renderQuestion();
      });
    });

    const numInput = document.getElementById('num-input');
    if (numInput) {
      numInput.addEventListener('input', () => {
        answers[cur] = numInput.value;
        renderNav();
      });
      numInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !isExam && !isGraded) {
          graded[cur] = true;
          renderQuestion();
        }
      });
    }

    const checkBtn = document.getElementById('btn-check-num');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        if (answers[cur] === null || String(answers[cur]).trim() === '') {
          showToast('Hãy nhập một con số trước khi kiểm tra.');
          return;
        }
        graded[cur] = true;
        renderQuestion();
      });
    }

    const prevBtn = document.getElementById('btn-prev-q');
    if (prevBtn) prevBtn.addEventListener('click', () => { if (cur > 0) { cur -= 1; renderQuestion(); } });
    const nextBtn = document.getElementById('btn-next-q');
    if (nextBtn) nextBtn.addEventListener('click', () => { if (cur < questions.length - 1) { cur += 1; renderQuestion(); } });
    document.getElementById('btn-submit-quiz').addEventListener('click', finishSession);
  };

  navEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump]');
    if (!btn || finished) return;
    cur = Number(btn.dataset.jump);
    renderQuestion();
  });

  const reseedBtn = document.getElementById('btn-reseed');
  if (reseedBtn) {
    reseedBtn.addEventListener('click', () => {
      const nextSeed = Date.now() + Math.floor(Math.random() * 9999);
      const main = document.getElementById('noi-dung');
      const nextSession = renderQuizRunnerShell({ mode, modId, id, seed: nextSeed });
      main.innerHTML = nextSession.html;
      mountQuizSession({ mode, modId, id, seed: nextSeed, session: nextSession });
      showToast('Đã đổi sang bộ số mới!');
    });
  }

  if (isExam && timerEl) {
    activeTimerId = setInterval(() => {
      remainingSec -= 1;
      if (remainingSec <= 60) timerEl.classList.add('gap');
      timerEl.textContent = formatDuration(Math.max(0, remainingSec));
      if (remainingSec <= 0) {
        showToast('Hết giờ! Hệ thống tự nộp bài.');
        finishSession();
      }
    }, 1000);
  }

  renderQuestion();
}

function mountHomeFilter() {
  const input = document.getElementById('tim-hp-input');
  const btns = Array.from(document.querySelectorAll('[data-track-filter]'));
  const cards = Array.from(document.querySelectorAll('#home-catalogue .the-hp'));
  const secs = Array.from(document.querySelectorAll('#home-catalogue [data-track-sec]'));
  const empty = document.getElementById('home-empty');
  if (!input && !btns.length) return;

  let activeTrack = 'all';
  const apply = () => {
    const q = (input?.value || '').trim().toLowerCase();
    let visibleCards = 0;
    cards.forEach((card) => {
      const matchTrack = activeTrack === 'all' || card.dataset.modTrack === activeTrack;
      const matchText = !q || (card.dataset.search || '').includes(q);
      const show = matchTrack && matchText;
      card.hidden = !show;
      if (show) visibleCards += 1;
    });
    secs.forEach((sec) => {
      const hasAny = Array.from(sec.querySelectorAll('.the-hp')).some((c) => !c.hidden);
      sec.hidden = !hasAny;
    });
    if (empty) empty.hidden = visibleCards > 0;
  };

  input?.addEventListener('input', apply);
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTrack = btn.dataset.trackFilter;
      btns.forEach((b) => b.classList.toggle('chon', b === btn));
      apply();
    });
  });
  document.getElementById('btn-reset-home-filter')?.addEventListener('click', () => {
    if (input) input.value = '';
    activeTrack = 'all';
    btns.forEach((b) => b.classList.toggle('chon', b.dataset.trackFilter === 'all'));
    apply();
    input?.focus();
  });
}

function mountCapacityCalculator() {
  const root = document.getElementById('sd-calculator');
  if (!root) return;
  const val = (id) => Math.max(0, Number(document.getElementById(id)?.value) || 0);
  const update = () => {
    const dau = val('sd-dau');
    const req = val('sd-req');
    const out = val('sd-out');
    const peak = Math.max(1, val('sd-peak'));
    const cache = Math.min(95, val('sd-cache')) / 100;
    const gpuTps = Math.max(1, val('sd-gtps'));
    const util = Math.max(0.1, Math.min(1, val('sd-util') / 100));
    const price = val('sd-price');

    const avgQps = (dau * req) / 86_400;
    const peakQps = avgQps * peak;
    const effTps = peakQps * out * (1 - cache);
    const gpus = Math.ceil(effTps / (gpuTps * util));
    const monthly = gpus * price * 24 * 30;
    const nodes8 = Math.max(1, Math.ceil(gpus / 8));
    const noCacheGpus = Math.ceil((peakQps * out) / (gpuTps * util));
    const savedGpus = Math.max(0, noCacheGpus - gpus);

    document.getElementById('kq-avg-qps').textContent = `${avgQps.toFixed(1)} req/s`;
    document.getElementById('kq-peak-qps').textContent = `${peakQps.toFixed(1)} req/s`;
    document.getElementById('kq-tps').textContent = Math.round(effTps).toLocaleString('vi-VN');
    document.getElementById('kq-gpus').textContent = `${gpus} GPU`;
    document.getElementById('kq-cost').textContent = `$${Math.round(monthly).toLocaleString('en-US')}`;
    const insight = document.getElementById('kq-insight');
    if (insight) {
      insight.innerHTML = `Cần khoảng <b>${nodes8} node 8×GPU</b>. Với Cache hit <b>${Math.round(cache * 100)}%</b>, bạn đang tiết kiệm được <b>${savedGpus} GPU</b> so với không cache (${noCacheGpus} GPU).`;
    }
  };
  root.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', update));
  update();
}

function animatePageIn(main) {
  main.classList.remove('vao-trang');
  void main.offsetWidth;
  main.classList.add('vao-trang');
}

function renderRoute() {
  stopTimers();
  const main = document.getElementById('noi-dung');
  const { path, params, full } = parseHash();
  const parts = path.split('/').filter(Boolean);

  updateHeaderAuth();

  // Trang chủ
  if (!parts.length) {
    updateActiveNav('khoa-hoc');
    document.title = 'Khoá học · IT cầm GPU';
    main.innerHTML = renderHomeView();
    mountHomeFilter();
    animatePageIn(main);
    window.scrollTo({ top: 0 });
    return;
  }

  // Học phần & bài học: #/hp/:id  |  #/hp/:id/bai/:num
  if (parts[0] === 'hp' && parts[1]) {
    updateActiveNav('khoa-hoc');
    const modId = parts[1];
    const mod = getModule(modId);
    if (parts[2] === 'bai' && parts[3]) {
      const num = Number(parts[3]) || 1;
      markLessonRead(mod.id, num);
      document.title = `Bài ${num} · ${mod.code} · IT cầm GPU`;
      // Nội dung bài nằm ở file riêng theo học phần, tải xong mới dựng trang
      const wanted = location.hash;
      loadModuleContent(mod.id).catch((e) => console.error(e)).then(() => {
        if (location.hash !== wanted) return;
        stopTimers();
        main.innerHTML = renderLessonView(mod.id, num);
        mountLessonScrollSpy();
        animatePageIn(main);
        window.scrollTo({ top: 0 });
      });
      return;
    } else {
      document.title = `${mod.code} · ${mod.title} · IT cầm GPU`;
      main.innerHTML = renderModuleView(mod.id);
    }
    animatePageIn(main);
    window.scrollTo({ top: 0 });
    return;
  }

  // Thực hành: #/thuc-hanh  |  #/thuc-hanh/:modId/:num
  if (parts[0] === 'thuc-hanh') {
    updateActiveNav('thuc-hanh');
    if (parts[1] && parts[2]) {
      const mod = getModule(parts[1]);
      document.title = `Thực hành ${parts[2]} · ${mod.code} · IT cầm GPU`;
      main.innerHTML = renderPracticeDetailView(mod.id, Number(parts[2]));
      mountCapacityCalculator();
    } else {
      document.title = 'Thực hành · IT cầm GPU';
      main.innerHTML = renderPracticeIndexView(params.get('loc') || 'all');
    }
    window.scrollTo({ top: 0 });
    return;
  }

  // Đề luyện AI20K: #/ai20k  |  #/ai20k/:examId?mode=knowledge|exam&code=...
  if (parts[0] === 'ai20k') {
    updateActiveNav('ai20k');
    if (parts[1]) {
      const mode = params.get('mode') === 'exam' ? 'exam' : 'knowledge';
      const code = params.get('code') || '';
      document.title = `${parts[1].toUpperCase()} · Đề luyện AI20K · IT cầm GPU`;
      ai20kCleanup = mountAi20kRunner(main, { examId: parts[1], mode, forcedCode: code });
    } else {
      document.title = 'Đề luyện AI20K · IT cầm GPU';
      main.innerHTML = renderAi20kHubView(params.get('loc') || 'all');
      mountAi20kHubHandlers();
    }
    window.scrollTo({ top: 0 });
    return;
  }

  // Vòng thi: #/vong-thi  |  #/vong-thi/:modId
  if (parts[0] === 'vong-thi') {
    updateActiveNav('vong-thi');
    document.title = 'Vòng thi · IT cầm GPU';
    main.innerHTML = renderExamListView(parts[1] || 'ai01');
    window.scrollTo({ top: 0 });
    return;
  }

  // Xếp hạng
  if (parts[0] === 'xep-hang') {
    updateActiveNav('xep-hang');
    document.title = 'Xếp hạng · IT cầm GPU';
    const tab = params.get('tab') || 'score';
    const hp = params.get('hp') || 'ai01';
    main.innerHTML = renderLeaderboardView(tab, hp);
    const sel = document.getElementById('xh-hp-select');
    if (sel) {
      sel.addEventListener('change', () => {
        location.hash = `#/xep-hang?tab=module&hp=${sel.value}`;
      });
    }
    const wanted = location.hash;
    fetchCloudLeaderboard(tab, hp).then((res) => {
      if (location.hash !== wanted) return;
      const tbody = document.getElementById('xh-tbody');
      const note = document.getElementById('xh-note');
      if (!tbody || !note) return;
      if (res.ok && res.rows.length) {
        tbody.innerHTML = renderLeaderboardRowsHtml(res.rows, tab, hp);
        note.textContent = `Bảng xếp hạng thời gian thực từ Neon Postgres (${res.rows.length} học viên).`;
      } else if (res.ok && res.db) {
        note.textContent = 'Neon Postgres đã sẵn sàng — chưa có điểm thi thật nào, đang hiện dữ liệu mẫu để minh hoạ.';
      } else {
        note.textContent = 'Dữ liệu hiện hiển thị cục bộ trên trình duyệt (các dòng “mẫu” để minh hoạ thang điểm).';
      }
    });
    window.scrollTo({ top: 0 });
    return;
  }

  // Lộ trình làm thật
  if (parts[0] === 'lo-trinh') {
    updateActiveNav('khoa-hoc');
    document.title = 'Lộ trình RAG + Agent · IT cầm GPU';
    main.innerHTML = renderRoadmapView();
    window.scrollTo({ top: 0 });
    return;
  }

  // Hồ sơ học tập: #/tai-khoan (yêu cầu đăng nhập giống itcamtuavit.io.vn/tai-khoan)
  if (parts[0] === 'tai-khoan') {
    updateActiveNav('');
    if (!getCurrentUser()) {
      location.replace(`#/vao?tab=dang-nhap&ve=${encodeURIComponent('#/tai-khoan')}`);
      return;
    }
    document.title = 'Hồ sơ · IT cầm GPU';
    main.innerHTML = renderProfileView();
    bindGoogleButtons('#/tai-khoan');
    document.getElementById('btn-logout')?.addEventListener('click', () => {
      clearGoogleToken();
      logoutAccount();
      updateHeaderAuth();
      showToast('Đã đăng xuất.');
      location.hash = '#/';
    });
    const filterBtns = Array.from(document.querySelectorAll('[data-hs-filter]'));
    const modCards = Array.from(document.querySelectorAll('#hs-mods-list [data-mod-status]'));
    const emptyEl = document.getElementById('hs-mods-empty');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.hsFilter;
        filterBtns.forEach((b) => b.classList.toggle('chon', b === btn));
        let shown = 0;
        modCards.forEach((card) => {
          const st = card.dataset.modStatus;
          const visible = mode === 'all' || (mode === 'active' ? (st === 'active' || st === 'done') : st === 'done');
          card.hidden = !visible;
          if (visible) shown += 1;
        });
        if (emptyEl) emptyEl.hidden = shown > 0;
      });
    });
    const hmDetail = document.getElementById('hm-detail');
    if (hmDetail) {
      const showHm = (e) => {
        const cell = e.target.closest('.hm-cell[data-hm-desc]');
        if (cell) hmDetail.textContent = cell.dataset.hmDesc;
      };
      const hmGrid = document.querySelector('.hm-grid');
      hmGrid?.addEventListener('pointerover', showHm);
      hmGrid?.addEventListener('focusin', showHm);
      hmGrid?.addEventListener('click', showHm);
      const hmScroll = document.querySelector('.hm-scroll');
      if (hmScroll) hmScroll.scrollLeft = hmScroll.scrollWidth;
    }
    animatePageIn(main);
    window.scrollTo({ top: 0 });
    return;
  }

  // Đăng nhập / đăng ký
  if (parts[0] === 'vao') {
    updateActiveNav('');
    const tab = params.get('tab') === 'dang-ky' ? 'dang-ky' : 'dang-nhap';
    // Chỉ cho quay về route nội bộ (chặn javascript: và link ngoài)
    const rawVe = params.get('ve') || '';
    const ve = rawVe.startsWith('#/') ? rawVe : '#/';
    if (getCurrentUser() && !rawVe) {
      location.replace('#/tai-khoan');
      return;
    }
    document.title = `${tab === 'dang-ky' ? 'Tạo tài khoản' : 'Đăng nhập'} · IT cầm GPU`;
    main.innerHTML = renderAuthView(tab, ve);
    bindAuthHandlers();
    window.scrollTo({ top: 0 });
    return;
  }

  // Luyện tập hoặc Thi (cần tài khoản cục bộ hoặc chuyển qua #/vao?ve=...)
  if ((parts[0] === 'luyen' || parts[0] === 'thi') && parts[1] && parts[2]) {
    const mode = parts[0] === 'thi' ? 'exam' : 'practice';
    updateActiveNav(mode === 'exam' ? 'vong-thi' : 'khoa-hoc');
    if (!getCurrentUser()) {
      location.replace(`#/vao?tab=dang-nhap&ve=${encodeURIComponent(full)}`);
      return;
    }
    if (mode === 'exam') {
      const mod = getModule(parts[1]);
      if (mod.id !== parts[1] || !mod.rounds.some((r) => String(r.round) === parts[2])) {
        location.replace('#/vong-thi');
        return;
      }
      if ((loadState().examResults[`${mod.id}/${parts[2]}`]?.attempts || 0) >= 10) {
        showToast('Bạn đã dùng hết 10 lượt của vòng này.');
        location.replace(`#/vong-thi/${mod.id}`);
        return;
      }
    }
    const seed = Date.now() + Math.floor(Math.random() * 10000);
    const session = renderQuizRunnerShell({ mode, modId: parts[1], id: parts[2], seed });
    document.title = `${mode === 'exam' ? 'Thi' : 'Luyện tập'} · ${parts[1].toUpperCase()} · IT cầm GPU`;
    main.innerHTML = session.html;
    mountQuizSession({ mode, modId: parts[1], id: parts[2], seed, session });
    window.scrollTo({ top: 0 });
    return;
  }

  // Dữ liệu cá nhân
  if (parts[0] === 'du-lieu') {
    updateActiveNav('');
    document.title = 'Dữ liệu cá nhân · IT cầm GPU';
    main.innerHTML = renderPrivacyView();
    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      downloadText('it-cam-gpu-progress.json', exportProgressJson(), 'application/json;charset=utf-8');
      showToast('Đã xuất file JSON tiến độ học.');
    });
    document.getElementById('btn-clear-data')?.addEventListener('click', () => {
      clearGoogleToken();
      clearAllData();
      updateHeaderAuth();
      showToast('Đã xoá toàn bộ dữ liệu cục bộ.');
      renderRoute();
    });
    document.getElementById('btn-save-client-id')?.addEventListener('click', () => {
      const inp = document.getElementById('google-client-id-input');
      const v = (inp?.value || '').trim();
      if (!isValidClientId(v)) {
        showToast('Client ID phải kết thúc bằng .apps.googleusercontent.com');
        return;
      }
      setClientIdOverride(v);
      showToast('Đã lưu Google Client ID trên trình duyệt này!');
      renderRoute();
    });
    document.getElementById('btn-clear-client-id')?.addEventListener('click', () => {
      setClientIdOverride('');
      clearGoogleToken();
      showToast('Đã xoá Client ID cục bộ.');
      renderRoute();
    });
    bindGoogleButtons('#/du-lieu');
    document.getElementById('btn-delete-cloud')?.addEventListener('click', async () => {
      if (!window.confirm('Xoá toàn bộ tài khoản và tiến độ của bạn khỏi Neon Postgres? (Dữ liệu cục bộ trên trình duyệt này vẫn giữ nguyên.)')) return;
      const res = await deleteCloudProgress();
      if (!res.ok) {
        showToast(res.error || 'Không xoá được dữ liệu cloud.');
        return;
      }
      showToast('Đã xoá toàn bộ dữ liệu trên Neon Postgres.');
      renderRoute();
    });
    document.getElementById('btn-save-ai-endpoint')?.addEventListener('click', () => {
      const url = (document.getElementById('ai-endpoint-input')?.value || '').trim();
      if (url && !/^https?:\/\//i.test(url)) {
        showToast('URL Worker phải bắt đầu bằng https://');
        return;
      }
      setAiGraderEndpointOverride(url);
      showToast(url ? 'Đã lưu URL Worker chấm bài AI.' : 'Đã xoá URL Worker.');
      renderRoute();
    });
    document.getElementById('btn-clear-ai-endpoint')?.addEventListener('click', () => {
      setAiGraderEndpointOverride('');
      showToast('Đã xoá URL Worker.');
      renderRoute();
    });
    document.getElementById('btn-save-ai-byok')?.addEventListener('click', () => {
      const provider = document.getElementById('ai-provider-select')?.value || 'gemini';
      const geminiKey = document.getElementById('ai-gemini-key')?.value || '';
      const groqKey = document.getElementById('ai-groq-key')?.value || '';
      saveAiByokSettings({ provider, geminiKey, groqKey });
      showToast('Đã lưu API key cá nhân cục bộ trên trình duyệt này.');
      renderRoute();
    });
    document.getElementById('btn-clear-ai-byok')?.addEventListener('click', () => {
      clearAiByokSettings();
      showToast('Đã xoá API key cục bộ.');
      renderRoute();
    });
    window.scrollTo({ top: 0 });
    return;
  }

  // Liên hệ & báo lỗi
  if (parts[0] === 'lien-he') {
    updateActiveNav('');
    document.title = 'Liên hệ & báo lỗi · IT cầm GPU';
    main.innerHTML = renderContactView();
    document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const loc = document.getElementById('c-loc').value.trim();
      const msg = document.getElementById('c-msg').value.trim();
      const report = `[Báo lỗi IT cầm GPU]\nVị trí: ${loc}\nNội dung: ${msg}`;
      try {
        await navigator.clipboard.writeText(report);
        showToast('Đã chép nội dung báo lỗi vào clipboard!');
      } catch {
        showToast('Đã ghi nhận bản báo lỗi (hãy sao chép thủ công).');
      }
      e.target.reset();
    });
    window.scrollTo({ top: 0 });
    return;
  }

  // Fallback về trang chủ
  location.hash = '#/';
}

function bindGoogleButtons(defaultNext = '#/') {
  document.getElementById('btn-google-login')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const next = btn.dataset.next || defaultNext;
    btn.disabled = true;
    const res = await signInWithGoogle();
    btn.disabled = false;
    const errBox = document.getElementById('auth-error');
    if (!res.ok) {
      if (errBox) {
        errBox.hidden = false;
        errBox.textContent = res.error;
      } else {
        showToast(res.error);
      }
      return;
    }
    updateHeaderAuth();
    showToast(`Đã đăng nhập Google (${res.user.name}) & đồng bộ tiến trình!`);
    if (next === location.hash) renderRoute();
    else location.hash = next;
  });

  document.getElementById('btn-google-sync')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await syncWithNeon();
    btn.disabled = false;
    if (res.expired) {
      showToast('Phiên Google hết hạn, bấm "Kết nối lại Google".');
    } else if (res.ok) {
      showToast('Đã đồng bộ tiến trình lên Neon Postgres!');
      renderRoute();
    } else if (!res.skipped) {
      showToast(res.error || 'Chưa đồng bộ được.');
    }
  });

  document.getElementById('btn-google-reconnect')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await reconnectGoogleSync();
    btn.disabled = false;
    if (res.ok) {
      showToast('Đã kết nối lại và đồng bộ Neon Postgres!');
      renderRoute();
    } else {
      showToast(res.error || 'Không kết nối lại được.');
    }
  });
}

function bindAuthHandlers() {
  bindGoogleButtons('#/');
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearGoogleToken();
      logoutAccount();
      updateHeaderAuth();
      showToast('Đã đăng xuất.');
      location.hash = '#/';
    });
  }

  const togglePass = document.getElementById('toggle-pass');
  if (togglePass) {
    togglePass.addEventListener('click', () => {
      const inp = document.getElementById('auth-pass');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      togglePass.innerHTML = iconSvg(show ? 'eyeOff' : 'eye', 'ic');
    });
  }

  const guestBtn = document.getElementById('btn-guest');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      const form = document.getElementById('auth-form');
      const next = form?.dataset.next || '#/';
      quickGuestLogin();
      updateHeaderAuth();
      showToast('Đã vào bằng tài khoản khách ban_ai.');
      location.hash = next;
    });
  }

  const form = document.getElementById('auth-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const mode = form.dataset.mode;
      const next = form.dataset.next || '#/';
      const name = document.getElementById('auth-name').value;
      const pass = document.getElementById('auth-pass').value;
      const res = mode === 'register' ? registerAccount(name, pass) : loginAccount(name, pass);
      const errBox = document.getElementById('auth-error');
      if (!res.ok) {
        errBox.hidden = false;
        errBox.textContent = res.error;
        return;
      }
      updateHeaderAuth();
      showToast(`Chào ${res.user.name}!`);
      location.hash = next;
    });
  }
}

// Event delegation toàn cục cho hero switch, copy code, export markdown, scroll TOC, toggle lab/roadmap
document.addEventListener('click', async (e) => {
  // Đóng dropdown đổi học phần khi bấm ra ngoài
  document.querySelectorAll('details.chon-hp[open]').forEach((d) => {
    if (!d.contains(e.target)) d.removeAttribute('open');
  });

  // Hero Attention switch
  const sw = e.target.closest('#hero-switch');
  if (sw) {
    const next = sw.getAttribute('aria-pressed') !== 'true';
    sw.setAttribute('aria-pressed', String(next));
    const cap = document.getElementById('hero-switch-text');
    if (cap) {
      cap.innerHTML = next
        ? 'Attention bật: token <span>“cá”</span> gán trọng số <span>0,76</span> cho <span>“bơi”</span>.'
        : 'Luồng forward đang ngắt. Bấm để bật Attention.';
    }
    return;
  }

  // Copy code block
  const copyBtn = e.target.closest('[data-copy-code]');
  if (copyBtn) {
    const pre = copyBtn.closest('.khung-code')?.querySelector('pre');
    if (!pre) return;
    try {
      await navigator.clipboard.writeText(pre.textContent || '');
      copyBtn.textContent = 'Đã chép!';
      setTimeout(() => { copyBtn.textContent = 'Chép code'; }, 1500);
    } catch {
      showToast('Không chép tự động được, hãy bôi đen code.');
    }
    return;
  }

  // Export module syllabus as Markdown
  const expBtn = e.target.closest('[data-export-md]');
  if (expBtn) {
    const mod = getModule(expBtn.dataset.exportMd);
    const lines = [
      `# ${mod.code} · ${mod.title}`,
      '',
      `${mod.desc} ${mod.prereq}`,
      '',
      `## Danh sách bài học (${mod.lessons.length})`,
      ...mod.lessons.map((l) => `- **Bài ${l.n}**: ${l.title} (${l.time})`),
      '',
      `## Thực hành (${mod.practices.length})`,
      ...mod.practices.map((p) => `- **${p.code}**: ${p.title} (${p.hours}, ${p.after}, ${p.device})`),
    ];
    if (mod.rounds.length) {
      lines.push('', '## Vòng thi', ...mod.rounds.map((r) => `- **${r.title}**: ${r.scope} · ${r.questions} câu · ${r.minutes} phút · qua ${r.pass}/100`));
    }
    lines.push('', '---', 'Nguồn: IT cầm GPU');
    downloadText(`${mod.id}-de-cuong.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    showToast(`Đã tải đề cương ${mod.code}.md`);
    return;
  }

  // Print / PDF
  if (e.target.closest('[data-print-page]')) {
    window.print();
    return;
  }

  // Scroll TOC smoothly without overriding hash route
  const toc = e.target.closest('[data-scroll-to]');
  if (toc) {
    e.preventDefault();
    const target = document.getElementById(toc.dataset.scrollTo);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  // Toggle lab done
  const labBtn = e.target.closest('[data-toggle-lab]');
  if (labBtn) {
    const [m, n] = labBtn.dataset.toggleLab.split('/');
    const isDone = toggleLabDone(m, Number(n));
    showToast(isDone ? 'Đã đánh dấu hoàn thành bài thực hành!' : 'Đã bỏ đánh dấu.');
    renderRoute();
    return;
  }

  // Toggle roadmap stage done
  const roadBtn = e.target.closest('[data-toggle-road]');
  if (roadBtn) {
    const isDone = toggleRoadmapDone(roadBtn.dataset.toggleRoad);
    showToast(isDone ? 'Đã xong chặng!' : 'Đã bỏ đánh dấu chặng.');
    renderRoute();
    return;
  }
});

// Nút lên đầu trang mượt mà
const topBtn = document.getElementById('btn-len-dau');
if (topBtn) {
  window.addEventListener('scroll', () => {
    topBtn.hidden = window.scrollY < 520;
  }, { passive: true });
  topBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

window.addEventListener('hashchange', renderRoute);
window.addEventListener('DOMContentLoaded', renderRoute);

// Kéo dữ liệu từ Neon DB khi mở trang, khi có mạng lại và khi quay lại tab
window.addEventListener('DOMContentLoaded', () => {
  if (getCurrentUser()?.authType !== 'google') return;
  preloadGoogle();
  pullFromCloud();
});
window.addEventListener('online', pullFromCloud);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - lastPullAt > 60000) pullFromCloud();
});
