// Đề luyện AI20K (ĐGNL — AI Thực Chiến): bộ đề & ngân hàng câu hỏi nguyên bản của IT cầm GPU
// Cảm hứng cấu trúc từ https://hieubui2409.github.io/ai20k-exam-prep/

export const AI20K_REF_URL = 'https://hieubui2409.github.io/ai20k-exam-prep/';

export const DGNL_EXAMS = [
  {
    id: 'dgnl-01',
    code: 'DGNL01',
    label: 'ĐGNL-01',
    milestone: 'Mốc 1 tháng',
    title: 'Đánh giá đầu vào',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Toán & định lượng', pct: '20%' },
      { name: 'Lập trình & dữ liệu', pct: '30%' },
      { name: 'AI & sản phẩm AI', pct: '32%' },
      { name: 'Logic, đạo đức & hành vi', pct: '18%' },
    ],
    sourceCds: { A: ['cd-01', 'cd-03'], B: ['cd-05', 'cd-08'], C: ['cd-09', 'cd-10'], D: ['cd-12'] },
  },
  {
    id: 'dgnl-02',
    code: 'DGNL02',
    label: 'ĐGNL-02',
    milestone: 'Mốc 1 tháng',
    title: 'Chuẩn cấu trúc AI-TEST',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Toán & định lượng', pct: '10%' },
      { name: 'Lập trình & dữ liệu', pct: '35%' },
      { name: 'AI & sản phẩm AI', pct: '35%' },
      { name: 'Logic & đạo đức', pct: '20%' },
    ],
    sourceCds: { A: ['cd-02', 'cd-04'], B: ['cd-06', 'cd-07'], C: ['cd-10', 'cd-11'], D: ['cd-12'] },
  },
  {
    id: 'dgnl-03',
    code: 'DGNL03',
    label: 'ĐGNL-03',
    milestone: 'Mốc 1 tháng',
    title: 'Tổng hợp mốc 1 tháng',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Toán & định lượng', pct: '16%' },
      { name: 'Lập trình & dữ liệu', pct: '30%' },
      { name: 'AI & sản phẩm AI', pct: '36%' },
      { name: 'Logic & đạo đức', pct: '18%' },
    ],
    sourceCds: { A: ['cd-01', 'cd-04'], B: ['cd-05', 'cd-06'], C: ['cd-09', 'cd-10'], D: ['cd-12'] },
  },
  {
    id: 'dgnl-04',
    code: 'DGNL04',
    label: 'ĐGNL-04',
    milestone: 'Mốc 3 tháng',
    title: 'Năng lực theo 5 lĩnh vực AI',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Agentic AI', pct: '22%' },
      { name: 'RAG & Data', pct: '23%' },
      { name: 'MLOps & Infra', pct: '22%' },
      { name: 'Product & ROI', pct: '20%' },
      { name: 'Fundamentals & Eval', pct: '13%' },
    ],
    sourceCds: { A: ['cd-03', 'cd-04'], B: ['cd-07', 'cd-08'], C: ['cd-10', 'cd-11'], D: ['cd-12'] },
  },
  {
    id: 'dgnl-05',
    code: 'DGNL05',
    label: 'ĐGNL-05',
    milestone: 'Mốc 3 tháng',
    title: 'Tình huống nghề nghiệp (SFIA L3–L4)',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Toán & định lượng', pct: '20%' },
      { name: 'Lập trình & dữ liệu', pct: '25%' },
      { name: 'AI & sản phẩm AI', pct: '35%' },
      { name: 'Logic & đạo đức', pct: '20%' },
    ],
    sourceCds: { A: ['cd-02', 'cd-03'], B: ['cd-06', 'cd-08'], C: ['cd-10', 'cd-11'], D: ['cd-12'] },
  },
  {
    id: 'dgnl-06',
    code: 'DGNL06',
    label: 'ĐGNL-06',
    milestone: 'Mốc 3 tháng',
    title: 'Tổng hợp nâng cao mốc 3 tháng',
    minutes: 90,
    totalMeta: '12 câu mẫu đầy đủ · cấu trúc gốc 60 câu / 90 phút',
    weights: [
      { name: 'Toán & định lượng', pct: '15%' },
      { name: 'Lập trình & dữ liệu', pct: '28%' },
      { name: 'AI & sản phẩm AI', pct: '40%' },
      { name: 'Logic & đạo đức', pct: '17%' },
    ],
    sourceCds: { A: ['cd-01', 'cd-02'], B: ['cd-05', 'cd-07'], C: ['cd-10', 'cd-11'], D: ['cd-12'] },
  },
];

export const CD_GROUPS = [
  { id: 'toan', title: 'Toán', ids: ['cd-01', 'cd-02', 'cd-03', 'cd-04'] },
  { id: 'lap-trinh', title: 'Lập trình & dữ liệu', ids: ['cd-05', 'cd-06', 'cd-07', 'cd-08'] },
  { id: 'ai-van-hanh', title: 'AI & vận hành', ids: ['cd-09', 'cd-10', 'cd-11'] },
  { id: 'logic-dao-duc', title: 'Logic & đạo đức', ids: ['cd-12'] },
];

export const CD_EXAMS = [
  { id: 'cd-01', code: 'CD01', label: 'CĐ-01', group: 'toan', title: 'Đại số tuyến tính', desc: 'Vector, cosine, nhân ma trận, trị riêng, SVD/PCA & xấp xỉ hạng thấp.', minutes: 45, relatedHref: '#/hp/ai01/bai/3' },
  { id: 'cd-02', code: 'CD02', label: 'CĐ-02', group: 'toan', title: 'Giải tích và tối ưu', desc: 'Chain rule, gradient/Jacobian, GD/Momentum/AdamW, softmax & backprop.', minutes: 45, relatedHref: '#/hp/ai01/bai/4' },
  { id: 'cd-03', code: 'CD03', group: 'toan', label: 'CĐ-03', title: 'Xác suất', desc: 'Xác suất có điều kiện, Bayes, base-rate fallacy, kỳ vọng & phương sai.', minutes: 45, relatedHref: '#/hp/ai01/bai/11' },
  { id: 'cd-04', code: 'CD04', group: 'toan', label: 'CĐ-04', title: 'Thống kê và kiểm định A/B', desc: 'SE/CI, p-value, Type I/II, SRM, peeking & nghịch lý Simpson.', minutes: 45, relatedHref: '#/hp/ai12/bai/11' },
  { id: 'cd-05', code: 'CD05', group: 'lap-trinh', label: 'CĐ-05', title: 'Lập trình Python', desc: 'Mutability, aliasing, default arg, comprehension, closure & dataclass.', minutes: 45 },
  { id: 'cd-06', code: 'CD06', group: 'lap-trinh', label: 'CĐ-06', title: 'Xử lý dữ liệu với pandas', desc: 'loc/iloc, groupby/transform, merge tránh nhân bản dòng, missing data.', minutes: 45 },
  { id: 'cd-07', code: 'CD07', group: 'lap-trinh', label: 'CĐ-07', title: 'NumPy và độ phức tạp thuật toán', desc: 'Broadcasting, stride, vectorization, Big-O & cấu trúc dữ liệu.', minutes: 45, relatedHref: '#/hp/ai01/bai/1' },
  { id: 'cd-08', code: 'CD08', group: 'lap-trinh', label: 'CĐ-08', title: 'SQL cho phân tích dữ liệu', desc: 'JOIN, NULL, GROUP BY/HAVING, Window Functions (LAG/ROW_NUMBER) & CTE.', minutes: 45 },
  { id: 'cd-09', code: 'CD09', group: 'ai-van-hanh', label: 'CĐ-09', title: 'Học máy và đánh giá mô hình', desc: 'Data leakage, bias–variance, Precision/Recall/F1, PR-AUC & threshold.', minutes: 45 },
  { id: 'cd-10', code: 'CD10', group: 'ai-van-hanh', label: 'CĐ-10', title: 'LLM, RAG và Agent', desc: 'Attention, chunking, hybrid RRF, MRR/NDCG, tool-calling, HITL & injection.', minutes: 45, relatedHref: '#/hp/ai09/bai/5' },
  { id: 'cd-11', code: 'CD11', group: 'ai-van-hanh', label: 'CĐ-11', title: 'MLOps và vận hành mô hình', desc: 'TTFT/p95, batching, caching, lượng tử hoá, drift, canary & chi phí GPU.', minutes: 45, relatedHref: '#/hp/ai15/bai/2' },
  { id: 'cd-12', code: 'CD12', group: 'logic-dao-duc', label: 'CĐ-12', title: 'Logic, đạo đức và pháp lý AI', desc: 'Ngụy biện logic, De Morgan, bảo vệ dữ liệu cá nhân, EU AI Act & OWASP LLM.', minutes: 45, relatedHref: '#/hp/ai13/bai/2' },
];

