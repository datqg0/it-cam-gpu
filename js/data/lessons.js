// Ghép thông tin bài học trong curriculum với nội dung đã tải từ js/content/<học phần>.txt
import { getModule } from './curriculum.js';
import { getLessonDoc } from '../lessonDoc.js';

export function getLessonContent(modId, num) {
  const mod = getModule(modId);
  const lesson = mod.lessons.find((l) => l.n === Number(num)) || mod.lessons[0];
  const doc = getLessonDoc(mod.id, lesson.n);
  if (doc) return { mod, lesson, ...doc };
  return {
    mod,
    lesson,
    outcomes: [],
    sections: [{ id: 'loi-tai', heading: 'Chưa tải được nội dung bài', body: ['Kiểm tra kết nối mạng rồi tải lại trang.'] }],
    extensions: [],
  };
}
