(() => {
  'use strict';

  /* ================= Tiện ích ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LETTERS = ['A', 'B', 'C', 'D'];
  const MIN_TEXT = 200, MAX_TEXT = 60000;
  const DIFF_LABEL = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
  const LEVEL_LABEL = { recognize: 'Nhận biết', understand: 'Thông hiểu', apply: 'Vận dụng' };

  const ICONS = {
    sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.7 1.8L21.5 18.5l-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z',
    upload: 'M12 16V4m0 0l-4 4m4-4l4 4M4 20h16',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    flag: 'M5 21V4m0 0h11l-2 4 2 4H5',
    edit: 'M4 20h4L19 9l-4-4L4 16v4z',
    refresh: 'M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5',
    chevL: 'M15 18l-6-6 6-6',
    chevR: 'M9 18l6-6-6-6',
    check: 'M5 13l4 4L19 7',
    x: 'M6 6l12 12M18 6L6 18',
    clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
    book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM6 19h13',
    history: 'M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5M12 7v5l3 2',
    home: 'M3 11l9-8 9 8M5 10v10h14V10',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z',
    zap: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
    file: 'M7 3h7l5 5v13H7zM14 3v5h5'
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ''}"/></svg>`;
  const hydrateIcons = (root = document) => $$('[data-icon]', root).forEach(el => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });

  function toast(msg, kind = '') {
    const t = document.createElement('div');
    t.className = 'toast ' + kind;
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), kind === 'error' ? 7000 : 4500);
  }

  async function api(url, body, isForm) {
    let res;
    try {
      res = await fetch(url, isForm ? { method: 'POST', body } : {
        method: body ? 'POST' : 'GET',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('Không kết nối được tới máy chủ. Hãy kiểm tra server đang chạy (lệnh npm start) rồi thử lại.');
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* không phải JSON */ }
    if (!res.ok) throw new Error((data && data.error) || `Máy chủ trả về lỗi (${res.status}).`);
    return data;
  }

  /* ================= Trạng thái ================= */
  const state = {
    mode: 'demo',
    quiz: null,           // { id, title, questions, settings, demo, text, createdAt, score }
    answers: [],          // mỗi câu: mảng chỉ số đã chọn
    flagged: new Set(),
    revealed: new Set(),  // câu đã xem đáp án (chế độ học tập)
    current: 0,
    submitted: false,
    timerId: null,
    deadline: 0,
    startedAt: 0,
    usedSec: 0,
    fileName: '',
    historyLoading: false
  };

  /* ================= Điều hướng ================= */
  function showView(name) {
    $$('.view').forEach(v => { v.hidden = v.id !== 'view-' + name; });
    $$('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.go === name));
    if (name === 'history') renderHistory();
    window.scrollTo({ top: 0 });
  }
  document.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (!go) return;
    e.preventDefault();
    const target = go.dataset.go;
    if (state.quiz && !state.submitted && !$('#view-quiz').hidden && target !== 'quiz') {
      if (!confirm('Bạn đang làm bài. Rời khỏi trang này sẽ dừng bài làm hiện tại. Tiếp tục?')) return;
      stopTimer();
    }
    showView(target);
  });

  /* ================= Trang tạo bài ================= */
  const SAMPLE_TEXT = `Quang hợp là quá trình mà thực vật, tảo và một số vi khuẩn sử dụng năng lượng ánh sáng để tổng hợp chất hữu cơ từ khí cacbonic và nước, đồng thời giải phóng khí oxi. Phương trình tổng quát: 6CO2 + 6H2O → C6H12O6 + 6O2.

Quang hợp diễn ra chủ yếu ở lục lạp, nơi chứa sắc tố diệp lục. Diệp lục hấp thụ mạnh ánh sáng đỏ và xanh tím, phản xạ nhiều ánh sáng lục nên lá cây có màu xanh. Lá cây thích nghi với quang hợp nhờ phiến lá mỏng, diện tích lớn, có nhiều khí khổng để trao đổi khí và chứa nhiều lục lạp.

Quá trình quang hợp gồm hai pha. Pha sáng diễn ra ở màng tilacoit: năng lượng ánh sáng được hấp thụ, nước bị phân li giải phóng khí oxi, đồng thời tạo ra ATP và NADPH. Pha tối (chu trình Calvin) diễn ra ở chất nền (stroma): sử dụng ATP và NADPH từ pha sáng để cố định CO2 và tạo ra glucose.

Tốc độ quang hợp chịu ảnh hưởng của cường độ ánh sáng, nồng độ CO2 và nhiệt độ. Khi cường độ ánh sáng vượt điểm bão hòa, tốc độ quang hợp không tăng thêm. Quang hợp có ý nghĩa to lớn: cung cấp chất hữu cơ cho sinh vật, cung cấp oxi cho khí quyển và góp phần điều hòa lượng CO2.`;

  function updateCount() {
    const n = $('#lesson').value.length;
    $('#charCount').textContent = n.toLocaleString('vi-VN') + ' ký tự';
    $('#charCount').style.color = n > MAX_TEXT ? '#dc2626' : '';
  }
  function showFormError(msg) {
    const el = $('#formError');
    el.textContent = msg;
    el.hidden = !msg;
  }
  function setFile(name) {
    state.fileName = name || '';
    $('#fileChip').hidden = !name;
    $('#fileName').textContent = name || '';
  }
  function clearInput() {
    $('#lesson').value = '';
    $('#fileInput').value = '';
    setFile('');
    showFormError('');
    updateCount();
    $('#lesson').focus();
  }
  function readSettings() {
    const val = n => $(`input[name="${n}"]:checked`).value;
    return {
      count: Number(val('count')),
      difficulty: val('difficulty'),
      type: val('type'),
      scope: $('#scope').value,
      onlyDoc: $('#onlyDoc').checked,
      mode: val('mode'),
      timerMinutes: $('#useTimer').checked ? Number($('#timerMin').value) : 0
    };
  }
  function validateText(t) {
    if (!t) return 'Bạn chưa nhập nội dung bài học. Hãy dán văn bản hoặc tải lên tệp PDF/TXT.';
    if (t.length < MIN_TEXT) return `Nội dung quá ngắn (${t.length} ký tự). Hãy nhập ít nhất ${MIN_TEXT} ký tự để AI có đủ thông tin tạo câu hỏi.`;
    if (t.length > MAX_TEXT) return `Nội dung quá dài (${t.length.toLocaleString('vi-VN')} ký tự). Giới hạn là ${MAX_TEXT.toLocaleString('vi-VN')} ký tự, hãy rút gọn hoặc chia nhỏ tài liệu.`;
    return '';
  }

  async function handleFile(file) {
    if (!file) return;
    showFormError('');
    if (!/\.(pdf|txt)$/i.test(file.name)) { showFormError('Chỉ hỗ trợ tệp PDF hoặc TXT.'); return; }
    if (file.size > 10 * 1024 * 1024) { showFormError('Tệp quá lớn (tối đa 10MB).'); return; }
    setLoading(true, 'Đang đọc tài liệu...', 'Đang trích xuất văn bản từ tệp.');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await api('/api/upload', fd, true);
      $('#lesson').value = data.text;
      setFile(data.name);
      updateCount();
      toast('Đã tải tệp: ' + data.name, 'ok');
    } catch (e) {
      showFormError(e.message);
      $('#fileInput').value = '';
    } finally {
      setLoading(false);
    }
  }

  /* ================= Loading ================= */
  let loadingTimer = null;
  function setLoading(on, title, sub) {
    $('#loading').hidden = !on;
    clearInterval(loadingTimer);
    if (!on) return;
    $('#loadingTitle').textContent = title || 'Đang phân tích tài liệu...';
    $('#loadingSub').textContent = sub || 'Việc này có thể mất vài chục giây.';
  }
  function startGenerateLoading() {
    const steps = [
      ['Đang phân tích tài liệu...', 'AI đang đọc và xác định kiến thức trọng tâm.'],
      ['Đang tạo câu hỏi...', 'Soạn câu hỏi và các phương án gây nhiễu hợp lý.'],
      ['Đang viết giải thích...', 'Sắp xong rồi, vui lòng chờ thêm chút nữa.']
    ];
    let i = 0;
    setLoading(true, steps[0][0], steps[0][1]);
    loadingTimer = setInterval(() => {
      i = Math.min(i + 1, steps.length - 1);
      $('#loadingTitle').textContent = steps[i][0];
      $('#loadingSub').textContent = steps[i][1];
    }, 6000);
  }

  /* ================= Tạo câu hỏi ================= */
  async function onGenerate() {
    const text = $('#lesson').value.trim();
    const err = validateText(text);
    showFormError(err);
    if (err) return;
    const settings = readSettings();
    const btn = $('#btnGenerate');
    btn.disabled = true;
    startGenerateLoading();
    try {
      const data = await api('/api/generate', { text, settings });
      const title = state.fileName || (text.replace(/\s+/g, ' ').slice(0, 48) + (text.length > 48 ? '…' : ''));
      startQuiz({ title, questions: data.questions, settings, demo: data.demo, text });
      if (data.notice) toast(data.notice, data.demo ? '' : 'error');
    } catch (e) {
      showFormError(e.message + ' Bạn có thể bấm "Tạo câu hỏi bằng AI" để thử lại.');
      toast(e.message, 'error');
    } finally {
      setLoading(false);
      btn.disabled = false;
    }
  }

  /* ================= Lịch sử (sessionStorage) ================= */
  const HKEY = 'aiquiz_history_v1';