// Ngân hàng câu hỏi nguyên bản cho 12 chuyên đề (đủ 4 dạng: mcq, number, stdout, essay/code)
const CD_QUESTIONS = {
  'cd-01': [
    {
      id: 'CD01-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 10,
      prompt: 'Cho ma trận X ∈ ℝ^(4×6) và ma trận trọng số W ∈ ℝ^(6×3). Kích thước của ma trận chuyển vị (X·W)ᵀ là:',
      options: ['4 × 3', '3 × 4', '6 × 4', '3 × 6'],
      answer: 1,
      optionNotes: [
        'Đây là kích thước của X·W trước khi chuyển vị.',
        'Đúng: X·W có kích thước 4 × 3, chuyển vị thành Wᵀ·Xᵀ có kích thước 3 × 4.',
        'Không khớp chiều nhân ma trận.',
        'Sai thứ tự kích thước ngoài.',
      ],
      detail: {
        keyIdea: 'Quy tắc chuyển vị tích: (AB)ᵀ = BᵀAᵀ.',
        steps: ['X (4×6) nhân W (6×3) hợp lệ vì chiều trong đều là 6.', 'Kết quả XW có kích thước 4×3.', 'Chuyển vị đổi hàng thành cột → 3×4.'],
        trap: 'Viết nhầm (AB)ᵀ = AᵀBᵀ sẽ không nhân được chiều.',
        readMore: { label: 'AI01 · Bài 1: Tensor & shape', href: '#/hp/ai01/bai/1' },
      },
    },
    {
      id: 'CD01-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 15,
      prompt: 'Tính độ tương đồng cosine giữa hai vector embedding q = (3, 0, 4) và d = (1, 2, 2). Làm tròn 3 chữ số thập phân (chấp nhận cả 0,733 hoặc phân số 11/15).',
      answer: 11 / 15,
      tol: 0.005,
      unit: '',
      sampleDisplay: '11/15 ≈ 0,733',
      detail: {
        keyIdea: 'cos(q, d) = (q · d) / (‖q‖₂ · ‖d‖₂).',
        steps: ['q · d = 3×1 + 0×2 + 4×2 = 11.', '‖q‖₂ = √(9 + 0 + 16) = 5.', '‖d‖₂ = √(1 + 4 + 4) = 3.', 'cos(q, d) = 11 / (5 × 3) = 11/15 ≈ 0,733.'],
        trap: 'Quên chia cho tích độ dài hai vector (nhầm dot product với cosine).',
        readMore: { label: 'AI01 · Bài 2: Tích vô hướng & embedding', href: '#/hp/ai01/bai/2' },
      },
    },
    {
      id: 'CD01-B02', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 10,
      prompt: 'Khi ma trận cập nhật trọng số ΔW ∈ ℝ^(1024×1024) được phân rã hạng thấp B·A với rank r = 8, số tham số cần huấn luyện giảm xấp xỉ bao nhiêu lần so với Full Fine-tune?',
      options: ['8 lần', '16 lần', '64 lần', '128 lần'],
      answer: 2,
      optionNotes: [
        'Quá thấp — mới chia một chiều r.',
        'Chưa đúng công thức d² / (2dr).',
        'Đúng: 1024² / (2 × 1024 × 8) = 1024 / 16 = 64 lần.',
        'Quên nhân 2 cho cả ma trận B và A.',
      ],
      detail: {
        keyIdea: 'Tỉ lệ nén LoRA trên ma trận vuông d×d là d / (2r).',
        steps: ['Full: 1024 × 1024 = 1.048.576 tham số.', 'LoRA r=8: 2 × 1024 × 8 = 16.384 tham số.', 'Tỉ lệ: 1.048.576 / 16.384 = 64 lần.'],
        trap: 'Chỉ đếm B (d×r) mà quên A (r×d).',
        readMore: { label: 'AI01 · Bài 3: SVD & LoRA', href: '#/hp/ai01/bai/3' },
      },
    },
    {
      id: 'CD01-C01', section: 'C', bloom: 'Vận dụng', type: 'number', points: 15,
      prompt: 'Một ma trận W có các giá trị suy biến (singular values) là σ = [4, 2, 1, 1]. Nếu chỉ giữ lại hạng r = 2 theo xấp xỉ SVD, tỷ lệ năng lượng (tổng σᵢ²) giữ lại được là bao nhiêu phần trăm? (nhập số, vd 90%)',
      answer: 90.9,
      tol: 1.0,
      unit: '%',
      sampleDisplay: '20/22 ≈ 90,9%',
      detail: {
        keyIdea: 'Năng lượng giữ lại = (Σᵢ₌₁ʳ σᵢ²) / (Σ σᵢ²).',
        steps: ['Bình phương σ: [16, 4, 1, 1]. Tổng = 22.', 'Giữ r = 2: 16 + 4 = 20.', 'Tỉ lệ = 20 / 22 ≈ 0,9091 = 90,9%.'],
        trap: 'Cộng trực tiếp σᵢ thay vì bình phương σᵢ².',
        readMore: { label: 'AI01 · Bài 3: SVD & xấp xỉ hạng thấp', href: '#/hp/ai01/bai/3' },
      },
    },
    {
      id: 'CD01-C02', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 15,
      prompt: 'Mệnh đề nào đúng khi so sánh trị riêng (eigenvalues) và giá trị suy biến (singular values)?',
      options: [
        'Mọi ma trận chữ nhật m×n đều có trị riêng thực',
        'Giá trị suy biến luôn ≥ 0 và tồn tại với mọi ma trận chữ nhật m×n',
        'Hai ma trận cùng trị riêng thì chắc chắn giống hệt nhau',
        'Trị riêng luôn bằng giá trị suy biến',
      ],
      answer: 1,
      optionNotes: [
        'Trị riêng chỉ định nghĩa cho ma trận vuông.',
        'Đúng: SVD tồn tại với mọi m×n và σᵢ = √λᵢ(AᵀA) ≥ 0.',
        'Phản ví dụ: ma trận đối xứng và xoay/đồng dạng.',
        'Chỉ đúng với ma trận đối xứng nửa xác định dương.',
      ],
      detail: {
        keyIdea: 'SVD tổng quát hơn phân rã trị riêng vì dùng được cho mọi ma trận chữ nhật.',
        steps: ['Xét ma trận dữ liệu N mẫu × d chiều (thường N ≠ d).', 'Không thể tìm trị riêng trực tiếp nhưng luôn tính được SVD.'],
        trap: 'Áp dụng khái niệm trị riêng cho ma trận trọng số chữ nhật trong mạng neural.',
        readMore: { label: 'AI01 · Bài 3: SVD', href: '#/hp/ai01/bai/3' },
      },
    },
    {
      id: 'CD01-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 35,
      prompt: 'Giải thích vì sao khi chuẩn hoá embedding (L2 norm = 1), bài toán tìm kiếm theo Cosine Similarity và khoảng cách Euclid L2 cho cùng một thứ tự xếp hạng Top-K. Hãy viết chứng minh ngắn gọn và nêu 1 trường hợp độ dài vector vẫn mang thông tin hữu ích.',
      rubric: [
        { label: 'Khai triển đúng ‖q − d‖² = ‖q‖² + ‖d‖² − 2(q·d)', points: 15 },
        { label: 'Suy ra khi ‖q‖ = ‖d‖ = 1 thì ‖q − d‖² = 2 − 2cos(q, d) (đồng biến nghịch)', points: 10 },
        { label: 'Nêu được ví dụ thực tế độ dài vector có ý nghĩa (vd: độ tự tin, tần suất/năng lượng feature)', points: 10 },
      ],
      guidance: 'Chứng minh đại số ngắn gọn, nhấn mạnh tính đơn điệu giảm của 2 − 2cosθ trên [-1, 1].',
      sampleAnswer: 'Ta có ‖q − d‖² = ‖q‖² + ‖d‖² − 2 q·d. Khi ‖q‖ = ‖d‖ = 1, biểu thức trở thành 2(1 − cos(q, d)). Vì vậy cực tiểu hoá khoảng cách Euclid tương đương cực đại hoá cosine similarity (và tích vô hướng). Tuy nhiên, trong một số hệ gợi ý hoặc biểu diễn xác suất/tần suất, chuẩn L2 lớn thể hiện mức độ phổ biến hoặc cường độ tín hiệu mạnh — nếu chuẩn hoá mù có thể làm mất tín hiệu đó.',
    },
  ],

  'cd-02': [
    {
      id: 'CD02-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 15,
      prompt: 'Trong thuật toán AdamW, vì sao tách riêng bước Weight Decay ra khỏi thành phần chia √vₜ lại tốt hơn L2 regularization trong Adam truyền thống?',
      options: [
        'Bỏ hẳn nhu cầu tính momentum',
        'Đảm bảo mọi tham số đều bị co theo đúng tỉ lệ cố định λ·η thay vì co ít ở hướng có gradient lớn',
        'Tăng tốc độ hội tụ bằng cách bỏ learning rate',
        'Giảm 50% VRAM trạng thái optimizer',
      ],
      answer: 1,
      optionNotes: [
        'AdamW vẫn giữ cả mₜ và vₜ.',
        'Đúng: decoupled weight decay không bị chuẩn hoá bởi √vₜ nên hiệu quả phạt đồng đều hơn.',
        'Vẫn cần learning rate η.',
        'Bộ nhớ vẫn lưu cả m và v.',
      ],
      detail: {
        keyIdea: 'L2 regularization và Weight Decay chỉ tương đương ở SGD thuần, không tương đương ở Adam.',
        steps: ['Trong Adam+L2, thành phần λθ bị chia bởi √vₜ.', 'Tham số có gradient lịch sử lớn bị co yếu hơn mong muốn.', 'AdamW áp dụng θ ← (1 − ηλ)θ rồi mới trừ bước thích nghi.'],
        trap: 'Tưởng rằng tham số `weight_decay` trong Adam và AdamW cho cùng kết quả.',
        readMore: { label: 'AI01 · Bài 8: Adam & AdamW', href: '#/hp/ai01/bai/8' },
      },
    },
    {
      id: 'CD02-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 20,
      prompt: 'Cho f(w) = (3w − 6)² + 5. Bắt đầu từ w₀ = 4 với learning rate η = 0,1. Sau đúng 1 bước Gradient Descent w₁ = w₀ − η·f′(w₀), giá trị w₁ bằng bao nhiêu?',
      answer: 0.4,
      tol: 0.01,
      unit: '',
      sampleDisplay: '0,4',
      detail: {
        keyIdea: 'Dùng chain rule: f′(w) = 2(3w − 6)·3 = 6(3w − 6).',
        steps: ['Tại w₀ = 4: f′(4) = 6 × (12 − 6) = 36.', 'Bước cập nhật: w₁ = 4 − 0,1 × 36 = 0,4.'],
        trap: 'Quên nhân hệ số trong 3 khi đạo hàm (3w − 6)² → ra nhầm w₁ = 2,8. Ở đây η = 0,1 hơi lớn nên vượt qua cực tiểu w* = 2!',
        readMore: { label: 'AI01 · Bài 7: Gradient Descent', href: '#/hp/ai01/bai/7' },
      },
    },
    {
      id: 'CD02-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Khi tính Softmax cho vector logits [1000, 1001, 1002] trực tiếp bằng `exp(x)`, kết quả lỗi NaN xảy ra vì lý do nào và cách khắc phục chuẩn là gì?',
      options: [
        'Tràn số trên (overflow → Inf / Inf = NaN); khắc phục bằng cách trừ max(x) trước khi gọi exp()',
        'Chia cho 0 vì tổng bằng 0; khắc phục bằng cộng thêm 1',
        'Do số 1002 là số chẵn; cần thêm nhiễu Gaussian',
        'Do float64 không đủ độ chính xác cho số 1000',
      ],
      answer: 0,
      optionNotes: [
        'Đúng: exp(1000) vượt giới hạn float32/float64 gây Inf/Inf = NaN; trừ max(x) giữ nguyên phân bố xác suất.',
        'exp(x) luôn > 0.',
        'Tính chẵn lẻ không liên quan.',
        'exp(1000) tràn ngay cả trên float64 (giới hạn ~exp(709)).',
      ],
      detail: {
        keyIdea: 'Tính bất biến dịch chuyển: softmax(x − c) = softmax(x).',
        steps: ['Chọn c = max(x) = 1002.', 'x − c = [-2, -1, 0], tất cả exp(xᵢ − c) ∈ (0, 1] hoàn toàn an toàn.'],
        trap: 'Gọi trực tiếp `torch.log(torch.softmax(x))` thay vì `F.log_softmax(x)` hoặc `F.cross_entropy`.',
        readMore: { label: 'AI01 · Bài 6: Cross-Entropy & ổn định số', href: '#/hp/ai01/bai/6' },
      },
    },
    {
      id: 'CD02-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 40,
      prompt: 'Bạn đang train một LLM sâu 32 tầng thì loss bất ngờ nhảy vọt thành NaN ở bước 1.450. Hãy nêu quy trình 4 bước chẩn đoán nhanh và 2 biện pháp phòng ngừa ổn định training.',
      rubric: [
        { label: 'Kiểm tra batch dữ liệu lỗi (token ID lạ, chuỗi toàn -100, mẫu outlier)', points: 15 },
        { label: 'Soi gradient norm trước clipping và logit scale / attention overflow ở FP16', points: 15 },
        { label: 'Biện pháp đúng: chuyển BF16, warmup LR + cosine, gradient clipping (max_norm=1.0), QK-Norm', points: 10 },
      ],
      guidance: 'Nên phân biệt rõ NaN do dữ liệu (batch bẩn) vs do số học (FP16 overflow / LR quá cao).',
      sampleAnswer: 'Bước 1: Lưu lại checkpoint & batch tại bước 1.449, kiểm tra input có chứa toàn nhãn ignore (-100) hay giá trị NaN. Bước 2: Log norm của gradient và activation từng tầng (tìm tầng đầu tiên phát sinh Inf/NaN). Bước 3: Thử tắt FP16 sang BF16 hoặc FP32 trên batch đó. Bước 4: Giảm LR hoặc tải lại checkpoint trước spike. Phòng ngừa: dùng BF16 (dải mũ rộng như FP32), thêm LR warmup dài hơn, clip grad norm = 1.0, và cân nhắc QK-Norm.',
    },
  ],

  'cd-03': [
    {
      id: 'CD03-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 15,
      prompt: 'Một ngân hàng có 200 giao dịch bị gắn cờ cảnh báo trong tuần, thống kê như bảng sau:\n\n• Giao dịch quốc tế: 18 gian lận, 62 hợp lệ (tổng 80)\n• Giao dịch nội địa: 12 gian lận, 108 hợp lệ (tổng 120)\n\nChọn ngẫu nhiên MỘT giao dịch gian lận, xác suất đó là giao dịch quốc tế là:',
      table: {
        headers: ['Loại giao dịch', 'Gian lận', 'Hợp lệ', 'Tổng'],
        rows: [
          ['Quốc tế', '18', '62', '80'],
          ['Nội địa', '12', '108', '120'],
          ['Tổng', '30', '170', '200'],
        ],
      },
      options: ['18 / 80 = 22,5%', '18 / 30 = 60%', '18 / 200 = 9%', '30 / 80 = 37,5%'],
      answer: 1,
      optionNotes: [
        'Đây là P(gian lận | quốc tế), bị ngược điều kiện.',
        'Đúng: không gian mẫu thu gọn về 30 giao dịch gian lận → 18/30 = 60%.',
        'Đây là xác suất đồng thời P(quốc tế ∩ gian lận).',
        'Nhầm tỉ số không có ý nghĩa.',
      ],
      detail: {
        keyIdea: 'Xác suất có điều kiện: P(A | B) = P(A ∩ B) / P(B).',
        steps: ['Điều kiện B = “giao dịch gian lận” có đúng 18 + 12 = 30 trường hợp.', 'Trong 30 ca đó, có 18 ca quốc tế → 18/30 = 0,6 = 60%.'],
        trap: 'Đọc nhầm hướng điều kiện (base-rate inversion).',
        readMore: { label: 'AI01 · Bài 11: Bayes & hiệu chuẩn', href: '#/hp/ai01/bai/11' },
      },
    },
    {
      id: 'CD03-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 25,
      prompt: 'Một bệnh hiếm có tỉ lệ mắc trong dân số là 1%. Bộ test AI có độ nhạy (sensitivity) 90% và tỉ lệ dương tính giả (false positive rate) 9%. Nếu một người ngẫu nhiên nhận kết quả DƯƠNG TÍNH, xác suất người đó thực sự mắc bệnh là bao nhiêu %? (làm tròn 1 chữ số thập phân)',
      answer: 9.2,
      tol: 0.4,
      unit: '%',
      sampleDisplay: '0,009 / 0,0981 ≈ 9,2%',
      detail: {
        keyIdea: 'Định lý Bayes — chống bẫy Base-Rate Fallacy.',
        steps: ['P(Dương | Bệnh)·P(Bệnh) = 0,90 × 0,01 = 0,009.', 'P(Dương | Khoẻ)·P(Khoẻ) = 0,09 × 0,99 = 0,0891.', 'Tổng P(Dương) = 0,009 + 0,0891 = 0,0981.', 'P(Bệnh | Dương) = 0,009 / 0,0981 ≈ 9,17% (≈ 9,2%).'],
        trap: 'Ngộ nhận độ nhạy 90% nghĩa là “dương tính thì 90% mắc bệnh”.',
        readMore: { label: 'AI01 · Bài 11: Ước lượng Bayes', href: '#/hp/ai01/bai/11' },
      },
    },
    {
      id: 'CD03-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Giả sử mỗi request tới API có xác suất lỗi độc lập là p = 0,02 (Poisson xấp xỉ cho 100 request). Xác suất có ÍT NHẤT 1 lỗi trong 100 request xấp xỉ bao nhiêu?',
      options: ['2%', '13,5%', '86,5%', '98%'],
      answer: 2,
      optionNotes: [
        'Đây là xác suất lỗi của đúng 1 request.',
        'Đây là e⁻² ≈ 13,5% — xác suất KHÔNG có lỗi nào.',
        'Đúng: λ = 100×0,02 = 2 → P(X ≥ 1) = 1 − e⁻² ≈ 86,5%.',
        'Sai công thức biến cố đối.',
      ],
      detail: {
        keyIdea: 'Dùng biến cố đối: P(≥ 1 lỗi) = 1 − P(0 lỗi) = 1 − (1 − p)ⁿ ≈ 1 − e^(−np).',
        steps: ['λ = n·p = 100 × 0,02 = 2.', 'P(0) = e⁻² ≈ 0,1353.', 'P(≥ 1) = 1 − 0,1353 ≈ 86,5%.'],
        trap: 'Quên lấy 1 trừ đi P(0 lỗi).',
      },
    },
    {
      id: 'CD03-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 35,
      prompt: 'Một hệ thống lọc gian lận có độ chính xác tổng thể (accuracy) 99,5% trên dữ liệu thật có tỉ lệ gian lận 0,5%. Vì sao con số 99,5% không chứng minh mô hình hữu ích, và cần đo thêm chỉ số nào?',
      rubric: [
        { label: 'Chỉ ra mô hình ngây thơ luôn dự đoán “hợp lệ” cũng đạt đúng 99,5% accuracy', points: 15 },
        { label: 'Đề xuất Precision, Recall, PR-AUC (không chỉ ROC-AUC) ở ngưỡng vận hành', points: 10 },
        { label: 'Gắn với chi phí kinh doanh: mất tiền do bỏ sót (FN) vs khó chịu khách hàng do khoá nhầm (FP)', points: 10 },
      ],
      guidance: 'Nêu rõ ma trận nhầm lẫn và lý do chi phí hai loại sai khác nhau.',
      sampleAnswer: 'Nếu tỉ lệ gian lận chỉ 0,5%, một hàm `return False` cứng đã đạt 99,5% accuracy nhưng Recall gian lận = 0%. Do đó phải theo dõi Precision (tỉ lệ khoá đúng), Recall (tỉ lệ bắt được gian lận), PR-AUC và tối ưu ngưỡng theo hàm chi phí kỳ vọng (thiệt hại mỗi giao dịch lọt vs chi phí kiểm tra/mất khách khi chặn nhầm).',
    },
  ],

  'cd-04': [
    {
      id: 'CD04-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 20,
      prompt: 'Trong kiểm định A/B, p-value = 0,03 được hiểu ĐÚNG như thế nào?',
      options: [
        'Có 97% xác suất phiên bản B thực sự tốt hơn A',
        'Có 3% xác suất giả thuyết H₀ đúng',
        'Nếu H₀ đúng (A và B không khác nhau), xác suất quan sát được độ lệch lớn như vậy hoặc hơn chỉ là 3%',
        'Phiên bản B chắc chắn tăng doanh thu thêm 3%',
      ],
      answer: 2,
      optionNotes: [
        'Sai bản chất tần suất của p-value.',
        'p-value không phải P(H₀ | dữ liệu).',
        'Đúng: p = P(dữ liệu cực đoan như vậy | H₀ đúng).',
        'p-value không đo effect size.',
      ],
      detail: {
        keyIdea: 'Luôn phân biệt ý nghĩa thống kê (p-value) và ý nghĩa thực tiễn (effect size).',
        steps: ['Với n cực lớn, khác biệt rất nhỏ (0,01%) vẫn cho p < 0,05 nhưng không đáng triển khai.'],
        trap: 'Đọc ngược điều kiện P(data | H₀) thành P(H₀ | data).',
        readMore: { label: 'AI12 · Bài 11: Khoảng tin cậy & A/B test', href: '#/hp/ai12/bai/11' },
      },
    },
    {
      id: 'CD04-B01', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 25,
      prompt: 'Một thử nghiệm A/B chia 50/50 nhưng sau 1 tuần nhánh A có 51.400 user còn nhánh B chỉ có 48.600 user (chi-square p < 0,0001). Bạn nên làm gì đầu tiên?',
      options: [
        'Đọc tiếp kết quả tỉ lệ chuyển đổi vì B vẫn có gần 50K user',
        'Dừng tin kết quả chuyển đổi và kiểm tra lỗi SRM (Sample Ratio Mismatch) ở bước chia bucket/log/bot',
        'Nhân thêm hệ số 51.4/48.6 vào metric của B',
        'Giảm ngưỡng α xuống 0,001 rồi ship luôn',
      ],
      answer: 1,
      optionNotes: [
        'Không thể tin kết luận nếu mẫu hai nhóm bị lệch ngẫu nhiên.',
        'Đúng: SRM là dấu hiệu đỏ của bug phân luồng, redirect hoặc mất log một phía.',
        'Không sửa được bias lựa chọn bằng nhân tỉ lệ.',
        'Thay α không sửa được dữ liệu hỏng.',
      ],
      detail: {
        keyIdea: 'Mọi báo cáo A/B phải kiểm tra SRM trước khi nhìn bất kỳ chỉ số kinh doanh nào.',
        steps: ['Tính kỳ vọng 50.000 vs 50.000.', 'Độ lệch ±1.400 quá lớn với n=100K (SE ≈ 158, z ≈ 8,8!).', 'Truy tìm bug app crash hoặc lỗi filter sự kiện ở nhánh B.'],
        trap: 'Vội ăn mừng khi thấy B tăng conversion do user chậm bị rớt mất.',
      },
    },
    {
      id: 'CD04-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Nhóm sản phẩm chạy kiểm định mỗi ngày liên tục trong 14 ngày và dừng ngay ở ngày thứ 6 khi thấy p = 0,04. Rủi ro lớn nhất của hành vi này là gì?',
      options: [
        'Tăng tỉ lệ âm tính giả (Type II)',
        'Peeking làm đội mạnh tỉ lệ dương tính giả (Type I) vượt xa mức 5% danh nghĩa',
        'Làm biến mất effect size',
        'Giảm chi phí server',
      ],
      answer: 1,
      optionNotes: [
        'Ngược chiều — peeking làm dễ báo thắng giả hơn.',
        'Đúng: nhìn lén liên tục và dừng sớm khi p < 0,05 đẩy false positive lên 20–30%.',
        'Effect size dễ bị phóng đại khi dừng sớm.',
        'Không liên quan.',
      ],
      detail: {
        keyIdea: 'Phải chốt trước cỡ mẫu (fixed horizon) hoặc dùng phương pháp sequential testing (alpha spending).',
        steps: ['Chạy đủ chu kỳ tuần để cân bằng hành vi thứ 2–CN và tránh peeking.'],
        trap: 'Kéo dài hoặc dừng sớm dựa trên p-value tạm thời.',
      },
    },
    {
      id: 'CD04-D01', section: 'D', bloom: 'Vận dụng cao', type: 'number', points: 30,
      prompt: 'Một bộ golden set có n = 200 câu hỏi. Prompt mới đạt đúng 88% (p = 0,88). Dùng công thức biên sai số 95% xấp xỉ ME = 1,96 × √(p(1−p)/n), giá trị ME (theo phần trăm, làm tròn 1 chữ số thập phân) là bao nhiêu?',
      answer: 4.5,
      tol: 0.25,
      unit: '%',
      sampleDisplay: '4,5%',
      detail: {
        keyIdea: 'Luôn kèm khoảng tin cậy khi so sánh 2 phiên bản prompt trên tập eval nhỏ.',
        steps: ['p(1−p) = 0,88 × 0,12 = 0,1056.', '0,1056 / 200 = 0,000528 → √0,000528 ≈ 0,02298.', 'ME = 1,96 × 0,02298 ≈ 0,0450 = 4,5%.'],
        trap: 'Tưởng 88% vs 86% trên 200 câu là “tốt hơn rõ rệt”, trong khi CI chồng lấn hoàn toàn!',
        readMore: { label: 'AI12 · Bài 11: Bootstrap CI', href: '#/hp/ai12/bai/11' },
      },
    },
  ],

  'cd-05': [
    {
      id: 'CD05-A01', section: 'A', bloom: 'Nhận biết', type: 'stdout', points: 20,
      prompt: 'Gõ đúng kết quả in ra màn hình của đoạn code Python sau:\n```python\nd = {"a": 1, "b": 2}\nd["c"] = 3\nd["a"] = 10\nprint(len(d), list(d.keys()))\n```',
      answer: "3 ['a', 'b', 'c']",
      detail: {
        keyIdea: 'Từ Python 3.7+, dict giữ nguyên thứ tự chèn lần đầu của key.',
        steps: ['Cập nhật lại giá trị của "a" không đổi vị trí của nó trong dict.', 'Có 3 khoá theo thứ tự: a, b, c.'],
        trap: 'Nghĩ rằng gán lại `d["a"] = 10` đẩy "a" xuống cuối.',
      },
    },
    {
      id: 'CD05-B01', section: 'B', bloom: 'Thông hiểu', type: 'stdout', points: 20,
      prompt: 'Đoạn code dưới đây dùng mutable default argument. Gõ đúng kết quả in ra:\n```python\ndef add(x, buf=[]):\n    buf.append(x)\n    return buf\n\nadd(1)\nprint(add(2))\n```',
      answer: '[1, 2]',
      detail: {
        keyIdea: 'Giá trị mặc định của hàm chỉ được khởi tạo MỘT lần khi định nghĩa hàm, không phải mỗi lần gọi.',
        steps: ['`add(1)` thêm 1 vào list mặc định → `[1]`.', '`add(2)` dùng lại đúng list đó → `[1, 2]`.'],
        trap: 'Cách sửa chuẩn luôn là `buf=None` rồi bên trong `if buf is None: buf = []`.',
      },
    },
    {
      id: 'CD05-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Vì sao khi xử lý file log 50 GB để đưa vào pipeline huấn luyện LLM, nên ưu tiên `generator` (`yield`) thay vì trả về `list`?',
      options: [
        'Generator tự động chạy song song trên 8 GPU',
        'Generator xử lý lười (lazy), chỉ giữ từng bản ghi hiện tại trong RAM (O(1) memory) thay vì nạp cả 50 GB',
        'List không chứa được chuỗi ký tự Unicode',
        'Generator luôn sắp xếp dữ liệu theo alphabet',
      ],
      answer: 1,
      optionNotes: [
        'Không tự song song hoá.',
        'Đúng: tránh tràn RAM (OOM) khi đọc dataset lớn.',
        'List hỗ trợ Unicode bình thường.',
        'Không sắp xếp.',
      ],
      detail: {
        keyIdea: 'Dùng streaming generator cho tác vụ ETL dữ liệu lớn.',
        steps: ['Mỗi lần gọi `next()` mới đọc và parse đúng 1 dòng log.'],
        trap: 'Gọi `list(gen)` ngay lập tức sẽ làm mất lợi ích tiết kiệm bộ nhớ.',
      },
    },
    {
      id: 'CD05-D01', section: 'D', bloom: 'Vận dụng cao', type: 'code', points: 35,
      prompt: 'Viết hàm Python `group_latency(rows)` nhận list tuple `(service, ms)` và trả về dict `{service: avg_ms}` (làm tròn 1 chữ số thập phân), chỉ dùng thư viện chuẩn.',
      rubric: [
        { label: 'Gom nhóm đúng bằng dict/defaultdict (lưu tổng và số đếm từng service)', points: 15 },
        { label: 'Xử lý an toàn danh sách rỗng hoặc giá trị ms lỗi (None/âm nếu nêu rõ)', points: 10 },
        { label: 'Tính đúng trung bình làm tròn 1 chữ số, độ phức tạp O(n)', points: 10 },
      ],
      guidance: 'Tránh tạo list con vô ích chỉ để gọi sum()/len() nếu có thể cộng dồn (total, count).',
      sampleAnswer: `from collections import defaultdict

def group_latency(rows):
    acc = defaultdict(lambda: [0.0, 0])
    for svc, ms in rows:
        if ms is None or ms < 0:
            continue
        acc[svc][0] += ms
        acc[svc][1] += 1
    return {svc: round(total / cnt, 1) for svc, (total, cnt) in acc.items()}`,
    },
  ],

  'cd-06': [
    {
      id: 'CD06-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 25,
      prompt: 'Trong pandas, điểm khác biệt giữa `.loc[0:2]` và `.iloc[0:2]` khi index là `[0, 1, 2, 3]` là gì?',
      options: [
        'Cả hai trả về đúng 2 dòng',
        '`.loc[0:2]` lấy cả mốc cuối (3 dòng: 0,1,2), còn `.iloc[0:2]` loại mốc cuối (2 dòng: 0,1)',
        '`.loc` chỉ chọn được cột chuỗi',
        '`.iloc` làm sửa trực tiếp dữ liệu gốc',
      ],
      answer: 1,
      optionNotes: [
        'Sai — `.loc` slicing bao gồm cả hai đầu.',
        'Đúng: label-based `.loc` inclusive, position-based `.iloc` exclusive ở đầu phải.',
        'Sai.',
        'Sai.',
      ],
      detail: {
        keyIdea: 'Nhớ nhanh: `.loc` theo NHÃN (lấy cả cuối), `.iloc` theo VỊ TRÍ (như slice Python thường).',
        steps: ['Kiểm tra số dòng trước khi chia train/val bằng `df.iloc`.'],
        trap: 'Tách tập dữ liệu bị trùng 1 dòng ranh giới giữa train và val khi dùng `.loc`.',
      },
    },
    {
      id: 'CD06-B01', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 25,
      prompt: 'Khi nối bảng `orders` (10.000 dòng) với bảng `users` bằng `orders.merge(users, on="user_id", how="left")`, số dòng tăng lên 10.420. Nguyên nhân là gì?',
      options: [
        'Hàm `left` luôn cộng thêm dòng thiếu',
        'Bảng `users` bị trùng lặp khoá `user_id`, tạo ra tích Đề-các (nhân bản đơn hàng)',
        'Pandas tự nội suy thêm dòng mới',
        'Kiểu dữ liệu ngày bị sai múi giờ',
      ],
      answer: 1,
      optionNotes: [
        '`left` giữ nguyên số dòng bảng trái nếu khoá bảng phải là duy nhất.',
        'Đúng: có thể chặn sớm bằng tham số `validate="many_to_one"`.',
        'Sai.',
        'Sai.',
      ],
      detail: {
        keyIdea: 'Luôn thêm `validate="many_to_one"` khi merge bảng giao dịch với bảng chiều (dimension).',
        steps: ['Khử trùng `users.drop_duplicates("user_id")` theo bản ghi mới nhất trước khi merge.'],
        trap: 'Nhân bản ngầm làm tổng doanh thu bị đội lên mà không có cảnh báo.',
      },
    },
    {
      id: 'CD06-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 20,
      prompt: 'Muốn tạo thêm cột `user_avg_spend` (giữ nguyên số dòng của bảng `orders`) bằng chi tiêu trung bình của từng user, phương thức nào sạch nhất?',
      options: [
        '`df.groupby("user_id")["amount"].agg("mean")`',
        '`df.groupby("user_id")["amount"].transform("mean")`',
        '`df.drop_duplicates("user_id")`',
        '`df.pivot_table(index="user_id")`',
      ],
      answer: 1,
      optionNotes: [
        '`agg` thu gọn số dòng theo số user.',
        'Đúng: `transform` giữ nguyên index & độ dài của DataFrame gốc.',
        'Làm mất dữ liệu đơn hàng.',
        'Thu gọn thành bảng tóm tắt.',
      ],
      detail: {
        keyIdea: '`agg` để gộp bảng; `transform` để broadcast thống kê nhóm ngược về từng dòng gốc.',
        steps: ['Chú ý data leakage: chỉ tính thống kê nhóm trên tập train khi làm feature ML.'],
      },
    },
    {
      id: 'CD06-D01', section: 'D', bloom: 'Vận dụng cao', type: 'code', points: 30,
      prompt: 'Viết hàm pandas `clean_orders(orders, users)` điền thiếu `amount` bằng trung vị (median), khử trùng `users` theo `user_id` mới nhất và left-join không làm nhân bản đơn hàng.',
      rubric: [
        { label: 'Điền missing `amount` bằng `median()`', points: 10 },
        { label: 'Sắp xếp & khử trùng `users` theo `user_id` (keep="last")', points: 10 },
        { label: 'Dùng `merge(..., how="left", validate="many_to_one")`', points: 10 },
      ],
      guidance: 'Nên `.copy()` để tránh SettingWithCopyWarning.',
      sampleAnswer: `def clean_orders(orders, users):
    df = orders.copy()
    df["amount"] = df["amount"].fillna(df["amount"].median())
    u = users.sort_values("updated_at").drop_duplicates("user_id", keep="last")
    return df.merge(u, on="user_id", how="left", validate="many_to_one")`,
    },
  ],

  'cd-07': [
    {
      id: 'CD07-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 25,
      prompt: 'Phép nhân từng phần tử (`a * b`) giữa hai mảng NumPy có shape `(16, 1, 64)` và `(8, 64)` cho ra shape nào?',
      options: ['Báo lỗi ValueError', '(16, 8, 64)', '(16, 1, 8, 64)', '(8, 64)'],
      answer: 1,
      optionNotes: [
        'Tương thích hoàn toàn theo broadcasting.',
        'Đúng: so từ phải sang trái: 64==64, 1 với 8→8, 16 giữ nguyên → (16, 8, 64).',
        'Sai số chiều.',
        'Không giữ chiều 16.',
      ],
      detail: {
        keyIdea: 'So shape từ phải sang trái: bằng nhau hoặc một bên bằng 1.',
        steps: ['(16, 1, 64) và (1, 8, 64) → (16, 8, 64).'],
        readMore: { label: 'AI01 · Bài 1: Broadcasting', href: '#/hp/ai01/bai/1' },
      },
    },
    {
      id: 'CD07-B01', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 25,
      prompt: 'Độ phức tạp thời gian của việc tìm K phần tử lớn nhất trong N phần tử bằng Min-Heap kích thước K là:',
      options: ['O(N · K)', 'O(N log K)', 'O(N²)', 'O(log N)'],
      answer: 1,
      optionNotes: [
        'Tệ hơn dùng heap.',
        'Đúng: duyệt N phần tử, mỗi lần push/pop heap kích thước K tốn O(log K).',
        'Sai.',
        'Chưa duyệt hết N phần tử.',
      ],
      detail: {
        keyIdea: 'Khi K ≪ N (vd lấy Top-10 từ 1 triệu tài liệu), O(N log K) nhanh và tiết kiệm RAM hơn sắp xếp toàn bộ O(N log N).',
        steps: ['Duy trì min-heap cỡ K; phần tử mới lớn hơn đỉnh heap thì thay thế.'],
      },
    },
    {
      id: 'CD07-C01', section: 'C', bloom: 'Vận dụng', type: 'stdout', points: 20,
      prompt: 'Gõ đúng kết quả in ra:\n```python\nimport numpy as np\na = np.arange(6).reshape(2, 3)\nprint(a.sum(axis=0).tolist())\n```',
      answer: '[3, 5, 7]',
      detail: {
        keyIdea: '`axis=0` gộp theo chiều hàng (xuống dưới), giữ lại chiều cột.',
        steps: ['Hàng 0: [0, 1, 2], Hàng 1: [3, 4, 5].', 'Cộng theo cột: [0+3, 1+4, 2+5] = [3, 5, 7].'],
        trap: 'Hay nhầm `axis=0` là cộng theo từng hàng.',
      },
    },
    {
      id: 'CD07-D01', section: 'D', bloom: 'Vận dụng cao', type: 'number', points: 30,
      prompt: 'Trong một ma trận ảnh/feature vector `a` có shape `(1000, 1000)` kiểu `float32` (4 byte). Mảng này chiếm bao nhiêu MB (theo 1 MB = 10⁶ byte)?',
      answer: 4,
      tol: 0.2,
      unit: 'MB',
      sampleDisplay: '4 MB',
      detail: {
        keyIdea: 'Bytes = tổng số phần tử × itemsize.',
        steps: ['1000 × 1000 = 1.000.000 phần tử.', '1.000.000 × 4 byte = 4.000.000 byte = 4 MB.'],
      },
    },
  ],

  'cd-08': [
    {
      id: 'CD08-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 20,
      prompt: 'Khác biệt đúng giữa `WHERE` và `HAVING` trong SQL là:',
      options: [
        '`WHERE` lọc dòng trước khi `GROUP BY`; `HAVING` lọc nhóm sau khi gộp aggregate',
        '`HAVING` chạy trước `WHERE`',
        'Hai mệnh đề giống hệt nhau về thứ tự thực thi',
        '`WHERE` dùng được `COUNT(*)` trực tiếp',
      ],
      answer: 0,
      optionNotes: [
        'Đúng: thứ tự SQL chuẩn là FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.',
        'Ngược thứ tự.',
        'Sai.',
        '`WHERE` không dùng aggregate function trực tiếp.',
      ],
      detail: {
        keyIdea: 'Lọc càng sớm ở `WHERE` càng tận dụng index và giảm dữ liệu cần gom nhóm.',
      },
    },
    {
      id: 'CD08-B01', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 25,
      prompt: 'Trong SQL, biểu thức `WHERE status != "failed"` sẽ xử lý các dòng có `status IS NULL` như thế nào?',
      options: [
        'Giữ lại vì NULL khác "failed"',
        'Loại bỏ vì so sánh với NULL trả về UNKNOWN (không phải TRUE)',
        'Chuyển NULL thành chuỗi rỗng',
        'Báo lỗi cú pháp SQL',
      ],
      answer: 1,
      optionNotes: [
        'Bẫy kinh điển của logic 3 giá trị SQL.',
        'Đúng: phải viết `status != "failed" OR status IS NULL`.',
        'Sai.',
        'Cú pháp vẫn hợp lệ.',
      ],
      detail: {
        keyIdea: 'SQL dùng logic 3 giá trị (TRUE / FALSE / UNKNOWN); `WHERE` chỉ giữ dòng TRUE.',
      },
    },
    {
      id: 'CD08-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Muốn lấy ĐÚNG bản ghi đơn hàng mới nhất của mỗi khách hàng (không bị nhân đôi khi trùng timestamp), Window Function nào phù hợp nhất?',
      options: [
        '`RANK() OVER (...) = 1`',
        '`ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC, order_id DESC) = 1`',
        '`SUM() OVER (...)`',
        '`LAG() OVER (...)`',
      ],
      answer: 1,
      optionNotes: [
        'Nếu 2 đơn trùng `created_at`, `RANK()` trả về cả 2 dòng hạng 1.',
        'Đúng: `ROW_NUMBER()` kèm tie-breaker `order_id DESC` luôn chọn duy nhất 1 dòng.',
        'Sai chức năng.',
        'Lấy giá trị dòng trước đó.',
      ],
      detail: {
        keyIdea: 'Luôn thêm khoá chính làm tiêu chí phụ trong `ORDER BY` của `ROW_NUMBER()` để kết quả tất định.',
      },
    },
    {
      id: 'CD08-D01', section: 'D', bloom: 'Vận dụng cao', type: 'code', points: 30,
      prompt: 'Viết câu SQL dùng CTE + Window Function để tính tỉ lệ tăng trưởng doanh thu ngày hôm nay so với ngày hôm trước cho bảng `daily_rev(day, revenue)`.',
      rubric: [
        { label: 'Dùng `LAG(revenue) OVER (ORDER BY day)` lấy doanh thu hôm trước', points: 15 },
        { label: 'Tránh chia cho 0 bằng `NULLIF(prev_rev, 0)`', points: 10 },
        { label: 'Trình bày CTE sạch, đặt tên alias rõ ràng', points: 5 },
      ],
      guidance: 'Nhớ xử lý ngày đầu tiên khi `prev_rev IS NULL`.',
      sampleAnswer: `WITH t AS (
  SELECT day, revenue,
         LAG(revenue) OVER (ORDER BY day) AS prev_rev
  FROM daily_rev
)
SELECT day, revenue, prev_rev,
       ROUND((revenue - prev_rev) * 100.0 / NULLIF(prev_rev, 0), 2) AS growth_pct
FROM t
ORDER BY day;`,
    },
  ],

  'cd-09': [
    {
      id: 'CD09-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 20,
      prompt: 'Lỗi “Data Leakage” nào sau đây phổ biến nhất khi tiền xử lý dữ liệu chuỗi thời gian?',
      options: [
        'Fit bộ chuẩn hoá `StandardScaler` trên TOÀN BỘ dữ liệu rồi mới chia train/test',
        'Lưu model ở định dạng ONNX',
        'Dùng Random Seed cố định',
        'Tách validation theo mốc thời gian',
      ],
      answer: 0,
      optionNotes: [
        'Đúng: mean/std của tập test đã rò rỉ ngược vào quá trình huấn luyện.',
        'Không gây leakage.',
        'Tốt cho tái lập.',
        'Cách làm đúng cho time-series.',
      ],
      detail: {
        keyIdea: 'Mọi transform có học thống kê (scaler, imputer, TF-IDF, target encoder) chỉ được `.fit()` trên tập train.',
      },
    },
    {
      id: 'CD09-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 25,
      prompt: 'Một mô hình phân loại có TP = 40, FP = 10, FN = 40. Hãy tính điểm F1 (tính bằng phần trăm hoặc số thập phân 0..1, làm tròn 2 chữ số — vd 0,62 hoặc 62%).',
      answer: 0.615,
      tol: 0.02,
      unit: '',
      sampleDisplay: '80 / 130 ≈ 0,62',
      detail: {
        keyIdea: 'F1 = 2·TP / (2·TP + FP + FN) = trung bình điều hoà của Precision & Recall.',
        steps: ['Precision = 40 / 50 = 0,8.', 'Recall = 40 / 80 = 0,5.', 'F1 = 2×40 / (80+10+40) = 80/130 ≈ 0,615.'],
        trap: 'Lấy trung bình cộng (0,8 + 0,5)/2 = 0,65 thay vì trung bình điều hoà.',
      },
    },
    {
      id: 'CD09-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Trên bài toán mất cân bằng lớp nặng (1% lớp dương), vì sao đường cong PR-AUC đáng tin hơn ROC-AUC?',
      options: [
        'ROC-AUC không dùng TP',
        'ROC-AUC dựa vào FPR = FP/(FP+TN); khi TN khổng lồ, hàng nghìn báo động giả vẫn làm FPR rất nhỏ và điểm ROC-AUC đẹp ảo',
        'PR-AUC luôn bằng 1',
        'ROC-AUC chỉ dùng cho hồi quy',
      ],
      answer: 1,
      optionNotes: [
        'ROC có dùng TPR = TP/(TP+FN).',
        'Đúng: PR-AUC tập trung trực tiếp vào Precision/Recall của lớp dương hiếm.',
        'Sai.',
        'Sai.',
      ],
      detail: {
        keyIdea: 'Lớp dương càng hiếm thì càng phải nhìn Precision–Recall.',
      },
    },
    {
      id: 'CD09-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 30,
      prompt: 'Một mô hình dự đoán khách rời bỏ (churn) đạt F1 = 0,78 trên tập random split nhưng rớt xuống 0,51 khi chạy thật. Hãy nêu 3 nguyên nhân gốc rễ cần kiểm tra ngay.',
      rubric: [
        { label: 'Kiểm tra chia sai theo thời gian (future leakage / feature chỉ có sau khi churn)', points: 10 },
        { label: 'Kiểm tra cùng 1 user xuất hiện cả ở train lẫn test (entity leakage)', points: 10 },
        { label: 'Kiểm tra distribution shift / thiếu calibration ở production', points: 10 },
      ],
      guidance: 'Đi theo thứ tự từ bug dữ liệu/split trước khi nghĩ tới đổi kiến trúc mô hình.',
      sampleAnswer: '1) Target/future leakage (ví dụ cột “lý do đóng tài khoản” hoặc thống kê 30 ngày sau). 2) Random split làm dữ liệu của cùng khách hàng lọt sang cả train và test thay vì Group/Time split. 3) Dịch chuyển phân phối (concept/covariate drift) giữa dữ liệu lịch sử và tập khách hàng mới.',
    },
  ],

  'cd-10': [
    {
      id: 'CD10-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 15,
      prompt: 'Thành phần nào trong pipeline RAG giúp khắc phục điểm yếu “tìm không ra mã lỗi chính xác ERR_4091” của Vector Search thuần?',
      options: [
        'Tăng temperature lên 1,2',
        'Kết hợp BM25 với Dense Embedding qua RRF (Hybrid Search)',
        'Xoá bớt 50% tài liệu',
        'Tắt system prompt',
      ],
      answer: 1,
      optionNotes: [
        'Temperature chỉ ảnh hưởng bước sinh text.',
        'Đúng: BM25 khớp chính xác token hiếm, Dense bắt đồng nghĩa, RRF gộp theo thứ hạng.',
        'Làm giảm Recall.',
        'Không liên quan.',
      ],
      detail: {
        keyIdea: 'Hybrid Search (BM25 + Dense + RRF) là baseline bắt buộc cho RAG kỹ thuật/doanh nghiệp.',
        readMore: { label: 'AI09 · Bài 5: Hybrid Search & RRF', href: '#/hp/ai09/bai/5' },
      },
    },
    {
      id: 'CD10-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 20,
      prompt: 'Một tài liệu dài 4.000 token được cắt thành các chunk kích thước 500 token với phần chồng lấn (overlap) 100 token (bước nhảy stride = 400 token). Số chunk cần tạo là bao nhiêu? (làm tròn lên khi còn phần dư)',
      answer: 10,
      tol: 0.5,
      unit: 'chunk',
      sampleDisplay: '10 chunk',
      detail: {
        keyIdea: 'Mỗi bước trượt tiến thêm stride = chunk_size − overlap.',
        steps: ['stride = 500 − 100 = 400 token.', 'Chunk 1: [0..500], ..., Chunk 9: [3200..3700], Chunk 10: [3600..4000]. Tổng = 10 chunk.'],
        trap: 'Chia thẳng 4000 / 500 = 8 mà quên trừ phần overlap.',
      },
    },
    {
      id: 'CD10-C01', section: 'C', bloom: 'Vận dụng', type: 'number', points: 25,
      prompt: 'Kết quả Top-5 tài liệu truy xuất cho 4 câu hỏi có vị trí tài liệu đúng ĐẦU TIÊN lần lượt là: hạng 1, hạng 2, hạng 4, và không tìm thấy (miss). Tính MRR@5 (làm tròn 3 chữ số thập phân).',
      answer: 0.438,
      tol: 0.008,
      unit: '',
      sampleDisplay: '(1 + 0,5 + 0,25 + 0)/4 ≈ 0,438',
      detail: {
        keyIdea: 'MRR = (1/N) × Σ (1 / rank_đầu_tiên_đúng), miss tính là 0.',
        steps: ['Reciprocal ranks: 1/1 = 1, 1/2 = 0,5, 1/4 = 0,25, miss = 0.', 'Tổng = 1,75 → MRR@5 = 1,75 / 4 = 0,4375 ≈ 0,438.'],
        trap: 'Loại câu miss khỏi mẫu số làm điểm MRR bị thổi phồng.',
        readMore: { label: 'AI09 · Bài 12: Recall@K, MRR, NDCG', href: '#/hp/ai09/bai/12' },
      },
    },
    {
      id: 'CD10-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 40,
      prompt: 'Thiết kế các cơ chế an toàn cho AI Agent chăm sóc khách hàng được cấp 5 tool: `get_order`, `search_policy`, `issue_voucher`, `refund_payment`, `send_email`. Nêu rõ: (1) dừng vòng lặp, (2) phân quyền & HITL, (3) chống indirect prompt injection, (4) metric đánh giá.',
      rubric: [
        { label: 'Đặt giới hạn max_steps, timeout và token budget chống lặp vô hạn', points: 10 },
        { label: 'Phân loại tool đọc/ghi; bắt buộc HITL duyệt `refund_payment` vượt ngưỡng tiền', points: 10 },
        { label: 'Phòng thủ injection: tách dữ liệu tài liệu khỏi chỉ dẫn hệ thống, validate schema args', points: 10 },
        { label: 'Metric đo: task success rate, policy violation rate, chi phí/phiên, escalation rate', points: 10 },
      ],
      guidance: 'Gắn cụ thể với từng tên tool thay vì nói lý thuyết chung chung.',
      sampleAnswer: '1) Giới hạn `max_steps = 6`, timeout mỗi tool 5s, phát hiện lặp cùng (tool, args) thì dừng chuyển nhân viên. 2) `get_order`, `search_policy` tự động; `issue_voucher` dưới hạn mức nhỏ tự chạy kèm audit log; `refund_payment` > 200K và `send_email` ra ngoài phải đi qua checkpoint HITL duyệt. 3) Bọc kết quả `search_policy`/nội dung ticket bằng delimiter dữ liệu, enforce JSON schema & kiểm tra `order_id` thuộc đúng user hiện tại. 4) Theo dõi success rate, tỉ lệ hoàn tiền sai, ASR injection và p95 chi phí mỗi ticket.',
    },
  ],

  'cd-11': [
    {
      id: 'CD11-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 20,
      prompt: 'Chỉ số TTFT (Time To First Token) phản ánh trực tiếp pha tính toán nào của mô hình LLM?',
      options: ['Pha Prefill (xử lý prompt đầu vào)', 'Tốc độ tải trang CSS', 'Dung lượng ổ đĩa SSD', 'Thời gian train LoRA'],
      answer: 0,
      optionNotes: [
        'Đúng: TTFT gồm thời gian hàng đợi + prefill prompt để sinh token đầu tiên.',
        'Sai.',
        'Sai.',
        'Sai.',
      ],
      detail: {
        keyIdea: 'Tách bạch TTFT (prefill, compute-bound) với ITL/TPOT (decode, memory-bound).',
        readMore: { label: 'AI11 · Bài 1 & 2: Roofline, TTFT & ITL', href: '#/hp/ai11/bai/1' },
      },
    },
    {
      id: 'CD11-B01', section: 'B', bloom: 'Thông hiểu', type: 'number', points: 25,
      prompt: 'Một dịch vụ LLM phục vụ trung bình Peak_QPS = 40 req/s, mỗi câu trả lời streaming giữ kết nối trung bình W = 3,5 giây. Theo định luật Little (L = λ × W), hệ thống cần giữ đồng thời khoảng bao nhiêu kết nối SSE mở?',
      answer: 140,
      tol: 2,
      unit: 'kết nối',
      sampleDisplay: '140 kết nối',
      detail: {
        keyIdea: 'Định luật Little giúp tính concurrency thực tế cho streaming server & GPU batch.',
        steps: ['L = λ × W = 40 × 3,5 = 140 kết nối mở đồng thời.'],
        trap: 'Cấu hình max concurrent connection của gateway/nginx quá thấp dù CPU/GPU vẫn rảnh.',
        readMore: { label: 'AI15 · Bài 2: Ước lượng tải', href: '#/hp/ai15/bai/2' },
      },
    },
    {
      id: 'CD11-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 25,
      prompt: 'Trước khi nâng cấp model v2 lên 100% người dùng production, chiến lược triển khai nào ít rủi ro nhất?',
      options: [
        'Đổi trực tiếp biến môi trường vào giờ cao điểm',
        'Chạy Eval Gate trên golden set → Shadow test → Canary 5% → theo dõi SLO/drift → Rollback nhanh nếu xấu đi',
        'Xoá ngay model v1 để tiết kiệm ổ đĩa',
        'Không cần theo dõi chi phí token',
      ],
      answer: 1,
      optionNotes: [
        'Rất dễ gây sự cố diện rộng.',
        'Đúng: kiểm chứng cả định lượng offline lẫn traffic thật theo từng nấc.',
        'Không có đường rollback.',
        'Dễ vượt ngân sách đột ngột.',
      ],
      detail: {
        keyIdea: 'Mọi thay đổi model/prompt/retriever đều cần eval gate và kế hoạch rollback tính bằng giây.',
      },
    },
    {
      id: 'CD11-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 30,
      prompt: 'Hệ thống RAG của bạn đang tốn $12.000/tháng tiền LLM API và p95 TTFT vượt 2,8 giây. Hãy đề xuất 3 giải pháp kiến trúc tối ưu chi phí + độ trễ và nêu rõ đánh đổi (trade-off) của từng giải pháp.',
      rubric: [
        { label: 'Đề xuất Prefix/KV + Exact Cache (giảm prefill & TTFT, trade-off: cần routing & TTL)', points: 10 },
        { label: 'Đề xuất Model Routing/Distillation cho câu dễ (giảm chi phí lớn, trade-off: sai số phân loại router)', points: 10 },
        { label: 'Đề xuất cắt gọn chunk/rerank chặt hơn (giảm input token, trade-off: rủi ro giảm Recall nếu cắt quá tay)', points: 10 },
      ],
      guidance: 'Mỗi giải pháp phải đi kèm tác động dự kiến VÀ rủi ro/trade-off.',
      sampleAnswer: '1) Prefix Caching + Exact Cache: đưa system prompt tĩnh lên đầu, cắt TTFT & chi phí prefill (đánh đổi: cần quản lý TTL và phân vùng ACL). 2) Model Routing: dùng classifier nhỏ chuyển 60–70% câu FAQ/JSON sang model nhỏ giá 1/10 (đánh đổi: thêm ~15 ms và có thể chọn nhầm câu khó nếu threshold kém). 3) Rerank & nén context từ Top-15 xuống Top-5 sạch nhất (đánh đổi: phải theo dõi sát Recall@5 và Faithfulness).',
    },
  ],

  'cd-12': [
    {
      id: 'CD12-A01', section: 'A', bloom: 'Nhận biết', type: 'mcq', points: 25,
      prompt: 'Trong buổi họp review mô hình tín dụng, một kỹ sư trẻ chỉ ra chênh lệch tỉ lệ từ chối giữa hai nhóm tuổi. Quản lý đáp: “Bạn mới ra trường 4 tháng nên nhận xét này chưa đáng tin.” Câu đáp trên mắc ngụy biện logic nào?',
      options: ['Trượt dốc (slippery slope)', 'Người rơm (straw man)', 'Công kích cá nhân (ad hominem)', 'Tương quan giả (false cause)'],
      answer: 2,
      optionNotes: [
        'Không dựng chuỗi hậu quả phóng đại.',
        'Không bóp méo luận điểm.',
        'Đúng: bác bỏ lập luận dựa trên thân phận người nói thay vì bằng chứng số liệu.',
        'Không suy luận nhân quả.',
      ],
      detail: {
        keyIdea: 'Luôn kiểm tra mệnh đề dựa trên dữ liệu và lập luận, không dựa trên thâm niên người phát biểu.',
      },
    },
    {
      id: 'CD12-B01', section: 'B', bloom: 'Thông hiểu', type: 'mcq', points: 25,
      prompt: 'Mệnh đề phủ định của “Mọi mô hình AI triển khai đều được đánh giá an toàn VÀ có giám sát con người” (theo luật De Morgan) là:',
      options: [
        'Mọi mô hình đều không được đánh giá an toàn và không có giám sát',
        'Tồn tại ít nhất một mô hình chưa được đánh giá an toàn HOẶC không có giám sát con người',
        'Mọi mô hình đều chưa được đánh giá an toàn hoặc có giám sát',
        'Không có mô hình nào đạt chuẩn',
      ],
      answer: 1,
      optionNotes: [
        'Sai cả lượng từ lẫn phép nối.',
        'Đúng: ¬(∀x, A(x) ∧ B(x)) ≡ ∃x, (¬A(x) ∨ ¬B(x)).',
        'Sai lượng từ.',
        'Quá mạnh.',
      ],
      detail: {
        keyIdea: 'Luật De Morgan: phủ định ∀ thành ∃, phủ định ∧ thành ∨.',
      },
    },
    {
      id: 'CD12-C01', section: 'C', bloom: 'Vận dụng', type: 'mcq', points: 20,
      prompt: 'Theo phân loại rủi ro của EU AI Act và nguyên tắc quản trị AI hiện đại, hệ thống AI tự động sàng lọc & loại hồ sơ tuyển dụng nhân sự (CV screening) thuộc nhóm rủi ro nào?',
      options: ['Rủi ro tối thiểu (Minimal risk)', 'Rủi ro cao (High-risk) — bắt buộc đánh giá tác động, log kiểm toán và giám sát con người', 'Không chịu bất kỳ quy định nào', 'Chỉ cần thông báo cookie'],
      answer: 1,
      optionNotes: [
        'Chỉ phù hợp cho bộ lọc spam/game đơn giản.',
        'Đúng: tuyển dụng ảnh hưởng trực tiếp tới cơ hội nghề nghiệp và quyền con người.',
        'Sai.',
        'Không đủ.',
      ],
      detail: {
        keyIdea: 'Các lĩnh vực ảnh hưởng lớn tới quyền con người (y tế, tín dụng, tuyển dụng, tư pháp) đòi hỏi human oversight và khả năng giải trình.',
      },
    },
    {
      id: 'CD12-D01', section: 'D', bloom: 'Vận dụng cao', type: 'essay', points: 30,
      prompt: 'Trợ lý RAG tư vấn thuốc của bệnh viện đang có tỉ lệ bịa liều lượng (hallucination) 4,5%, nhưng ban lãnh đạo muốn mở công khai ngay ngày mai để kịp họp báo. Với vai trò kỹ sư phụ trách, bạn sẽ phản biện và đề xuất phương án xử lý ra sao?',
      rubric: [
        { label: 'Chặn phát hành rộng (No-Go) với lý do an toàn bệnh nhân & rủi ro pháp lý/uy tín', points: 10 },
        { label: 'Đề xuất phương án giảm phạm vi an toàn: chỉ chạy nội bộ cho bác sĩ (HITL) làm công cụ tra cứu có citation', points: 10 },
        { label: 'Đặt ngưỡng exit criteria rõ ràng (groundedness, từ chối câu thiếu nguồn, red-team chuyên môn) trước khi mở lại', points: 10 },
      ],
      guidance: 'Thể hiện tinh thần trách nhiệm kỹ sư kèm giải pháp thay thế thực tế thay vì chỉ nói “không”.',
      sampleAnswer: '1) Đưa bằng chứng định lượng: 4,5% nghĩa là cứ 100 bệnh nhân có 4–5 người nhận liều sai — rủi ro sức khoẻ nghiêm trọng và thiệt hại uy tín lớn hơn nhiều so với lùi họp báo. 2) Đề xuất phương án an toàn: chỉ giới thiệu bản thử nghiệm có bác sĩ duyệt (Human-in-the-loop), bắt buộc hiện nguồn trích dẫn nguyên văn và từ chối trả lời về liều dùng chưa có xác nhận. 3) Chốt tiêu chí mở rộng: kiểm định chuyên khoa, 0 lỗi liều lượng nghiêm trọng trên tập red-team và có cơ chế thu hồi tức thì.',
    },
  ],
};

