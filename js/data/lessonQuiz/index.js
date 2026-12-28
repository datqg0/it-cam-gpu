// Ngân hàng câu luyện tập theo từng bài. Học phần chưa có ở đây vẫn dùng ngân hàng chung trong quiz.js
import ai01 from './ai01.js';

export const LESSON_QUIZ = { ai01 };

// Câu đổi số chỉ gắn vào đúng bài dạy nội dung đó
export const LESSON_NUMERIC = {
  ai01: { 1: ['vram_train'], 3: ['lora_params'] },
};