function getSupabase() {
  return window.supabaseClient;
}

async function getCurrentUser() {
  const client = getSupabase();
  if (!client) return null;

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;

  return data.user;
}

function loadHistory() {
  try {
    return JSON.parse(sessionStorage.getItem(HKEY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveHistory(list) {
  list = list.slice(0, 10);

  try {
    sessionStorage.setItem(HKEY, JSON.stringify(list));
  } catch (e) {
    try {
      sessionStorage.setItem(
        HKEY,
        JSON.stringify(list.map(h => ({ ...h, text: '' })))
      );
    } catch (e2) {}
  }
}

async function persistCurrent(result = null) {
  if (!state.quiz) return;

  const quiz = state.quiz;
  const user = await getCurrentUser();

  if (!user) {
    const list = loadHistory().filter(h => h.id !== quiz.id);
    list.unshift(quiz);
    saveHistory(list);
    return;
  }

  const client = getSupabase();

  const record = {
    user_id: user.id,
    quiz_id: quiz.id,
    title: quiz.title,
    questions: quiz.questions,
    settings: quiz.settings,
    answers: state.answers,
    demo: quiz.demo,
    quiz_created_at: quiz.createdAt,
    score: quiz.score,
    result: result,
    used_sec: state.usedSec
  };

  const { error } = await client
    .from('quiz_history')
    .upsert(record, { onConflict: 'user_id,quiz_id' });

  if (error) {
    console.error('Lỗi lưu lịch sử:', error);
    toast('Không thể lưu lịch sử lên tài khoản.', 'error');
  }
}
    let historyCache = [];

  async function renderHistory() {
    const box = $('#historyList');
    const user = await getCurrentUser();

    state.historyLoading = true;

    try {
      if (user) {
        const client = getSupabase();
        const { data, error } = await client
          .from('quiz_history')
          .select('*')
          .eq('user_id', user.id)
          .order('saved_at', { ascending: false })
          .limit(10);

        if (error) throw error;

        historyCache = (data || []).map(h => ({
          id: h.quiz_id,
          title: h.title,
          questions: h.questions,
          settings: h.settings,
          demo: h.demo,
          createdAt: h.quiz_created_at || Date.now(),
          score: h.score,
          text: ''
        }));
      } else {
        historyCache = loadHistory();
      }

      if (!historyCache.length) {
        box.innerHTML = '<div class="card empty">Chưa có bộ câu hỏi nào. Hãy tạo bài kiểm tra đầu tiên của bạn!</div>';
        return;
      }

      box.innerHTML = historyCache.map(h => `
        <div class="card hitem">
          <div>
            <h4>${esc(h.title)}</h4>
            <div class="small muted">${h.questions.length} câu &middot; ${new Date(h.createdAt).toLocaleString('vi-VN')}
              ${h.demo ? ' &middot; <b>Dữ liệu mô phỏng</b>' : ''}
              ${h.score != null ? ` &middot; Điểm gần nhất: <b>${h.score}/10</b>` : ''}</div>
          </div>
          <div class="row gap-s">
            <button class="btn btn-primary btn-sm" data-open="${esc(h.id)}">Làm lại</button>
            <button class="btn btn-ghost btn-sm" data-del="${esc(h.id)}" aria-label="Xóa"><span data-icon="trash"></span></button>
          </div>
        </div>`).join('');

      hydrateIcons(box);
    } catch (error) {
      console.error('Lỗi tải lịch sử:', error);
      box.innerHTML = '<div class="card empty">Không thể tải lịch sử. Bạn hãy thử tải lại trang.</div>';
    } finally {
      state.historyLoading = false;
    }
  }

  $('#historyList').addEventListener('click', async e => {
    const open = e.target.closest('[data-open]');
    const del = e.target.closest('[data-del]');

    if (open) {
      const h = historyCache.find(x => x.id === open.dataset.open);
      if (h) startQuiz(h, true);
      return;
    }

    if (del) {
      const user = await getCurrentUser();

      if (user) {
        const { error } = await getSupabase()
          .from('quiz_history')
          .delete()
          .eq('user_id', user.id)
          .eq('quiz_id', del.dataset.del);

        if (error) {
          console.error('Lỗi xóa lịch sử:', error);
          toast('Không thể xóa lịch sử.', 'error');
          return;
        }
      } else {
        saveHistory(loadHistory().filter(x => x.id !== del.dataset.del));
      }

      await renderHistory();
    }
  });

  /* ================= Làm bài ================= */
  async function startQuiz(q, fromHistory) {
    stopTimer();
    state.quiz = {
      id: fromHistory ? q.id : 'q' + Date.now(),
      title: q.title,
      questions: q.questions.map(x => ({ ...x, options: [...x.options], correct: [...x.correct] })),
      settings: { ...q.settings },
      demo: !!q.demo,
      text: q.text || '',
      createdAt: fromHistory ? q.createdAt : Date.now(),
      score: fromHistory ? q.score : null
    };
    resetAttempt();
    if (!fromHistory) await persistCurrent();
    showView('quiz');
    renderQuiz();
    startTimer();
  }
  function resetAttempt() {
    state.answers = state.quiz.questions.map(() => []);
    state.flagged = new Set();
    state.revealed = new Set();
    state.current = 0;
    state.submitted = false;
    state.usedSec = 0;
    state.startedAt = Date.now();
  }

  function stopTimer() { clearInterval(state.timerId); state.timerId = null; }
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  function startTimer() {
    stopTimer();
    const min = state.quiz.settings.timerMinutes;
    const box = $('#timerBox');
    box.hidden = !min;
    if (!min) return;
    state.deadline = Date.now() + min * 60000;
    const tick = () => {
      const left = Math.max(0, Math.round((state.deadline - Date.now()) / 1000));
      $('#timerText').textContent = fmt(left);
      box.classList.toggle('low', left <= 60);
      if (left <= 0) { stopTimer(); toast('Hết giờ! Bài làm được nộp tự động.', 'error'); submit(true); }
    };
    tick();
    state.timerId = setInterval(tick, 1000);
  }

  const isAnswered = i => state.answers[i].length > 0;
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

  function renderQuiz() {
    const { quiz } = state;
    const total = quiz.questions.length;
    $('#quizTitle').textContent = quiz.title;
    $('#quizModeChip').textContent = quiz.settings.mode === 'study' ? 'Chế độ học tập' : 'Chế độ kiểm tra';
    $('#quizDemoChip').hidden = !quiz.demo;
    renderQuestion();
    renderNavigator();
    const answered = state.answers.filter(a => a.length).length;
    $('#progressFill').style.width = (answered / total * 100) + '%';
    $('#progressBar').setAttribute('aria-valuenow', Math.round(answered / total * 100));
    $('#progressText').textContent = `Đã trả lời ${answered}/${total}`;
  }

  function renderNavigator() {
    $('#qNav').innerHTML = state.quiz.questions.map((_, i) =>
      `<button type="button" class="qn ${isAnswered(i) ? 'ans' : ''} ${state.flagged.has(i) ? 'flag' : ''} ${i === state.current ? 'cur' : ''}" data-q="${i}" aria-label="Câu ${i + 1}">${i + 1}</button>`
    ).join('');
  }

  function renderQuestion() {
    const i = state.current;
    const q = state.quiz.questions[i];
    const total = state.quiz.questions.length;
    const study = state.quiz.settings.mode === 'study';
    const revealed = study && state.revealed.has(i);
    const multi = q.type === 'multiple';
    const sel = state.answers[i];

    const opts = q.options.map((o, k) => {
      let cls = 'opt' + (multi ? ' multi' : '');
      if (revealed) {
        if (q.correct.includes(k)) cls += ' right';
        else if (sel.includes(k)) cls += ' wrong';
      } else if (sel.includes(k)) cls += ' sel';
      return `<button type="button" class="${cls}" data-opt="${k}" ${revealed ? 'disabled' : ''} role="${multi ? 'checkbox' : 'radio'}" aria-checked="${sel.includes(k)}">
        <span class="key">${LETTERS[k]}</span><span class="txt">${esc(o)}</span></button>`;
    }).join('');

    let extra = '';
    if (study && multi && !revealed) {
      extra = `<button type="button" class="btn btn-soft" id="btnCheck" ${sel.length ? '' : 'disabled'}>Kiểm tra đáp án</button>`;
    }
    const explain = revealed ? `<div class="explain"><b>${sameSet(sel, q.correct) ? 'Chính xác! ' : 'Chưa đúng. '}Đáp án đúng: ${q.correct.map(k => LETTERS[k]).join(', ')}.</b><br>${esc(q.explanation)}</div>` : '';

    $('#qCard').innerHTML = `
      <div class="q-no">Câu ${i + 1}/${total}</div>
      <div class="q-meta">
        <span class="tag">${esc(q.topic)}</span>
        <span class="tag ${esc(q.difficulty)}">${DIFF_LABEL[q.difficulty] || ''}</span>
        <span class="tag">${LEVEL_LABEL[q.level] || ''}</span>
      </div>
      <p class="q-text">${esc(q.question)}</p>
      ${multi ? '<p class="note-multi">Có thể chọn nhiều đáp án.</p>' : ''}
      <div class="opts" role="${multi ? 'group' : 'radiogroup'}">${opts}</div>
      ${explain}
      <div class="q-actions">
        <button type="button" class="btn btn-ghost btn-sm ${state.flagged.has(i) ? 'on' : ''}" id="btnFlag">${icon('flag')}${state.flagged.has(i) ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btnEdit">${icon('edit')}Sửa câu hỏi</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btnRegen" ${state.quiz.text ? '' : 'disabled title="Không có nội dung gốc để tạo lại"'}>${icon('refresh')}Tạo lại câu này</button>
        ${extra}
      </div>
      <div class="q-nav">
        <button type="button" class="btn btn-ghost" id="btnPrev" ${i === 0 ? 'disabled' : ''}>${icon('chevL')}Câu trước</button>
        ${i === total - 1
          ? `<button type="button" class="btn btn-primary" id="btnSubmit2">Nộp bài</button>`
          : `<button type="button" class="btn btn-primary" id="btnNext">Câu sau${icon('chevR')}</button>`}
      </div>`;
  }

  function goto(i) {
    state.current = Math.max(0, Math.min(state.quiz.questions.length - 1, i));
    renderQuiz();
  }

  function chooseOption(k) {
    const i = state.current;
    const q = state.quiz.questions[i];
    const study = state.quiz.settings.mode === 'study';
    if (study && state.revealed.has(i)) return;
    if (q.type === 'multiple') {
      const s = state.answers[i];
      state.answers[i] = s.includes(k) ? s.filter(x => x !== k) : [...s, k].sort();
    } else {
      state.answers[i] = [k];
      if (study) state.revealed.add(i);
    }
    renderQuiz();
  }

  $('#qCard').addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    if (t.dataset.opt !== undefined) return chooseOption(Number(t.dataset.opt));
    switch (t.id) {
      case 'btnPrev': return goto(state.current - 1);
      case 'btnNext': return goto(state.current + 1);
      case 'btnSubmit2': return submit(false);
      case 'btnFlag':
        state.flagged.has(state.current) ? state.flagged.delete(state.current) : state.flagged.add(state.current);
        return renderQuiz();
      case 'btnCheck': state.revealed.add(state.current); return renderQuiz();
      case 'btnEdit': return openEdit();
      case 'btnRegen': return regenerate();
    }
  });
  $('#qNav').addEventListener('click', e => {
    const b = e.target.closest('[data-q]');
    if (b) goto(Number(b.dataset.q));
  });
  $('#btnSubmit').addEventListener('click', () => submit(false));

  /* ===== Tạo lại / chỉnh sửa câu hỏi ===== */
  async function regenerate() {
    const { quiz } = state;
    if (!quiz.text) return toast('Không có nội dung gốc để tạo lại câu hỏi.', 'error');
    const i = state.current;
    const existing = quiz.questions.filter((_, k) => k !== i).map(q => q.question);
    setLoading(true, 'Đang tạo lại câu hỏi...', 'AI đang soạn một câu hỏi khác.');
    try {
      const data = await api('/api/regenerate', { text: quiz.text, settings: { ...quiz.settings, type: quiz.questions[i].type }, existing });
      quiz.questions[i] = data.question;
      state.answers[i] = [];
      state.revealed.delete(i);
      persistCurrent();
      renderQuiz();
      toast('Đã tạo lại câu ' + (i + 1) + '.', 'ok');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  const dlg = $('#editDlg');
  function openEdit() {
    const q = state.quiz.questions[state.current];
    const multi = q.type === 'multiple';
    $('#eQ').value = q.question;
    $('#eExp').value = q.explanation;
    $('#eErr').hidden = true;
    $('#eOpts').innerHTML = q.options.map((o, k) => `
      <div class="eopt"><b>${LETTERS[k]}</b>
        <input type="text" value="${esc(o)}" data-eo="${k}" aria-label="Phương án ${LETTERS[k]}">
        <input type="${multi ? 'checkbox' : 'radio'}" name="eCorrect" value="${k}" ${q.correct.includes(k) ? 'checked' : ''} aria-label="Đáp án đúng ${LETTERS[k]}">
      </div>`).join('');
    dlg.showModal();
  }
  $('#eCancel').addEventListener('click', () => dlg.close());
  $('#editForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = state.quiz.questions[state.current];
    const text = $('#eQ').value.trim();
    const opts = $$('[data-eo]', dlg).map(i => i.value.trim());
    const correct = $$('input[name="eCorrect"]:checked', dlg).map(i => Number(i.value));
    const err = $('#eErr');
    if (!text || opts.some(o => !o)) { err.textContent = 'Câu hỏi và cả 4 phương án không được để trống.'; err.hidden = false; return; }
    if (new Set(opts).size !== 4) { err.textContent = 'Các phương án không được trùng nhau.'; err.hidden = false; return; }
    if (!correct.length) { err.textContent = 'Hãy chọn ít nhất một đáp án đúng.'; err.hidden = false; return; }
    q.question = text;
    q.options = opts;
    q.correct = correct;
    q.explanation = $('#eExp').value.trim() || 'Không có giải thích.';
    state.answers[state.current] = [];
    state.revealed.delete(state.current);
    persistCurrent();
    dlg.close();
    renderQuiz();
    toast('Đã lưu câu hỏi. Câu trả lời của câu này được đặt lại.', 'ok');
  });

  /* ================= Nộp bài & kết quả ================= */
  async function submit(auto) {
    if (state.submitted) return;
    const unanswered = state.answers.filter(a => !a.length).length;
    if (!auto) {
      const flagged = state.flagged.size;
      let msg = 'Bạn có chắc muốn nộp bài?';
      if (unanswered) msg = `Còn ${unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài?`;
      else if (flagged) msg = `Bạn còn ${flagged} câu đã đánh dấu cần xem lại. Vẫn nộp bài?`;
      if (!confirm(msg)) return;
    }
    stopTimer();
    state.submitted = true;
    state.usedSec = Math.round((Date.now() - state.startedAt) / 1000);
    const r = computeResult();
    state.quiz.score = r.score;
    await persistCurrent(r);
    renderResult(r);
    showView('result');
  }

  function computeResult() {
    const qs = state.quiz.questions;
    const items = qs.map((q, i) => ({ q, i, sel: state.answers[i], ok: sameSet(state.answers[i], q.correct) }));
    const correct = items.filter(x => x.ok).length;
    const answered = items.filter(x => x.sel.length).length;
    return {
      items, correct, answered,
      wrong: qs.length - correct,
      total: qs.length,
      score: Math.round(correct / qs.length * 100) / 10,
      completion: Math.round(answered / qs.length * 100)
    };
  }

  function renderResult(r) {
    const pct = Math.round(r.correct / r.total * 100);
    const verdict = r.score >= 8 ? 'Xuất sắc! Bạn nắm vững kiến thức.' : r.score >= 5 ? 'Khá tốt! Hãy ôn lại những phần còn sai.' : 'Cần cố gắng thêm. Hãy xem lại kiến thức bên dưới và làm lại nhé.';
    $('#resultTop').innerHTML = `
      <div class="ring" style="--p:${pct}"><div><span><strong>${r.score}</strong><small>/ 10 điểm</small></span></div></div>
      <div>
        <p class="verdict">${verdict}</p>
        <div class="stats">
          <div class="stat"><b>${r.total}</b><span>Tổng số câu</span></div>
          <div class="stat ok"><b>${r.correct}</b><span>Câu đúng</span></div>
          <div class="stat bad"><b>${r.wrong}</b><span>Câu sai / bỏ trống</span></div>
          <div class="stat"><b>${r.completion}%</b><span>Tỷ lệ hoàn thành</span></div>
          <div class="stat"><b>${fmt(state.usedSec)}</b><span>Thời gian làm bài</span></div>
        </div>
      </div>`;

    const byTopic = {};
    r.items.filter(x => !x.ok).forEach(x => { (byTopic[x.q.topic] = byTopic[x.q.topic] || []).push(x.i + 1); });
    const topics = Object.entries(byTopic).sort((a, b) => b[1].length - a[1].length);
    $('#reviewTopics').innerHTML = topics.length
      ? `<h3>Gợi ý nội dung cần ôn tập</h3><ul class="topic-list">${topics.map(([t, nums]) =>
          `<li><span><b>${esc(t)}</b></span><span class="small">Câu ${nums.join(', ')}</span></li>`).join('')}</ul>`
      : '<h3>Tuyệt vời!</h3><p class="muted" style="margin:0">Bạn trả lời đúng tất cả các câu, không có nội dung nào cần ôn thêm.</p>';

    $('#resultList').innerHTML = r.items.map(({ q, i, sel, ok }) => {
      const fmtAns = arr => arr.length ? arr.map(k => `<b>${LETTERS[k]}.</b> ${esc(q.options[k])}`).join('; ') : '<i>Chưa trả lời</i>';
      return `<article class="card ritem ${ok ? 'ok' : 'bad'}">
        <div class="q-no">Câu ${i + 1} &middot; <span class="verdict-tag">${ok ? 'ĐÚNG' : (sel.length ? 'SAI' : 'BỎ TRỐNG')}</span></div>
        <div class="q-meta"><span class="tag">${esc(q.topic)}</span><span class="tag ${esc(q.difficulty)}">${DIFF_LABEL[q.difficulty] || ''}</span><span class="tag">${LEVEL_LABEL[q.level] || ''}</span></div>
        <p class="q-text" style="font-size:1.05rem">${esc(q.question)}</p>
        <p class="ans-line">Bạn chọn: ${fmtAns(sel)}</p>
        <p class="ans-line">Đáp án đúng: ${fmtAns(q.correct)}</p>
        <div class="explain"><b>Giải thích:</b> ${esc(q.explanation)}</div>
      </article>`;
    }).join('');
  }

  $('#btnRetry').addEventListener('click', () => {
    resetAttempt();
    showView('quiz');
    renderQuiz();
    startTimer();
  });
  $('#btnNew').addEventListener('click', () => showView('create'));

 
  // Xuất file Word
  $('#btnExportWord').addEventListener('click', async () => {
    if (!state.quiz) {
      toast('Không tìm thấy bài kiểm tra.', 'error');
      return;
    }

    try {
      const response = await fetch('/api/export/word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.quiz)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Không thể xuất file Word.');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = 'bai-kiem-tra.docx';
      link.click();

      URL.revokeObjectURL(url);
      toast('Đã xuất file Word thành công!');
    } catch (error) {
      console.error('Lỗi xuất Word:', error);
      toast(error.message || 'Xuất file thất bại.', 'error');
    }
  });

  // Xuất file PDF
  $('#btnExportPDF').addEventListener('click', () => {
    if (!state.quiz) {
      toast('Không tìm thấy bài kiểm tra.', 'error');
      return;
    }

    const quiz = state.quiz;

    const escapeHTML = value => String(value ?? '').replace(
      /[&<>"']/g,
      char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]
    );

    const questions = quiz.questions.map((q, index) => {
      const correct = Array.isArray(q.correct) ? q.correct : [q.correct];

      return `
        <div class="question">
          <p><b>Câu ${index + 1}:</b> ${escapeHTML(q.question)}</p>
          ${(q.options || []).map((option, i) => `
            <p>${String.fromCharCode(65 + i)}. ${escapeHTML(option)}</p>
          `).join('')}
          <p class="answer">
            <b>Đáp án đúng:</b>
            ${correct.map(i => String.fromCharCode(65 + Number(i))).join(', ')}
          </p>
        </div>
      `;
    }).join('');

    const win = window.open('', '_blank');

    if (!win) {
      toast('Trình duyệt đang chặn cửa sổ mới.', 'error');
      return;
    }

    win.document.write(`
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="UTF-8">
        <title>${escapeHTML(quiz.title)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 30px;
            line-height: 1.6;
            color: #222;
          }
          h1 { text-align: center; }
          .question {
            margin-bottom: 22px;
            page-break-inside: avoid;
          }
          .answer { color: #176b45; }
          @media print {
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <h1>${escapeHTML(quiz.title)}</h1>
        <p>Tổng số câu: ${quiz.questions.length}</p>
        ${questions}
      </body>
      </html>
    `);

    win.document.close();
    win.focus();
    win.print();
  });


  /* ================= Khởi tạo ================= */
  $('#lesson').addEventListener('input', () => { updateCount(); showFormError(''); });
  $('#btnClear').addEventListener('click', clearInput);
  $('#btnSample').addEventListener('click', () => { $('#lesson').value = SAMPLE_TEXT; setFile(''); updateCount(); showFormError(''); });
  $('#fileInput').addEventListener('change', e => handleFile(e.target.files[0]));
  $('#fileRemove').addEventListener('click', () => { $('#fileInput').value = ''; setFile(''); });
  $('#btnGenerate').addEventListener('click', onGenerate);
  $('#useTimer').addEventListener('change', e => { $('#timerMin').disabled = !e.target.checked; });
  $$('input[name="mode"]').forEach(r => r.addEventListener('change', () => {
    $('#modeHint').textContent = readSettings().mode === 'study'
      ? 'Học tập: xem đáp án và giải thích ngay sau khi trả lời từng câu.'
      : 'Kiểm tra: chỉ xem đáp án và giải thích sau khi nộp bài.';
  }));
  window.addEventListener('beforeunload', e => {
    if (state.quiz && !state.submitted && !$('#view-quiz').hidden) { e.preventDefault(); e.returnValue = ''; }
  });
    window.addEventListener('auth-state-changed', () => {
    renderHistory();
  });

  async function init() {
    hydrateIcons();
    updateCount();
    try {
      const s = await api('/api/status');
      state.mode = s.mode;
    } catch (e) { /* giữ mặc định demo */ }
    const b = $('#modeBanner');
    b.hidden = false;
    if (state.mode === 'demo') {
      b.className = 'banner';
      b.innerHTML = '<b>Chế độ DEMO:</b> chưa cấu hình API key nên website dùng câu hỏi mẫu mô phỏng, <u>không phải kết quả AI thực tế</u>.';
    } else {
      b.className = 'banner ai';
      b.textContent = 'AI đã sẵn sàng: câu hỏi sẽ được tạo từ nội dung bạn cung cấp.';
    }
    await renderHistory();
    showView('home');
  }
  init();
})();
