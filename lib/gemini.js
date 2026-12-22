
'use strict';

const MODEL = 'gemini-3.5-flash-lite';

async function callGemini(system, user, maxTokens) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || !apiKey.trim()) {
    throw new Error('Thiếu GEMINI_API_KEY trong file .env');
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 150000);

  let res;

  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim()
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: system }]
          },
          contents: [{
            role: 'user',
            parts: [{ text: user }]
          }],
          generationConfig: {
            maxOutputTokens: maxTokens,
            responseMimeType: 'application/json',
            temperature: 0.4
          }
        }),
        signal: ctrl.signal
      }
    );
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new Error('Gemini phản hồi quá lâu. Hãy thử lại.');
    }
    throw new Error('Không kết nối được Gemini. Hãy kiểm tra Internet.');
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json()).error?.message || '';
    } catch (_) {}

    console.error('[Gemini API]', res.status, detail);

    if (res.status === 401 || res.status === 403) {
      throw new Error('API key Gemini không hợp lệ hoặc không có quyền.');
    }

    if (res.status === 404) {
      throw new Error('Không tìm thấy model Gemini được yêu cầu.');
    }

    if (res.status === 429) {
      throw new Error('Gemini đã hết hạn mức hoặc đang quá tải.');
    }

    throw new Error('Gemini API gặp lỗi. Hãy thử lại sau.');
  }

  const data = await res.json();

  const parts = data.candidates?.[0]?.content?.parts || [];

  return parts
    .filter(part => typeof part.text === 'string')
    .map(part => part.text)
    .join('');
}

module.exports = { callGemini };
