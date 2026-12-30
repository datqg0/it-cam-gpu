// Ngân hàng câu luyện tập theo từng bài. Sinh đề: xem quizFromLessons trong quiz.js
import ai01 from './ai01.js';
import ai02 from './ai02.js';
import ai03 from './ai03.js';
import ai04 from './ai04.js';
import ai05 from './ai05.js';
import ai06 from './ai06.js';
import ai07 from './ai07.js';
import ai08 from './ai08.js';
import ai09 from './ai09.js';
import ai10 from './ai10.js';
import ai11 from './ai11.js';
import ai12 from './ai12.js';
import ai13 from './ai13.js';
import ai14 from './ai14.js';
import ai15 from './ai15.js';
import ai16 from './ai16.js';
import ai17 from './ai17.js';
import ai18 from './ai18.js';
import ai19 from './ai19.js';
import ai20 from './ai20.js';
import ai21 from './ai21.js';
import ai22 from './ai22.js';
import da01 from './da01.js';

export const LESSON_QUIZ = { ai01, ai02, ai03, ai04, ai05, ai06, ai07, ai08, ai09, ai10, ai11, ai12, ai13, ai14, ai15, ai16, ai17, ai18, ai19, ai20, ai21, ai22, da01 };

// Câu đổi số chỉ gắn vào đúng bài dạy nội dung đó
export const LESSON_NUMERIC = {
  ai01: { 1: ['vram_train'], 3: ['lora_params'] },
  ai03: { 3: ['attn_scale'], 5: ['kv_cache'], 9: ['kv_cache'] },
  ai05: { 4: ['chinchilla_tokens'] },
  ai06: { 5: ['lora_params'] },
  ai09: { 5: ['rrf_score'] },
  ai11: { 1: ['roofline_tps'], 8: ['kv_cache'] },
  ai15: { 2: ['peak_qps', 'gpu_sizing'], 10: ['cache_saving'] },
  ai16: { 5: ['vector_ram_gb'], 6: ['total_latency'] },
  ai17: { 2: ['fairness_dir', 'eo_gap'] },
  ai19: { 1: ['conv_out'], 4: ['iou'] },
  ai20: { 4: ['yolo_x'], 5: ['kappa'] },
  ai21: { 4: ['threshold_p'], 12: ['unit_cost'] },
  ai22: { 6: ['gunicorn_workers'], 11: ['canary_users'] },
  da01: { 2: ['rrf_score'] },
};