// ===== Bộ đọc đáp án thông minh (hỗ trợ dấu phẩy/chấm, phân số 1/4, phần trăm 25%) =====
export function parseSmartNumber(raw) {
  if (typeof raw !== 'string') return { valid: false, value: NaN, display: '' };
  const s = raw.trim().replace(/\s+/g, '');
  if (!s) return { valid: false, value: NaN, display: '' };

  let isPct = false;
  let core = s;
  if (core.endsWith('%')) {
    isPct = true;
    core = core.slice(0, -1);
  }

  let val = NaN;
  if (core.includes('/')) {
    const parts = core.split('/');
    if (parts.length === 2) {
      const a = Number(parts[0].replace(',', '.'));
      const b = Number(parts[1].replace(',', '.'));
      if (Number.isFinite(a) && Number.isFinite(b) && b !== 0) val = a / b;
    }
  } else {
    val = Number(core.replace(',', '.'));
  }

  if (!Number.isFinite(val)) return { valid: false, value: NaN, display: 'không hợp lệ' };
  const display = isPct
    ? `${val.toLocaleString('vi-VN', { maximumFractionDigits: 4 })}%`
    : val.toLocaleString('vi-VN', { maximumFractionDigits: 4 });
  return { valid: true, value: val, isPct, display };
}

