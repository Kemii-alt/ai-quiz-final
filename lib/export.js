
'use strict';

const {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Packer
} = require('docx');

async function createWord(quiz) {
  if (!quiz || !Array.isArray(quiz.questions)) {
    throw new Error('Dữ liệu bài kiểm tra không hợp lệ.');
  }

  const children = [
    new Paragraph({
      text: quiz.title || 'Bài kiểm tra',
      heading: HeadingLevel.TITLE
    }),
    new Paragraph({
      text: `Tổng số câu: ${quiz.questions.length}`,
      spacing: { after: 300 }
    })
  ];

  quiz.questions.forEach((q, index) => {
    children.push(new Paragraph({
      children: [
        new TextRun({
          text: `Câu ${index + 1}: `,
          bold: true
        }),
        new TextRun(q.text || '')
      ],
      spacing: { before: 200, after: 100 }
    }));

    (q.options || []).forEach((option, optionIndex) => {
      const letter = String.fromCharCode(65 + optionIndex);
      children.push(new Paragraph({
        text: `${letter}. ${option}`
      }));
    });

    const correct = Array.isArray(q.correct)
      ? q.correct
      : [q.correct];

    const answers = correct
      .map(i => Number(i))
      .filter(i => Number.isInteger(i) && i >= 0 && i < (q.options || []).length)
      .map(i => `${String.fromCharCode(65 + i)}. ${q.options[i]}`);

    children.push(new Paragraph({
      children: [
        new TextRun({ text: 'Đáp án đúng: ', bold: true }),
        new TextRun(answers.join('; ') || 'Chưa xác định')
      ],
      spacing: { after: 200 }
    }));
  });

  const doc = new Document({
    sections: [{ children }]
  });

  return Packer.toBuffer(doc);
}

module.exports = { createWord };
