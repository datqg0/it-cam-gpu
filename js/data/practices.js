// Chi tiết bài thực hành + sơ đồ kiến trúc SVG + các bước làm từng bước
import { getModule } from './curriculum.js';

function makeFlowSvg(nodes, accent = '#2563eb') {
  const w = 720;
  const h = 112;
  const count = nodes.length;
  const boxW = Math.min(148, (w - 40 - (count - 1) * 34) / count);
  const totalW = count * boxW + (count - 1) * 34;
  const startX = (w - totalW) / 2;

  const shapes = nodes.map((label, idx) => {
    const x = startX + idx * (boxW + 34);
    const arrow = idx < count - 1
      ? `<line x1="${x + boxW + 2}" y1="56" x2="${x + boxW + 26}" y2="56" stroke="#9db7e3" stroke-width="3" stroke-linecap="round"/>
         <polygon points="${x + boxW + 23},50 ${x + boxW + 32},56 ${x + boxW + 23},62" fill="${accent}"/>`
      : '';
    const fill = idx === count - 1 ? '#0f172a' : '#f5f9ff';
    const stroke = idx === count - 1 ? '#0f172a' : '#9db7e3';
    const textFill = idx === count - 1 ? '#fcd34d' : '#0f172a';
    const lines = label.split('\n');
    const textEl = lines.length > 1
      ? `<text x="${x + boxW / 2}" y="49" text-anchor="middle" fill="${textFill}" font-family="Be Vietnam Pro, sans-serif" font-size="12.5" font-weight="700">${lines[0]}</text>
         <text x="${x + boxW / 2}" y="67" text-anchor="middle" fill="${idx === count - 1 ? '#e2e8f0' : '#475569'}" font-family="Be Vietnam Pro, sans-serif" font-size="11">${lines[1]}</text>`
      : `<text x="${x + boxW / 2}" y="60" text-anchor="middle" fill="${textFill}" font-family="Be Vietnam Pro, sans-serif" font-size="12.5" font-weight="700">${label}</text>`;

    return `<rect x="${x}" y="22" width="${boxW}" height="68" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>${textEl}${arrow}`;
  }).join('');

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Sơ đồ luồng thực hành">${shapes}</svg>`;
}