export function checkSmartNumber(raw, q) {
  const parsed = parseSmartNumber(raw);
  if (!parsed.valid) return false;
  const target = q.answer;
  // Hỗ trợ cả người dùng nhập 0,62 hoặc 62% khi đáp án nằm trong [0,1]
  if (parsed.isPct && q.unit !== '%' && target >= 0 && target <= 1) {
    return Math.abs(parsed.value / 100 - target) <= (q.tol || 0.02);
  }
  if (!parsed.isPct && q.unit === '%' && parsed.value >= 0 && parsed.value <= 1 && target > 1) {
    return Math.abs(parsed.value * 100 - target) <= (q.tol || 1);
  }
  return Math.abs(parsed.value - target) <= (q.tol || 0.02);
}

export function checkStdoutAnswer(raw, expected) {
  const norm = (str) => String(str || '').trim().replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ');
  return norm(raw) === norm(expected);
}

// ===== Mã đề xác định (Deterministic Shuffle) =====
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  let x = (seed >>> 0) || 123456;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getExamMeta(examId) {
  return [...DGNL_EXAMS, ...CD_EXAMS].find((e) => e.id === examId) || null;
}

export function findExamByCode(rawCode) {
  const clean = String(rawCode || '').trim().toUpperCase();
  if (!clean) return null;
  const match = clean.match(/(DGNL0[1-6]|CD(?:0[1-9]|1[0-2]))-(\d{4})$/);
  if (!match) return null;
  const targetCode = match[1];
  const meta = [...DGNL_EXAMS, ...CD_EXAMS].find((e) => e.code === targetCode);
  return meta ? { examId: meta.id, code: clean, seedSuffix: match[2] } : null;
}

