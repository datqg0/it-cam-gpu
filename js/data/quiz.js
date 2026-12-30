// Ngân hàng câu hỏi đổi số (parameterized) + trắc nghiệm bản chất AI nâng cao
import { getModule } from './curriculum.js';
import { LESSON_QUIZ, LESSON_NUMERIC } from './lessonQuiz/index.js';

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

function makeRng(seed) {
  let x = (seed >>> 0) || 1337;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

export function parseNumericInput(raw) {
  if (typeof raw !== 'string') return NaN;
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return NaN;
  return Number(cleaned);
}

export function isNumericAnswerCorrect(userRaw, target, tol = 0.05) {
  const val = parseNumericInput(userRaw);
  if (!Number.isFinite(val)) return false;
  return Math.abs(val - target) <= tol;
}

// Các bộ sinh câu hỏi đổi số có kiểm chứng toán học chuẩn
const NUMERIC_GENERATORS = {
  gunicorn_workers: (rng) => {
    const c = pick(rng, [2, 3, 4, 6, 8, 12]);
    const ans = 2 * c + 1;
    return {
      type: 'number',
      tag: 'Đổi số · Gunicorn',
      prompt: `Máy có ${c} nhân CPU. Theo gợi ý khởi đầu 2 × số nhân + 1, nên đặt bao nhiêu worker Gunicorn (chưa xét giới hạn RAM)?`,
      unit: 'worker',
      answer: ans,
      tol: 0,
      explain: `2 × ${c} + 1 = ${ans}. Với model lớn còn phải kiểm tra RAM vì mỗi worker giữ một bản model.`,
    };
  },
  canary_users: (rng) => {
    const users = pick(rng, [2000, 5000, 20000, 40000, 100000]);
    const pct = pick(rng, [1, 2, 5, 10, 25]);
    const ans = (users * pct) / 100;
    return {
      type: 'number',
      tag: 'Đổi số · Canary',
      prompt: `Hệ thống có ${users} người dùng, mở canary ${pct}%. Kỳ vọng khoảng bao nhiêu người vào phiên bản mới?`,
      unit: 'người',
      answer: ans,
      tol: 0.5,
      explain: `${users} × ${pct}% = ${ans} người. Chia theo mã băm nên con số thật chỉ xấp xỉ.`,
    };
  },
  vram_train: (rng) => {
    const N = pick(rng, [3, 7, 8, 13, 14, 32]);
    const ans = 16 * N;
    return {
      type: 'number',
      tag: 'Tính toán bộ nhớ',
      prompt: `Một LLM dày có N = ${N} tỷ tham số (${N}B). Full fine-tuning bằng AdamW ở mixed precision (ước lượng tĩnh 16 byte/tham số, chưa tính activation) tốn khoảng bao nhiêu GB VRAM?`,
      unit: 'GB',
      answer: ans,
      tol: 0.5,
      explain: `VRAM tĩnh ≈ 16 × N = 16 × ${N} = ${ans} GB (gồm trọng số BF16 2B, grad BF16 2B, master weight FP32 4B, Adam m&v FP32 8B).`,
    };
  },
  conv_out: (rng) => {
    const n = pick(rng, [64, 128, 224, 256]);
    const k = pick(rng, [3, 5, 7]);
    const s = pick(rng, [1, 2]);
    const p = pick(rng, [0, 1, 2, 3]);
    const ans = Math.floor((n + 2 * p - k) / s) + 1;
    return {
      type: 'number',
      tag: 'Đổi số · CNN',
      prompt: `Ảnh ${n} × ${n} đi qua tích chập kernel ${k} × ${k}, stride ${s}, padding ${p}. Chiều cao của đầu ra là bao nhiêu?`,
      unit: '',
      answer: ans,
      tol: 0.05,
      explain: `⌊(${n} + 2×${p} − ${k}) / ${s}⌋ + 1 = ${ans}.`,
    };
  },
  iou: (rng) => {
    const side = pick(rng, [10, 20, 40]);
    const shift = (side * pick(rng, [1, 2, 3, 4, 5])) / 10;
    const ans = Math.round(((side - shift) / (side + shift)) * 100) / 100;
    return {
      type: 'number',
      tag: 'Đổi số · Detection',
      prompt: `Hai hộp vuông cạnh ${side} px bằng nhau, lệch nhau ${shift} px theo chiều ngang (cùng độ cao). IoU bằng bao nhiêu? (làm tròn 2 chữ số)`,
      unit: '',
      answer: ans,
      tol: 0.01,
      explain: `Giao = (${side} − ${shift}) × ${side}; hợp = (${side} + ${shift}) × ${side}; IoU = ${ans}.`,
    };
  },
  kappa: (rng) => {
    const po = pick(rng, [0.8, 0.85, 0.9, 0.95]);
    const pe = pick(rng, [0.5, 0.6, 0.7]);
    const ans = Math.round(((po - pe) / (1 - pe)) * 100) / 100;
    return {
      type: 'number',
      tag: 'Đổi số · Đồng thuận',
      prompt: `Hai người gán trùng nhau ${Math.round(po * 100)}% số ảnh; xác suất trùng do may rủi là ${Math.round(pe * 100)}%. Cohen's κ bằng bao nhiêu? (2 chữ số)`,
      unit: '',
      answer: ans,
      tol: 0.01,
      explain: `(${po} − ${pe}) / (1 − ${pe}) = ${ans}.`,
    };
  },
  yolo_x: (rng) => {
    const W = pick(rng, [640, 800, 1000, 1280]);
    const w = pick(rng, [40, 80, 120, 200]);
    const x = pick(rng, [20, 60, 100, 300]);
    const ans = Math.round(((x + w / 2) / W) * 1000) / 1000;
    return {
      type: 'number',
      tag: 'Đổi số · Định dạng nhãn',
      prompt: `Ảnh rộng ${W} px, hộp COCO có x = ${x}, rộng ${w}. Toạ độ tâm c_x theo định dạng YOLO là bao nhiêu? (3 chữ số)`,
      unit: '',
      answer: ans,
      tol: 0.002,
      explain: `(${x} + ${w}/2) / ${W} = ${ans}.`,
    };
  },
  threshold_p: (rng) => {
    const fp = pick(rng, [1, 2]);
    const fn = pick(rng, [3, 4, 8, 9]);
    const ans = Math.round((fp / (fp + fn)) * 100) / 100;
    return {
      type: 'number',
      tag: 'Đổi số · Ngưỡng',
      prompt: `Báo nhầm tốn ${fp} đơn vị, bỏ sót tốn ${fn} đơn vị, xác suất đã hiệu chuẩn. Ngưỡng tối ưu p* bằng bao nhiêu? (2 chữ số)`,
      unit: '',
      answer: ans,
      tol: 0.01,
      explain: `p* = C_FP / (C_FP + C_FN) = ${fp}/(${fp}+${fn}) = ${ans}.`,
    };
  },
  unit_cost: (rng) => {
    const model = pick(rng, [200, 400, 600]);
    const rate = pick(rng, [0.1, 0.2, 0.3]);
    const human = pick(rng, [3000, 4000, 5000]);
    const ok = pick(rng, [0.8, 0.9, 0.95]);
    const ans = Math.round((model + rate * human) / ok);
    return {
      type: 'number',
      tag: 'Đổi số · Kinh tế đơn vị',
      prompt: `Mỗi việc tốn ${model}đ gọi model; ${Math.round(rate * 100)}% phải có người xử lý, mỗi lần ${human}đ; tỉ lệ thành công ${Math.round(ok * 100)}%. Chi phí cho mỗi việc thành công là bao nhiêu đồng?`,
      unit: 'đ',
      answer: ans,
      tol: 1.5,
      explain: `(${model} + ${rate}×${human}) / ${ok} ≈ ${ans}đ.`,
    };
  },
  lora_params: (rng) => {
    const d = pick(rng, [1024, 2048, 4096]);
    const r = pick(rng, [4, 8, 16, 32]);
    const ans = (2 * d * r) / 1000;
    return {
      type: 'number',
      tag: 'Đổi số · LoRA',
      prompt: `Gắn LoRA rank r = ${r} lên một ma trận vuông W kích thước ${d} × ${d} (không bias). Tổng số tham số huấn luyện thêm (B và A) bằng bao nhiêu nghìn tham số?`,
      unit: 'nghìn',
      answer: ans,
      tol: 0.5,
      explain: `Số tham số LoRA = d·r + r·d = 2 × ${d} × ${r} = ${2 * d * r} = ${ans} nghìn tham số.`,
    };
  },
  attn_scale: (rng) => {
    const dk = pick(rng, [16, 64, 144, 256]);
    const ans = Math.sqrt(dk);
    return {
      type: 'number',
      tag: 'Đổi số · Attention',
      prompt: `Trong Scaled Dot-Product Attention với kích thước mỗi head dₖ = ${dk}, ta phải chia tích vô hướng Q·Kᵀ cho hằng số nào để kéo phương sai từ ${dk} về 1?`,
      unit: '',
      answer: ans,
      tol: 0.05,
      explain: `Độ lệch chuẩn của q·k tỉ lệ với √dₖ = √${dk} = ${ans}.`,
    };
  },
  kv_cache: (rng) => {
    const B = pick(rng, [1, 2, 4, 8]);
    const L = pick(rng, [16, 32]);
    const Hkv = pick(rng, [4, 8]);
    const T = pick(rng, [1024, 2048, 4096]);
    const dh = 128;
    const bytes = 2 * B * T * L * Hkv * dh * 2;
    const gb = Number((bytes / (1024 ** 3)).toFixed(2));
    return {
      type: 'number',
      tag: 'Đổi số · KV Cache',
      prompt: `Mô hình có L = ${L} tầng, GQA H_kv = ${Hkv}, head_dim dₕ = ${dh}, BF16 (2 byte). Với batch B = ${B} và độ dài T = ${T}, KV Cache tốn bao nhiêu GiB? (làm tròn 2 chữ số thập phân)`,
      unit: 'GiB',
      answer: gb,
      tol: 0.0051,
      explain: `KV = 2 × B × T × L × H_kv × dₕ × 2 byte = ${bytes.toLocaleString('en-US')} byte ≈ ${gb} GiB.`,
    };
  },
  chinchilla_tokens: (rng) => {
    const N = pick(rng, [3, 7, 14, 30, 70]);
    const ans = 20 * N;
    return {
      type: 'number',
      tag: 'Đổi số · Scaling Law',
      prompt: `Theo tỉ lệ tối ưu compute Chinchilla (~20 token cho mỗi tham số), một mô hình ${N}B tham số cần xấp xỉ bao nhiêu tỷ token (B token)?`,
      unit: 'B token',
      answer: ans,
      tol: 1,
      explain: `D_opt ≈ 20 × N = 20 × ${N} = ${ans} tỷ token.`,
    };
  },
  roofline_tps: (rng) => {
    const bw = pick(rng, [1000, 1500, 2000, 3000]);
    const sizeGb = pick(rng, [4, 8, 10, 20]);
    const ans = Math.round(bw / sizeGb);
    return {
      type: 'number',
      tag: 'Đổi số · Roofline',
      prompt: `GPU có băng thông HBM ${bw} GB/s. Chạy decode batch = 1 với mô hình nặng đúng ${sizeGb} GB. Trần lý thuyết tốc độ sinh token (tok/s) là bao nhiêu?`,
      unit: 'tok/s',
      answer: ans,
      tol: 1,
      explain: `Vì decode batch=1 bị memory-bound, trần ≈ Bandwidth / Model_size = ${bw} / ${sizeGb} = ${ans} tok/s.`,
    };
  },
  rrf_score: (rng) => {
    const r1 = randInt(rng, 1, 5);
    const r2 = randInt(rng, 1, 5);
    const k = 60;
    const ans = Number((1 / (k + r1) + 1 / (k + r2)).toFixed(4));
    return {
      type: 'number',
      tag: 'Đổi số · Hybrid RAG',
      prompt: `Tài liệu A đứng hạng ${r1} ở BM25 và hạng ${r2} ở Dense Vector. Dùng RRF với hằng số k = 60, hãy tính điểm RRF(A) (làm tròn 4 chữ số thập phân).`,
      unit: '',
      answer: ans,
      tol: 0.00006,
      explain: `RRF(A) = 1/(60+${r1}) + 1/(60+${r2}) ≈ ${ans}.`,
    };
  },
  total_latency: (rng) => {
    const ttft = pick(rng, [180, 240, 300, 400]);
    const outTok = pick(rng, [50, 100, 150, 200]);
    const itl = pick(rng, [15, 20, 25, 30]);
    const ans = Number(((ttft + outTok * itl) / 1000).toFixed(2));
    return {
      type: 'number',
      tag: 'Đổi số · Latency SLO',
      prompt: `Một API LLM có TTFT = ${ttft} ms, sinh ${outTok} token đầu ra với tốc độ ITL = ${itl} ms/token. Tổng thời gian chờ (tính bằng giây) là bao nhiêu?`,
      unit: 'giây',
      answer: ans,
      tol: 0.03,
      explain: `Tổng = (${ttft} + ${outTok} × ${itl}) / 1000 = ${ans} giây.`,
    };
  },
  peak_qps: (rng) => {
    const dauM = pick(rng, [0.5, 1, 2, 5]);
    const reqPerUser = pick(rng, [4, 6, 8, 10]);
    const kPeak = pick(rng, [3, 4]);
    const avg = (dauM * 1_000_000 * reqPerUser) / 86_400;
    const peak = Math.round(avg * kPeak);
    return {
      type: 'number',
      tag: 'Đổi số · System Design QPS',
      prompt: `Hệ thống AI có ${dauM} triệu DAU, trung bình ${reqPerUser} request/người/ngày, hệ số giờ cao điểm k_peak = ${kPeak}. Tính Peak QPS (làm tròn số nguyên).`,
      unit: 'req/s',
      answer: peak,
      tol: 3,
      explain: `Avg QPS = (${dauM}M × ${reqPerUser}) / 86.400 ≈ ${avg.toFixed(1)} → Peak QPS ≈ ${avg.toFixed(1)} × ${kPeak} ≈ ${peak} req/s.`,
    };
  },
  gpu_sizing: (rng) => {
    const effTps = pick(rng, [20000, 35000, 42000, 60000]);
    const gpuTps = pick(rng, [2000, 2500, 3000]);
    const util = 0.7;
    const gpus = Math.ceil(effTps / (gpuTps * util));
    return {
      type: 'number',
      tag: 'Đổi số · Sizing GPU',
      prompt: `Cụm phục vụ cần đáp ứng ${effTps.toLocaleString('en-US')} output tok/s hiệu dụng. Mỗi GPU đạt trần ${gpuTps} tok/s nhưng ta chỉ chạy ở mức sử dụng an toàn 70%. Cần tối thiểu bao nhiêu GPU (làm tròn lên)?`,
      unit: 'GPU',
      answer: gpus,
      tol: 0.5,
      explain: `Số GPU = ⌈${effTps} / (${gpuTps} × 0,7)⌉ = ⌈${(effTps / (gpuTps * util)).toFixed(2)}⌉ = ${gpus} GPU.`,
    };
  },
  vector_ram_gb: (rng) => {
    const docsM = pick(rng, [10, 20, 50]);
    const dim = pick(rng, [768, 1024, 1536]);
    const bytes = docsM * 1_000_000 * dim * 4;
    const gb = Math.round(bytes / 1_000_000_000);
    return {
      type: 'number',
      tag: 'Đổi số · Vector Index',
      prompt: `Kho vector chứa ${docsM} triệu chunk, embedding ${dim} chiều ở FP32 (4 byte/phần tử). Riêng dữ liệu vector thô (chưa tính HNSW overhead) tốn khoảng bao nhiêu GB (1 GB = 10⁹ byte)?`,
      unit: 'GB',
      answer: gb,
      tol: 2,
      explain: `Dung lượng = ${docsM}M × ${dim} × 4 byte ≈ ${gb} GB. Dùng SQ8 sẽ giảm 4 lần xuống ~${(gb / 4).toFixed(1)} GB.`,
    };
  },
  cache_saving: (rng) => {
    const hitPct = pick(rng, [20, 30, 40]);
    const smallSharePct = pick(rng, [50, 60]);
    // 100% -> còn (1-h) gọi model; trong đó s đi model nhỏ (giá 0.1x), (1-s) đi model lớn (1x)
    const remain = 1 - hitPct / 100;
    const costRatio = remain * ((smallSharePct / 100) * 0.1 + (1 - smallSharePct / 100) * 1.0);
    const savedPct = Math.round((1 - costRatio) * 100);
    return {
      type: 'number',
      tag: 'Đổi số · FinOps',
      prompt: `Ban đầu 100% traffic gọi model lớn (giá 1x). Sau khi thêm Cache hit ${hitPct}% và định tuyến ${smallSharePct}% lượng request lọt cache sang model nhỏ (giá 0,1x), chi phí giảm được bao nhiêu %? (làm tròn số nguyên)`,
      unit: '%',
      answer: savedPct,
      tol: 1,
      explain: `Chi phí mới = ${remain.toFixed(2)} × (${(smallSharePct / 100).toFixed(2)}×0,1 + ${(1 - smallSharePct / 100).toFixed(2)}×1) = ${(costRatio * 100).toFixed(1)}% → tiết kiệm ≈ ${savedPct}%.`,
    };
  },
  fairness_dir: (rng) => {
    const rateA = pick(rng, [0.5, 0.6, 0.8]);
    const rateB = pick(rng, [0.3, 0.36, 0.42, 0.48]);
    const dir = Number((rateB / rateA).toFixed(2));
    return {
      type: 'number',
      tag: 'Đổi số · Fairness DIR',
      prompt: `Một hệ thống duyệt hồ sơ chấp thuận nhóm A ở tỉ lệ ${Math.round(rateA * 100)}% và nhóm B ở tỉ lệ ${Math.round(rateB * 100)}%. Hãy tính chỉ số Disparate Impact Ratio DIR = P(ŷ=1|B) / P(ŷ=1|A) (làm tròn 2 chữ số thập phân).`,
      unit: '',
      answer: dir,
      tol: 0.02,
      explain: `DIR = ${rateB} / ${rateA} = ${dir}. ${dir < 0.8 ? 'Nhỏ hơn 0,80 → kích hoạt cảnh báo quy tắc 4/5!' : 'Đạt ngưỡng tham khảo 4/5 (≥ 0,80).'}`,
    };
  },
  eo_gap: (rng) => {
    const tprA = pick(rng, [0.82, 0.86, 0.9]);
    const tprB = pick(rng, [0.64, 0.7, 0.74]);
    const gapPct = Math.round(Math.abs(tprA - tprB) * 100);
    return {
      type: 'number',
      tag: 'Đổi số · Equal Opportunity',
      prompt: `True Positive Rate của nhóm A là ${Math.round(tprA * 100)}% và nhóm B là ${Math.round(tprB * 100)}%. Độ lệch Equal Opportunity gap |TPR_A − TPR_B| bằng bao nhiêu điểm phần trăm?`,
      unit: '%',
      answer: gapPct,
      tol: 0.5,
      explain: `EO_gap = |${Math.round(tprA * 100)}% − ${Math.round(tprB * 100)}%| = ${gapPct} điểm %.`,
    };
  },
};

const MCQ_BANK = {
  ai01: [
    {
      prompt: 'Vì sao cộng tensor shape (32, 1) với (32,) trong PyTorch lại là lỗi nguy hiểm khi tính loss?',
      options: ['PyTorch tự ép cả hai tensor sang float16 khi tính loss, làm mất độ chính xác ở các số rất nhỏ', 'Broadcasting ngầm tạo ra ma trận (32, 32) mà không báo lỗi', 'PyTorch báo RuntimeError ngay lập tức và dừng cả vòng lặp training', 'Tensor kết quả bị tách khỏi đồ thị tính toán nên gradient không lan ngược được'],
      answer: 1,
      explain: 'Hai chiều so từ phải qua trái: (32, 1) và (1, 32) giãn thành (32, 32), khiến loss sai hoàn toàn.',
    },
    {
      prompt: 'Khác biệt cốt lõi giữa AdamW và Adam kèm L2 regularization là gì?',
      options: ['AdamW bỏ hẳn momentum bậc một và chỉ giữ lại trung bình bình phương gradient', 'AdamW tách riêng bước weight decay khỏi bộ chia phương sai thích nghi vₜ', 'AdamW cộng weight decay vào gradient trước khi cập nhật hai moment m và v', 'AdamW thay learning rate cố định bằng learning rate tự suy ra từ chuẩn gradient'],
      answer: 1,
      explain: 'Tách decoupled weight decay giữ mức co trọng số đồng đều thay vì bị chia nhỏ bởi √vₜ.',
    },
    {
      prompt: 'Vì sao SVD hạng thấp giải thích trực giác thành công của LoRA?',
      options: ['Ma trận cập nhật trọng số ΔW khi fine-tune thường có hạng nội tại rất thấp', 'SVD cho phép bỏ lớp softmax nên mỗi bước fine-tune tốn ít phép tính hơn', 'Trọng số pre-trained W luôn có hạng rất thấp nên có thể thay hẳn bằng hai ma trận nhỏ', 'Mọi ma trận đều phân rã được thành đường chéo nên chỉ cần train r phần tử'],
      answer: 0,
      explain: 'Biểu diễn ΔW = B·A với r ≪ min(d, k) giữ gần đủ năng lượng cập nhật trong khi giảm >95% tham số cần train.',
    },
    {
      prompt: 'Khi gọi .view() ngay sau .transpose() trong PyTorch, lỗi nào thường xảy ra?',
      options: ['Tensor không còn liên tục trong bộ nhớ (non-contiguous), cần .reshape() hoặc .contiguous()', 'Tensor bị ép sang kiểu int8 nên view tạo ra giá trị sai mà không cảnh báo gì', 'Gradient của tensor bị cộng dồn hai lần vì transpose và view cùng ghi vào một vùng nhớ khi backward', 'Không có lỗi nào vì view luôn tự sao chép dữ liệu sang vùng nhớ mới'],
      answer: 0,
      explain: '.transpose() chỉ thay đổi stride chứ không di chuyển dữ liệu, nên .view() yêu cầu layout bộ nhớ liên tục.',
    },
    {
      prompt: 'Để kiểm chứng công thức đạo hàm tự cài (autograd) có chính xác không, kỹ thuật chuẩn là gì?',
      options: ['So sánh với sai phân hữu hạn trung tâm (f(x+h) - f(x-h)) / (2h)', 'So sánh loss sau 100 epoch của bản tự cài với loss của một mô hình đã công bố', 'Chạy lại hai lần với cùng seed và kiểm tra hai gradient có trùng khớp từng bit', 'Kiểm tra chuẩn của gradient có giảm đều sau mỗi bước cập nhật hay không'],
      answer: 0,
      explain: 'Gradient checker bằng finite difference trung tâm có sai số O(h²), dễ dàng bắt lỗi dấu hoặc thiếu nhân hệ số.',
    },
    {
      prompt: 'Tại sao khi tính softmax ổn định số học ta thường trừ max(logits) trước khi lấy exp()?',
      options: ['Để tránh tràn số (overflow → Inf/NaN) khi exp(x) gặp số lớn mà không đổi kết quả xác suất', 'Để phóng to chênh lệch giữa các logit, giúp xác suất của lớp đúng cao hơn', 'Để tổng các xác suất đầu ra bằng 0, thuận tiện cho việc tính cross-entropy ở mọi kích thước batch', 'Để mọi giá trị đưa vào exp() đều dương, tránh sinh ra xác suất âm'],
      answer: 0,
      explain: 'softmax(x - c) = softmax(x) với mọi hằng số c, chọn c = max(x) đảm bảo mọi mũ ≤ 0.',
    },
  ],
  ai02: [
    {
      prompt: 'Vì sao các LLM hiện đại (Llama, Qwen, Mistral) thường chọn RMSNorm thay cho LayerNorm?',
      options: ['RMSNorm bỏ bước trừ trung bình nên tính nhanh hơn và ổn định tương đương', 'RMSNorm chia theo thống kê của cả batch nên ổn định hơn khi batch rất nhỏ', 'LayerNorm cần lưu running mean khi suy luận nên tốn thêm VRAM cho mỗi token', 'RMSNorm không có tham số học và cũng không cần epsilon nên không bao giờ tràn số'],
      answer: 0,
      explain: 'Bỏ thao tác centering (trừ mean) tiết kiệm compute và memory bandwidth mà không làm giảm chất lượng hội tụ.',
    },
    {
      prompt: 'Activation Checkpointing giúp giải quyết vấn đề gì trong training?',
      options: ['Tăng tốc forward bằng cách lưu sẵn mọi activation để backward không phải tính lại', 'Đổi một phần compute (tính lại forward) lấy giảm mạnh bộ nhớ VRAM cho activation', 'Giảm kích thước file checkpoint trên đĩa bằng cách nén trọng số sau mỗi epoch', 'Ổn định loss bằng cách cắt gradient ở ranh giới giữa các khối transformer'],
      answer: 1,
      explain: 'Chỉ giữ checkpoint ở đầu mỗi khối transformer rồi recompute khi backward.',
    },
  ],
  ai03: [
    {
      prompt: 'Nếu quên thay các vị trí tương lai bằng -∞ (mà để nguyên 0) trước softmax trong Causal Attention, điều gì xảy ra?',
      options: ['Token hiện tại vẫn nhận trọng số khác 0 từ tương lai (rò rỉ thông tin)', 'Mô hình bỏ qua hoàn toàn các token quá khứ và chỉ còn nhìn vào chính token hiện tại', 'Không ảnh hưởng gì vì softmax tự gán trọng số 0 cho mọi vị trí có điểm bằng 0', 'Softmax trả về NaN ở mọi hàng nên quá trình training dừng ngay bước đầu'],
      answer: 0,
      explain: 'Vì exp(0) = 1 > 0, phải điền -∞ để exp(-∞) = 0 sau softmax.',
    },
    {
      prompt: 'Lợi ích lớn nhất của Grouped-Query Attention (GQA) so với Multi-Head Attention (MHA) là gì?',
      options: ['Giảm kích thước embedding nhờ mỗi query head chỉ xử lý một phần từ vựng', 'Giảm dung lượng KV Cache theo tỉ lệ H_q / H_kv khi suy luận', 'Tăng độ chính xác nhờ mỗi query head có riêng nhiều bộ key và value hơn', 'Bỏ phép chia cho căn d_k nhờ các nhóm head tự chuẩn hoá điểm attention'],
      answer: 1,
      explain: 'Nhiều query head dùng chung một cặp K/V head, giúp tăng batch size và context dài hơn nhiều trên cùng VRAM.',
    },
    {
      prompt: 'FlashAttention tăng tốc và giảm VRAM theo cách nào?',
      options: ['Xấp xỉ attention bằng cách chỉ giữ một số token quan trọng nhất trong mỗi cửa sổ', 'Tính theo tile trong SRAM nhanh, không bao giờ ghi ma trận (T, T) ra HBM', 'Lưu sẵn toàn bộ ma trận (T, T) trên HBM để các tầng sau dùng lại', 'Lượng tử hoá Q, K, V xuống 4 bit trước khi nhân rồi giải nén ở đầu ra'],
      answer: 1,
      explain: 'FlashAttention cho kết quả toán học chính xác (exact) bằng cách dùng online softmax theo từng block.',
    },
  ],
  ai04: [
    {
      prompt: 'Trong CLIP, hàm loss InfoNCE làm nhiệm vụ gì?',
      options: ['Buộc bộ mã hoá ảnh tái tạo lại từng pixel từ embedding của chú thích đi kèm', 'Kéo embedding cặp ảnh–chú thích đúng lại gần nhau và đẩy cặp sai trong batch ra xa', 'Phân loại mỗi ảnh vào một tập nhãn cố định được trích sẵn từ toàn bộ chú thích của tập huấn luyện', 'Ép mọi embedding ảnh và văn bản trong batch về cùng một vector duy nhất'],
      answer: 1,
      explain: 'Contrastive loss tối ưu tích vô hướng trên đường chéo của ma trận tương đồng (B × B).',
    },
    {
      prompt: 'Lợi thế chính của Flow Matching / Rectified Flow so với DDPM truyền thống là gì?',
      options: ['Không cần mạng neural vì đường đi từ nhiễu tới ảnh được tính bằng công thức đóng', 'Đường đi thẳng hơn nên sinh ảnh chất lượng cao với ít bước ODE hơn', 'Mỗi bước lấy mẫu chạy rẻ hơn hẳn vì không còn phải dùng tới Transformer hay U-Net', 'Bảo đảm sinh ảnh đúng trong một bước duy nhất với mọi loại dữ liệu'],
      answer: 1,
      explain: 'Vector field thẳng giúp giảm sai số rời rạc hoá khi giảm số bước lấy mẫu xuống 8–25 bước.',
    },
  ],
  ai05: [
    {
      prompt: 'Khác biệt giữa Chinchilla-optimal và Llama 3 (over-trained / inference-optimal) là gì?',
      options: ['Llama 3 train ít token hơn mức Chinchilla để tiết kiệm chi phí pre-training', 'Llama 3 train vượt xa 20 token/param để model nhỏ hơn nhưng phục vụ inference rẻ hơn', 'Chinchilla tối ưu cho chi phí serving còn Llama 3 chỉ tối ưu chi phí pre-training', 'Llama 3 tăng số tham số thật lớn nhưng giữ nguyên số token trên mỗi tham số'],
      answer: 1,
      explain: 'Nếu mô hình phục vụ hàng tỷ request, trả thêm chi phí pre-training một lần để giảm kích thước model sẽ lời lớn khi serve.',
    },
    {
      prompt: 'PyTorch FSDP / ZeRO-3 giảm VRAM trên mỗi GPU bằng cách nào?',
      options: ['Giữ toàn bộ trọng số trên GPU 0 và chỉ phát activation sang các GPU còn lại', 'Chia nhỏ (shard) cả trọng số, gradient và trạng thái optimizer sang mọi GPU', 'Mỗi GPU giữ một bản sao đầy đủ của mô hình nhưng chỉ xử lý một phần batch', 'Chuyển toàn bộ optimizer sang đĩa và đọc lại từng phần ở mỗi bước cập nhật'],
      answer: 1,
      explain: 'Mỗi GPU chỉ giữ 1/N tham số và all-gather tạm từng layer khi cần tính forward/backward.',
    },
  ],
  ai06: [
    {
      prompt: 'Trong SFT, “completion-only loss” nghĩa là gì?',
      options: ['Chỉ tính loss trên phần trả lời của assistant, đặt nhãn -100 cho phần prompt', 'Chỉ tính loss trên câu hỏi của người dùng để mô hình hiểu ý định tốt hơn', 'Tính loss trên cả prompt lẫn câu trả lời nhưng nhân đôi trọng số cho phần cuối', 'Chỉ giữ các mẫu mà mô hình gốc đã tự sinh được một câu trả lời hoàn chỉnh'],
      answer: 0,
      explain: 'Tránh lãng phí capacity học lại câu hỏi của người dùng hoặc system prompt lặp đi lặp lại.',
    },
    {
      prompt: 'Vì sao QLoRA dùng kiểu dữ liệu NF4 (NormalFloat4)?',
      options: ['Vì trọng số mạng pre-trained thường phân bố gần chuẩn (Gaussian), NF4 đặt các mốc lượng tử hoá tối ưu theo phân vị', 'Vì NF4 lưu trọng số bằng 4 byte nên giữ nguyên độ chính xác của FP32', 'Vì NF4 chia đều các mốc lượng tử giữa giá trị nhỏ nhất và lớn nhất của tensor rồi làm tròn mọi trọng số về mốc gần nhất', 'Vì NF4 cho phép cập nhật trực tiếp trọng số gốc 4 bit trong lúc backward'],
      answer: 0,
      explain: 'Mỗi bin lượng tử có số lượng trọng số xấp xỉ nhau, giảm sai số hơn so với INT4 đều.',
    },
  ],
  ai07: [
    {
      prompt: 'Điểm khác biệt cốt lõi của DPO so với PPO (RLHF truyền thống) là gì?',
      options: ['DPO thay reward model bằng một critic được train song song để ước lượng giá trị rồi lấy làm phần thưởng cho policy', 'DPO tối ưu trực tiếp policy từ cặp chosen/rejected bằng nghiệm đóng, không cần train Reward Model riêng', 'DPO bỏ mô hình tham chiếu và chỉ cực đại hoá xác suất của câu trả lời chosen', 'DPO lấy mẫu online liên tục từ policy và chấm từng câu bằng người thật'],
      answer: 1,
      explain: 'DPO vẫn dùng π_ref để giữ ràng buộc KL ngầm định nhưng bỏ được vòng lặp lấy mẫu online phức tạp và critic model.',
    },
    {
      prompt: 'GRPO tiết kiệm VRAM so với PPO bằng cách nào?',
      options: ['Loại bỏ critic/value model bằng cách ước lượng baseline từ điểm trung bình của một nhóm câu trả lời cùng prompt', 'Lượng tử hoá policy xuống 4 bit trong khi vẫn giữ critic ở độ chính xác đầy đủ', 'Dùng chung toàn bộ trọng số giữa critic và reward model trong suốt quá trình train, coi hai mô hình là một để giảm bộ nhớ', 'Chỉ lấy đúng một câu trả lời cho mỗi prompt để không phải lưu cả nhóm'],
      answer: 0,
      explain: 'Rất hiệu quả cho RLVR (toán, code) nơi có verifier tự động chấm được cả nhóm câu trả lời.',
    },
  ],
  ai08: [
    {
      prompt: 'Hiện tượng “model collapse” khi huấn luyện lặp đi lặp lại bằng dữ liệu tổng hợp xảy ra vì sao?',
      options: ['Mô hình học thuộc dữ liệu thật quá lâu nên không còn sinh được câu mới', 'Mất dần phần đuôi hiếm của phân bố thật, độ đa dạng co hẹp qua từng thế hệ', 'Dữ liệu tổng hợp luôn có nhãn sai hoàn toàn khiến loss tăng ngay từ vòng đầu', 'Số token tổng hợp quá lớn làm optimizer bị tràn số ở độ chính xác hỗn hợp'],
      answer: 1,
      explain: 'Cần phối trộn dữ liệu thật và dùng verifier/lọc chất lượng chặt chẽ thay vì tự ăn lại đầu ra thô.',
    },
  ],
  ai09: [
    {
      prompt: 'Vì sao không nên cộng trực tiếp điểm BM25 và cosine similarity khi làm Hybrid Search?',
      options: ['Vì cosine similarity không tính được cho văn bản tiếng Việt có dấu', 'Hai thang điểm khác phân phối và BM25 không bị chặn trên, dễ áp đảo cosine', 'Vì BM25 chỉ trả về thứ hạng chứ không trả về điểm số nên không thể cộng', 'Vì cả hai cùng nằm trong khoảng 0 đến 1 nên cộng lại sẽ bị trùng thông tin'],
      answer: 1,
      explain: 'Reciprocal Rank Fusion (RRF) dùng thứ hạng nên miễn nhiễm với khác biệt thang đo.',
    },
    {
      prompt: 'Cross-Encoder Reranker chính xác hơn Bi-Encoder nhưng chậm hơn vì sao?',
      options: ['Cross-Encoder mã hoá nối cả (query, doc) qua full self-attention nên không thể tính sẵn embedding tài liệu', 'Cross-Encoder dùng mô hình nhỏ hơn nhưng phải chạy trên CPU thay vì GPU', 'Cross-Encoder mã hoá riêng query và tài liệu rồi so cosine với từng chunk một rồi lấy chunk có điểm cao nhất', 'Cross-Encoder phải xây lại chỉ mục HNSW từ đầu mỗi khi có một câu hỏi mới'],
      answer: 0,
      explain: 'Vì vậy trong thực tế dùng Bi-Encoder/BM25 lấy Top-50 nhanh, rồi mới rerank Top-50 xuống Top-5.',
    },
  ],
  ai10: [
    {
      prompt: 'Nguyên tắc quan trọng nhất khi cho phép AI Agent thực thi tool có tác dụng phụ (gửi email, xoá bản ghi, chạy lệnh)?',
      options: ['Cấp quyền quản trị để agent không bị kẹt giữa chừng vì thiếu quyền', 'Nguyên tắc least-privilege, sandbox và xác nhận con người (human-in-the-loop) cho hành động rủi ro', 'Tin vào system prompt có dặn cẩn thận nên không cần giới hạn quyền của từng tool mà agent được phép gọi', 'Cho agent tự thử lại không giới hạn số lần cho tới khi hành động thành công'],
      answer: 1,
      explain: 'Tránh thiệt hại dây chuyền khi model hiểu nhầm hoặc bị indirect prompt injection.',
    },
  ],
  ai11: [
    {
      prompt: 'PagedAttention (trong vLLM) giải quyết vấn đề gì của KV Cache?',
      options: ['Nén KV Cache bằng cách chỉ giữ key và bỏ toàn bộ value của các token cũ, sau đó tính lại value bằng draft model khi cần', 'Chia KV Cache thành các block nhỏ không liên tục như bộ nhớ ảo hệ điều hành để xoá phân mảnh VRAM', 'Cấp phát trước cho mỗi request một vùng liên tục đủ cho độ dài tối đa', 'Chuyển toàn bộ KV Cache sang RAM của CPU để VRAM chỉ còn chứa trọng số'],
      answer: 1,
      explain: 'Nhờ đó cho phép Continuous Batching ở mật độ người dùng cao hơn nhiều lần.',
    },
    {
      prompt: 'Speculative Decoding tăng tốc sinh token mà không làm thay đổi phân bố đầu ra bằng cách nào?',
      options: ['Draft model sinh K token rồi trả thẳng cho người dùng, target model chỉ ghi log để đội phát triển xem lại sau', 'Draft model sinh nhanh K token, target model kiểm chứng song song cả K token bằng acceptance rule chính xác', 'Lấy trung bình logits của draft model và target model ở từng bước decode', 'Target model bỏ qua một nửa số tầng khi gặp các token dễ đoán'],
      answer: 1,
      explain: 'Biến K bước decode memory-bound thành 1 bước forward song song có intensity cao hơn.',
    },
  ],
  ai12: [
    {
      prompt: 'Khi dùng LLM-as-a-Judge so sánh cặp (A vs B), lỗi “position bias” là gì?',
      options: ['Judge luôn chấm điểm cao cho câu trả lời dài hơn dù nội dung lặp lại hoặc hoàn toàn sai', 'Judge thiên vị câu trả lời xuất hiện ở vị trí đầu tiên (hoặc thứ hai) dù nội dung như nhau', 'Judge thiên vị câu trả lời do chính dòng mô hình của nó sinh ra', 'Judge cho điểm khác nhau giữa các lần chạy vì temperature lớn hơn 0'],
      answer: 1,
      explain: 'Cách xử lý chuẩn: hoán đổi vị trí (A,B) và (B,A) rồi lấy trung bình hoặc yêu cầu nhất quán.',
    },
  ],
  ai13: [
    {
      prompt: 'Indirect Prompt Injection trong hệ thống RAG nguy hiểm vì sao?',
      options: ['Kẻ tấn công gõ trực tiếp vào ô chat câu lệnh yêu cầu mô hình bỏ qua luật', 'Chỉ dẫn độc hại ẩn ngay trong tài liệu bên ngoài mà mô hình truy xuất về và nhầm tưởng là lệnh của hệ thống', 'Tài liệu truy xuất quá dài làm đẩy câu hỏi của người dùng ra khỏi context window trước khi mô hình kịp đọc', 'Embedding model bị đầu độc khiến mọi tài liệu đều có cùng một điểm tương đồng'],
      answer: 1,
      explain: 'Luôn coi nội dung tài liệu RAG là dữ liệu không đáng tin, tách biên ngữ cảnh và giới hạn quyền của tool.',
    },
  ],
  ai14: [
    {
      prompt: 'Rủi ro chính của Semantic Caching khi không kiểm soát kỹ ngưỡng tương đồng là gì?',
      options: ['Cache làm độ trễ luôn cao hơn gọi LLM vì phải tính thêm embedding cho câu hỏi rồi quét toàn bộ cache trước mỗi lần gọi', 'Trả về nhầm câu trả lời cũ (false-hit) cho câu hỏi hơi khác về phủ định hoặc số liệu, hoặc dữ liệu hết hạn', 'Cache chỉ trả lời được khi câu hỏi mới trùng khớp từng ký tự với câu cũ', 'Cache làm mô hình tự thay đổi trọng số theo các câu hỏi được lưu lại'],
      answer: 1,
      explain: 'Cần TTL theo loại dữ liệu, tách cache theo quyền người dùng và kiểm định ngưỡng cosine thận trọng.',
    },
  ],
  ai15: [
    {
      prompt: 'Trong thiết kế hệ thống AI đa khách hàng (multi-tenant), sai lầm bảo mật nghiêm trọng nhất của Semantic Cache là gì?',
      options: ['Đặt TTL quá ngắn khiến câu trả lời của mọi khách hàng phải sinh lại liên tục', 'Không đưa tenant_id / acl_hash vào khoá cache, gây rò rỉ câu trả lời giữa các tổ chức/nhóm quyền', 'Dùng chung một embedding model cho các tổ chức có ngôn ngữ khác nhau', 'Lưu cả latency và số token của từng request trong cùng một bản ghi cache'],
      answer: 1,
      explain: 'Cache phải được phân vùng cứng theo tenant và quyền ACL trước khi so khớp tương đồng.',
    },
    {
      prompt: 'Vì sao Prefix-aware Load Balancing giúp giảm TTFT rõ rệt trong hệ thống LLM?',
      options: ['Chia đều request theo vòng tròn để mọi pod đều nạp sẵn cùng một lượng KV Cache', 'Định tuyến các request dùng chung system prompt/tài liệu nền về cùng pod GPU đang giữ sẵn KV Cache nóng', 'Định tuyến mỗi request tới pod đang rảnh nhất bất kể pod đó đang giữ gì trong cache để tận dụng phần cứng tối đa', 'Gộp các system prompt khác nhau thành một prompt chung cho toàn bộ cụm'],
      answer: 1,
      explain: 'Round-robin ngẫu nhiên làm trượt Prefix Cache ở mọi node, buộc prefill lặp lại vô ích.',
    },
    {
      prompt: 'Tại sao phải ước lượng dung lượng phục vụ theo Peak QPS kèm headroom ~30% thay vì Avg QPS?',
      options: ['Lưu lượng người dùng luôn dồn cục theo giờ cao điểm; chạy sát 100% GPU làm hàng đợi và p95 latency tăng vọt', 'Vì Avg QPS không đo được trong thực tế khi hệ thống chưa chạy đủ một năm', 'Vì GPU chỉ đạt thông lượng danh định khi được cấp đủ 130% lưu lượng trung bình trong suốt cả giờ cao điểm lẫn thấp điểm', 'Vì headroom giúp giảm một nửa số token đầu ra ở các giờ thấp điểm'],
      answer: 0,
      explain: 'Theo lý thuyết hàng đợi, khi utilization tiến gần 100%, thời gian chờ tăng phi tuyến.',
    },
    {
      prompt: 'Để tối ưu hit-rate của Prefix/KV Cache trong prompt, nên sắp xếp các phần theo thứ tự nào?',
      options: ['Đặt câu hỏi của người dùng lên đầu để mô hình chú ý tới nó nhiều nhất', 'Đặt phần tĩnh dùng chung (system prompt, tool schema, tài liệu nền) lên đầu và phần thay đổi xuống cuối', 'Đặt tài liệu thay đổi theo từng request lên trước system prompt và tool schema cố định', 'Sắp xếp các phần theo độ dài tăng dần, tính lại thứ tự ở mỗi request'],
      answer: 1,
      explain: 'KV Cache chỉ tái sử dụng được đúng phần tiền tố khớp từ token đầu tiên.',
    },
  ],
  ai16: [
    {
      prompt: 'Trong hệ thống Enterprise RAG có phân quyền ACL, vì sao phải dùng Pre-filtering thay vì Post-filtering?',
      options: ['Post-filtering luôn làm lộ nội dung tài liệu mật vì không thể kiểm tra quyền sau khi tìm bước retrieval đã chạy xong, dù có lọc kỹ đến đâu đi nữa', 'Post-filtering lấy Top-K toàn kho rồi mới loại tài liệu cấm, dễ làm rỗng kết quả hoặc giảm mạnh Recall khi nhiều tài liệu mật lọt Top-K', 'Pre-filtering cho phép bỏ embedding và chỉ tìm kiếm theo từ khoá nên rẻ hơn', 'Post-filtering bắt buộc phải tạo một chỉ mục vector riêng cho từng người dùng'],
      answer: 1,
      explain: 'Lọc quyền ngay trong bước retrieval đảm bảo vừa 0% rò rỉ vừa luôn trả đủ Top-K tài liệu hợp lệ.',
    },
    {
      prompt: 'Trong AI Coding Autocomplete (p95 < 150 ms), kỹ thuật nào giảm mạnh compute GPU bị lãng phí khi dev gõ liên tục?',
      options: ['Gửi một request mới cho mỗi phím gõ và giữ mọi request cũ chạy tới khi xong', 'Debounce ngắn kèm huỷ request cũ đang bay (in-flight cancellation) và dùng model FIM nhỏ FP8', 'Luôn dùng mô hình lớn nhất để gợi ý đầu tiên đã đúng, không phải sinh lại', 'Gom 30 giây thao tác của dev thành một batch rồi mới gọi mô hình một lần'],
      answer: 1,
      explain: 'Phần lớn gợi ý từ phím gõ trước trở nên lỗi thời ngay khi người dùng gõ ký tự tiếp theo.',
    },
    {
      prompt: 'Trong Voice Agent streaming, khi người dùng ngắt lời (barge-in), lịch sử hội thoại phải được xử lý thế nào?',
      options: ['Giữ nguyên toàn bộ câu trả lời đã sinh, kể cả phần người dùng chưa nghe', 'Cắt bớt câu trả lời của bot đúng tới phần âm thanh đã thực sự phát ra và huỷ luồng TTS/LLM cũ', 'Xoá cả lượt trả lời đó khỏi lịch sử như thể bot chưa từng nói gì', 'Để luồng TTS cũ phát nốt rồi mới bắt đầu nhận câu nói mới của người dùng, phần cũ vẫn phát đủ đến hết câu'],
      answer: 1,
      explain: 'Tránh việc ở lượt sau bot tưởng mình đã nói xong thông tin mà người dùng chưa từng nghe.',
    },
    {
      prompt: 'Để kiểm duyệt 10.000 QPS nội dung ảnh + văn bản với chi phí tối ưu, kiến trúc nào chuẩn nhất?',
      options: ['Gửi 100% nội dung qua một VLM lớn để mọi trường hợp được xét đầy đủ ngữ cảnh', 'Kiến trúc phân tầng (cascade): hash/rules → classifier nhanh CLIP/MiniLM → chỉ đẩy 3–5% ca vùng xám sang VLM', 'Chỉ dùng bộ lọc từ khoá và danh sách hash vì nhanh và rẻ nhất cho mọi loại nội dung, không dùng thêm bất kỳ mô hình phân loại nào', 'Đưa toàn bộ vào hàng đợi cho người duyệt, mô hình chỉ sắp xếp thứ tự ưu tiên'],
      answer: 1,
      explain: 'Tiered cascade cắt chi phí 20–30× trong khi vẫn xử lý được các trường hợp ngữ cảnh khó.',
    },
  ],
  ai17: [
    {
      prompt: 'Vì sao chỉ xoá cột giới tính/vùng miền khỏi dữ liệu huấn luyện (Fairness Through Unawareness) vẫn không đảm bảo công bằng?',
      options: ['Vì thiếu cột đó mô hình không thể hội tụ và sẽ dự đoán ngẫu nhiên cho mọi nhóm, kể cả khi dữ liệu còn rất nhiều đặc trưng khác', 'Vì mô hình vẫn suy đoán gián tiếp qua các biến đại diện (proxy features) như mã bưu chính, trường học, hành vi', 'Vì luật luôn bắt buộc mô hình phải dùng giới tính làm đặc trưng đầu vào', 'Vì xoá cột làm dữ liệu lệch kích thước nên các nhóm bị lấy mẫu lại ngẫu nhiên'],
      answer: 1,
      explain: 'Cần đo fairness theo từng nhóm thực tế thay vì tin rằng xoá thuộc tính nhạy cảm là đủ.',
    },
    {
      prompt: 'Hiện tượng “Automation Bias” trong ứng dụng AI hỗ trợ quyết định là gì?',
      options: ['Mô hình tự động train lại trên chính dự đoán của nó mà không có người giám sát', 'Người duyệt có xu hướng tin mù quáng vào gợi ý của AI và bỏ qua tín hiệu cảnh báo tự nhiên', 'Người duyệt có xu hướng bác bỏ mọi gợi ý của AI kể cả khi bằng chứng rõ ràng', 'Đội phát triển tự động hoá mọi khâu kiểm thử nên bỏ sót lỗi của pipeline'],
      answer: 1,
      explain: 'Để giảm automation bias cần hiển thị nguồn bằng chứng, độ không chắc chắn và kiểm tra định kỳ các ca duyệt.',
    },
    {
      prompt: 'Định lý bất khả thi trong Fairness chỉ ra điều gì khi hai nhóm có tỉ lệ nền (base rate) khác nhau?',
      options: ['Không thể train bất kỳ mô hình nào đạt độ chính xác cao hơn đoán ngẫu nhiên', 'Thường không thể đồng thời thoả mãn trọn vẹn cả Demographic Parity, Equalized Odds và Calibration', 'Chỉ cần cân bằng số mẫu giữa hai nhóm là mọi chỉ số fairness cùng được thoả mãn cùng một lúc dù base rate khác nhau', 'Accuracy tổng thể bằng nhau luôn kéo theo tỉ lệ dương tính giả bằng nhau'],
      answer: 1,
      explain: 'Đội sản phẩm phải chủ động chọn tiêu chí ưu tiên phù hợp với ngữ cảnh đạo đức và pháp lý.',
    },
  ],
  ai18: [
    {
      prompt: 'Trong khung phân tầng rủi ro kiểu EU AI Act, ứng dụng AI tự động sàng lọc CV tuyển dụng thuộc mức rủi ro nào?',
      options: ['Rủi ro tối thiểu vì con người vẫn là bên gửi CV vào hệ thống', 'Rủi ro cao (High-risk) — cần quản lý chất lượng dữ liệu, log kiểm toán và giám sát con người', 'Rủi ro bị cấm tuyệt đối, không được phép triển khai dưới bất kỳ điều kiện nào', 'Rủi ro hạn chế, chỉ cần thông báo cho ứng viên rằng họ đang tương tác với AI'],
      answer: 1,
      explain: 'Quyết định tuyển dụng tác động trực tiếp đến cơ hội nghề nghiệp và quyền lợi cơ bản của người ứng tuyển.',
    },
    {
      prompt: 'Bốn chức năng cốt lõi của khung quản trị rủi ro NIST AI RMF là gì?',
      options: ['Collect, Clean, Train, Deploy', 'Govern, Map, Measure, Manage', 'Identify, Protect, Detect, Respond', 'Plan, Do, Check, Act'],
      answer: 1,
      explain: 'NIST AI RMF tổ chức quản trị vòng đời AI thành 4 trụ cột liên tục: Govern – Map – Measure – Manage.',
    },
    {
      prompt: 'Khi dùng LLM API của bên thứ ba cho dữ liệu nội bộ có PII, điều khoản nào bắt buộc kiểm tra đầu tiên?',
      options: ['Giới hạn số request mỗi phút và mức giá trên một triệu token đầu ra', 'Chính sách không lưu giữ / không dùng dữ liệu để huấn luyện (zero data retention & no-training) và vùng lưu trữ', 'Độ dài context tối đa và điểm số trên các benchmark công khai mới nhất, không cần đọc điều khoản xử lý dữ liệu', 'Danh sách ngôn ngữ được hỗ trợ cùng tốc độ sinh token trung bình'],
      answer: 1,
      explain: 'Đảm bảo tuân thủ nguyên tắc tối thiểu hoá dữ liệu và tránh rò rỉ bí mật doanh nghiệp.',
    },
  ],
  ai19: [
    {
      prompt: 'Vì sao tích chập cần ít tham số hơn lớp fully connected trên ảnh?',
      options: ['Cùng một kernel nhỏ được dùng lại ở mọi vị trí', 'Kernel chỉ được cập nhật ở một vài bước khi huấn luyện', 'Ảnh được thu nhỏ còn 3×3 trước khi nhân', 'Mỗi điểm ảnh có một trọng số riêng nhưng rất nhỏ'],
      answer: 0,
      explain: 'Chia sẻ trọng số và kết nối cục bộ.',
    },
    {
      prompt: 'Padding 1 với kernel 3×3 và stride 1 cho kích thước đầu ra thế nào?',
      options: ['Giữ nguyên chiều cao và chiều rộng', 'Giảm đi một nửa mỗi chiều của ảnh', 'Tăng thêm 2 điểm ảnh mỗi chiều', 'Giảm đi 2 điểm ảnh mỗi chiều'],
      answer: 0,
      explain: 'floor((n + 2 − 3)/1) + 1 = n.',
    },
    {
      prompt: 'Khi lật ngang ảnh trong bài toán detection, cần làm thêm gì?',
      options: ['Lật toạ độ các hộp theo đúng phép đó', 'Giữ nguyên các hộp vì nhãn lớp không đổi', 'Đổi ngưỡng NMS cho ảnh đã lật', 'Tắt chuẩn hoá mean và std của ảnh đó'],
      answer: 0,
      explain: 'Ảnh đổi thì hộp và mask phải đổi theo.',
    },
    {
      prompt: 'Vì sao các khung hình của cùng một video nên nằm chung một tập khi chia train/val?',
      options: ['Tránh ảnh gần trùng làm điểm validation cao giả', 'Giúp dataloader đọc file nhanh hơn từ ổ đĩa', 'Vì batch norm yêu cầu khung hình liên tiếp', 'Để tổng số ảnh của hai tập bằng nhau'],
      answer: 0,
      explain: 'Ảnh gần trùng ở hai tập là rò rỉ dữ liệu.',
    },
    {
      prompt: 'Kết nối tắt y = x + F(x) giúp gì khi huấn luyện mạng rất sâu?',
      options: ['Cho gradient một đường đi thẳng về các tầng đầu', 'Giảm số kênh của mọi tầng xuống còn một nửa', 'Loại bỏ hẳn nhu cầu dùng hàm kích hoạt phi tuyến', 'Bảo đảm mạng không bao giờ bị overfit nữa'],
      answer: 0,
      explain: 'Đạo hàm có thêm số hạng đơn vị.',
    },
    {
      prompt: 'Depthwise separable convolution tách tích chập thường thành gì?',
      options: ['Lọc riêng từng kênh rồi trộn bằng 1×1', 'Hai tích chập 3×3 chạy trên hai GPU', 'Một lớp pooling và một lớp fully connected', 'Tích chập theo hàng rồi bỏ qua các cột'],
      answer: 0,
      explain: 'Depthwise rồi pointwise, rẻ hơn nhiều.',
    },
    {
      prompt: 'IoU giữa hai hộp được tính thế nào?',
      options: ['Phần giao chia cho phần hợp', 'Diện tích phần giao chia diện tích hộp lớn hơn', 'Khoảng cách hai tâm chia đường chéo ảnh', 'Tổng diện tích hai hộp chia diện tích ảnh'],
      answer: 0,
      explain: 'IoU = giao / hợp.',
    },
    {
      prompt: 'NMS dùng để làm gì?',
      options: ['Bỏ các hộp trùng lặp quanh cùng một vật', 'Tăng độ phân giải của các bản đồ đặc trưng', 'Chuẩn hoá điểm ảnh trước khi vào model', 'Ghép nhãn thật với dự đoán khi gán nhãn'],
      answer: 0,
      explain: 'Giữ hộp điểm cao, bỏ hộp chồng nhiều với nó.',
    },
    {
      prompt: 'mAP@0.5:0.95 khác mAP@0.5 ở điểm nào?',
      options: ['Lấy trung bình nhiều ngưỡng IoU', 'Chỉ tính các lớp có hơn 95 mẫu', 'Bỏ đi 5% dự đoán có điểm thấp nhất', 'Đo trên ảnh đã giảm còn một nửa kích thước'],
      answer: 0,
      explain: 'Trung bình 10 ngưỡng từ 0,5 đến 0,95.',
    },
    {
      prompt: 'Focal loss giải quyết vấn đề gì trong detector dày đặc?',
      options: ['Vô số ô nền dễ lấn át các mẫu khó', 'Hộp dự đoán có toạ độ âm ở viền ảnh', 'Số lớp lớn hơn số ảnh trong tập train', 'Ảnh đầu vào có nhiều kích thước khác nhau'],
      answer: 0,
      explain: 'Giảm trọng số mẫu đã phân loại tốt.',
    },
    {
      prompt: 'Trong detector nhiều tỉ lệ, bản đồ đặc trưng stride 8 chủ yếu phục vụ gì?',
      options: ['Phát hiện các vật nhỏ nhờ lưới mịn', 'Phát hiện vật chiếm gần hết khung hình', 'Phân loại toàn ảnh thay cho các hộp', 'Thay thế bước NMS ở cuối pipeline'],
      answer: 0,
      explain: 'Stride nhỏ giữ được chi tiết.',
    },
    {
      prompt: 'Vì sao DETR không cần NMS?',
      options: ['Ghép một–một phạt hộp trùng khi train', 'Decoder chỉ cho ra đúng một hộp mỗi ảnh', 'Transformer tự cắt ảnh thành từng vật trước', 'Hộp được sắp theo diện tích rồi lấy hộp đầu'],
      answer: 0,
      explain: 'Mỗi hộp thật chỉ thuộc một query.',
    },
    {
      prompt: 'Instance segmentation khác semantic segmentation thế nào?',
      options: ['Tách riêng từng cá thể trong cùng lớp', 'Chỉ trả về hộp chữ nhật thay vì mask', 'Gán một nhãn duy nhất cho cả bức ảnh', 'Không cần dữ liệu có nhãn khi huấn luyện'],
      answer: 0,
      explain: 'Instance phân biệt con này với con kia.',
    },
    {
      prompt: 'Vì sao pixel accuracy gây hiểu lầm khi vùng cần tìm rất nhỏ?',
      options: ['Đoán toàn nền vẫn đạt điểm rất cao', 'Nó luôn bằng đúng một nửa giá trị Dice', 'Nó chỉ tính các điểm ảnh ở viền vùng', 'Nó phụ thuộc thứ tự duyệt điểm ảnh'],
      answer: 0,
      explain: 'Lớp nền chiếm gần hết số điểm ảnh.',
    },
    {
      prompt: 'Kết nối tắt trong U-Net đưa gì sang nhánh giải mã?',
      options: ['Chi tiết không gian từ các tầng nông', 'Nhãn thật của ảnh đang được dự đoán', 'Gradient của optimizer từ bước trước', 'Danh sách lớp xuất hiện trong tập val'],
      answer: 0,
      explain: 'Giúp biên mask sắc nét.',
    },
    {
      prompt: 'Trong SAM, phần nào chỉ cần chạy một lần cho mỗi ảnh?',
      options: ['Image encoder của ảnh', 'Mask decoder cho từng cú bấm chuột', 'Prompt encoder cho điểm và hộp', 'Bước chọn mask theo điểm chất lượng'],
      answer: 0,
      explain: 'Encoder nặng, kết quả được dùng lại.',
    },
    {
      prompt: 'Khi nhắc SAM bằng một điểm bấm, model KHÔNG cho biết gì?',
      options: ['Tên lớp của vùng được phân ra', 'Đường biên của vùng theo prompt', 'Điểm chất lượng cho mỗi mask', 'Nhiều mask ứng viên khi mơ hồ'],
      answer: 0,
      explain: 'Cần detector hoặc người gán tên.',
    },
    {
      prompt: 'Trong MAE, encoder xử lý phần nào của ảnh?',
      options: ['Chỉ các patch không bị che', 'Toàn bộ patch kể cả phần bị che', 'Chỉ các patch nằm ở viền ảnh', 'Phiên bản ảnh đã chuyển sang xám'],
      answer: 0,
      explain: 'Nhờ vậy pretrain rẻ hơn.',
    },
    {
      prompt: 'Teacher trong DINO được cập nhật ra sao?',
      options: ['Trung bình trượt từ trọng số student', 'Gradient descent với learning rate lớn hơn', 'Sao chép nguyên student sau mỗi ảnh', 'Giữ cố định từ lúc khởi tạo ngẫu nhiên'],
      answer: 0,
      explain: 'EMA, không nhận gradient.',
    },
    {
      prompt: 'Tracker kiểu SORT ghép hộp mới với track cũ dựa trên gì?',
      options: ['IoU với vị trí dự đoán của track cũ', 'Thứ tự hộp trong đầu ra của detector', 'Màu trung bình của toàn bộ khung hình', 'Số khung hình đã trôi qua từ lúc bắt đầu'],
      answer: 0,
      explain: 'Kalman dự đoán, Hungarian ghép theo IoU.',
    },
    {
      prompt: 'Lỗi identity switch nghĩa là gì?',
      options: ['Một vật bị đổi sang ID khác giữa chừng', 'Detector gán sai lớp cho một ảnh tĩnh', 'Hai tập train và val bị trộn lẫn nhau', 'Model bị nạp nhầm file trọng số'],
      answer: 0,
      explain: 'Thường xảy ra khi che khuất hoặc đi chéo.',
    },
    {
      prompt: 'Với stereo, vật ở càng xa thì độ lệch (disparity) thế nào?',
      options: ['Càng nhỏ, nên sai số độ sâu càng lớn', 'Càng lớn, nên đo càng chính xác hơn', 'Không đổi vì hai camera đặt cố định', 'Đổi dấu khi qua khỏi một mét'],
      answer: 0,
      explain: 'Z = fB/d.',
    },
    {
      prompt: 'Model chạy đúng trong PyTorch nhưng sai hẳn sau khi chuyển lên thiết bị. Nên kiểm gì đầu tiên?',
      options: ['Tiền xử lý: thứ tự kênh, mean/std, resize', 'Số epoch đã dùng khi huấn luyện model', 'Loại optimizer đã chọn lúc bắt đầu train', 'Tổng số ảnh có trong tập validation'],
      answer: 0,
      explain: 'So đầu ra từng bước trên cùng một ảnh.',
    },
    {
      prompt: 'Tập hiệu chuẩn khi lượng tử hoá INT8 dùng để làm gì?',
      options: ['Ước lượng scale và zero-point cần dùng', 'Train lại toàn bộ trọng số từ đầu', 'Gán nhãn tự động cho dữ liệu mới', 'Chọn kích thước batch khi suy luận'],
      answer: 0,
      explain: 'Tập này phải giống dữ liệu thật.',
    },
      {
      prompt: 'Vì sao PointNet dùng phép max trên đặc trưng của các điểm?',
      options: ['Kết quả không đổi khi đổi thứ tự điểm', 'Giữ nguyên số điểm qua mọi tầng', 'Loại bỏ toàn bộ các điểm mặt đất', 'Chuyển tập điểm thành ảnh màu RGB'],
      answer: 0,
      explain: 'Point cloud không có thứ tự.',
    },
    {
      prompt: 'Chia voxel cho point cloud có tác dụng gì?',
      options: ['Đưa tập điểm thưa về lưới đều, giảm số phần tử', 'Tăng số điểm ở những vật nằm rất xa', 'Gán nhãn lớp tự động cho từng điểm', 'Khử hoàn toàn nhiễu đo của cảm biến'],
      answer: 0,
      explain: 'Lưới đều giúp dùng tích chập.',
    },
    {
      prompt: 'Trong Kalman filter, nhiễu đo R tăng thì sao?',
      options: ['Gain K giảm, bộ lọc tin phép đo ít hơn', 'Gain K tăng, bộ lọc bám sát phép đo', 'Ma trận chuyển trạng thái F bị đổi', 'Bước dự đoán không còn được thực hiện'],
      answer: 0,
      explain: 'K tỉ lệ nghịch với tổng bất định.',
    },
    {
      prompt: 'Khi vật bị che và không có phép đo, Kalman filter làm gì?',
      options: ['Chỉ dự đoán, độ bất định tăng dần', 'Giữ nguyên vị trí và hiệp phương sai', 'Xoá vết ngay ở khung hình đầu tiên', 'Lấy phép đo của vật gần nhất thay vào'],
      answer: 0,
      explain: 'P = FPFᵀ + Q lớn dần.',
    },
    {
      prompt: 'Muốn chiếu điểm LiDAR lên ảnh cần những gì?',
      options: ['Ma trận ngoại tại R, t và nội tại K', 'Chỉ cần độ phân giải của bức ảnh', 'Nhãn hộp 2D của mọi vật trong cảnh', 'Tốc độ quay của LiDAR và của camera'],
      answer: 0,
      explain: 'Đổi hệ toạ độ rồi chiếu.',
    },
    {
      prompt: 'Ghép muộn (late fusion) giữa camera và LiDAR nghĩa là gì?',
      options: ['Mỗi nhánh cho kết quả riêng rồi mới ghép', 'Gộp điểm ảnh và điểm LiDAR ngay từ đầu', 'Trộn đặc trưng của hai nhánh ở giữa mạng', 'Chỉ dùng LiDAR khi camera đã hỏng hẳn'],
      answer: 0,
      explain: 'Đơn giản và dễ gỡ lỗi.',
    },
],
  ai20: [
    {
      prompt: 'Cách làm data-centric là gì?',
      options: ['Giữ model, cải thiện dữ liệu rồi đo lại', 'Giữ dữ liệu, thử nhiều kiến trúc khác', 'Tăng số epoch cho tới khi loss về 0', 'Gộp tập test vào train cho nhiều mẫu'],
      answer: 0,
      explain: 'Đổi một thứ, giữ tập test.',
    },
    {
      prompt: 'Vì sao nên báo cáo lỗi theo từng lát dữ liệu?',
      options: ['Số trung bình có thể che một nhóm sai nhiều', 'Để tập test trông lớn hơn khi công bố', 'Vì accuracy chung trên tập test không thể nào tính được', 'Để giảm thời gian huấn luyện của model'],
      answer: 0,
      explain: 'Lát yếu cho biết cần thu gì.',
    },
    {
      prompt: 'Lấy mẫu phân tầng giúp gì?',
      options: ['Bảo đảm ca hiếm có đủ mẫu trong tập', 'Làm mọi nhãn chính xác tuyệt đối', 'Bỏ được hoàn toàn bước gán nhãn', 'Giữ đúng y nguyên tỉ lệ các nhóm ở ngoài đời'],
      answer: 0,
      explain: 'Đặt chỉ tiêu tối thiểu theo nhóm.',
    },
    {
      prompt: 'Nhiều ảnh của cùng một camera nên chia thế nào?',
      options: ['Cho cả nhóm vào cùng một tập', 'Chia đều mỗi ảnh vào ba tập', 'Đưa ảnh sáng nhất vào tập test', 'Xáo ngẫu nhiên theo từng ảnh'],
      answer: 0,
      explain: 'Tránh rò rỉ giữa các tập.',
    },
    {
      prompt: 'Vì sao nên dùng thuộc tính thay vì nhân số lớp?',
      options: ['Ít lớp hơn nên dễ gán nhất quán hơn', 'Thuộc tính không cần người gán nhãn', 'Model không thể học quá mười lớp', 'Thuộc tính làm ảnh nhỏ dung lượng hơn'],
      answer: 0,
      explain: '5 lớp và 1 thuộc tính dễ hơn 15 lớp.',
    },
    {
      prompt: 'Gặp ca khó chưa có trong guideline thì làm gì?',
      options: ['Chốt quy ước, ghi lại và rà ảnh đã gán', 'Mỗi người tự quyết theo cảm nhận riêng', 'Xoá ảnh đó khỏi bộ dữ liệu cho gọn', 'Gán vào lớp xuất hiện nhiều nhất'],
      answer: 0,
      explain: 'Guideline là nguồn chung duy nhất.',
    },
    {
      prompt: 'Định dạng YOLO lưu hộp thế nào?',
      options: ['Tâm và kích thước chuẩn hoá theo ảnh', 'Góc trên trái và kích thước theo pixel', 'Hai góc đối diện tính bằng pixel', 'Danh sách đỉnh của một đa giác kín'],
      answer: 0,
      explain: 'cx, cy, w, h trong khoảng 0–1.',
    },
    {
      prompt: 'Nội suy keyframe dùng khi nào?',
      options: ['Gán video, vật di chuyển đều giữa hai mốc', 'Phân loại ảnh tĩnh không có thời gian', 'Chia tập train và test theo tỉ lệ cố định', 'Tính độ đồng thuận giữa nhiều người'],
      answer: 0,
      explain: 'Thêm mốc ở nơi đổi hướng.',
    },
    {
      prompt: 'Cohen’s κ khác tỉ lệ trùng thô ở điểm nào?',
      options: ['Trừ đi phần trùng do may rủi', 'Chỉ tính trên các hộp lớn', 'Cần ít nhất năm người gán', 'Luôn cao hơn tỉ lệ trùng'],
      answer: 0,
      explain: 'κ = (po − pe)/(1 − pe).',
    },
    {
      prompt: 'Gold set dùng để làm gì?',
      options: ['Đo chất lượng người gán bằng đáp án đã chốt', 'Làm dữ liệu train cho model cuối cùng', 'Thay thế hoàn toàn cho tập test khi phát hành model', 'Lưu các ảnh bị hỏng cần xoá đi'],
      answer: 0,
      explain: 'Trộn vào công việc hằng ngày.',
    },
    {
      prompt: 'Vì sao 4% lỗi trên mẫu 50 kém tin cậy hơn trên mẫu 1000?',
      options: ['Khoảng tin cậy rộng hơn nhiều', 'Tỉ lệ lỗi thật chắc chắn cao hơn', 'Mẫu nhỏ luôn toàn là ảnh khó', 'Công thức tỉ lệ không dùng được'],
      answer: 0,
      explain: 'Ít mẫu thì bất định lớn.',
    },
    {
      prompt: 'Trong AutoQC, việc gì vẫn nên để người quyết?',
      options: ['Đổi lớp của một vật khi có nghi vấn', 'Cắt hộp tràn ra về trong khung ảnh', 'Phát hiện lớp không có trong danh sách', 'Đếm số tệp nhãn bị thiếu trong lô'],
      answer: 0,
      explain: 'Lỗi về ý nghĩa cần người.',
    },
    {
      prompt: 'Automation bias khi review pre-label là gì?',
      options: ['Dễ đồng ý với gợi ý dù gợi ý sai', 'Luôn xoá hết gợi ý để vẽ lại', 'Model tự từ chối gán ảnh khó', 'Người duyệt làm việc chậm hơn hẳn khi vẽ tay'],
      answer: 0,
      explain: 'Gài lỗi để kiểm tra.',
    },
    {
      prompt: 'Pre-label bằng model kém có thể gây ra điều gì?',
      options: ['Sửa lâu hơn cả vẽ mới từ đầu', 'Tự động tăng độ đồng thuận', 'Loại bỏ hết nhãn bị sai', 'Làm tập test lớn gấp đôi'],
      answer: 0,
      explain: 'Đo thời gian thật trước khi dùng.',
    },
    {
      prompt: 'Mẫu nào đáng nghi là nhãn sai nhất?',
      options: ['Model rất tự tin vào một lớp khác nhãn', 'Model tự tin đúng bằng nhãn đã gán', 'Ảnh có độ phân giải cao nhất trong cả kho dữ liệu', 'Mẫu nằm cuối trong danh sách tệp'],
      answer: 0,
      explain: 'Dùng dự đoán ngoài mẫu.',
    },
    {
      prompt: 'Active learning nên được so với gì?',
      options: ['Chọn ngẫu nhiên với cùng ngân sách nhãn', 'Gán toàn bộ kho dữ liệu không giới hạn', 'Model chưa từng được huấn luyện lần nào', 'Tập validation của một bài toán khác'],
      answer: 0,
      explain: 'Baseline công bằng.',
    },
    {
      prompt: 'Ảnh tổng hợp nên KHÔNG nằm ở đâu?',
      options: ['Trong tập test quyết định phát hành', 'Trong tập train của thí nghiệm B', 'Trong kho ảnh để người xem thử', 'Trong báo cáo mô tả dữ liệu'],
      answer: 0,
      explain: 'Test phải từ môi trường thật.',
    },
    {
      prompt: 'AUC của bộ phân loại nguồn–đích gần 0,5 nghĩa là gì?',
      options: ['Hai miền khó phân biệt theo đặc trưng đó', 'Hai miền khác nhau hoàn toàn rõ rệt', 'Model chính chỉ đạt độ chính xác khoảng một nửa', 'Một nửa số nhãn trong tập đã bị sai'],
      answer: 0,
      explain: 'Gần đoán ngẫu nhiên.',
    },
    {
      prompt: 'PSI dùng để đo gì?',
      options: ['Phân bố hiện tại lệch bao nhiêu so với gốc', 'Tỉ lệ hộp bị gán sai lớp trong một lô', 'Thời gian xử lý trung bình của pipeline', 'Mức đồng thuận giữa hai người gán trên cùng một lô'],
      answer: 0,
      explain: 'Population Stability Index.',
    },
    {
      prompt: 'Data contract quy định gì?',
      options: ['Trường, kiểu, miền giá trị, độ tươi, chủ sở hữu', 'Kiến trúc model và số tầng cần huấn luyện', 'Giá bán dữ liệu cho từng khách hàng ở bên ngoài công ty', 'Số GPU tối thiểu để chạy bước tiền xử lý'],
      answer: 0,
      explain: 'Thoả thuận giữa bên tạo và bên dùng.',
    },
    {
      prompt: 'Bản ghi vi phạm contract nên xử lý ra sao?',
      options: ['Cách ly kèm lý do để sửa và chạy lại', 'Âm thầm bỏ qua rồi xử lý tiếp', 'Điền số 0 vào mọi trường bị lỗi', 'Dừng toàn bộ hệ thống và không bao giờ chạy lại'],
      answer: 0,
      explain: 'Không mất dấu dữ liệu lỗi.',
    },
    {
      prompt: 'Vì sao dataset đã phát hành phải bất biến?',
      options: ['Để tái lập được model đã train trên nó', 'Để dung lượng lưu trữ luôn nhỏ nhất', 'Vì nhãn không bao giờ có sai sót', 'Để về sau không ai còn cần đọc datasheet nữa'],
      answer: 0,
      explain: 'Sửa thì ra phiên bản mới.',
    },
    {
      prompt: 'Lineage cho phép làm gì?',
      options: ['Truy từ model ngược về dữ liệu và nguồn', 'Tăng độ chính xác mà không cần train', 'Nén ảnh mà không làm mất chi tiết', 'Tự chọn learning rate phù hợp nhất'],
      answer: 0,
      explain: 'Biết cái gì sinh ra cái gì.',
    },
    {
      prompt: 'Ghi nguồn gốc từng nhãn (người hay máy) để làm gì?',
      options: ['Lọc và kiểm lại phần do một nguồn tạo ra', 'Giúp model suy luận nhanh hơn khi chạy', 'Thay thế cho việc đo đồng thuận định kỳ', 'Bảo đảm không bao giờ còn nhãn sai'],
      answer: 0,
      explain: 'Cần khi một phiên bản pre-label bị lỗi.',
    },
  ],
  ai21: [
    {
      prompt: 'Câu phỏng vấn nào cho bằng chứng tốt nhất?',
      options: ['Lần gần nhất gặp việc đó bạn làm gì?', 'Bạn có thích ý tưởng này không nhỉ?', 'Bạn sẽ trả bao nhiêu cho ứng dụng?', 'Tính năng này nghe hay đúng không?'],
      answer: 0,
      explain: 'Hỏi về việc đã xảy ra.',
    },
    {
      prompt: 'Problem statement tốt nên thế nào?',
      options: ['Nêu người dùng, vấn đề, chỉ số, không cần chữ AI', 'Bắt đầu bằng tên model sẽ được sử dụng', 'Liệt kê đầy đủ tất cả các màn hình cần thiết kế cho đội', 'Cam kết độ chính xác tuyệt đối 100%'],
      answer: 0,
      explain: 'Tránh công nghệ đi tìm việc.',
    },
    {
      prompt: 'Vì sao nên làm baseline bằng luật trước?',
      options: ['Rẻ và cho con số mà model phải vượt', 'Luật luôn chính xác hơn mọi model', 'Để khỏi phải thu dữ liệu đánh giá', 'Vì LLM không xử lý được tiếng Việt'],
      answer: 0,
      explain: 'So sánh công bằng.',
    },
    {
      prompt: 'Trong RICE, điểm thay đổi thế nào khi Effort tăng?',
      options: ['Giảm, vì Effort nằm ở mẫu số', 'Tăng, vì làm nhiều thì lợi nhiều', 'Không đổi, Effort chỉ để tham khảo', 'Bằng Reach nhân Impact như cũ'],
      answer: 0,
      explain: 'R×I×C/E.',
    },
    {
      prompt: 'Nên kiểm giả định nào trước?',
      options: ['Quan trọng nhất mà còn chưa chắc nhất', 'Dễ kiểm nhất dù không ảnh hưởng gì', 'Cái mà cả đội đã đồng ý từ lâu', 'Giả định về màu sắc của giao diện'],
      answer: 0,
      explain: 'Rủi ro lớn nhất trước.',
    },
    {
      prompt: 'Bỏ sót đắt hơn báo nhầm nhiều thì ngưỡng nên thế nào?',
      options: ['Hạ thấp để bắt được nhiều ca hơn', 'Nâng cao để giảm số ca cảnh báo', 'Giữ 0,5 vì đó là mức trung tính', 'Đặt bằng 1 để không bao giờ nhầm'],
      answer: 0,
      explain: 'p* = C_FP/(C_FP + C_FN).',
    },
    {
      prompt: 'Hành động khó hoàn tác nên đặt mức tự chủ nào?',
      options: ['Chuẩn bị sẵn, người bấm duyệt mới làm', 'Tự làm hoàn toàn để tiết kiệm thời gian cho người', 'Tự làm rồi một tháng sau xem lại', 'Ẩn hành động để người dùng đỡ lo'],
      answer: 0,
      explain: 'Sai thì đắt.',
    },
    {
      prompt: '30 ca thử không lỗi nói lên điều gì?',
      options: ['Tỉ lệ lỗi vẫn có thể gần 10%', 'Tỉ lệ lỗi thật bằng đúng 0%', 'Đủ để tự động hoá mọi việc', 'Lỗi chắc chắn nhỏ hơn 0,1%'],
      answer: 0,
      explain: 'Quy tắc 3/n.',
    },
    {
      prompt: 'Khi AI không đủ căn cứ, UX nên làm gì?',
      options: ['Nói rõ và đưa đường xử lý thủ công', 'Đoán một câu trả lời nghe tự tin', 'Hiện vòng tải cho tới khi có đáp án', 'Đóng cửa sổ chat của người dùng'],
      answer: 0,
      explain: 'Fallback là một phần sản phẩm.',
    },
    {
      prompt: '“Quá tin” vào AI được đo bằng gì?',
      options: ['Tỉ lệ chấp nhận khi AI thực sự sai', 'Tỉ lệ bác bỏ khi AI trả lời đúng', 'Số lượt hỏi trung bình mỗi phiên', 'Thời gian tải trung bình của trang'],
      answer: 0,
      explain: 'P(chấp nhận | sai).',
    },
    {
      prompt: 'Wizard of Oz trả lời câu hỏi nào?',
      options: ['Người ta có dùng tính năng như vậy không', 'Model chịu được bao nhiêu yêu cầu mỗi giây', 'Cơ sở dữ liệu có cần đánh chỉ mục không', 'Chi phí GPU mỗi triệu token là bao nhiêu'],
      answer: 0,
      explain: 'Thử hành vi trước khi xây.',
    },
    {
      prompt: 'Lỗi gặp ở 30% người dùng, thử 5 người thì sao?',
      options: ['Khả năng cao thấy nó ít nhất một lần', 'Chắc chắn đo đúng được tỉ lệ 30%', 'Gần như không bao giờ gặp được lỗi', 'Cần đúng 100 người mới thấy được'],
      answer: 0,
      explain: '1 − 0,7⁵ ≈ 83%.',
    },
    {
      prompt: 'PRD cho tính năng AI cần gì khác phần mềm thường?',
      options: ['Bộ ví dụ và ngưỡng chấp nhận đo được', 'Danh sách mọi câu model sẽ trả lời', 'Cam kết đầu ra giống hệt mỗi lần', 'Sơ đồ chi tiết từng trọng số model'],
      answer: 0,
      explain: 'Đầu ra không xác định.',
    },
    {
      prompt: 'Vì sao tách “lỗi nghiêm trọng” thành tiêu chí riêng?',
      options: ['Trung bình cao không bù được hậu quả lớn', 'Vì accuracy không thể đo trên golden set', 'Để giảm số ca cần người xem xét lại', 'Vì lỗi nghiêm trọng không bao giờ xảy ra'],
      answer: 0,
      explain: 'Ngưỡng thường bằng 0.',
    },
    {
      prompt: 'Guardrail metric là gì?',
      options: ['Chỉ số không được xấu đi khi tối ưu', 'Chỉ số chính mà cả đội muốn đẩy lên', 'Số tính năng phát hành mỗi quý này', 'Tổng số người đã đăng ký tài khoản'],
      answer: 0,
      explain: 'Giữ cân bằng cho North Star.',
    },
    {
      prompt: 'Đường retention đi ngang trên mức 0 cho thấy gì?',
      options: ['Có một nhóm tiếp tục thấy giá trị', 'Sản phẩm không còn ai sử dụng', 'Mọi người dùng đều hài lòng', 'Chi phí vận hành đã bằng không'],
      answer: 0,
      explain: 'Dấu hiệu phù hợp thị trường.',
    },
    {
      prompt: 'Xem kết quả A/B nhiều lần rồi dừng khi thấy thắng gây ra gì?',
      options: ['Tăng tỉ lệ báo động giả', 'Giảm cỡ mẫu cần thiết an toàn', 'Làm chia nhóm bớt ngẫu nhiên', 'Tăng power mà không mất gì'],
      answer: 0,
      explain: 'Cần chốt cỡ mẫu trước.',
    },
    {
      prompt: 'Muốn phát hiện mức chênh nhỏ hơn thì cỡ mẫu thế nào?',
      options: ['Lớn hơn, tỉ lệ nghịch bình phương chênh lệch', 'Nhỏ hơn vì thay đổi nhỏ dễ thấy hơn', 'Không đổi nếu vẫn giữ α bằng 0,05', 'Chỉ phụ thuộc vào số ngày mà thử nghiệm được chạy'],
      answer: 0,
      explain: 'n tỉ lệ 1/Δ².',
    },
    {
      prompt: 'PoC trả lời câu hỏi nào?',
      options: ['Về kỹ thuật có làm được không', 'Có chạy bền cho mọi người dùng không', 'Nên định giá gói cao cấp bao nhiêu', 'Thị phần sau ba năm là bao nhiêu'],
      answer: 0,
      explain: 'Pilot mới hỏi về giá trị thật.',
    },
    {
      prompt: 'Cổng go/no-go nên được chốt khi nào?',
      options: ['Trước khi chạy pilot', 'Sau khi đã xem hết số liệu', 'Khi ngân sách sắp cạn', 'Sau khi đã phát hành rộng'],
      answer: 0,
      explain: 'Tránh chỉnh tiêu chí theo kết quả.',
    },
    {
      prompt: 'Chi phí mỗi việc ĐÚNG khác chi phí mỗi lượt gọi ở đâu?',
      options: ['Tính cả lượt hỏng và công người xử lý', 'Chỉ tính giá token của lượt thành công', 'Bỏ qua toàn bộ chi phí hạ tầng chạy', 'Luôn thấp hơn chi phí của mỗi lượt gọi'],
      answer: 0,
      explain: 'Chia cho tỉ lệ thành công.',
    },
    {
      prompt: 'Định giá cố định khi chi phí theo lượt có rủi ro gì?',
      options: ['Người dùng nặng làm biên lãi âm', 'Không ai có thể dự trù ngân sách', 'Doanh thu tăng quá nhanh khó ghi', 'Model tự giảm chất lượng trả lời'],
      answer: 0,
      explain: 'Cần hạn mức hoặc bậc giá.',
    },
    {
      prompt: 'Roadmap theo giả thuyết ghi gì?',
      options: ['Điều cần chứng minh và bằng chứng đi tiếp', 'Chỉ danh sách tính năng kèm ngày giao cố định', 'Tên model sẽ dùng trong năm năm tới', 'Số dòng code dự kiến của mỗi người'],
      answer: 0,
      explain: 'Quyết định dựa trên bằng chứng.',
    },
    {
      prompt: 'Mô hình đáng chọn khi so model lớn và nhỏ là model có gì?',
      options: ['Chi phí mỗi việc đúng thấp và đạt ngưỡng', 'Giá mỗi token thấp nhất trong bảng giá hiện hành', 'Số tham số lớn nhất hiện đang có', 'Điểm benchmark công khai cao nhất'],
      answer: 0,
      explain: 'Phải tính cả phần người xử lý.',
    },
  ],
  da01: [
    {
      prompt: 'Tiêu chí đúng để qua một mốc trong đồ án AI Production là gì?',
      options: ['Chạy demo mượt trên vài câu hỏi đội tự chọn và được người xem đánh giá tốt, không cần đo trên tập cố định', 'Đạt đủ chất lượng trên golden set cố định, latency p95 trong SLO và chi phí nằm trong ngân sách', 'Đạt điểm benchmark công khai cao nhất bất kể độ trễ và chi phí vận hành', 'Hoàn thành đủ mọi tính năng trong kế hoạch, chất lượng sẽ đo ở mốc sau'],
      answer: 1,
      explain: 'Mọi quyết định kiến trúc trong production đều phải có số liệu đối chứng ở cả ba trục.',
    },
  ],
};

function moduleNumericKeys(modId) {
  const map = {
    ai01: ['vram_train', 'lora_params', 'attn_scale'],
    ai02: ['vram_train', 'lora_params'],
    ai03: ['attn_scale', 'kv_cache', 'roofline_tps'],
    ai04: ['vram_train', 'attn_scale'],
    ai05: ['chinchilla_tokens', 'vram_train'],
    ai06: ['lora_params', 'vram_train'],
    ai07: ['vram_train', 'total_latency'],
    ai08: ['chinchilla_tokens', 'rrf_score'],
    ai09: ['rrf_score', 'total_latency'],
    ai10: ['total_latency', 'rrf_score'],
    ai11: ['roofline_tps', 'kv_cache', 'total_latency'],
    ai12: ['rrf_score', 'total_latency'],
    ai13: ['total_latency', 'rrf_score'],
    ai14: ['total_latency', 'kv_cache'],
    ai15: ['peak_qps', 'gpu_sizing', 'vector_ram_gb', 'cache_saving'],
    ai16: ['peak_qps', 'vector_ram_gb', 'total_latency', 'cache_saving'],
    ai17: ['fairness_dir', 'eo_gap'],
    ai18: ['fairness_dir', 'eo_gap', 'total_latency'],
    da01: ['rrf_score', 'kv_cache', 'roofline_tps'],
    ai19: ['conv_out', 'iou'],
    ai20: ['kappa', 'yolo_x'],
    ai21: ['threshold_p', 'unit_cost'],
    ai22: ['gunicorn_workers', 'canary_users'],
  };
  return map[modId] || ['vram_train', 'attn_scale'];
}

function shuffle(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Đề lấy từ ngân hàng theo bài: luyện tập = đúng bài đó, vòng thi = các bài trong phạm vi
function quizFromLessons(rng, modId, lessonNum, count, numKeys, scope) {
  const bank = LESSON_QUIZ[modId];
  if (!bank) return null;
  let lessons = [lessonNum];
  if (scope) {
    const [from, to] = (scope.match(/\d+/g) || []).map(Number);
    lessons = Object.keys(bank).map(Number).filter((n) => n >= from && n <= to);
  }
  const own = lessons.flatMap((n) => bank[n] || []);
  if (own.length < count) return null;
  const nums = scope ? numKeys.slice(0, 2) : (LESSON_NUMERIC[modId]?.[lessonNum] || []);
  const questions = nums.map((k) => NUMERIC_GENERATORS[k](rng));
  for (const [prompt, right, a, b, c, explain] of shuffle(rng, own).slice(0, count - questions.length)) {
    const options = shuffle(rng, [right, a, b, c]);
    questions.push({ type: 'mcq', tag: 'Bản chất kỹ thuật', prompt, options, answer: options.indexOf(right), explain });
  }
  return shuffle(rng, questions);
}

// scope chỉ truyền cho vòng thi (ví dụ 'bài 1–4'); khi đó lessonNum là số vòng
export function generateQuiz(modId, lessonNum, count = 5, seed = Date.now(), scope = '') {
  const mod = getModule(modId);
  const rng = makeRng(seed + lessonNum * 97);
  const fromLessons = quizFromLessons(rng, mod.id, lessonNum, count, moduleNumericKeys(mod.id), scope);
  if (fromLessons) return fromLessons;
  const numKeys = moduleNumericKeys(mod.id);
  const modMcqs = MCQ_BANK[mod.id] || [];
  // Giữ câu hỏi đúng phạm vi học phần; chỉ fallback nếu học phần có ít hơn số câu cần
  const mcqPool = modMcqs.length >= Math.max(3, count - 2)
    ? [...modMcqs]
    : [...modMcqs, ...MCQ_BANK.ai01, ...MCQ_BANK.ai03];

  const questions = [];
  // Luôn ưu tiên tối thiểu 2 câu đổi số + còn lại là trắc nghiệm bản chất
  const numCount = Math.min(2, Math.floor(count / 2) + 1);
  for (let i = 0; i < numCount; i += 1) {
    const genKey = numKeys[i % numKeys.length];
    questions.push(NUMERIC_GENERATORS[genKey](rng));
  }

  const usedPrompts = new Set();
  let safety = 0;
  while (questions.length < count && safety < 50) {
    safety += 1;
    const item = pick(rng, mcqPool);
    if (usedPrompts.has(item.prompt)) continue;
    usedPrompts.add(item.prompt);
    // Trộn A/B/C/D theo seed để vị trí đáp án đúng không đoán được
    const order = item.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    questions.push({
      type: 'mcq',
      tag: 'Bản chất kỹ thuật',
      prompt: item.prompt,
      options: order.map((i) => item.options[i]),
      answer: order.indexOf(item.answer),
      explain: item.explain,
    });
  }

  // Trộn thứ tự nhẹ nhưng giữ câu hỏi ổn định theo seed
  for (let i = questions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}