const FEATURED_LABS = {
  'ai20/1': {
    goal: 'Viết guideline cho một bài toán nhỏ, hai người gán độc lập và đo đồng thuận trước và sau khi hiệu chỉnh.',
    diagram: ['Guideline v1\n2–3 lớp', 'Hai người gán\n100 ảnh', 'Đo kappa, IoU\ntheo lớp', 'Hiệu chỉnh\nguideline v2'],
    steps: [
      { title: 'Chọn bài toán và 100 ảnh', desc: 'Có đủ ca khó: bị che, quá nhỏ, dễ nhầm lớp.' },
      { title: 'Gán độc lập', desc: 'Không xem nhãn của nhau. Ghi lại các ca phải đoán.' },
      { title: 'Tính đồng thuận', desc: 'Cohen’s κ cho nhãn lớp, tỉ lệ khớp theo IoU ≥ 0,5 cho hộp.' },
      { title: 'Sửa guideline và đo lại', desc: 'Gán thêm 50 ảnh mới bằng guideline v2 rồi so hai lần đo.' },
    ],
  },
  'ai20/2': {
    goal: 'Xây pipeline AutoQC chạy bằng một lệnh, có test, trả về Release, Hold hoặc Rework.',
    diagram: ['Nhãn thô\nYOLO / COCO', 'Luật kiểm\ncó pytest', 'Hàng đợi\ncho người xem', 'Cổng\nmã thoát CI'],
    steps: [
      { title: 'Liệt kê mã lỗi', desc: 'Ít nhất 6 lỗi: lớp lạ, hộp rỗng, ra ngoài ảnh, trùng, thiếu tệp nhãn, sai định dạng.' },
      { title: 'Viết test trước', desc: 'Mỗi luật có ca đúng và ca sai.' },
      { title: 'Gắn cổng chất lượng', desc: 'Chốt ngưỡng trước khi chạy trên lô thật.' },
      { title: 'Báo cáo lỗi trước và sau', desc: 'Số lỗi theo mã, phần tự sửa và phần người sửa.' },
    ],
  },
  'ai20/3': {
    goal: 'Đo xem pre-label bằng model tiết kiệm bao nhiêu thời gian và có làm giảm chất lượng không.',
    diagram: ['Chia ảnh\n2 nhóm', 'Vẽ tay\nbấm giờ', 'Sửa pre-label\nbấm giờ', 'So chất lượng\ntrên gold set'],
    steps: [
      { title: 'Chuẩn bị gold set', desc: '30–50 ảnh được gán kỹ.' },
      { title: 'Sinh pre-label', desc: 'Dùng detector pretrained bản nhỏ; card 4 GB đủ để suy luận.' },
      { title: 'Đo thời gian mỗi vật', desc: 'Đổi thứ tự hai nhóm để giảm ảnh hưởng do quen tay.' },
      { title: 'So lỗi của hai cách', desc: 'Chú ý lỗi bỏ sót mà người duyệt không thêm vào.' },
    ],
  },
  'ai20/4': {
    goal: 'So active learning với chọn ngẫu nhiên trên cùng ngân sách nhãn.',
    diagram: ['Tập gán nhỏ\n+ kho chưa gán', 'Chấm độ khó\nentropy', 'Gán thêm\ntheo vòng', 'Đường cong\nmAP / số nhãn'],
    steps: [
      { title: 'Cố định tập test', desc: 'Không bao giờ chọn mẫu từ tập này.' },
      { title: 'Chạy hai chiến lược', desc: 'Ngẫu nhiên và theo entropy, mỗi vòng cùng số mẫu.' },
      { title: 'Lặp nhiều seed', desc: 'Ít nhất 3 seed để thấy khoảng dao động.' },
      { title: 'Kết luận trung thực', desc: 'Nếu khác biệt nằm trong nhiễu thì ghi đúng như vậy.' },
    ],
  },
  'ai21/1': {
    goal: 'Phỏng vấn người thật và viết một problem statement không nhắc tới AI.',
    diagram: ['5 người\nđúng đối tượng', 'Hỏi việc\nđã xảy ra', 'Gom chỗ đau\nước lượng giờ', 'Problem\nstatement'],
    steps: [
      { title: 'Soạn câu hỏi về quá khứ', desc: 'Tránh hỏi “bạn có dùng không”.' },
      { title: 'Phỏng vấn và ghi nguyên văn', desc: 'Tách lời người dùng và diễn giải của bạn.' },
      { title: 'Ước lượng cỡ nỗi đau', desc: 'Tần suất × thời gian × số người, ghi rõ giả định.' },
      { title: 'Viết statement', desc: 'Người dùng, vấn đề, chỉ số, baseline, ràng buộc.' },
    ],
  },
  'ai21/2': {
    goal: 'Thử luồng sản phẩm bằng prototype rẻ trước khi viết hệ thống thật.',
    diagram: ['Phác luồng\n3–5 màn', 'Đóng vai AI\nWizard of Oz', '5 buổi thử\nviệc thật', 'Sửa luồng\nthử lại'],
    steps: [
      { title: 'Chọn một việc chính', desc: 'Một đường đi đúng và ít nhất hai đường đi khi AI sai.' },
      { title: 'Dựng prototype', desc: 'Giấy, biểu mẫu hoặc trang đơn giản.' },
      { title: 'Quan sát, không giải thích hộ', desc: 'Ghi chỗ khựng, hiểu sai, bỏ cuộc.' },
      { title: 'Tổng hợp', desc: 'Lỗi nào gặp ở nhiều người thì sửa trước.' },
    ],
  },
  'ai21/3': {
    goal: 'Viết PRD một trang có golden set và ngưỡng chấp nhận đo được.',
    diagram: ['PRD\nphạm vi', 'Golden set\n50–200 ca', 'Ngưỡng\nvà lỗi cấm', 'Chạy eval\nđạt / chưa'],
    steps: [
      { title: 'Chốt trong và ngoài phạm vi', desc: 'Viết rõ những gì không làm.' },
      { title: 'Lập golden set cùng người nghiệp vụ', desc: 'Có ca thường, ca khó và ca phải từ chối.' },
      { title: 'Định nghĩa lỗi nghiêm trọng', desc: 'Số lượng cho phép bằng 0.' },
      { title: 'Chạy thử baseline', desc: 'Một baseline luật và một baseline LLM.' },
    ],
  },
  'ai21/4': {
    goal: 'Tính chi phí mỗi việc đúng và đặt cổng go/no-go cho pilot.',
    diagram: ['Chi phí\nmodel, người', 'Tỉ lệ thành công\nvà review', 'Độ nhạy\nba kịch bản', 'Cổng\ngo / sửa / dừng'],
    steps: [
      { title: 'Lập bảng chi phí', desc: 'Model, hạ tầng, người xử lý; ghi nguồn hoặc giả định từng số.' },
      { title: 'Phân tích độ nhạy', desc: 'Đổi tỉ lệ review và giá model, xem khi nào lỗ.' },
      { title: 'Viết cổng trước khi chạy', desc: 'Chỉ số, ngưỡng, thời hạn, cách lùi lại.' },
      { title: 'Đề xuất quyết định', desc: 'Một đoạn đầu trang đủ để người duyệt quyết.' },
    ],
  },
  'ai22/1': {
    goal: 'Đưa một dự án nhỏ lên GitHub với nhánh, Pull Request và CI chạy test.',
    diagram: ['Repo\n+ .gitignore', 'Nhánh\ncho từng việc', 'Pull Request\nvà review', 'CI chạy test\nrồi merge'],
    steps: [
      { title: 'Khởi tạo repo sạch', desc: 'Viết <code>.gitignore</code> và <code>.env.example</code> trước commit đầu tiên.' },
      { title: 'Tạo và gỡ xung đột', desc: 'Sửa cùng một dòng trên hai nhánh rồi merge, giải quyết bằng tay.' },
      { title: 'Thêm workflow CI', desc: 'Tạo <code>.github/workflows/ci.yml</code> chạy <code>pytest</code> khi push và mở PR.' },
      { title: 'Làm CI đỏ rồi sửa', desc: 'Cố ý làm một test hỏng, đọc log, sửa và chụp lại lịch sử PR.' },
    ],
  },
  'ai22/2': {
    goal: 'Bọc một model scikit-learn thành API có kiểm tra đầu vào và test.',
    diagram: ['train.py\nlưu model', 'app.py\n/predict', 'pytest\ncả ca sai', 'Gunicorn\n+ /health'],
    steps: [
      { title: 'Huấn luyện và lưu model', desc: 'Ghi kèm <code>metrics.json</code> và ghim phiên bản thư viện.' },
      { title: 'Viết <code>create_app</code>', desc: 'Nạp model một lần, có <code>/health</code> và <code>/predict</code>.' },
      { title: 'Test đầu vào sai', desc: 'Thiếu trường, sai kiểu, sai độ dài đều phải ra 400.' },
      { title: 'Chạy bằng Gunicorn', desc: 'Đổi số worker, đo thời gian phản hồi và RAM rồi ghi lại.' },
    ],
  },
  'ai22/3': {
    goal: 'Đóng gói API vào Docker và chạy cùng Redis bằng Compose.',
    diagram: ['Dockerfile\nslim, non-root', 'Build\nxem cache', 'Compose\nAPI + Redis', 'Đo dung lượng\nvà healthy'],
    steps: [
      { title: 'Viết Dockerfile', desc: 'Copy requirements trước code, chạy bằng user thường, có HEALTHCHECK.' },
      { title: 'Đo cache layer', desc: 'Sửa một dòng code, build lại và ghi các bước nào được CACHED.' },
      { title: 'Thêm Redis', desc: 'Khoá cache có phiên bản model; Redis chết thì API vẫn trả lời.' },
      { title: 'Kiểm tra', desc: '<code>whoami</code> không phải root, <code>docker history</code> không lộ khoá.' },
    ],
  },
  'ai22/4': {
    goal: 'Dựng cổng đánh giá, chia canary và phát hiện drift.',
    diagram: ['Ghi thí nghiệm\n+ mã băm', 'Cổng eval\nmã thoát', 'Canary\ntheo user', 'PSI\nvà rollback'],
    steps: [
      { title: 'Ghi ít nhất 3 lần chạy', desc: 'Lưu cấu hình, số đo, mã băm dữ liệu và commit.' },
      { title: 'Viết <code>gate.py</code>', desc: 'So với model đang chạy, gồm cả lớp yếu nhất; rớt thì thoát mã 1 trong CI.' },
      { title: 'Chia canary', desc: 'Cùng một người luôn vào cùng nhánh; viết sẵn điều kiện rollback.' },
      { title: 'Mô phỏng drift', desc: 'Làm lệch đầu vào, tính PSI và ghi quyết định sẽ làm gì ở mỗi mức.' },
    ],
  },
  'ai19/1': {
    goal: 'Tự cài phép tích chập bằng NumPy, đối chiếu với PyTorch, rồi fine-tune một backbone nhỏ (ResNet-18 hoặc MobileNet) trên bộ ảnh ít lớp.',
    diagram: ['conv2d NumPy\nvòng lặp', 'So với PyTorch\nsai số', 'Fine-tune\nbackbone nhỏ', 'Xem ảnh sai\nmatrix lỗi'],
    steps: [
      { title: 'Viết <code>conv2d</code> có stride và padding', desc: 'So kết quả với <code>torch.nn.functional.conv2d</code> trên tensor ngẫu nhiên, sai số tối đa dưới <code>1e-5</code>.' },
      { title: 'Chuẩn bị dữ liệu và augmentation', desc: 'Chọn vài lớp ảnh, chia train/val theo nguồn chụp, dùng đúng mean/std của trọng số pretrained.' },
      { title: 'Train theo hai pha', desc: 'Pha 1 đóng băng backbone, pha 2 mở băng với learning rate nhỏ. Card 4 GB: batch 16–32 và mixed precision.' },
      { title: 'Phân tích lỗi', desc: 'Vẽ confusion matrix và xem 20 ảnh sai nhất, ghi nguyên nhân từng nhóm.' },
    ],
  },
  'ai19/2': {
    goal: 'Tự cài IoU, NMS và AP bằng NumPy, có test cho các trường hợp biên.',
    diagram: ['Hộp dự đoán\n+ điểm', 'NMS\nbỏ trùng', 'Ghép TP/FP\ntheo IoU', 'PR curve\nAP, mAP'],
    steps: [
      { title: 'Cài IoU cho mảng hộp', desc: 'Test: hộp trùng khít cho 1, hộp rời nhau cho 0, hộp lồng nhau bằng tỉ lệ diện tích.' },
      { title: 'Cài NMS theo từng lớp', desc: 'Hộp khác lớp không được loại nhau.' },
      { title: 'Ghép dự đoán với hộp thật', desc: 'Duyệt theo điểm giảm dần; mỗi hộp thật chỉ được khớp một lần.' },
      { title: 'Tính AP và mAP', desc: 'Đối chiếu với <code>pycocotools</code> hoặc <code>torchmetrics</code> trên cùng dữ liệu.' },
    ],
  },
  'ai19/3': {
    goal: 'Tự chụp, gán nhãn và train một detector YOLO bản nhỏ nhất cho 2–3 loại vật quanh bạn.',
    diagram: ['Chụp 200–500\nảnh thật', 'Gán nhãn\ntheo quy ước', 'Train bản nano\npretrained', 'Sửa dữ liệu\ntrain lại'],
    steps: [
      { title: 'Thu dữ liệu đúng điều kiện dùng', desc: 'Nhiều góc, ánh sáng, nền; giữ riêng một buổi chụp làm tập test.' },
      { title: 'Viết quy ước gán nhãn', desc: 'Vật bị che, bị cắt ở viền và quá nhỏ thì gán thế nào.' },
      { title: 'Train và đọc chỉ số', desc: 'Card 4 GB: dùng bản nano, ảnh 640, batch 8. Ghi mAP@0.5 và mAP@0.5:0.95.' },
      { title: 'Vòng cải tiến theo lỗi', desc: 'Thu thêm đúng loại ảnh model hay sai rồi train lại, so trên cùng tập test.' },
    ],
  },
  'ai19/4': {
    goal: 'Đưa model ra khỏi môi trường train: xuất ONNX, lượng tử hoá INT8 và đo độ chính xác, độ trễ trên thiết bị đích.',
    diagram: ['PyTorch\nbản gốc', 'ONNX\nso đầu ra', 'INT8\nhiệu chuẩn', 'Đo FPS\nvà mAP'],
    steps: [
      { title: 'Xuất ONNX và kiểm khớp', desc: 'Chạy cùng ảnh qua PyTorch và ONNX Runtime, so sai số đầu ra.' },
      { title: 'Lượng tử hoá với tập hiệu chuẩn', desc: 'Dùng 100–300 ảnh giống dữ liệu thật.' },
      { title: 'Đo cả pipeline', desc: 'Tính riêng tiền xử lý, model, hậu xử lý; đo sau vài phút chạy liên tục.' },
      { title: 'Lập bảng đánh đổi', desc: 'FP32, FP16, INT8: kích thước file, độ trễ p95, độ chính xác.' },
    ],
  },
  'ai01/1': {
    goal: 'Tự xây engine autograd tối giản (~120 dòng NumPy) hỗ trợ lan truyền ngược cho +, *, tanh, relu và kiểm chứng gradient với sai phân hữu hạn đến sai số < 1e-6.',
    diagram: ['Tensor / Value\ndata, grad', 'Forward Graph\n_prev, _op', 'Topo Sort\nthứ tự ngược', 'Backward\nchain rule'],
    steps: [
      { title: 'Định nghĩa lớp Tensor scalar/ma trận', desc: 'Tạo class <code>Value</code> lưu <code>data</code>, <code>grad = 0.0</code>, tập cha <code>_prev</code> và hàm <code>_backward</code> mặc định rỗng trong file <code>autograd/engine.py</code>.' },
      { title: 'Cài toán tử cơ bản với chain rule cục bộ', desc: 'Viết <code>__add__</code>, <code>__mul__</code>, <code>tanh</code>, <code>relu</code>; nhớ cộng dồn gradient bằng <code>+=</code> thay vì ghi đè <code>=</code> khi một biến dùng nhiều lần.' },
      { title: 'Sắp xếp tô-pô và gọi backward()', desc: 'Duyệt DFS từ nút loss về đầu vào để dựng thứ tự thực thi, đặt <code>loss.grad = 1.0</code> rồi gọi <code>_backward()</code> theo thứ tự ngược lại.' },
      { title: 'Kiểm thử bằng finite difference', desc: 'Chạy <code>(f(x + h) - f(x - h)) / (2h)</code> với <code>h = 1e-6</code> và khẳng định sai số tuyệt đối trên mọi nút đều nhỏ hơn <code>1e-6</code>.' },
    ],
  },
  'ai03/2': {
    goal: 'Cài đặt khối Grouped-Query Attention (GQA) tích hợp Rotary Position Embedding (RoPE) bằng PyTorch thuần và kiểm chứng bất biến dịch chuyển vị trí tương đối.',
    diagram: ['Input x\n(B, T, d)', 'Chiếu Q, K, V\nH_q / H_kv', 'Quay RoPE\ntheo vị trí m', 'SDPA + Out\n(B, T, d)'],
    steps: [
      { title: 'Chuẩn bị cache cos/sin cho RoPE', desc: 'Tính sẵn tần số <code>inv_freq = 1 / (base ** (arange(0, d, 2) / d))</code> trong buffer <code>rope_cache.py</code> để không tính lại mỗi forward.' },
      { title: 'Chiếu Q với H_q và K/V với H_kv nhỏ hơn', desc: 'Áp dụng tỉ lệ <code>n_rep = H_q // H_kv</code> rồi dùng <code>repeat_interleave</code> để khớp số head trước khi tính attention.' },
      { title: 'Áp dụng mask causal & SDPA', desc: 'So sánh đầu ra cài tay với <code>F.scaled_dot_product_attention(..., is_causal=True)</code> và xác nhận sai số tối đa < <code>1e-5</code>.' },
      { title: 'Kiểm tra dung lượng KV Cache giảm đi', desc: 'Đổi <code>H_kv</code> từ 32 xuống 8 và đo trực tiếp số byte của tensor K, V — xác nhận giảm đúng 4 lần.' },
    ],
  },
  'ai09/1': {
    goal: 'Dựng pipeline Hybrid Retrieval kết hợp BM25 và Dense Embedding bằng Reciprocal Rank Fusion (RRF), đánh giá Recall@5 và MRR trên bộ 30 câu hỏi tiếng Việt.',
    diagram: ['Câu hỏi\ntiếng Việt', 'BM25 + Dense\nsong song', 'RRF Fusion\nk = 60', 'Eval\nRecall@5, MRR'],
    steps: [
      { title: 'Chuẩn hoá văn bản & chunk theo heading', desc: 'Tách tài liệu markdown theo thẻ <code>##</code> (mỗi chunk 250–400 từ, chồng lấn 40 từ), gắn metadata tiêu đề vào đầu chunk.' },
      { title: 'Dựng hai chỉ mục song song', desc: 'Xây bảng inverted index BM25 trong <code>rag/bm25.py</code> và vector index cosine trên <code>rag/dense.py</code> cùng trả về Top-20 chunk.' },
      { title: 'Hợp nhất thứ hạng bằng RRF', desc: 'Gộp hai danh sách với <code>score += 1 / (60 + rank)</code> rồi lấy Top-5; thử tinh chỉnh trọng số riêng cho câu hỏi chứa mã kỹ thuật.' },
      { title: 'Đo Recall@5 và phân tích case lỗi', desc: 'Ghi bảng so sánh BM25 thuần vs Dense thuần vs Hybrid; đánh dấu rõ câu nào lỗi do chunk bị cắt đôi câu trả lời.' },
    ],
  },
  'ai15/1': {
    goal: 'Tập ước lượng tài nguyên (Back-of-the-Envelope) cho một chatbot AI 1 triệu DAU từ lưu lượng request tới số GPU, băng thông và chi phí vận hành hàng tháng.',
    diagram: ['DAU & Req/day\n1M × 6 req', 'Peak QPS\n× 3,5 lần', 'Token/s hiệu dụng\ntrừ cache hit', 'Cluster GPU\nutil 70%'],
    hasCalculator: true,
    steps: [
      { title: 'Chốt yêu cầu tải & giả định rõ ràng', desc: 'Nhập DAU, số request/user/ngày, token đầu vào/ra trung bình và hệ số giờ cao điểm <code>k_peak</code> (thường 3–5×) vào máy tính bên dưới.' },
      { title: 'Quy đổi sang token/giây hiệu dụng', desc: 'Nhân <code>Peak_QPS × output_tokens × (1 − cache_hit)</code>. Chú ý kiểm tra thêm độ dài prompt input khi tải RAG tăng cao.' },
      { title: 'Tính số GPU có dự phòng 30%', desc: 'Chia cho thông lượng thực tế của 1 GPU ở mức sử dụng <code>70%</code> để không bị sập hàng đợi khi có spike đột biến.' },
      { title: 'Chạy kịch bản “What-if” tối ưu chi phí', desc: 'Thử nâng tỉ lệ Cache Hit từ 10% → 40% hoặc dùng model nhỏ hơn có tốc độ gấp 2 lần và ghi nhận chi phí hàng tháng giảm bao nhiêu.' },
    ],
    solution: [
      'Với 1.000.000 DAU × 6 req/ngày = 6M req/ngày → Avg QPS ≈ 69,4; Peak QPS (×3,5) ≈ 243 req/s.',
      'Output token/s (300 token, cache hit 20%) ≈ 243 × 300 × 0,8 = 58.320 tok/s.',
      'Nếu 1 GPU đạt 2.500 tok/s ở mức util 70% (1.750 tok/s hiệu dụng) → cần ⌈58.320 / 1.750⌉ = <b>34 GPU</b> (~5 node 8×GPU).',
      'Đòn bẩy rẻ nhất: thêm Model Router (gửi 70% câu dễ sang model nhỏ nhanh gấp 3×) + Prefix Cache để giảm mạnh cả GPU lẫn TTFT.',
    ],
  },
  'ai15/2': {
    goal: 'Thiết kế pipeline nhúng vector và đồng bộ CDC thời gian thực cho 50 triệu tài liệu biến động liên tục mà không phải re-index toàn bộ kho.',
    diagram: ['DB / Drive\nCDC Events', 'Kafka Queue\nChunk & Hash', 'Embedding Pool\nBatch GPU', 'Hybrid Index\nBM25 + SQ8'],
    steps: [
      { title: 'Ước lượng RAM vector & dung lượng ổ đĩa', desc: 'Với 50M chunk × 1024 dim FP32 tốn ≈ 205 GB RAM. Chọn lượng tử hoá <code>SQ8</code> để giảm 4× còn ~51 GB RAM trước khi tính thêm đồ thị HNSW.' },
      { title: 'Thiết kế khử trùng lặp theo hash nội dung', desc: 'Băm SHA-256 từng chunk; chỉ gọi lại GPU embedding khi nội dung thay đổi hoặc khi nâng phiên bản <code>emb_model_ver</code>.' },
      { title: 'Tách luồng cập nhật ưu tiên & backfill', desc: 'Dùng hai Kafka topic riêng: <code>docs.realtime</code> (SLA < 60 giây) và <code>docs.backfill</code> (chạy lúc thấp điểm bằng spot GPU).' },
      { title: 'Xử lý xoá mềm & đồng bộ quyền tức thì', desc: 'Khi tài liệu bị xoá hoặc đổi nhóm quyền, cập nhật ngay bảng metadata/tombstone trước khi cron dọn shard nền.' },
    ],
    solution: [
      'Không re-embed khi chỉ đổi quyền ACL hoặc tiêu đề phụ — lưu ACL tách riêng ở bảng/payload lọc trước (pre-filter).',
      'Dùng Blue/Green index alias khi nâng model embedding v1 → v2 để chuyển traffic không downtime và rollback trong vài giây.',
      'Ước tính throughput embedding: nếu 100K tài liệu sửa/ngày (~500K chunk) thì chỉ ~6 chunk/s trung bình — 1–2 GPU tầm trung là dư.',
    ],
  },
  'ai15/3': {
    goal: 'Thiết kế tầng Gateway + Model Router + 4 lớp Cache giúp cắt tối thiểu 60% chi phí API/GPU mà không làm tụt chất lượng trên bộ golden set.',
    diagram: ['Client App\nTenant + ACL', 'LLM Gateway\nRate Limit', '4-Layer Cache\nExact→Prefix', 'Router\nSmall / Large'],
    steps: [
      { title: 'Phân loại traffic theo độ khó', desc: 'Lấy mẫu 500 truy vấn thật gắn nhãn Easy (FAQ, tóm tắt, JSON) vs Hard (suy luận sâu, code dài, đa bước).' },
      { title: 'Đặt thứ tự tầng cache an toàn', desc: 'Exact Cache (theo <code>tenant + acl + prompt</code>) → Prefix/KV Cache (đưa system prompt lên đầu) → Semantic Cache (chỉ cho FAQ tĩnh, cosine ≥ 0,93).' },
      { title: 'Thiết kế cascade & ngưỡng leo thang', desc: 'Gửi câu Easy tới model nhỏ (chi phí 1/10); chỉ leo thang lên model lớn khi confidence thấp hoặc validator JSON thất bại.' },
      { title: 'Kiểm chứng trên golden set trước khi mở rộng', desc: 'Đo song song chi phí/1K req, p95 TTFT và win-rate so với baseline 100% model lớn.' },
    ],
    solution: [
      'Giả sử 25% traffic hit Exact/Semantic Cache và 60% phần còn lại (45% tổng) chạy được trên model nhỏ giá bằng 1/10 model lớn → tổng chi phí giảm từ 100% xuống còn ~34,5% (tiết kiệm <b>~65%</b>).',
      'Luôn theo dõi tỷ lệ false-hit của Semantic Cache trên tập câu phủ định/con số mỗi tuần.',
    ],
  },
  'ai15/4': {
    goal: 'Hoàn thiện tài liệu Design Doc (RFC) kèm kiến trúc đa vùng GPU, prefix-aware load balancing và kịch bản failover khi sập 1 vùng.',
    diagram: ['Global LB\nHealth Check', 'Region A\nPrefix Router', 'Region B\nWarm Standby', 'Fallback API\nDegraded'],
    steps: [
      { title: 'Viết rõ mục tiêu & Non-goals', desc: 'Chốt SLO (99,9% availability, p95 TTFT ≤ 1,2 s) và liệt kê rõ những gì phiên bản này cố tình KHÔNG làm.' },
      { title: 'Định tuyến giữ độ ấm Prefix Cache', desc: 'Cấu hình load balancer dùng consistent hashing trên tiền tố system/document để request cùng bối cảnh rơi về cùng pod GPU.' },
      { title: 'Lập kế hoạch failover & hạ cấp mềm', desc: 'Khi Region A mất >30% GPU: chuyển sang Region B warm-standby; nếu cả hai quá tải, tự hạ sang model nhỏ hơn hoặc tắt tính năng nặng.' },
      { title: 'Đính kèm bảng rủi ro & chi phí', desc: 'Ghi rõ chi phí chạy active-active vs active-passive và điều kiện rollback sau canary 5%.' },
    ],
    solution: [
      'Cấu trúc RFC chuẩn gồm: Context → Goals/Non-goals → Estimates → Architecture → Failure Modes → Security/Privacy → Rollout & Metrics.',
      'Tránh active-passive nguội hoàn toàn vì kéo image LLM 20–40 GB và khởi động vLLM mất vài phút — nên giữ tối thiểu 1–2 replica nóng.',
    ],
  },
  'ai16/1': {
    goal: 'Thiết kế hệ thống Enterprise RAG cho 10 triệu tài liệu nội bộ với yêu cầu Recall@5 ≥ 85%, p95 TTFT ≤ 1,5 s và tuyệt đối 0% rò rỉ ACL.',
    diagram: ['CDC + ACL\nGroup Sync', 'Pre-filter\nBM25 + SQ8', 'RRF Top-50\n→ Rerank 6', 'LLM + Citation\nACL Re-check'],
    steps: [
      { title: 'Mô hình hoá quyền theo nhóm (RBAC/ABAC)', desc: 'Lưu danh sách <code>allowed_groups</code> thay vì từng <code>user_id</code>; thu hồi quyền cập nhật trực tiếp bảng group trong vài giây.' },
      { title: 'Đặt Pre-filter ACL ngay trong truy xuất', desc: 'Áp bộ lọc quyền trước khi lấy Top-50 từ BM25 và HNSW để đảm bảo không bị mất recall hay lọt chunk mật.' },
      { title: 'Bổ sung Reranker & kiểm chứng trích dẫn', desc: 'Dùng Cross-Encoder nén Top-50 → Top-6, gắn <code>[doc#chunk]</code> bắt buộc và kiểm tra quyền lần hai trước khi trả link về client.' },
      { title: 'Phân vùng cache & chống injection', desc: 'Khoá Semantic Cache phải gồm <code>acl_group_hash</code>; bọc nội dung tài liệu trong delimiter dữ liệu không đáng tin.' },
    ],
    solution: [
      'Không bao giờ dùng post-filter ACL sau khi đã lấy Top-K toàn công ty.',
      'Đo riêng Retriever Recall@5 và Generator Faithfulness để biết lỗi nằm ở khâu tìm kiếm hay tổng hợp.',
    ],
  },
  'ai16/2': {
    goal: 'Thiết kế dịch vụ AI Coding Autocomplete đạt độ trễ p95 < 150 ms và tỉ lệ chấp nhận cao ở quy mô 100K lập trình viên hoạt động.',
    diagram: ['IDE Client\nDebounce+Cancel', 'Edge POP\nPrefix Cache', 'FIM 3B–7B\nFP8 Serve', 'AST Trim\nGhost Text'],
    steps: [
      { title: 'Phân bổ ngân sách 150 ms theo từng chặng', desc: 'Chốt rõ: 20 ms client, 25 ms mạng, 40 ms prefill, 55 ms decode 20 token, 10 ms hậu xử lý.' },
      { title: 'Tối ưu phía IDE để giảm tải rác', desc: 'Debounce 80–120 ms, huỷ request cũ bằng <code>AbortController</code> và không gọi khi người dùng đang nhấn backspace liên tục.' },
      { title: 'Áp dụng FIM + ngữ cảnh đa tab', desc: 'Đưa <code>prefix</code>, <code>suffix</code> và chữ ký hàm từ các tab liên quan vào vùng prefix ổn định để tăng hit-rate KV cache.' },
      { title: 'Dừng sinh sớm theo cú pháp', desc: 'Cắt stream ngay khi đóng ngoặc hoặc xuống dòng ngoài block hiện tại để tiết kiệm ITL.' },
    ],
    solution: [
      'Dùng model code nhỏ chuyên biệt (1.5B–7B FP8) đặt gần vùng người dùng; chỉ gọi model lớn hơn cho tính năng chat/refactor không yêu cầu < 150 ms.',
      'Metric chính: tỉ lệ dòng gợi ý được chấp nhận và vẫn còn giữ sau 30 giây.',
    ],
  },
  'ai16/3': {
    goal: 'Thiết kế trợ lý giọng nói thời gian thực (Voice Agent) đạt phản hồi < 500 ms qua WebRTC và hỗ trợ ngắt lời tự nhiên (barge-in).',
    diagram: ['Mic / WebRTC\nAEC + VAD', 'Streaming ASR\nPartial Text', 'Fast LLM\nClause Stream', 'Streaming TTS\nBarge-in Cut'],
    steps: [
      { title: 'Chọn giao thức WebRTC thay HTTP', desc: 'Đảm bảo truyền audio hai chiều độ trễ thấp, xử lý mất gói và khử vọng (Acoustic Echo Cancellation).' },
      { title: 'Nối ống streaming từng mệnh đề', desc: 'Gửi từng mệnh đề (gặp dấu phẩy/chấm) sang TTS ngay khi LLM vừa sinh ra thay vì đợi kết thúc cả đoạn.' },
      { title: 'Thiết kế máy trạng thái ngắt lời', desc: 'Khi VAD phát hiện tiếng người dùng trong lúc bot đang nói: dừng phát audio ngay, huỷ luồng LLM cũ và cắt lịch sử theo đoạn thực tế đã phát.' },
      { title: 'Đặt câu đệm khi gọi tool chậm', desc: 'Nếu API ngoài mất >800 ms, phát câu filler ngắn để giữ cảm giác phản hồi tự nhiên.' },
    ],
    solution: [
      'Ngân sách tham khảo: VAD 120 ms + ASR 100 ms + LLM TTFT 150 ms + TTS mảnh đầu 100 ms ≈ 470 ms.',
      'Lọc bỏ markdown, bullet, bảng và đọc số tiền/ngày tháng thành chữ trước khi đưa vào TTS.',
    ],
  },
  'ai16/4': {
    goal: 'Thiết kế hệ thống kiểm duyệt nội dung ảnh + văn bản ở mức 10.000 QPS với chi phí tối ưu nhờ mô hình phân tầng (tiered cascade).',
    diagram: ['Ingress 10K QPS\nHash & Rules', 'Tier 1: Fast\nCLIP/MiniLM', 'Tier 2: VLM\n3–5% ca xám', 'Queue / Action\nHuman Review'],
    steps: [
      { title: 'Chặn rẻ trước ở Tier 0', desc: 'So khớp Perceptual Hash (ảnh trùng vi phạm cũ), blocklist từ khoá và rule spam để loại ngay 30–40% lưu lượng mà không tốn GPU.' },
      { title: 'Phân loại siêu nhanh ở Tier 1', desc: 'Dùng embedding CLIP + bộ phân loại nhỏ lượng tử hoá INT8/TensorRT cho 100% traffic còn lại (mục tiêu < 15 ms).' },
      { title: 'Chỉ đẩy ca vùng xám sang VLM Tier 2', desc: 'Khoảng 3–5% nội dung có điểm tự tin mập mờ mới đi qua VLM giải thích ngữ cảnh châm biếm/ẩn ý.' },
      { title: 'Gom ca khó cho kiểm duyệt viên & học lại', desc: 'Lưu các ca lật nhãn từ con người làm dữ liệu huấn luyện tuần tới để nâng Tier 1.' },
    ],
    solution: [
      'Nếu chạy VLM cho cả 10.000 QPS sẽ đốt hàng trăm GPU vô ích; cascade giảm chi phí ~20–30 lần mà vẫn giữ precision/recall cao.',
      'Tách hai đường: chặn đồng bộ cho nội dung nguy hiểm cực cao (zero-tolerance) và quét hậu kiểm bất đồng bộ cho lỗi nhẹ.',
    ],
  },
  'ai17/1': {
    goal: 'Thực hiện kiểm toán công bằng (Fairness Audit) trên tập dữ liệu duyệt vay giả định của 2 nhóm khách hàng, phát hiện vi phạm quy tắc 4/5 và đề xuất hướng xử lý.',
    diagram: ['Dữ liệu\n2 nhóm A / B', 'Tính TPR, FPR\nvà Pos Rate', 'Đo DIR & EO\nquy tắc 4/5', 'Báo cáo giảm\nthiên kiến'],
    steps: [
      { title: 'Tách tập validation theo nhóm bảo vệ', desc: 'Không chỉ in Accuracy/AUC chung; xuất ma trận nhầm lẫn riêng cho nhóm A và nhóm B.' },
      { title: 'Tính các chỉ số công bằng chính', desc: 'Đo <code>Demographic Parity</code> (pos_rate), <code>DIR = pos_rate_B / pos_rate_A</code> và <code>Equal Opportunity gap = |TPR_A − TPR_B|</code>.' },
      { title: 'Dò tìm biến đại diện (proxy features)', desc: 'Thử xoá lần lượt mã vùng/nghề phụ và đo lại DIR để xem feature nào đang gánh thiên kiến gián tiếp.' },
      { title: 'Đề xuất ngưỡng hoặc thu thập bổ sung dữ liệu', desc: 'Ghi rõ đánh đổi giữa Precision/Recall và công bằng nếu chỉnh ngưỡng quyết định riêng theo nhóm.' },
    ],
    solution: [
      'Nếu <code>DIR < 0,80</code>, hệ thống kích hoạt cảnh báo disparate impact — phải giải trình nguồn gốc (dữ liệu lịch sử hay thiếu mẫu).',
      'Thường hiệu quả nhất là bổ sung dữ liệu đại diện và sửa nhãn bị thiên kiến thay vì chỉ tinh chỉnh ngưỡng.',
    ],
  },
  'ai18/1': {
    goal: 'Soạn thảo Model Card và bản Đánh giá tác động thuật toán (AIA) cho một trợ lý RAG nội bộ trước khi đưa lên dùng thật.',
    diagram: ['Xác định phạm vi\n& bên ảnh hưởng', 'Phân tầng rủi ro\n& giới hạn', 'Eval & Fairness\ntài liệu hoá', 'Duyệt Go/No-Go\n& Giám sát'],
    steps: [
      { title: 'Ghi rõ Intended Use & Out-of-scope', desc: 'Nêu cụ thể trợ lý được phép làm gì và nghiêm cấm dùng vào việc gì (vd: không tự quyết định kỷ luật/tuyển dụng).' },
      { title: 'Liệt kê dữ liệu đầu vào, PII & vendor policy', desc: 'Kiểm tra nhà cung cấp LLM có bật zero-data-retention và dữ liệu có nằm đúng vùng lưu trữ yêu cầu không.' },
      { title: 'Đính kèm bảng eval theo từng nhóm & kịch bản lỗi', desc: 'Ghi nhận tỉ lệ hallucination, Recall@5, ASR prompt injection và đường dây báo lỗi người dùng.' },
      { title: 'Thiết kế cơ chế giám sát người & rollback', desc: 'Xác định ai duyệt đầu ra rủi ro cao và điều kiện tắt khẩn cấp (kill switch).' },
    ],
    solution: [
      'Một Model Card hữu ích luôn ngắn gọn, có số liệu thật và nêu thẳng các giới hạn đã biết thay vì quảng cáo một chiều.',
    ],
  },
};