export function makeExamCode(userName, examMeta, seedSuffix) {
  const prefix = (userName || 'HOCVIEN').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10) || 'HOCVIEN';
  const suffix = seedSuffix || String(Math.floor(1000 + Math.random() * 9000));
  return `${prefix}-${examMeta.code}-${suffix}`;
}

const SECTION_LABELS = {
  cd: { A: 'Phần A — Nhận biết', B: 'Phần B — Thông hiểu', C: 'Phần C — Vận dụng', D: 'Phần D — Vận dụng cao' },
  dgnl: { A: 'Module A — Toán & Định lượng', B: 'Module B — Lập trình & Dữ liệu', C: 'Module C — AI & Sản phẩm AI', D: 'Module D — Logic, Đạo đức & Hành vi' },
};

export function buildExamAttempt(examId, code) {
  const meta = getExamMeta(examId) || CD_EXAMS[0];
  const isDgnl = examId.startsWith('dgnl-');
  const isPrintOrder = /-0000$/.test(code || '');
  const rng = makeRng(hashStr(code || meta.code));

  let rawSections = [];
  if (isDgnl) {
    // Gom câu từ các CĐ tương ứng cho 4 Module A–D (mỗi module 3 câu đặc trưng: 12 câu tổng cộng)
    const modOrder = ['A', 'B', 'C', 'D'];
    const usedIds = new Set();
    for (const sec of modOrder) {
      const cds = meta.sourceCds[sec] || [];
      const pool = cds.flatMap((cid) => (CD_QUESTIONS[cid] || []).map((q) => ({ ...q, section: sec })));
      const ordered = isPrintOrder ? pool : shuffleWithRng(pool, rng);
      // Ưu tiên đủ dạng bài (MCQ + số/code + tối đa 1 essay ở Module D/C)
      const picked = [];
      for (const q of ordered) {
        if (picked.length >= 3) break;
        if (usedIds.has(q.id)) continue;
        if (q.type === 'essay' || q.type === 'code') {
          if (sec === 'A' || picked.some((p) => p.type === 'essay' || p.type === 'code')) continue;
        }
        usedIds.add(q.id);
        picked.push(q);
      }
      // Chuẩn hoá điểm ~25đ mỗi module → tổng 100đ
      const rawTotal = picked.reduce((a, b) => a + b.points, 0) || 1;
      picked.forEach((q, idx) => {
        const pts = idx === picked.length - 1
          ? Math.max(1, Number((25 - picked.slice(0, -1).reduce((s, x) => s + x._normPts, 0)).toFixed(2)))
          : Number(((q.points / rawTotal) * 25).toFixed(2));
        q._normPts = pts;
        // Điểm rubric phải quy đổi cùng tỉ lệ, nếu không tổng sẽ vượt 100
        if (q.rubric) {
          const scale = pts / q.points;
          q.rubric = q.rubric.map((r) => ({ ...r, points: r.points * scale }));
        }
        q.points = pts;
      });
      rawSections.push({ key: sec, title: SECTION_LABELS.dgnl[sec], questions: picked });
    }
  } else {
    const list = (CD_QUESTIONS[meta.id] || []).map((q) => ({ ...q }));
    const keys = ['A', 'B', 'C', 'D'];
    rawSections = keys.map((sec) => {
      const qs = list.filter((q) => q.section === sec);
      return {
        key: sec,
        title: SECTION_LABELS.cd[sec],
        questions: isPrintOrder ? qs : shuffleWithRng(qs, rng),
      };
    }).filter((s) => s.questions.length > 0);
  }

  // Trộn thứ tự phương án A/B/C/D xác định theo mã đề (trừ bản in -0000)
  let globalIndex = 1;
  const sections = rawSections.map((sec) => ({
    ...sec,
    questions: sec.questions.map((q) => {
      const item = { ...q, index: globalIndex };
      globalIndex += 1;
      if (item.type === 'mcq') {
        const indices = [0, 1, 2, 3];
        const perm = isPrintOrder ? indices : shuffleWithRng(indices, rng);
        item.origAnswer = item.answer;
        item.options = perm.map((oldIdx) => q.options[oldIdx]);
        item.optionNotes = q.optionNotes ? perm.map((oldIdx) => q.optionNotes[oldIdx]) : null;
        item.answer = perm.indexOf(q.answer);
      }
      return item;
    }),
  }));

  const allQuestions = sections.flatMap((s) => s.questions);
  return { meta, isDgnl, code, isPrintOrder, sections, allQuestions };
}
