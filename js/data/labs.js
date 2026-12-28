// Lab công khai của VinUni AI20K (github.com/VinUni-AI20k). Chỉ dẫn link, không sao chép nội dung.
const ORG = 'https://github.com/VinUni-AI20k/';

const LABS = {
  ai04: [
    { repo: 'K4-Track-4-Day10-VisionLanguageModel', title: 'Vision-Language Model' },
  ],
  ai06: [
    { repo: 'Day21-Track3-Finetuning-Lab', title: 'Fine-tune LoRA với ba baseline và cổng hồi quy' },
  ],
  ai07: [
    { repo: 'K4-L3-Track3-Day22-DPO-ORPO-Alignment', title: 'Alignment bằng DPO và ORPO' },
  ],
  ai08: [
    { repo: 'K5-L34-Track3-Day19-Synthetic-Dataset-Lab', title: 'Sinh và lọc dataset tổng hợp bằng verifier' },
  ],
  ai09: [
    { repo: 'K5-L3-Day06-DataIngestionEngineering', title: 'Nạp dữ liệu, lưu vector và benchmark' },
    { repo: 'K5-L3-Day07-Retrieval-Context-Engineering', title: 'Retrieval và context engineering' },
    { repo: 'Day08_RAG_pipeline_cohort2', title: 'RAG pipeline từ đầu đến cuối, có trích nguồn' },
  ],
  ai10: [
    { repo: 'K5-L3-Day04-ChatbotVsAgent', title: 'Tự xây ReAct agent và chấm trên ca dễ, khó' },
    { repo: 'K5-L3-DAY03-ResearchAgentToolEval', title: 'Prompt engineering và tool calling' },
    { repo: 'K5-L34-Track3-Day17-Agent-Knowledge-Base-Student', title: 'So sáu cách đưa tri thức cho agent' },
    { repo: 'Day26-MCP-Tools-Integration', title: 'Tích hợp công cụ qua MCP' },
  ],
  ai11: [
    { repo: 'K4-Track02-Day20-ModelServing-Lab', title: 'Model serving và tối ưu inference' },
  ],
  ai12: [
    { repo: 'K5-Day9-Evaluation-and-Failure-Analysis', title: 'Đánh giá, hiệu chuẩn judge và cổng CI' },
  ],
  ai13: [
    { repo: 'K5-L3-LAB-Day11-Guardrails-HITL-Responsible-AI', title: 'Guardrails, human-in-the-loop và AI có trách nhiệm' },
  ],
  ai14: [
    { repo: 'K4-L3L4-Track2-Day21-CI-CD-for-AI-Systems', title: 'CI/CD cho hệ thống AI' },
    { repo: 'K4-L3-Track2-Day22-LLMOps-Prompt-Versioning', title: 'LLMOps và quản lý phiên bản prompt' },
    { repo: 'K4-Track03-Circuit-Breakers-Caching-Reliability', title: 'Circuit breaker, cache và độ tin cậy' },
    { repo: 'Lab13-Observability', title: 'Observability' },
  ],
  ai18: [
    { repo: 'K4-Track2-Day24-Data-Governance-Security-Student', title: 'Quản trị dữ liệu, kiểm soát agent và chuỗi cung ứng' },
    { repo: 'K5-L3-Track5-Day05-SecurityLifecycle', title: 'Bảo mật, phân loại và vòng đời dữ liệu' },
  ],
  ai19: [
    { repo: 'K5-L2-Day02-ObjectDetection', title: 'Gán nhãn xe, QC bằng gold set và train YOLO26' },
    { repo: 'K5-L2-Day03-Image-Segmentation', title: 'Phân vùng ảnh' },
    { repo: 'K5-L2-KeypointPose-Student', title: 'Gán keypoint cơ thể và khuôn mặt trên CVAT' },
    { repo: 'K5-L2-MOTTracking', title: 'Gán track ID trên video MOT17' },
    { repo: 'K4-Track4-Day06-3D-From-Point-Clouds', title: '3D từ point cloud (bài 13)' },
    { repo: 'K4-Track4-Day5-Kalman-Filter-Pilot', title: 'Kalman filter (bài 14)' },
    { repo: 'K4-Track4-Day23-Sensor-Fusion-Student', title: 'Ghép phát hiện LiDAR với tracking camera/LiDAR (bài 15)' },
  ],
  ai20: [
    { repo: 'K5-L23-Day07-Guideline-Taxonomy-QC', title: 'Guideline, taxonomy và đo đồng thuận (bài 3, 5, 6)' },
    { repo: 'K5-L23-Day08-AI-Assisted-Labeling', title: 'Gán nhãn có AI hỗ trợ (bài 8)' },
    { repo: 'K5-L23-Day09-AutoQC-Pipeline-Lab', title: 'Pipeline AutoQC với cổng Release/Hold/Rework (bài 7)' },
    { repo: 'K5-L2L3-Lab-Day19-ActiveLearning-Pipeline', title: 'Pipeline active learning (bài 9)' },
    { repo: 'K5-L2L3-Lab-Day18-DomainGap-Augmentation', title: 'Domain gap và augmentation (bài 10)' },
    { repo: 'Track04-Day19-data-centric-ai', title: 'Data-centric AI: sửa dữ liệu trước khi đổi model (bài 1)' },
    { repo: 'K5-L3L4-Track2-Day20-Quality-Governance-Student', title: 'Data contract, chất lượng và lineage (bài 11)' },
    { repo: 'K5-L23-Day10-Handover-Traceability', title: 'Bàn giao và truy vết nhãn (bài 12)' },
  ],
  ai21: [
    { repo: 'K5-L3-DiscoveryProblemFraming', title: 'Discovery và problem framing (bài 1, 2)' },
    { repo: 'K5-L3-Day05-AI-Product-UX-Autonomy', title: 'UX khi AI sai và mức tự chủ (bài 5, 6)' },
    { repo: 'K5-Track1-Day20-Product-Metrics-Lab', title: 'Đo sản phẩm AI từ dữ liệu thô (bài 9)' },
    { repo: 'K5_L3_Day10_PoC-to-Pilot_Gate1_student', title: 'Từ PoC đến pilot, cổng 1 (bài 11)' },
    { repo: 'K4-L3-Day23-AI-Product-Growth', title: 'Dashboard vận hành cho B2C, B2B (bài 9, 12)' },
    { repo: 'K4-L3-CS13-AI-Roadmap', title: 'Roadmap sản phẩm AI (bài 12)' },
  ],
};

export function getLabs(modId) {
  return LABS[modId] || [];
}

export function labUrl(repo) {
  return ORG + encodeURIComponent(repo);
}