export function getPracticeDetail(modId, num) {
  const mod = getModule(modId);
  const lab = mod.practices.find((p) => p.num === Number(num)) || mod.practices[0];
  const featured = FEATURED_LABS[`${mod.id}/${lab.num}`];

  const diagramNodes = featured?.diagram || [
    'Đầu vào\ndữ liệu & config',
    `Xử lý lõi\n${mod.code} · ${lab.code}`,
    'Đo lường\nmetric & latency',
    'Báo cáo\nkết luận ablation',
  ];

  const steps = featured?.steps || [
    {
      title: 'Khởi tạo môi trường và dữ liệu mẫu',
      desc: `Tạo thư mục <code>labs/${mod.id}_${lab.code.toLowerCase()}/</code>, cố định random seed và chuẩn bị tập test nhỏ để chạy nhanh kiểm chứng trước khi mở rộng quy mô.`,
    },
    {
      title: 'Dựng baseline đơn giản nhất chạy được',
      desc: `Hoàn thiện phiên bản cơ bản của “${lab.title}”, ghi lại metric gốc, thời gian chạy và mức sử dụng RAM/VRAM vào <code>baseline.json</code>.`,
    },
    {
      title: 'Cài đặt kỹ thuật chính & chạy ablation',
      desc: 'Bật từng cải tiến một (chỉ đổi một biến mỗi lần chạy) để tách rõ hiệu quả thực sự và phát hiện sớm tác dụng phụ.',
    },
    {
      title: 'Tổng hợp kết quả và viết ghi chú kỹ thuật',
      desc: 'Xuất bảng so sánh trước/sau, liệt kê 2–3 trường hợp thất bại điển hình và giải pháp khắc phục tiếp theo.',
    },
  ];

  return {
    mod,
    lab,
    goal: featured?.goal || `Hoàn thành thực hành “${lab.title}” để tự đo số liệu thật, nắm rõ đánh đổi giữa độ chính xác, bộ nhớ và tốc độ xử lý (${lab.device}).`,
    svg: makeFlowSvg(diagramNodes),
    steps,
    solution: featured?.solution || null,
    hasCalculator: !!featured?.hasCalculator,
  };
}
