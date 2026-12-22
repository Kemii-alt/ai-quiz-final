'use strict';
require('dotenv').config();
const path = require('path');
const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
const { generate, isDemo, AppError } = require('./lib/generator');
const { createWord } = require('./lib/export');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Trạng thái: giao diện dùng để biết đang ở chế độ AI hay DEMO
app.get('/api/status', (req, res) => {
  res.json({ mode: isDemo() ? 'demo' : 'ai' });
});

// Đọc nội dung từ file PDF / TXT
app.post('/api/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError(400, 'Chưa chọn tệp nào.');
    const name = req.file.originalname ? Buffer.from(req.file.originalname, 'latin1').toString('utf8') : 'tai-lieu';
    const ext = path.extname(name).toLowerCase();
    let text = '';
    if (ext === '.txt') {
      text = req.file.buffer.toString('utf8');
    } else if (ext === '.pdf') {
      try {
        text = (await pdfParse(req.file.buffer)).text || '';
      } catch (e) {
        throw new AppError(422, 'Không đọc được tệp PDF này (có thể bị hỏng hoặc đặt mật khẩu).');
      }
    } else {
      throw new AppError(400, 'Chỉ hỗ trợ tệp PDF hoặc TXT.');
    }
    text = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) throw new AppError(422, 'Không trích xuất được chữ từ tệp. Nếu là PDF dạng ảnh scan, hãy dán nội dung vào khung văn bản.');
    res.json({ name, text });
  } catch (e) { next(e); }
});

app.post('/api/generate', async (req, res, next) => {
  try {
    const { text, settings } = req.body || {};
    res.json(await generate(text, settings));
  } catch (e) { next(e); }
});

// Tạo lại MỘT câu hỏi, tránh trùng với các câu đang có
app.post('/api/regenerate', async (req, res, next) => {
  try {
    const { text, settings, existing } = req.body || {};
    const avoid = Array.isArray(existing) ? existing.map(String).slice(0, 40) : [];
    const data = await generate(text, settings, avoid, 1);
    res.json({ question: data.questions[0], demo: data.demo, notice: data.notice });
  } catch (e) { next(e); }
});

// Xuất bộ câu hỏi thành file Word
app.post('/api/export/word', async (req, res, next) => {
  try {
    const buffer = await createWord(req.body);

res.setHeader(
  'Content-Type',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
);
res.setHeader(
  'Content-Disposition',
  'attachment; filename="bai-kiem-tra.docx"'
);

res.send(buffer);
  } catch (e) {
    next(e);
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Không tìm thấy API.' }));

// Xử lý lỗi tập trung: luôn trả JSON
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Tệp quá lớn (tối đa 10MB).' : 'Tải tệp lên thất bại.';
    return res.status(400).json({ error: msg });
  }
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' });
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Lỗi máy chủ không xác định. Hãy thử lại.' });
});

app.listen(PORT, () => {
  console.log(`AI Quiz đang chạy tại http://localhost:${PORT}`);
  console.log(isDemo()
    ? 'Chế độ: DEMO (chưa có ANTHROPIC_API_KEY, dùng dữ liệu mô phỏng)'
    : 'Chế độ: AI thật (Anthropic API)');
});
