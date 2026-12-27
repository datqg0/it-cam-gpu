// Nội dung bài giảng sâu cho AI nâng cao: bài trọng tâm viết tay đầy đủ + template chuyên biệt theo từng học phần
import { getModule } from './curriculum.js';

const FEATURED_LESSONS = {
  'ai01/1': {
    outcomes: [
      'Đọc và kiểm tra shape của tensor nhiều chiều mà không phải print mò liên tục.',
      'Hiểu quy tắc broadcasting của PyTorch/NumPy và bắt lỗi “im lặng” gây sai batch.',
      'Ước lượng nhanh dung lượng VRAM cho trọng số, gradient, optimizer và activation.',
      'Tách biệt chi phí bộ nhớ khi training (16–20 byte/tham số) so với inference.',
    ],
    sections: [
      {
        id: 'tai-sao',
        heading: '1. Vì sao kỹ sư AI phải giỏi đọc shape và byte',
        body: [
          'Trong lập trình backend, bạn hiếm khi lo một phép cộng làm tràn bộ nhớ server. Trong AI nâng cao, chỉ một thao tác <code>unsqueeze()</code> sai chiều có thể biến vector <code>(4096,)</code> thành ma trận <code>(4096, 4096)</code> và đánh sập GPU 24 GB bằng lỗi <code>CUDA out of memory</code>.',
          'Tệ hơn nữa, cơ chế <b>broadcasting</b> đôi khi vẫn chạy trơn tru mà không báo lỗi — chẳng hạn cộng tensor dự đoán <code>(B, 1)</code> với nhãn <code>(B,)</code> sẽ tự giãn thành ma trận <code>(B, B)</code>, làm hàm loss sai hoàn toàn nhưng training vẫn chạy.',
        ],
      },
      {
        id: 'quy-uoc-chieu',
        heading: '2. Quy ước chiều chuẩn trong LLM và Vision',
        body: ['Nên ghi chú thích shape ngay cuối mỗi dòng biến đổi tensor để khi đọc lại không phải đoán:'],
        table: {
          headers: ['Miền bài toán', 'Shape chuẩn', 'Ý nghĩa từng trục'],
          rows: [
            ['Ngôn ngữ (LLM)', '(B, T, d)', 'Batch size, độ dài chuỗi (seq len), hidden dim'],
            ['Attention Q/K/V', '(B, H, T, dₕ)', 'Thêm số head H; thường d = H × dₕ'],
            ['Ảnh (CNN / ViT)', '(B, C, H, W)', 'Batch, số kênh màu (3), cao, rộng'],
            ['Patch Token', '(B, N, d)', 'N = (H/P) × (W/P) số patch ảnh'],
          ],
        },
      },
      {
        id: 'broadcasting',
        heading: '3. Quy tắc broadcasting trong 20 giây',
        body: [
          'So sánh hai shape từ <b>bên phải sang trái</b>. Hai chiều tương thích nếu bằng nhau, hoặc một trong hai bằng <code>1</code>. Chiều thiếu được hiểu là <code>1</code>.',
          'Ví dụ <code>(32, 1, 128)</code> cộng với <code>(8, 128)</code> sẽ cho kết quả <code>(32, 8, 128)</code>. Nhưng <code>(32,)</code> cộng với <code>(32, 1)</code> lại âm thầm tạo ra ma trận <code>(32, 32)</code> — đây là lỗi kinh điển nhất khi tính loss!',
        ],
      },
      {
        id: 'uoc-luong-vram',
        heading: '4. Ước lượng VRAM bằng nhẩm nhanh',
        body: [
          'Một tham số kiểu <code>FP32</code> tốn 4 byte, <code>BF16/FP16</code> tốn 2 byte, <code>INT8</code> tốn 1 byte và <code>INT4</code> tốn 0,5 byte. Khi huấn luyện bằng AdamW ở chế độ mixed precision (BF16 trọng số + FP32 master weights + momentum m + variance v):',
        ],
        formula: 'VRAM_train ≈ (2 + 2 + 4 + 4 + 4) × N = 16 × N byte',
        formulaNote: 'Với N = 7B tham số: riêng trọng số + grad + AdamW đã ngốn ≈ 112 GB chưa tính activation!',
        table: {
          headers: ['Thành phần (BF16 + AdamW)', 'Số byte / tham số', 'Cho model 7B'],
          rows: [
            ['Trọng số (BF16)', '2 byte', '14 GB'],
            ['Gradient (BF16)', '2 byte', '14 GB'],
            ['Master weights (FP32)', '4 byte', '28 GB'],
            ['Trạng thái Adam m & v (FP32)', '8 byte', '56 GB'],
            ['Tổng tĩnh (chưa có activation)', '16 byte', '112 GB'],
          ],
        },
      },
      {
        id: 'code-mau',
        heading: '5. Dùng assert để khoá shape ngay trong code',
        body: ['Thay vì debug sau khi đã chạy GPU 20 phút, hãy đặt helper kiểm tra bộ nhớ và shape rõ ràng:'],
        code: {
          lang: 'python',
          filename: 'memory_check.py',
          content: `import torch

def estimate_train_gb(params_billion: float, bytes_per_param: int = 16) -> float:
    """Ước lượng VRAM tĩnh (GB thập phân/nhị phân xấp xỉ) cho full fine-tune."""
    return params_billion * bytes_per_param

def safe_mse(pred: torch.Tensor, target: torch.Tensor) -> torch.Tensor:
    # Khoá shape ngay từ đầu để tránh broadcasting (B, 1) - (B,) -> (B, B)
    assert pred.shape == target.shape, f"Lệch shape: {pred.shape} vs {target.shape}"
    return (pred - target).pow(2).mean()

print("7B full AdamW:", estimate_train_gb(7.0), "GB")   # 112.0 GB
print("7B inference BF16:", estimate_train_gb(7.0, 2), "GB")  # 14.0 GB`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Quên <code>squeeze(-1)</code> ở đầu ra lớp tuyến tính khiến loss broadcast thành ma trận <code>(B, B)</code>.',
          'Tính dung lượng model chỉ nhân 2 byte (trọng số) khi lên kế hoạch full fine-tuning, dẫn tới thiếu VRAM gấp 8 lần.',
          'Gọi <code>.view()</code> trên tensor không liên tục sau <code>.transpose()</code>; nên dùng <code>.reshape()</code> hoặc kiểm tra <code>.is_contiguous()</code>.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: [
          'Luôn ghi shape cạnh tensor, kiểm tra broadcasting bằng <code>assert</code> trước khi vào vòng lặp training, và thuộc công thức nhẩm <b>2N GB</b> (inference BF16) vs <b>16N GB</b> (training AdamW mixed precision) cho model N tỷ tham số.',
        ],
      },
    ],
    extensions: [
      { title: 'Mở rộng: stride và bộ nhớ liên tục (contiguous)', text: 'Phép transpose() trong PyTorch không sao chép dữ liệu mà chỉ đổi stride — bước nhảy byte trong RAM/VRAM. Hiểu stride giúp bạn lý giải vì sao flash kernel yêu cầu layout liên tục theo chiều cuối dₕ.' },
      { title: 'Mở rộng: Einops cho code Attention sạch hơn', text: 'Thư viện einops thay các chuỗi view/permute khó đọc bằng rearrange(x, "b t (h d) -> b h t d", h=8), tự động bắt lỗi sai chiều ngay tại runtime.' },
    ],
  },

  'ai01/3': {
    outcomes: [
      'Hiểu ý nghĩa hình học của SVD: xoay — kéo giãn — xoay.',
      'Chứng minh trực giác xấp xỉ hạng thấp tốt nhất (định lý Eckart–Young).',
      'Tính nhanh tỉ lệ nén tham số khi phân rã W ∈ ℝ^(d×k) thành B·A hạng r.',
    ],
    sections: [
      {
        id: 'truc-giac',
        heading: '1. SVD dưới góc nhìn hình học',
        body: [
          'Mọi ma trận thực <code>W ∈ ℝ^(m×n)</code> dù trông phức tạp đến đâu đều có thể viết thành ba bước: xoay bằng <code>Vᵀ</code>, kéo giãn dọc các trục trực giao bằng các giá trị suy biến <code>σ₁ ≥ σ₂ ≥ ... ≥ 0</code>, rồi xoay lần nữa bằng <code>U</code>.',
        ],
        formula: 'W = U · Σ · Vᵀ   ≈   Σᵢ₌₁ʳ σᵢ uᵢ vᵢᵀ',
        formulaNote: 'Giữ lại r giá trị suy biến lớn nhất cho xấp xỉ hạng r tối ưu theo chuẩn Frobenius.',
      },
      {
        id: 'lien-he-lora',
        heading: '2. Vì sao SVD dẫn thẳng tới LoRA',
        body: [
          'Nghiên cứu về LLM cho thấy ma trận cập nhật trọng số <code>ΔW</code> khi fine-tune thường có <b>hạng nội tại (intrinsic rank) rất thấp</b>. Thay vì cập nhật cả <code>d × k</code> tham số, ta biểu diễn <code>ΔW = B · A</code> với <code>B ∈ ℝ^(d×r)</code> và <code>A ∈ ℝ^(r×k)</code>.',
        ],
        table: {
          headers: ['Cấu hình (d = k = 4096)', 'Số tham số', 'Tỉ lệ so với Full'],
          rows: [
            ['Full matrix W (4096 × 4096)', '16.777.216', '100%'],
            ['LoRA rank r = 8', '65.536', '0,39%'],
            ['LoRA rank r = 16', '131.072', '0,78%'],
            ['LoRA rank r = 64', '524.288', '3,13%'],
          ],
        },
      },
      {
        id: 'code-svd',
        heading: '3. Thực nghiệm nén trọng số bằng PyTorch',
        body: ['Kiểm tra năng lượng (tổng bình phương σᵢ) giữ lại được ở hạng r = 20:'],
        code: {
          lang: 'python',
          filename: 'svd_compress.py',
          content: `import torch

torch.manual_seed(0)
W = torch.randn(512, 512)
# Giả lập ma trận có cấu trúc hạng thấp + nhiễu nhỏ
W_low = (torch.randn(512, 20) @ torch.randn(20, 512)) + 0.05 * W

U, S, Vh = torch.linalg.svd(W_low, full_matrices=False)
r = 20
W_hat = (U[:, :r] * S[:r]) @ Vh[:r, :]

energy = (S[:r]**2).sum() / (S**2).sum()
rel_err = torch.linalg.norm(W_low - W_hat) / torch.linalg.norm(W_low)
print(f"Năng lượng giữ lại: {energy:.4f}, sai số tương đối: {rel_err:.4f}")`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Nhầm giữa trị riêng (chỉ có với ma trận vuông) và giá trị suy biến σᵢ (tồn tại cho mọi ma trận chữ nhật m×n).',
          'Ép rank r quá nhỏ khi dữ liệu mới khác xa miền pre-training khiến mô hình không đủ dung lượng học.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['SVD cho biết phần “thông tin chính” của một ma trận nằm ở vài trục đầu tiên. Đó chính là nền tảng để hiểu LoRA, PCA, LSI và các kỹ thuật nén trọng số LLM.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: SVD cắt cụt ngẫu nhiên (Randomized SVD)', text: 'Khi ma trận lên tới 16384×16384, SVD đầy đủ tốn O(mn min(m,n)). Randomized SVD chỉ cần vài phép nhân ma trận-vector để xấp xỉ top-r σᵢ nhanh gấp hàng chục lần.' },
    ],
  },

  'ai03/3': {
    outcomes: [
      'Viết lại chính xác phương trình Scaled Dot-Product Attention từ bộ ba Q, K, V.',
      'Chứng minh được vì sao phải chia cho √dₖ để tránh softmax bão hoà gradient.',
      'Phân biệt độ phức tạp bộ nhớ O(T²) và lý do chuỗi dài 128K rất đắt đỏ.',
    ],
    sections: [
      {
        id: 'truc-giac',
        heading: '1. Attention như phép tra cứu từ điển mềm',
        body: [
          'Mỗi token tạo ra ba vector: <b>Query (Q)</b> “tôi đang tìm gì?”, <b>Key (K)</b> “tôi có nội dung gì?” và <b>Value (V)</b> “nếu khớp thì lấy thông tin gì?”. Điểm khớp được đo bằng tích vô hướng <code>Q·Kᵀ</code> rồi chuẩn hoá qua <code>softmax</code> để thành trọng số cộng các vector V.',
        ],
        formula: 'Attention(Q, K, V) = softmax( (Q · Kᵀ) / √dₖ + M ) · V',
        formulaNote: 'M là mặt nạ (mask): 0 ở vị trí được phép nhìn, -∞ ở vị trí bị che (causal mask).',
      },
      {
        id: 'tai-sao-can-dk',
        heading: '2. Vì sao lại chia đúng √dₖ?',
        body: [
          'Giả sử các phần tử của <code>q</code> và <code>k</code> độc lập, trung bình 0 và phương sai 1. Tích vô hướng <code>q·k = Σᵢ₌₁ᵈ qᵢkᵢ</code> có trung bình 0 nhưng phương sai tăng lên thành <b>dₖ</b>!',
          'Với <code>dₖ = 128</code>, độ lệch chuẩn khoảng 11,3. Khi đẩy các số cỡ ±20 vào <code>softmax</code>, một token chiếm gần 100% xác suất còn phần còn lại gần 0 → gradient đi qua softmax sụp đổ về 0. Chia cho <code>√dₖ</code> kéo phương sai quay về đúng <b>1</b>.',
        ],
      },
      {
        id: 'code-attention',
        heading: '3. Tự code Attention thuần PyTorch',
        body: ['Bản này minh hoạ rõ từng shape từ (B, H, T, dₕ) tới ma trận trọng số (B, H, T, T):'],
        code: {
          lang: 'python',
          filename: 'sdpa.py',
          content: `import math
import torch
import torch.nn.functional as F

def scaled_dot_product_attention(Q, K, V, is_causal=True):
    # Q, K, V: (B, H, T, d_k)
    d_k = Q.size(-1)
    T = Q.size(-2)
    scores = (Q @ K.transpose(-2, -1)) / math.sqrt(d_k)  # (B, H, T, T)

    if is_causal:
        mask = torch.triu(torch.ones(T, T, device=Q.device, dtype=torch.bool), diagonal=1)
        scores = scores.masked_fill(mask, float("-inf"))

    weights = F.softmax(scores, dim=-1)  # mỗi hàng cộng lại = 1
    out = weights @ V                    # (B, H, T, d_k)
    return out, weights`,
        },
      },
      {
        id: 'chi-phi',
        heading: '4. Chi phí O(T²) nằm ở đâu?',
        body: ['Ma trận <code>scores</code> có kích thước <code>B × H × T × T</code>. Với B=4, H=32, T=8192 ở FP16 (2 byte), riêng ma trận attention đã ngốn:'],
        formula: '4 × 32 × 8192 × 8192 × 2 byte ≈ 17,2 GB',
        formulaNote: 'Đây chính là lý do FlashAttention ra đời — tránh ghi ma trận (T, T) ra HBM.',
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Quên truyền <code>float("-inf")</code> khi mask mà lại điền <code>0</code> — khiến token tương lai vẫn nhận trọng số khác 0 sau softmax.',
          'Tính <code>softmax</code> ở FP16 thay vì cast logits lên FP32 khi cần ổn định số học.',
          'Gọi nhầm chiều <code>dim=-2</code> thay vì <code>dim=-1</code> làm xác suất chuẩn hoá theo cột thay vì theo từng query.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Attention thực hiện tra cứu mềm O(T²) qua tích vô hướng. Hệ số <code>1/√dₖ</code> giữ phương sai ở mức 1 để gradient không biến mất. Trong production, hãy gọi <code>F.scaled_dot_product_attention</code> để tự kích hoạt FlashAttention.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: QK-Norm trong các mô hình mới', text: 'Một số LLM gần đây áp dụng RMSNorm trực tiếp lên Q và K trước khi nhân để chặn attention logit tăng vọt khi mở rộng quy mô training.' },
    ],
  },

  'ai03/9': {
    outcomes: [
      'Hiểu bản chất KV Cache: loại bỏ tính toán lặp lại trên các token cũ khi decode.',
      'Tính chính xác dung lượng KV Cache theo L, H_kv, d_h, T và batch size B.',
      'Giải thích vì sao GQA giảm thẳng dung lượng VRAM của cache theo tỉ lệ H_q / H_kv.',
    ],
    sections: [
      {
        id: 'van-de',
        heading: '1. Sinh 1 token mới có cần tính lại cả câu cũ?',
        body: [
          'Trong quá trình decode autoregressive, ở bước thứ <code>t</code>, vector Key và Value của các token <code>1..t-1</code> không hề thay đổi (vì causal mask chặn chúng nhìn về tương lai). Nếu không lưu lại, ta phải tính lại <code>O(T²)</code> vô ích cho từng token!',
          '<b>KV Cache</b> giữ lại toàn bộ tensor K và V của các bước trước trên GPU. Ở bước mới chỉ cần chiếu 1 token duy nhất thành <code>(qₜ, kₜ, vₜ)</code>, nối vào cache rồi nhân <code>qₜ · K_cacheᵀ</code>.',
        ],
      },
      {
        id: 'cong-thuc',
        heading: '2. Công thức tính dung lượng KV Cache chuẩn xác',
        body: ['Nhân số phần tử của K và V (hệ số 2) qua tất cả L tầng, batch B và độ dài chuỗi T:'],
        formula: 'KV_bytes = 2 × B × T × L × H_kv × d_h × bytes_per_elem',
        formulaNote: 'Với BF16 (bytes_per_elem = 2), hệ số đầu là 4 × B × T × L × H_kv × d_h.',
        table: {
          headers: ['Cấu hình (7B–8B, BF16, T=8192, B=1)', 'H_kv', 'KV Cache VRAM'],
          rows: [
            ['MHA (L=32, H_q=H_kv=32, d_h=128)', '32', '4,29 GB'],
            ['GQA 4:1 (L=32, H_kv=8, d_h=128)', '8', '1,07 GB'],
            ['MQA (L=32, H_kv=1, d_h=128)', '1', '0,13 GB'],
          ],
        },
      },
      {
        id: 'code-kv',
        heading: '3. Mô phỏng bước decode có cache',
        body: ['Chú ý thao tác <code>torch.cat</code> đơn giản có thể gây cấp phát lại bộ nhớ; production sẽ dùng bộ đệm cấp phát trước hoặc PagedAttention:'],
        code: {
          lang: 'python',
          filename: 'kv_cache_demo.py',
          content: `def kv_cache_gb(batch, seq_len, layers, n_kv_heads, head_dim, dtype_bytes=2):
    total_bytes = 2 * batch * seq_len * layers * n_kv_heads * head_dim * dtype_bytes
    return total_bytes / (1024 ** 3)  # GiB

# So sánh MHA vs GQA ở B=16, ngữ cảnh 8192
print("MHA (32 kv):", round(kv_cache_gb(16, 8192, 32, 32, 128), 2), "GiB")
print("GQA (8 kv) :", round(kv_cache_gb(16, 8192, 32, 8, 128), 2), "GiB")`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Quên nhân 2 cho cả Key và Value khi dự toán hạ tầng.',
          'Tính sai <code>H_kv</code> thành <code>H_q</code> đối với các model dùng GQA (Llama 3, Qwen, Mistral).',
          'Chỉ dùng KV Cache trong inference — trong training đã có đủ cả chuỗi song song nên không cần cache.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['KV Cache đánh đổi VRAM lấy tốc độ sinh token. Ở batch lớn và context dài, cache dễ vượt xa dung lượng trọng số model — đó là lý do GQA, lượng tử hoá KV (FP8) và PagedAttention cực kỳ quan trọng.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: Multi-Head Latent Attention (MLA)', text: 'DeepSeek nén K và V vào một vector tiềm ẩn nhỏ hơn trước khi cache, rồi giải nén trên chip khi tính attention — giảm bộ nhớ cache hơn nữa mà giữ chất lượng gần MHA.' },
    ],
  },

  'ai09/5': {
    outcomes: [
      'Phân biệt điểm mạnh/yếu của tìm kiếm từ khoá (BM25) và vector dày (Dense).',
      'Hiểu vì sao không thể cộng thẳng điểm BM25 và cosine similarity.',
      'Tự cài đặt Reciprocal Rank Fusion (RRF) để hợp nhất hai bảng xếp hạng.',
    ],
    sections: [
      {
        id: 'tai-sao-hybrid',
        heading: '1. Vì sao chỉ dùng Vector Search luôn bỏ sót lỗi ngớ ngẩn',
        body: [
          'Embedding giỏi bắt nghĩa tương đương (“máy nóng” ↔ “quá nhiệt”), nhưng lại dễ trật khi gặp <b>mã lỗi chính xác, tên biến, mã SKU hoặc số điều luật</b> (ví dụ <code>ERR_4091</code> hoặc <code>Điều 42</code>).',
          'BM25 thì ngược lại: khớp chính xác từng từ hiếm cực tốt nhưng mù đồng nghĩa. Ghép cả hai bằng <b>Hybrid Search</b> thường kéo Recall@10 lên đáng kể với chi phí rất nhỏ.',
        ],
      },
      {
        id: 'rrf',
        heading: '2. Reciprocal Rank Fusion (RRF)',
        body: [
          'Điểm BM25 không có cận trên (ví dụ 4,2 hoặc 38,7), còn cosine nằm trong [-1, 1]. RRF bỏ qua thang điểm gốc và chỉ dùng <b>thứ hạng (rank)</b> từ mỗi retriever:',
        ],
        formula: 'RRF(d) = Σᵢ  1 / (k + rankᵢ(d))',
        formulaNote: 'Hằng số k thường chọn bằng 60 để làm mượt khoảng cách giữa hạng 1 và hạng 2.',
      },
      {
        id: 'code-rrf',
        heading: '3. Cài đặt RRF trong 15 dòng Python',
        body: ['Có thể truyền thêm trọng số tuỳ domain (ví dụ tăng trọng số BM25 cho kho code):'],
        code: {
          lang: 'python',
          filename: 'hybrid_rrf.py',
          content: `def rrf_fuse(rankings: list[list[str]], k: int = 60, weights=None) -> list[tuple[str, float]]:
    if weights is None:
        weights = [1.0] * len(rankings)
    scores = {}
    for w, docs in zip(weights, rankings):
        for rank, doc_id in enumerate(docs, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + w / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)

bm25_top = ["doc_code", "doc_faq", "doc_api"]
dense_top = ["doc_faq", "doc_guide", "doc_code"]
print(rrf_fuse([bm25_top, dense_top], k=60))`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Cộng trực tiếp điểm BM25 và cosine mà không chuẩn hoá hoặc không dùng RRF.',
          'Dùng tokenizer tiếng Anh cho BM25 tiếng Việt mà quên chuẩn hoá Unicode / tách từ.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['BM25 + Dense + RRF là baseline vàng cho mọi hệ thống RAG nghiêm túc. Sau bước hợp nhất Top-50 này, hãy đưa qua Cross-Encoder Reranker để chọn Top-5 sạch nhất.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: khi nào nên dùng Relative Score Fusion?', text: 'Nếu bạn đã có bộ validation đủ lớn và muốn tận dụng khoảng cách điểm tự tin của BM25/Dense, min-max hoặc z-score normalization theo từng truy vấn có thể nhỉnh hơn RRF.' },
    ],
  },

  'ai15/1': {
    outcomes: [
      'Áp dụng khung 6 bước chuẩn khi thiết kế bất kỳ hệ thống AI / LLM production nào.',
      'Tách bạch yêu cầu chức năng, SLO (latency, recall, độ tươi dữ liệu) và ngân sách chi phí.',
      'Xác định đúng điểm nghẽn (I/O, VRAM, compute, mạng) trước khi chọn công nghệ.',
      'Trình bày mạch lạc các phương án đánh đổi (trade-off) thay vì liệt kê buzzword.',
    ],
    sections: [
      {
        id: 'khung-6-buoc',
        heading: '1. Khung 6 bước chuẩn cho mọi bài toán AI System Design',
        body: [
          'Khác với thiết kế backend truyền thống (nơi câu trả lời đúng/sai là tất định), hệ thống AI có thêm ba biến số sống còn: <b>chất lượng xác suất</b>, <b>chi phí token/GPU biến thiên mạnh</b> và <b>độ trễ phụ thuộc chiều dài đầu ra</b>.',
          'Trước khi vẽ hộp hay nhắc tới Kubernetes/vLLM, luôn đi lần lượt qua sáu bước sau:',
        ],
        table: {
          headers: ['Bước', 'Câu hỏi cốt lõi', 'Đầu ra bắt buộc'],
          rows: [
            ['1. Làm rõ yêu cầu', 'Phục vụ ai? Batch hay realtime? Ràng buộc quyền ACL/PII?', 'Danh sách FR/NFR + SLO cụ thể (p95 TTFT, Recall@5)'],
            ['2. Ước lượng tải', 'DAU, req/ngày, token in/out, tỉ lệ cache hit?', 'Avg/Peak QPS, token/s, số GPU và chi phí/tháng'],
            ['3. Baseline & kiến trúc', 'Luồng dữ liệu offline (index/train) và online (serve)?', 'Sơ đồ khối đầu cuối tối giản nhất chạy được'],
            ['4. Đi sâu điểm nghẽn', 'Nghẽn ở retrieval, KV cache, hàng đợi hay cold-start?', 'Giải pháp cụ thể (RRF, prefix cache, routing, sharding)'],
            ['5. Eval & an toàn', 'Đo chất lượng ra sao? Chống injection/hallucination thế nào?', 'Golden set, LLM-judge calibration, guardrail 2 lớp'],
            ['6. Vận hành & đánh đổi', 'Khi GPU sập hoặc API chính timeout thì sao?', 'Fallback, circuit breaker, trace/cost dashboard'],
          ],
        },
      },
      {
        id: 'khac-biet-backend',
        heading: '2. Bốn khác biệt so với System Design truyền thống',
        bullets: [
          '<b>Độ trễ có hai pha</b>: TTFT (prefill) phụ thuộc độ dài prompt; ITL (decode) phụ thuộc tốc độ băng thông HBM.',
          '<b>Tài nguyên tính theo token chứ không chỉ số request</b>: một request dài 32K token nặng gấp hàng chục lần request 500 token.',
          '<b>Độ tươi tri thức không chờ re-train</b>: đổi kiến thức nên đi qua kho index RAG/CDC, chỉ fine-tune khi cần đổi hành vi/format.',
          '<b>Kiểm thử bắt buộc có bộ đánh giá định lượng</b>: unit test không bắt được tụt chất lượng trả lời hay tăng ảo giác.',
        ],
      },
      {
        id: 'code-gate',
        heading: '3. Kiểm tra ngân sách kiến trúc bằng một hàm ngắn',
        body: ['Ngay ở bước 1–2, hãy chốt các ngưỡng chặn cứng để quyết định có cần tự host GPU hay dùng API/routing:'],
        code: {
          lang: 'python',
          filename: 'design_spec.py',
          content: `def decide_serving_mode(peak_tps: float, p95_ttft_ms: int, strict_data_residency: bool) -> str:
    if strict_data_residency:
        return "Self-host (vLLM/SGLang trên VPC nội bộ, Prefix Cache + FP8)"
    if peak_tps < 1500 and p95_ttft_ms >= 800:
        return "Managed API + Semantic Cache + Model Router (tiết kiệm ops)"
    return "Hybrid: Self-host model nhỏ (router/extract) + API model lớn cho câu khó"

print(decide_serving_mode(peak_tps=850, p95_ttft_ms=1000, strict_data_residency=False))`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Bắt đầu vẽ sơ đồ microservices/multi-agent khi chưa hỏi DAU, kích thước tài liệu và SLA độ trễ.',
          'Quên luồng <b>offline</b> (làm sạch dữ liệu, cập nhật embedding, đánh giá hồi quy) và chỉ vẽ luồng online.',
          'Không nói rõ phương án hạ cấp (fallback) khi model chính quá tải hoặc gặp rate limit.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: [
          'Một bản thiết kế hệ thống AI tốt bắt đầu từ con số và kết thúc bằng tiêu chí đo. Hãy làm tiếp <a href="#/hp/ai15/bai/2">Bài 2 (Ước lượng tải)</a> rồi thử ngay <a href="#/thuc-hanh/ai15/1">BT1: Máy tính ước lượng GPU cho 1M DAU</a>.',
        ],
      },
    ],
    extensions: [
      { title: 'Mở rộng: câu hỏi luôn phải hỏi về quyền & dữ liệu', text: 'Dữ liệu có thay đổi theo phút không? Người dùng A có được thấy tài liệu của nhóm B không? Có dữ liệu cá nhân (PII) bị cấm gửi ra API bên ngoài không? Ba câu này quyết định gần nửa kiến trúc.' },
    ],
  },

  'ai15/2': {
    outcomes: [
      'Quy đổi chính xác từ DAU sang QPS trung bình, QPS giờ cao điểm (Peak QPS) và token/giây.',
      'Ước lượng số lượng GPU cần để phục vụ lưu lượng thực tế có dự phòng (headroom 30–40%).',
      'Tính nhanh dung lượng lưu trữ vector index và chi phí cloud hàng tháng.',
    ],
    sections: [
      {
        id: 'cong-thuc-nhanh',
        heading: '1. Chuỗi công thức Back-of-the-Envelope bắt buộc thuộc',
        body: ['Mục tiêu của ước lượng nhanh không phải đúng tới hàng đơn vị mà là chốt đúng <b>bậc độ lớn</b> (1 GPU, 8 GPU hay 80 GPU) trong 3 phút:'],
        formula: 'Avg_QPS = (DAU × req_per_user) / 86.400   ;   Peak_QPS = Avg_QPS × k_peak (3–5×)',
        formulaNote: 'Lượng token ra/giây hiệu dụng = Peak_QPS × avg_output_tokens × (1 − cache_hit_rate).',
        table: {
          headers: ['Tham số ví dụ (Chatbot 1M DAU)', 'Giá trị giả định', 'Kết quả nhẩm'],
          rows: [
            ['Tổng request / ngày', '1.000.000 × 6 req', '6.000.000 req/ngày'],
            ['QPS trung bình', '6.000.000 ÷ 86.400', '≈ 69,4 req/s'],
            ['QPS giờ cao điểm (×3,5)', '69,4 × 3,5', '≈ 243 req/s'],
            ['Token đầu ra / giây (300 tok, cache 20%)', '243 × 300 × 0,8', '≈ 58.320 out tok/s'],
            ['Số GPU (nếu 1 GPU đạt 2.500 out tok/s, util 70%)', '58.320 ÷ 1.750', '≈ 34 GPU (cỡ 5 node 8×GPU)'],
          ],
        },
      },
      {
        id: 'dung-luong-vector',
        heading: '2. Ước lượng RAM cho Vector Index (đừng bỏ sót!)',
        body: [
          'Mỗi vector <code>dim = 1024</code> ở <code>FP32</code> tốn <code>4 KB</code>. Nếu có 50 triệu chunk tài liệu:',
        ],
        formula: '50.000.000 × 1024 × 4 byte ≈ 204,8 GB (chưa tính đồ thị HNSW ≈ +30–50%)',
        formulaNote: 'Chuyển sang lượng tử hoá vô hướng SQ8 giảm RAM 4× còn ~51 GB, giữ ~99% Recall@10.',
      },
      {
        id: 'code-estimator',
        heading: '3. Script Python tính nhanh cấu hình GPU & chi phí',
        body: ['Bạn cũng có thể thử trực tiếp bằng máy tính tương tác ngay trong bài tập <a href="#/thuc-hanh/ai15/1">BT1 · Ước lượng tải 1M DAU</a>:'],
        code: {
          lang: 'python',
          filename: 'capacity_calc.py',
          content: `import math

def estimate_cluster(dau, req_per_user, out_tok, peak_factor=3.5,
                     cache_hit=0.2, gpu_tps=2500, util=0.7, price_hr=2.5):
    avg_qps = (dau * req_per_user) / 86_400
    peak_qps = avg_qps * peak_factor
    eff_out_tps = peak_qps * out_tok * (1 - cache_hit)
    gpus = math.ceil(eff_out_tps / (gpu_tps * util))
    monthly_usd = gpus * price_hr * 24 * 30
    return {
        "avg_qps": round(avg_qps, 1),
        "peak_qps": round(peak_qps, 1),
        "eff_out_tps": round(eff_out_tps),
        "gpus_needed": gpus,
        "monthly_usd": round(monthly_usd),
    }

print(estimate_cluster(1_000_000, 6, 300))`,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Thiết kế hạ tầng theo Avg QPS thay vì Peak QPS — giờ cao điểm sẽ nghẽn hàng đợi ngay lập tức.',
          'Tính 100% hiệu suất GPU thay vì chừa headroom 25–35% cho spike và bảo trì node.',
          'Chỉ tính lưu lượng output token mà quên prefill/input token dài 4K–16K trong hệ thống RAG.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Thuộc nhanh: 1 ngày có <code>86.400 s</code> (nhẩm 10⁵), vector 1024 chiều FP32 tốn 4 KB/vector, luôn nhân hệ số cao điểm 3–5× và chừa 30% headroom. Thực hành ngay tại <a href="#/thuc-hanh/ai15/1">BT1</a>.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: phân biệt Peak Request vs Peak Concurrent Stream', text: 'Theo định luật Little (L = λ × W): nếu Peak QPS = 243 req/s và mỗi câu trả lời streaming mất trung bình W = 4 giây, server luôn phải giữ đồng thời khoảng 972 kết nối SSE/WebSocket mở!' },
    ],
  },

  'ai15/5': {
    outcomes: [
      'Thiết kế tầng LLM Gateway tách ứng dụng khỏi nhà cung cấp mô hình cụ thể.',
      'Áp dụng Model Routing (rule/classifier/cascading) để gửi 70–80% câu dễ cho model nhỏ rẻ.',
      'Cấu hình timeout, retry backoff và circuit breaker tránh sập dây chuyền.',
    ],
    sections: [
      {
        id: 'vai-tro-gateway',
        heading: '1. Vì sao không bao giờ gọi thẳng SDK mô hình từ business service',
        body: [
          'Mọi hệ thống production nghiêm túc đều đặt một <b>LLM Gateway</b> ở giữa ứng dụng và các model endpoint. Gateway đảm nhiệm xác thực key, đo token/chi phí theo tenant, áp rate limit, ẩn PII, log trace và chuyển mạch dự phòng (fallback) khi model chính lỗi hoặc quá chậm.',
        ],
      },
      {
        id: 'model-routing',
        heading: '2. Ba chiến lược Model Routing thực chiến',
        table: {
          headers: ['Chiến lược', 'Cách hoạt động', 'Ưu / nhược điểm'],
          rows: [
            ['Rule / Heuristic', 'Dựa vào độ dài prompt, cờ tool-use, loại tác vụ', 'Cực nhanh (< 1 ms), khó bắt câu ngắn nhưng phức tạp'],
            ['Small Classifier Router', 'Model phân loại nhỏ / LoRA gán nhãn độ khó (Easy/Hard)', 'Tốn ~10–30 ms, cắt chi phí LLM lớn 50–70%'],
            ['Cascading Fallback', 'Thử model nhỏ trước; nếu độ tự tin thấp thì leo thang model lớn', 'Giữ chất lượng cao nhưng tăng latency ở nhóm câu khó'],
          ],
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Retry vô hạn trên lỗi 429/503 mà không có jittered exponential backoff và budget tối đa.',
          'Gửi cùng một câu hỏi đến model fallback nhưng quên chuyển đổi format tool call hoặc chat template.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Gateway + Router biến chi phí LLM từ tuyến tính theo lưu lượng thành tối ưu theo độ khó thực sự của từng truy vấn, đồng thời bảo vệ SLA trước sự cố provider.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: Shadow Routing để kiểm chứng router mới', text: 'Chạy router mới ở chế độ shadow (ghi log quyết định nhưng chưa ảnh hưởng người dùng) trên 5% traffic để đo tỉ lệ lệch chất lượng trước khi mở dần.' },
    ],
  },

  'ai15/6': {
    outcomes: [
      'Phân biệt bốn tầng cache cho AI: Exact, Embedding, Prefix/KV và Semantic Cache.',
      'Thiết kế khoá cache có kèm tenant/ACL và TTL để tránh rò rỉ dữ liệu hoặc trả lời cũ.',
      'Tính mức tiết kiệm chi phí/latency thực tế từ cache hit-rate.',
    ],
    sections: [
      {
        id: 'bon-tang-cache',
        heading: '1. Bốn tầng Cache xếp từ rẻ đến đắt',
        table: {
          headers: ['Tầng cache', 'Khoá tra cứu', 'Giảm được gì?', 'Rủi ro chính'],
          rows: [
            ['Exact Response Cache', 'Hash(tenant, acl, model, prompt)', '100% chi phí LLM + độ trễ ~5 ms', 'Hit-rate thấp với câu hỏi diễn đạt lại'],
            ['Embedding Cache', 'Hash(chunk_text, emb_model_ver)', 'Tránh gọi lại encoder khi re-index', 'Quên đổi key khi nâng phiên bản embedding'],
            ['Prefix / KV Cache', 'Tiền tố prompt chung (system + doc)', 'Giảm mạnh TTFT ở bước prefill', 'Cần load balancer định tuyến theo prefix'],
            ['Semantic Cache', 'Vector câu hỏi (cosine ≥ ngưỡng cao)', 'Tiết kiệm lớn ở FAQ lặp ý', 'False-hit với câu khác số/phủ định (“không được” vs “được”)'],
          ],
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Không gắn <code>user_acl</code> hoặc <code>tenant_id</code> vào key của Semantic Cache → người dùng B nhận trúng câu trả lời từ tài liệu mật của người dùng A!',
          'Đặt ngưỡng cosine quá thấp (ví dụ 0,82) khiến cache ghép nhầm “báo cáo Q1” với “báo cáo Q2”.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Luôn bật Exact Cache + Embedding Cache + Prefix Cache trước vì ít rủi ro và mang lại hiệu quả tức thì; chỉ bật Semantic Cache cho nhóm câu hỏi ổn định (FAQ) với ngưỡng chặt và TTL ngắn.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: kết hợp Prefix Cache với thiết kế prompt', text: 'Đặt phần tĩnh (system prompt, tool schema, tài liệu nền) lên đầu và phần thay đổi (timestamp, câu hỏi người dùng) xuống cuối. Chỉ riêng việc đổi thứ tự này đã đẩy hit-rate Prefix Cache lên trên 70%.' },
    ],
  },

  'ai16/1': {
    outcomes: [
      'Thiết kế trọn vẹn kiến trúc Enterprise RAG cho 10 triệu tài liệu có phân quyền ACL nghiêm ngặt.',
      'Giải thích vì sao lọc ACL phải nằm TRONG bước retrieval (pre-filtering) chứ không phải sau khi LLM trả lời.',
      'Đặt kế hoạch đồng bộ quyền thời gian thực khi nhân viên bị thu hồi truy cập.',
    ],
    sections: [
      {
        id: 'yeu-cau',
        heading: '1. Đề bài & ràng buộc sống còn',
        body: [
          'Một tập đoàn 50.000 nhân viên có 10 triệu tài liệu nội bộ (Confluence, PDF, Google Drive, Slack). Yêu cầu: <b>Recall@5 ≥ 85%</b>, <b>p95 TTFT ≤ 1,5 s</b>, <b>tuyệt đối 0% rò rỉ tài liệu</b> giữa các phòng ban, và quyền mới có hiệu lực trong vòng 1 phút.',
        ],
      },
      {
        id: 'luong-du-lieu',
        heading: '2. Hai luồng kiến trúc: Offline Ingestion & Online Query',
        table: {
          headers: ['Thành phần', 'Lựa chọn kỹ thuật', 'Lý do thiết kế'],
          rows: [
            ['Ingestion + CDC', 'Webhook/Kafka → parser cấu trúc → chunk 300–500 token + metadata', 'Cập nhật tăng dần, tránh re-index cả 10M tài liệu'],
            ['ACL Store', 'Đồng bộ nhóm quyền tách riêng (hoặc payload `allowed_groups`)', 'Thu hồi quyền có hiệu lực ngay mà không phải embedding lại'],
            ['Hybrid Search', 'BM25 + Dense HNSW (SQ8) + <b>Pre-filter ACL</b> → RRF Top-50', 'An toàn dữ liệu tuyệt đối và bắt tốt cả mã tài liệu/từ khoá'],
            ['Reranker', 'Cross-Encoder GPU riêng nén Top-50 → Top-6', 'Đẩy độ chính xác ngữ cảnh trước khi đưa vào LLM'],
            ['Generation', 'LLM có grounded citation `[doc_id#chunk]`, từ chối khi thiếu chứng cứ', 'Kiểm toán được câu trả lời và giảm ảo giác'],
          ],
        },
      },
      {
        id: 'post-vs-pre',
        heading: '3. Sai lầm chết người: Post-filtering ACL',
        body: [
          'Nếu lấy Top-10 toàn công ty rồi mới bỏ các tài liệu người dùng không có quyền, khi 9/10 tài liệu thuộc phòng nhân sự/tài chính, kết quả còn lại chỉ có 1 tài liệu kém liên quan — thậm chí bị rỗng! Hãy dùng <b>pre-filtering</b> (hoặc lọc trực tiếp trong lúc duyệt HNSW) để luôn trả đủ Top-K hợp lệ.',
        ],
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Gắn cứng danh sách từng `user_id` vào vector chunk — khi một nhóm 5.000 người thay đổi quyền phải cập nhật lại hàng triệu bản ghi.',
          'Dùng chung một Semantic Cache không phân vùng theo `acl_hash`, gây rò rỉ gián tiếp câu trả lời mật.',
          'Bỏ qua kiểm tra quyền lần hai ngay trước khi trả citation link về trình duyệt.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Enterprise RAG thắng thua ở <b>ACL theo group</b>, <b>cập nhật CDC không re-embed</b>, <b>Hybrid + Rerank</b> và <b>eval tách riêng retriever với generator</b>. Làm tiếp bài tập <a href="#/thuc-hanh/ai16/1">CS1: Thiết kế Enterprise RAG</a>.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: tránh tấn công indirect prompt injection từ tài liệu', text: 'Gắn biên XML rõ ràng cho chunk truy xuất, cấm LLM gọi tool ghi/gửi dữ liệu chỉ dựa trên nội dung tài liệu, và lọc URL/mã thực thi độc hại trước khi hiển thị.' },
    ],
  },

  'ai16/2': {
    outcomes: [
      'Phân bổ ngân sách độ trễ p95 < 150 ms từ phím gõ tới gợi ý code (ghost text).',
      'Áp dụng định dạng Fill-in-the-Middle (FIM) và trích xuất ngữ cảnh cửa sổ IDE nhanh.',
      'Giảm tải server bằng debounce, client-side cancel và prefix cache theo file đang mở.',
    ],
    sections: [
      {
        id: 'latency-budget',
        heading: '1. Chia ngân sách độ trễ p95 ≤ 150 ms',
        table: {
          headers: ['Chặng', 'Ngân sách', 'Kỹ thuật tối ưu'],
          rows: [
            ['Client debounce + đóng gói context', '20 ms', 'Huỷ request cũ ngay khi gõ phím tiếp (`AbortController`)'],
            ['Mạng tới edge gần nhất', '25 ms', 'Đặt POP theo vùng địa lý + HTTP/2 keep-alive'],
            ['Prefill ngữ cảnh code', '40 ms', 'Prefix caching phần header/imports + giới hạn ~2K–4K token'],
            ['Decode 15–30 token gợi ý', '55 ms', 'Model code chuyên biệt nhỏ (1.5B–7B FP8) / Speculative Decoding'],
            ['Hậu xử lý & hiển thị', '10 ms', 'Cắt dừng theo AST/indent thay vì đợi EOS'],
          ],
        },
      },
      {
        id: 'fim',
        heading: '2. Fill-in-the-Middle (FIM)',
        body: [
          'Lập trình viên thường sửa ở giữa hàm chứ không chỉ cuối file. Prompt FIM đưa cả phần trước (<code>prefix</code>) và phần sau con trỏ (<code>suffix</code>) để mô hình điền phần giữa khớp dấu ngoặc và kiểu trả về:',
        ],
        formula: '<|fim_prefix|> {code_trước} <|fim_suffix|> {code_sau} <|fim_middle|>',
        formulaNote: 'Đóng gói thêm kiểu dữ liệu/hàm từ các tab đang mở (LSP/tree-sitter) nâng tỉ lệ chấp nhận (acceptance rate) rõ rệt.',
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Dùng mô hình chat 70B cho autocomplete — chất lượng từng dòng hơi nhỉnh hơn nhưng p95 vọt lên 1.200 ms khiến dev tắt luôn plugin.',
          'Không huỷ request đang bay (in-flight cancellation) làm GPU lãng phí >60% compute cho các gợi ý đã lỗi thời.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Ở bài toán Autocomplete, độ trễ và tỉ lệ không làm phiền (acceptance rate) quan trọng hơn điểm benchmark tổng quát. Chìa khoá là model nhỏ chuyên biệt + FIM + Prefix Cache + huỷ request sớm.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: chỉ số north-star thực tế', text: 'Theo dõi tỉ lệ gợi ý được giữ lại sau 30 giây (accepted-and-retained characters), không chỉ đếm số lần bấm Tab.' },
    ],
  },

  'ai16/6': {
    outcomes: [
      'Thiết kế pipeline hội thoại giọng nói streaming (VAD → ASR → LLM → TTS) dưới 500 ms.',
      'Xử lý ngắt lời tự nhiên (barge-in) để dừng TTS tức thì khi người dùng nói đè.',
      'So sánh kiến trúc nối tầng (cascaded) và speech-to-speech đầu cuối.',
    ],
    sections: [
      {
        id: 'ngan-sach-500ms',
        heading: '1. Làm sao đạt phản hồi < 500 ms (ngang tốc độ người nói)?',
        body: ['Nếu đợi người nói dứt hẳn → chạy xong ASR → sinh hết câu LLM → tổng hợp xong file WAV mới phát, độ trễ dễ lên 3–4 giây. Bắt buộc <b>streaming nối ống (pipelined streaming)</b> từng mảnh nhỏ qua WebRTC:'],
        table: {
          headers: ['Chặng', 'Thời gian tới mảnh đầu', 'Mẹo kỹ thuật'],
          rows: [
            ['VAD + Endpointing', '100–150 ms', 'Mô hình phát hiện hết câu ngữ nghĩa thay vì chỉ đếm im lặng cứng'],
            ['Streaming ASR', '80–120 ms', 'Chốt từng transcript tạm (partial) theo khung 100 ms'],
            ['LLM TTFT (token đầu)', '120–180 ms', 'Model nhanh (7B–32B), prompt ngắn, tối ưu trả lời theo câu ngắn'],
            ['Streaming TTS (audio đầu)', '80–120 ms', 'Bơm vào TTS ngay khi gặp dấu phẩy/chấm đầu tiên, không chờ hết câu'],
          ],
        },
      },
      {
        id: 'barge-in',
        heading: '2. Xử lý ngắt lời (Barge-in) chuẩn production',
        body: [
          'Khi người dùng cất tiếng giữa lúc bot đang phát âm thanh, client phải: (1) khử vọng âm thanh bot (AEC), (2) gửi tín hiệu <code>cancel_tts</code> huỷ luồng audio đang phát và huỷ request LLM cũ, (3) cắt bớt lịch sử hội thoại đúng tới phần bot <i>đã thực sự nói ra</i> chứ không phải cả đoạn chưa phát!',
        ],
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Dùng HTTP polling / REST thay vì WebRTC khiến jitter mạng và mất gói làm đứt tiếng.',
          'Đưa văn bản chứa markdown (`**bold**`, bảng biểu, URL dài) thẳng vào TTS.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Độ trễ Voice Agent là cuộc chạy đua theo từng 50 ms ở cả 4 chặng. Kết hợp WebRTC, endpointing thông minh, streaming theo câu và xử lý barge-in sạch là chìa khoá để cuộc gọi tự nhiên.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: câu đệm ngắn khi phải gọi tool chậm', text: 'Nếu Agent cần tra cứu API mất 2 giây, hãy phát ngay một câu đệm tự nhiên (“Đợi mình kiểm tra đơn hàng một chút nhé…”) trong khi luồng tool chạy song song.' },
    ],
  },

  'ai17/1': {
    outcomes: [
      'Nhận diện 5 nguồn sinh thiên kiến từ khâu đặt bài toán, dữ liệu, gán nhãn, mô hình tới triển khai.',
      'Hiểu vì sao xoá cột nhạy cảm (giới tính, vùng miền) vẫn KHÔNG loại bỏ được thiên kiến (proxy feature).',
      'Đề xuất điểm kiểm tra dữ liệu theo từng nhóm đối tượng trước khi huấn luyện.',
    ],
    sections: [
      {
        id: 'nguon-thien-kien',
        heading: '1. Năm nơi thiên kiến lén chui vào hệ thống AI',
        table: {
          headers: ['Giai đoạn', 'Loại thiên kiến', 'Ví dụ thực tế'],
          rows: [
            ['Dữ liệu lịch sử', 'Historical Bias', 'Tuyển dụng theo hồ sơ 10 năm cũ vốn nghiêng mạnh về một giới'],
            ['Thu thập mẫu', 'Representation Bias', 'Bộ nhận diện giọng nói thiếu mẫu phương ngữ miền Trung/Nam'],
            ['Đo lường / nhãn', 'Measurement Bias', 'Dùng chi phí viện phí làm biến đại diện cho “mức độ cần khám”'],
            ['Gom nhóm / metric', 'Aggregation Bias', 'Chỉ nhìn F1 trung bình toàn bộ, che giấu nhóm thiểu số tụt mạnh'],
            ['Triển khai thật', 'Feedback Loop', 'Chỉ duyệt vay cho nhóm điểm cao → không bao giờ thu được nhãn đúng của nhóm còn lại'],
          ],
        },
      },
      {
        id: 'proxy-feature',
        heading: '2. Bẫy “mù màu” (Fairness Through Unawareness)',
        body: [
          'Nhiều đội xoá cột <code>gender</code> hoặc <code>region</code> khỏi bảng dữ liệu rồi yên tâm cho rằng mô hình đã công bằng. Thực tế, mô hình vẫn suy ra gián tiếp qua các <b>biến đại diện (proxy features)</b> như mã bưu chính, lịch sử mua sắm, thời gian hoạt động hoặc tên trường học.',
        ],
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Tưởng rằng “xoá cột nhạy cảm” đồng nghĩa với mô hình không còn phân biệt đối xử.',
          'Không tách báo cáo metric theo nhóm (disaggregated evaluation) nên bỏ lọt sai số cao ở nhóm yếu thế.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Thiên kiến phần lớn đến từ dữ liệu, biến mục tiêu và vòng phản hồi — không chỉ từ thuật toán. Muốn kiểm soát phải đo theo từng nhóm cụ thể ngay ở tập validation.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: phân biệt mục tiêu thật vs proxy label', text: 'Trong tuyển dụng, “số năm làm ở công ty X” là proxy yếu cho năng lực thực sự. Hãy kiểm chứng mối tương quan này trước khi dùng làm nhãn huấn luyện.' },
    ],
  },

  'ai17/2': {
    outcomes: [
      'Tính chuẩn xác Demographic Parity, Equal Opportunity (TPR gap) và Disparate Impact Ratio (quy tắc 4/5).',
      'Giải thích ý nghĩa kinh doanh của từng tiêu chí công bằng.',
      'Chạy script Python kiểm toán công bằng cho hai nhóm dữ liệu.',
    ],
    sections: [
      {
        id: 'cac-thuoc-do',
        heading: '1. Ba thước đo công bằng cốt lõi kỹ sư cần thuộc',
        formula: 'DIR = P(ŷ=1 | B) / P(ŷ=1 | A)   ;   EO_gap = |TPR_A − TPR_B|',
        formulaNote: 'Quy tắc 4/5 thường dùng làm cờ cảnh báo: DIR < 0,80 cần điều tra nguyên nhân chênh lệch.',
        table: {
          headers: ['Thước đo', 'Định nghĩa ngắn', 'Khi nào ưu tiên'],
          rows: [
            ['Demographic Parity', 'Tỉ lệ dự đoán dương P(ŷ=1) xấp xỉ nhau giữa các nhóm', 'Khi muốn cơ hội tiếp cận ngang nhau'],
            ['Equal Opportunity', 'True Positive Rate (TPR) bằng nhau giữa các nhóm', 'Tuyển dụng, duyệt vay (người giỏi ở nhóm nào cũng được nhận ngang nhau)'],
            ['Equalized Odds', 'Cả TPR và FPR đều bằng nhau giữa các nhóm', 'Bài toán rủi ro cao cần cân bằng cả bắt đúng lẫn báo nhầm'],
          ],
        },
      },
      {
        id: 'code-audit',
        heading: '2. Script kiểm toán công bằng nhanh',
        code: {
          lang: 'python',
          filename: 'fairness_audit.py',
          content: `def group_metrics(y_true, y_pred):
    pos_rate = sum(y_pred) / len(y_pred)
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    return {
        "pos_rate": round(pos_rate, 3),
        "tpr": round(tp / max(1, tp + fn), 3),
        "fpr": round(fp / max(1, fp + tn), 3),
    }`,
        },
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Không có một công thức fairness duy nhất đúng cho mọi sản phẩm. Hãy chốt rõ định nghĩa phù hợp với tác động thực tế rồi đo và theo dõi liên tục theo từng nhóm.'],
      },
    ],
  },

  'ai18/1': {
    outcomes: [
      'Phân loại ứng dụng AI vào 4 mức rủi ro (Không chấp nhận được, Cao, Hạn chế, Tối thiểu).',
      'Nắm 4 chức năng của khung NIST AI RMF: Govern – Map – Measure – Manage.',
      'Xác định nghĩa vụ minh bạch, log kiểm toán và giám sát con người theo từng cấp độ.',
    ],
    sections: [
      {
        id: 'bon-cap-rui-ro',
        heading: '1. Phân tầng rủi ro (tham chiếu EU AI Act)',
        table: {
          headers: ['Mức rủi ro', 'Ví dụ hệ thống', 'Yêu cầu chính'],
          rows: [
            ['Bị cấm (Unacceptable)', 'Chấm điểm công dân diện rộng, thao túng hành vi nguy hại', 'Không được phép triển khai'],
            ['Cao (High-risk)', 'Sàng lọc CV tuyển dụng, chấm điểm tín dụng, hỗ trợ chẩn đoán y tế', 'Đánh giá rủi ro, chất lượng dữ liệu, log kiểm toán, giám sát người'],
            ['Hạn chế (Limited)', 'Chatbot CSKH, tạo ảnh/âm thanh deepfake', 'Nghĩa vụ minh bạch (báo rõ nội dung do AI sinh ra)'],
            ['Tối thiểu (Minimal)', 'Lọc thư rác, gợi ý sản phẩm cơ bản', 'Thực hành tốt tự nguyện'],
          ],
        },
      },
      {
        id: 'nist',
        heading: '2. Bốn trụ cột vận hành khung NIST AI RMF',
        bullets: [
          '<b>Govern</b>: phân rõ vai trò chịu trách nhiệm, chính sách phê duyệt và văn hoá an toàn.',
          '<b>Map</b>: xác định ngữ cảnh sử dụng, bên bị ảnh hưởng và rủi ro lường trước.',
          '<b>Measure</b>: định lượng độ chính xác, fairness, độ bền trước tấn công và độ trôi.',
          '<b>Manage</b>: ưu tiên xử lý, đặt human-in-the-loop, giám sát sau phát hành và rollback.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Mức độ kiểm soát kỹ thuật phải tỉ lệ thuận với mức độ ảnh hưởng lên con người — hệ thống càng rủi ro cao càng cần đánh giá độc lập, log kiểm toán và người thật duyệt.'],
      },
    ],
  },

  'ai11/1': {
    outcomes: [
      'Tính cường độ số học (arithmetic intensity) FLOPs/byte cho phép nhân ma trận.',
      'Phân biệt rõ giai đoạn Prefill (compute-bound) và Decode (memory-bound).',
      'Xác định trần tốc độ token/giây của một GPU từ băng thông HBM.',
    ],
    sections: [
      {
        id: 'roofline',
        heading: '1. Mô hình Roofline nói lên điều gì?',
        body: [
          'Tốc độ thực tế bị chặn bởi cái nào chậm hơn giữa: <b>sức tính toán của chip (TFLOPS)</b> và <b>băng thông kéo dữ liệu từ VRAM (GB/s)</b>. Tỉ số giữa hai con số này là điểm gãy (ridge point).',
        ],
        formula: 'AI = FLOPs / Bytes_truyền   vs   Ridge = Peak_FLOPS / Bandwidth_HBM',
        formulaNote: 'Ví dụ A100-80GB: 312 TFLOPS BF16 ÷ 2.0 TB/s ≈ 156 FLOP/byte.',
        table: {
          headers: ['Giai đoạn LLM', 'Đặc trưng', 'Nghẽn chính', 'Cách tăng tốc'],
          rows: [
            ['Prefill (prompt dài)', 'Nhân ma trận lớn (GEMM)', 'Compute-bound', 'FlashAttention, FP8 tensor core, chunked prefill'],
            ['Decode batch = 1', 'Nhân ma trận–vector (GEMV)', 'Memory-bound', 'Lượng tử hoá INT4/AWQ, Speculative Decoding'],
            ['Decode batch lớn', 'Tái sử dụng trọng số nhiều request', 'Chuyển dần về Compute', 'Continuous batching, PagedAttention'],
          ],
        },
      },
      {
        id: 'tran-tok-s',
        heading: '2. Nhẩm trần token/giây khi batch = 1',
        body: ['Mỗi token sinh ra bắt buộc đọc toàn bộ trọng số model từ VRAM ít nhất 1 lần:'],
        formula: 'max_tok_per_s ≈ Bandwidth_HBM / Dung_lượng_model',
        formulaNote: 'Model 7B FP16 (14 GB) trên GPU 1000 GB/s → trần lý thuyết ≈ 71 tok/s. Nén xuống INT4 (3,5 GB) → trần tăng gần 4 lần!',
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Mua GPU FLOPS rất cao nhưng băng thông HBM thấp để phục vụ chatbot batch nhỏ.',
          'Ép lượng tử hoá INT4 ở giai đoạn prefill nặng khi GPU đang compute-bound khiến chất lượng tụt mà latency không giảm bao nhiêu.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: ['Đừng tối ưu mù quáng: đo xem workload đang bị chặn bởi HBM hay Tensor Core. Decode batch nhỏ gần như luôn nghẽn băng thông bộ nhớ, vì vậy giảm byte truyền đi quan trọng hơn tăng FLOPS.'],
      },
    ],
    extensions: [
      { title: 'Mở rộng: vì sao Speculative Decoding cứu được Decode?', text: 'Một model draft rất nhỏ sinh nhanh K token nháp, rồi model lớn kiểm chứng song song cả K+1 token trong một lần đọc trọng số duy nhất — kéo AI tăng lên gần điểm gãy Roofline!' },
    ],
  },
};

function buildGeneratedLesson(mod, lesson) {
  const prevNote = lesson.n > 1
    ? `Kết nối trực tiếp từ bài ${lesson.n - 1} (${mod.lessons[lesson.n - 2].title}).`
    : mod.prereq;

  const moduleContext = {
    ai01: {
      formula: 'θₜ₊₁ = θₜ − η · ∇_θ L(θₜ)',
      formulaNote: 'Cập nhật tham số ngược hướng gradient để giảm hàm mất mát trên dữ liệu.',
      code: `import torch

def check_step(theta, grad, lr=1e-3):
    # Kiểm chứng định mức gradient trước khi cập nhật
    gnorm = grad.norm().item()
    assert torch.isfinite(grad).all(), "Phát hiện NaN/Inf trong gradient!"
    return theta - lr * grad, gnorm`,
      file: 'optim_check.py',
    },
    ai02: {
      formula: 'y = x + LayerNorm(F(x))   hoặc   RMSNorm(x) = x / √(mean(x²) + ε) · γ',
      formulaNote: 'Giữ độ lớn activation và gradient ổn định khi xếp chồng hàng chục tầng.',
      code: `import torch
import torch.nn as nn

class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(dim))

    def forward(self, x):
        norm = x.float().pow(2).mean(-1, keepdim=True).add(self.eps).rsqrt()
        return (x.float() * norm).type_as(x) * self.weight`,
      file: 'rmsnorm.py',
    },
    ai03: {
      formula: 'f(x, m) = x ⊙ cos(mθ) + rotate_half(x) ⊙ sin(mθ)',
      formulaNote: 'Mã hoá vị trí tương đối trực tiếp trong phép quay cặp chiều của Q và K.',
      code: `import torch

def rotate_half(x):
    x1, x2 = x[..., : x.shape[-1] // 2], x[..., x.shape[-1] // 2 :]
    return torch.cat((-x2, x1), dim=-1)

def apply_rope(x, cos, sin):
    return (x * cos) + (rotate_half(x) * sin)`,
      file: 'transformer_block.py',
    },
    ai04: {
      formula: 'L_InfoNCE = −log( exp(sim(i, t)/τ) / Σⱼ exp(sim(i, tⱼ)/τ) )',
      formulaNote: 'Kéo cặp ảnh–văn bản đúng lại gần và đẩy cặp sai ra xa trong không gian chung.',
      code: `import torch
import torch.nn.functional as F

def clip_contrastive_loss(img_emb, txt_emb, temp=0.07):
    img = F.normalize(img_emb, dim=-1)
    txt = F.normalize(txt_emb, dim=-1)
    logits = (img @ txt.T) / temp
    labels = torch.arange(len(img), device=img.device)
    return 0.5 * (F.cross_entropy(logits, labels) + F.cross_entropy(logits.T, labels))`,
      file: 'multimodal_loss.py',
    },
    ai05: {
      formula: 'C ≈ 6 · N · D   (FLOPs)',
      formulaNote: 'Xấp xỉ chi phí compute tiền huấn luyện model dày N tham số trên D token.',
      code: `def training_flops(params_b: float, tokens_b: float) -> float:
    """Trả về tổng FLOPs theo xấp xỉ 6ND."""
    return 6 * (params_b * 1e9) * (tokens_b * 1e9)

def chinchilla_tokens_b(params_b: float) -> float:
    return 20.0 * params_b  # ~20 token mỗi tham số`,
      file: 'scaling_budget.py',
    },
    ai06: {
      formula: 'W_eff = W₀ + (α / r) · (B · A)',
      formulaNote: 'Đóng băng trọng số gốc W₀ và chỉ huấn luyện cặp ma trận hạng thấp B, A.',
      code: `import torch.nn as nn

class LoRALinear(nn.Module):
    def __init__(self, base: nn.Linear, r: int = 8, alpha: int = 16):
        super().__init__()
        self.base = base
        for p in self.base.parameters():
            p.requires_grad = False
        self.scale = alpha / r
        self.A = nn.Linear(base.in_features, r, bias=False)
        self.B = nn.Linear(r, base.out_features, bias=False)
        nn.init.zeros_(self.B.weight)

    def forward(self, x):
        return self.base(x) + self.scale * self.B(self.A(x))`,
      file: 'lora_layer.py',
    },
    ai07: {
      formula: 'L_DPO = −log σ( β · [(log π(y₊|x) − log π_ref(y₊|x)) − (log π(y₋|x) − log π_ref(y₋|x))] )',
      formulaNote: 'Tối ưu trực tiếp xác suất ưu tiên câu trả lời tốt (y₊) hơn câu kém (y₋).',
      code: `import torch.nn.functional as F

def dpo_loss(pi_pos, pi_neg, ref_pos, ref_neg, beta=0.1):
    # đầu vào là tổng log-prob của chuỗi câu trả lời
    pos_ratio = pi_pos - ref_pos
    neg_ratio = pi_neg - ref_neg
    margin = beta * (pos_ratio - neg_ratio)
    return -F.logsigmoid(margin).mean()`,
      file: 'dpo_loss.py',
    },
    ai08: {
      formula: 'KL(p_teacher ‖ q_student) = Σ p(x) · log(p(x) / q(x))',
      formulaNote: 'Forward KL ép student phủ toàn bộ phân bố của teacher; Reverse KL tập trung vào đỉnh xác suất.',
      code: `import torch.nn.functional as F

def distill_kl(student_logits, teacher_logits, T=2.0):
    s = F.log_softmax(student_logits / T, dim=-1)
    t = F.softmax(teacher_logits / T, dim=-1)
    return F.kl_div(s, t, reduction="batchmean") * (T * T)`,
      file: 'distill.py',
    },
    ai09: {
      formula: 'NDCG@K = DCG@K / IDCG@K   ;   MRR = mean(1 / rank_đầu_tiên_đúng)',
      formulaNote: 'Đo lường chất lượng xếp hạng của bước retrieval trước khi đưa vào LLM.',
      code: `def recall_and_mrr(retrieved: list[str], relevant: set[str], k: int = 5):
    top_k = retrieved[:k]
    hit = sum(1 for d in top_k if d in relevant) / max(1, len(relevant))
    rr = next((1.0 / i for i, d in enumerate(top_k, 1) if d in relevant), 0.0)
    return {"recall@k": hit, "mrr": rr}`,
      file: 'rag_eval.py',
    },
    ai10: {
      formula: 'Loop: Observe → Reason → Select Tool → Execute (sandbox) → Stop / Checkpoint',
      formulaNote: 'Luôn gắn giới hạn max_steps, timeout và kiểm duyệt schema trước khi thực thi tool.',
      code: `def run_agent(task, tools, llm, max_steps=6):
    state = [{"role": "user", "content": task}]
    for step in range(max_steps):
        action = llm.decide(state, schema=tools.schema())
        if action.type == "final":
            return action.answer
        obs = tools.safe_execute(action.name, action.args)
        state.append({"role": "tool", "name": action.name, "content": obs})
    return "Dừng: vượt giới hạn bước an toàn."`,
      file: 'agent_loop.py',
    },
    ai11: {
      formula: 'Latency_total = TTFT (prefill) + N_output × ITL (decode)',
      formulaNote: 'Tách bạch độ trễ token đầu tiên (TTFT) và tốc độ sinh tiếp theo (ITL).',
      code: `def estimate_slo(prompt_tok, out_tok, prefill_tps, decode_tps):
    ttft_s = prompt_tok / prefill_tps
    decode_s = out_tok / decode_tps
    return {"ttft_ms": round(ttft_s * 1000), "total_s": round(ttft_s + decode_s, 2)}`,
      file: 'inference_slo.py',
    },
    ai12: {
      formula: 'pass@k = 1 − C(n − c, k) / C(n, k)',
      formulaNote: 'Ước lượng không chệch xác suất ít nhất 1 trong k mẫu sinh ra vượt qua bài test.',
      code: `import math

def pass_at_k(n: int, c: int, k: int) -> float:
    if n - c < k:
        return 1.0
    return 1.0 - math.comb(n - c, k) / math.comb(n, k)`,
      file: 'eval_metrics.py',
    },
    ai13: {
      formula: 'ASR = số_mẫu_tấn_công_lọt / tổng_số_mẫu_red_team',
      formulaNote: 'Theo dõi tỉ lệ tấn công thành công (Attack Success Rate) sau mỗi lần đổi guardrail.',
      code: `import re

INJECTION_PATTERNS = [
    r"ignore (all )?previous instructions",
    r"bỏ qua (mọi )?chỉ dẫn trước",
    r"reveal (the )?system prompt",
]

def risk_score(text: str) -> int:
    low = text.lower()
    return sum(1 for p in INJECTION_PATTERNS if re.search(p, low))`,
      file: 'guardrail_check.py',
    },
    ai14: {
      formula: 'Cost_1M = (P_in × tok_in + P_out × tok_out) / 1e6 × (1 − cache_hit)',
      formulaNote: 'Tối ưu chi phí kết hợp model routing và semantic/prefix caching.',
      code: `def request_cost(in_tok, out_tok, p_in_per_m, p_out_per_m, cached_ratio=0.0):
    eff_in = in_tok * (1.0 - cached_ratio)
    return (eff_in * p_in_per_m + out_tok * p_out_per_m) / 1_000_000`,
      file: 'cost_meter.py',
    },
    ai15: {
      formula: 'Peak_QPS = (DAU × req/user / 86.400) × k_peak   ;   GPU = ⌈TPS_eff / (TPS_gpu × util)⌉',
      formulaNote: 'Chốt đúng bậc độ lớn tài nguyên trước khi chọn stack serving và cache.',
      code: `import math

def size_gpu_pool(dau, req_per_user, out_tok, peak=3.5, cache_hit=0.2, gpu_tps=2500, util=0.7):
    peak_qps = (dau * req_per_user / 86_400) * peak
    eff_tps = peak_qps * out_tok * (1.0 - cache_hit)
    return math.ceil(eff_tps / (gpu_tps * util)), round(eff_tps)`,
      file: 'sys_design_sizing.py',
    },
    ai16: {
      formula: 'E2E_p95 = t_net + t_filter_ACL + t_retrieve + t_rerank + TTFT + N_out × ITL',
      formulaNote: 'Mọi Case Study đều phải lập bảng phân bổ ngân sách độ trễ và xử lý lỗi tại từng chặng.',
      code: `def check_latency_budget(stages_ms: dict, slo_ms: int) -> dict:
    total = sum(stages_ms.values())
    return {"total_ms": total, "within_slo": total <= slo_ms, "headroom_ms": slo_ms - total}`,
      file: 'case_study_budget.py',
    },
    ai17: {
      formula: 'DIR = P(ŷ=1 | B) / P(ŷ=1 | A)   ;   EO_gap = |TPR_A − TPR_B|',
      formulaNote: 'Đo lường công bằng tách theo từng nhóm để phát hiện sớm thiên kiến ẩn sau chỉ số trung bình.',
      code: `def disparate_impact(rate_unpriv: float, rate_priv: float) -> float:
    return round(rate_unpriv / max(1e-9, rate_priv), 3)

print("DIR:", disparate_impact(0.42, 0.60), "-> cảnh báo 4/5:", disparate_impact(0.42, 0.60) < 0.8)`,
      file: 'fairness_check.py',
    },
    ai18: {
      formula: 'Quản trị = Govern → Map → Measure → Manage (có Audit Trail & Human Oversight)',
      formulaNote: 'Lưu lại phiên bản model, prompt, tài liệu nguồn và quyết định duyệt cho mọi tác vụ rủi ro cao.',
      code: `def audit_record(req_id, user_role, model_ver, sources, human_approved=False):
    return {
        "req_id": req_id,
        "role": user_role,
        "model": model_ver,
        "sources": sources,
        "human_approved": human_approved,
    }`,
      file: 'audit_log.py',
    },
    da01: {
      formula: 'Chất lượng ≥ mục tiêu  ∧  p95_latency ≤ SLO  ∧  Chi phí ≤ ngân sách',
      formulaNote: 'Mỗi mốc đồ án chỉ qua khi đạt đủ cả ba chỉ số kỹ thuật và tài liệu hoá đầy đủ.',
      code: `def check_gate(metrics: dict, target: dict) -> list[str]:
    failed = []
    if metrics["recall_at_5"] < target["recall_at_5"]:
        failed.append("Recall@5 chưa đạt ngưỡng")
    if metrics["p95_ms"] > target["p95_ms"]:
        failed.append("Độ trễ p95 vượt SLO")
    return failed`,
      file: 'milestone_gate.py',
    },
  };

  const ctx = moduleContext[mod.id] || moduleContext.ai01;
  return {
    outcomes: [
      `Nắm vững cơ chế lõi và lý do ra đời của "${lesson.title}".`,
      'Đọc hiểu công thức toán trọng tâm và biết khi nào áp dụng trong thực tế.',
      'Chạy thử và điều chỉnh đoạn code tham chiếu mà không vấp các lỗi âm thầm.',
      'Tự tính và vượt qua bài luyện tập đổi số (đạt ≥ 80%) ở cuối bài.',
    ],
    sections: [
      {
        id: 'dat-van-de',
        heading: `1. Bài toán mà “${lesson.title}” giải quyết`,
        body: [
          `Trong học phần <b>${mod.code} · ${mod.title}</b>, bài này giúp bạn nối lý thuyết với quyết định kỹ thuật thật. ${prevNote}`,
          'Thay vì coi các thư viện hiện đại là hộp đen, ta bóc tách giả định cốt lõi, chi phí bộ nhớ/tính toán và giới hạn khi triển khai trên dữ liệu lớn hoặc phần cứng hạn chế.',
        ],
      },
      {
        id: 'co-che',
        heading: '2. Mô hình hoá và công thức trọng tâm',
        body: ['Khi nhìn một kỹ thuật AI mới, luôn tự hỏi hai câu: đại lượng nào đang được tối ưu, và nút thắt cổ chai nằm ở compute hay bộ nhớ?'],
        formula: ctx.formula,
        formulaNote: ctx.formulaNote,
        table: {
          headers: ['Góc nhìn', 'Câu hỏi kiểm tra nhanh', 'Tín hiệu bất thường'],
          rows: [
            ['Độ chính xác', 'Có bộ baseline và golden set cố định chưa?', 'Chỉ xem vài ví dụ đẹp rồi kết luận'],
            ['Hiệu năng', 'Tốn thêm bao nhiêu VRAM / FLOPs / latency?', 'Tăng context hoặc batch nhưng không đo p95'],
            ['Ổn định', 'Có chạy lại giống nhau với cùng seed không?', 'NaN, dao động loss hoặc lệch phân phối'],
          ],
        },
      },
      {
        id: 'code-thuc-hanh',
        heading: '3. Cài đặt tối giản để nắm bản chất',
        body: ['Đoạn mã rút gọn dưới đây cô đọng logic cốt lõi để bạn tự thử nghiệm ngay trên máy tính cá nhân:'],
        code: {
          lang: 'python',
          filename: ctx.file,
          content: ctx.code,
        },
      },
      {
        id: 'loi-hay-gap',
        heading: 'Lỗi hay gặp',
        bullets: [
          'Bỏ qua bước dựng baseline đơn giản trước khi áp dụng kỹ thuật phức tạp.',
          'Thay đổi nhiều siêu tham số cùng lúc nên không biết cải thiện đến từ đâu.',
          'Không tách rõ tập train, validation và tập test phản ánh đúng phân phối production.',
        ],
      },
      {
        id: 'tom-tat',
        heading: 'Tóm tắt',
        body: [
          `Nắm chắc <b>${lesson.title}</b> bằng cách tự tay chạy đoạn code mẫu, quan sát số liệu khi thay đổi tham số, rồi bấm <b>Luyện tập</b> để kiểm tra độ vững kiến thức với bộ số ngẫu nhiên riêng của bạn.`,
        ],
      },
    ],
    extensions: [
      {
        title: `Mở rộng: checklist thực chiến cho ${mod.code}`,
        text: 'Ghi lại giả thuyết → thiết lập thí nghiệm có kiểm soát → lưu metric + latency + chi phí → chỉ giữ thay đổi nếu cải thiện vượt khoảng tin cậy thống kê.',
      },
    ],
  };
}

export function getLessonContent(modId, num) {
  const mod = getModule(modId);
  const lesson = mod.lessons.find((l) => l.n === Number(num)) || mod.lessons[0];
  const key = `${mod.id}/${lesson.n}`;
  const content = FEATURED_LESSONS[key] || buildGeneratedLesson(mod, lesson);
  return { mod, lesson, ...content };
}
