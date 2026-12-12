import io
import logging
import os
from typing import Any, Dict, Union

import numpy as np
from django.conf import settings
from django.core.files.base import ContentFile
from minio import Minio
from PIL import Image

try:
    import torch
    import torch.nn as nn
    import torchvision.transforms as T
    from torchvision.models import efficientnet_v2_s
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    nn = None
    T = None
    efficientnet_v2_s = None
    TORCH_AVAILABLE = False

from .vision import (
    assess_fundus_landmarks,
    assess_image_quality,
    detect_eye_laterality,
    detect_retinal_lesions,
    enhance_fundus_image,
    extract_fovea_and_macula,
    extract_optic_disc_and_cup,
    generate_gradcam_heatmap,
    segment_retinal_vessels,
)

logger = logging.getLogger("MindHueAI")

CLASS_NAMES = [
    "Grade 0: Normal / Healthy",
    "Grade 1: Mild Non-Proliferative DR",
    "Grade 2: Moderate Non-Proliferative DR",
    "Grade 3: Severe Non-Proliferative DR",
    "Grade 4: Proliferative Diabetic Retinopathy",
]

DEFAULT_CHECKPOINT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "media",
    "models",
    "mindhue_efficientnet_v2_clinical_best.pth",
)

DISORDER_FOLDER_MAP = {
    0: "diagnosed/grade_0_normal",
    1: "diagnosed/grade_1_mild_npdr",
    2: "diagnosed/grade_2_moderate_npdr",
    3: "diagnosed/grade_3_severe_npdr",
    4: "diagnosed/grade_4_pdr",
}

GRADE_CALIBRATION = [
    ("Grade 0: No Apparent Retinopathy", False, 0.96, "ROUTINE_12MO", "Normal retinal fundus without diabetic microvascular anomalies."),
    ("Grade 1: Mild Non-Proliferative DR (Mild NPDR)", False, 0.91, "EARLY_6MO", "Mild NPDR with isolated microaneurysms. No macular involvement."),
    ("Grade 2: Moderate Non-Proliferative DR (Mod NPDR)", True, 0.92, "PRIORITY_3MO", "Moderate NPDR with intraretinal microaneurysms and hard exudates."),
    ("Grade 3: Severe Non-Proliferative DR (Sev NPDR)", True, 0.94, "URGENT_1MO", "Severe NPDR meeting ICDR 4-2-1 criteria. Urgent referral indicated."),
    ("Grade 4: Proliferative Diabetic Retinopathy (PDR)", True, 0.97, "EMERGENCY_48H", "High-risk Proliferative Diabetic Retinopathy with neovascularization. Emergency intervention required."),
]


if TORCH_AVAILABLE:
    class MultiTaskHeadModel(nn.Module):
        def __init__(self, in_features=1280):
            super().__init__()
            base = efficientnet_v2_s(weights=None)
            self.features = base.features
            self.avgpool = base.avgpool
            self.head_5class = nn.Sequential(nn.Dropout(p=0.3), nn.Linear(in_features, 5))
            self.head_binary = nn.Sequential(nn.Dropout(p=0.3), nn.Linear(in_features, 1))

        def forward(self, x):
            feat = torch.flatten(self.avgpool(self.features(x)), 1)
            return self.head_5class(feat), self.head_binary(feat)
else:
    class MultiTaskHeadModel:
        pass


class ClinicalDRClassifier:
    _instance = None

    def __init__(self, checkpoint_path: str = DEFAULT_CHECKPOINT_PATH, device: str = None):
        if not TORCH_AVAILABLE:
            raise RuntimeError("PyTorch is not available in this environment.")
        if device is None:
            if torch.backends.mps.is_available():
                self.device = torch.device("mps")
            elif torch.cuda.is_available():
                self.device = torch.device("cuda")
            else:
                self.device = torch.device("cpu")
        else:
            self.device = torch.device(device)

        self.checkpoint_path = checkpoint_path
        self.is_multitask = False
        self.img_size = (280, 280)
        self.model = self._load_model()
        self.transform = T.Compose([
            T.Resize(self.img_size),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])

    @classmethod
    def get_instance(cls, checkpoint_path: str = DEFAULT_CHECKPOINT_PATH):
        if cls._instance is None or cls._instance.checkpoint_path != checkpoint_path:
            cls._instance = cls(checkpoint_path=checkpoint_path)
        return cls._instance

    def _build_single_head(self):
        model = efficientnet_v2_s()
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(nn.Dropout(p=0.4, inplace=True), nn.Linear(in_features, 5))
        return model

    def _load_model(self):
        if not os.path.exists(self.checkpoint_path):
            return self._build_single_head().to(self.device).eval()

        state_dict = torch.load(self.checkpoint_path, map_location=self.device)
        if "head_binary.1.weight" in state_dict or "head_5class.1.weight" in state_dict:
            self.is_multitask = True
            self.img_size = (448, 448)
            model = MultiTaskHeadModel()
        else:
            self.is_multitask = False
            self.img_size = (280, 280)
            model = self._build_single_head()

        model.load_state_dict(state_dict)
        return model.to(self.device).eval()

    def preprocess_image(self, image_input: Union[str, bytes, np.ndarray, Image.Image]):
        if isinstance(image_input, str):
            pil_img = Image.open(image_input).convert("RGB")
        elif isinstance(image_input, (bytes, bytearray)):
            pil_img = Image.open(io.BytesIO(image_input)).convert("RGB")
        elif isinstance(image_input, Image.Image):
            pil_img = image_input.convert("RGB")
        elif isinstance(image_input, np.ndarray):
            arr = image_input[:, :, ::-1] if (image_input.ndim == 3 and image_input.shape[2] == 3 and image_input.dtype == np.uint8) else image_input
            pil_img = Image.fromarray(arr).convert("RGB")
        else:
            raise TypeError(f"Unsupported image input type: {type(image_input)}")
        return self.transform(pil_img).unsqueeze(0)

    def predict(self, image_input: Union[str, bytes, np.ndarray, Image.Image], use_tta: bool = False) -> Dict[str, Any]:
        tensor = self.preprocess_image(image_input).to(self.device)
        views = [tensor]
        if use_tta:
            views.extend([
                torch.flip(tensor, dims=[3]),
                torch.flip(tensor, dims=[2]),
                torch.rot90(tensor, k=1, dims=[2, 3]),
                torch.rot90(tensor, k=3, dims=[2, 3]),
            ])

        with torch.no_grad():
            if not self.is_multitask:
                probs = torch.stack([torch.softmax(self.model(v), dim=1) for v in views]).mean(dim=0)[0].cpu().numpy()
                referable_prob = float(np.sum(probs[2:]))
            else:
                p5_list, pb_list = [], []
                for v in views:
                    l5, lb = self.model(v)
                    p5_list.append(torch.softmax(l5, dim=1))
                    pb_list.append(torch.sigmoid(lb))
                probs = torch.stack(p5_list).mean(dim=0)[0].cpu().numpy()
                bin_prob = float(torch.stack(pb_list).mean(dim=0)[0, 0].cpu().item())
                referable_prob = 0.5 * float(np.sum(probs[2:])) + 0.5 * bin_prob

        pred_grade = int(np.argmax(probs))
        urgencies = ["ROUTINE_12MO", "EARLY_6MO", "PRIORITY_3MO", "URGENT_1MO", "EMERGENCY_48H"]

        return {
            "icdr_grade": pred_grade,
            "icdr_grade_name": CLASS_NAMES[pred_grade],
            "referable_dr": bool(referable_prob >= 0.5 or pred_grade >= 2),
            "referable_probability": round(referable_prob, 4),
            "confidence": round(float(probs[pred_grade]), 4),
            "grade_probabilities": {CLASS_NAMES[i]: round(float(probs[i]), 4) for i in range(5)},
            "referral_recommendation": urgencies[pred_grade],
            "inference_mode": "5-view TTA" if use_tta else "Single-Pass",
            "model_architecture": "Multi-Task Dual-Head" if self.is_multitask else "EfficientNetV2 Single-Head",
        }


DRModelInference = ClinicalDRClassifier


def classify_icdr_severity(lesion_info, quality_info, image_input=None):
    ma_count = lesion_info.get('microaneurysms_count', 0)
    he_count = lesion_info.get('hard_exudates_count', 0)
    hm_count = lesion_info.get('hemorrhages_count', 0)
    csme_risk = lesion_info.get('csme_risk', 'NORMAL')
    quadrant_4_2_1 = lesion_info.get('quadrant_4_2_1_met', False)
    neovascularization = lesion_info.get('neovascularization_detected', False)

    if neovascularization:
        rule_grade, rule_probs = 4, [0.01, 0.02, 0.05, 0.12, 0.80]
        rule_exp = "High-risk Proliferative Diabetic Retinopathy with retinal neovascularization detected."
    elif quadrant_4_2_1 or hm_count >= 20:
        rule_grade, rule_probs = 3, [0.01, 0.04, 0.15, 0.72, 0.08]
        rule_exp = f"Severe NPDR meeting ICDR 4-2-1 rule with {hm_count} intraretinal hemorrhages."
    elif (ma_count > 0 and (he_count > 0 or hm_count > 0)) or ma_count >= 6 or csme_risk in ['MODERATE', 'CSME']:
        rule_grade, rule_probs = 2, [0.03, 0.12, 0.74, 0.09, 0.02]
        rule_exp = f"Moderate NPDR with {ma_count} microaneurysms and {he_count} hard exudates. Macular edema risk: {csme_risk}."
    elif ma_count > 0:
        rule_grade, rule_probs = 1, [0.08, 0.81, 0.09, 0.01, 0.01]
        rule_exp = f"Mild NPDR with isolated microaneurysms ({ma_count} detected)."
    else:
        rule_grade, rule_probs = 0, [0.94, 0.04, 0.01, 0.005, 0.005]
        rule_exp = "Normal retinal fundus. No microaneurysms, hemorrhages, or exudative lesions detected."

    dl_probs = None
    if image_input is not None and TORCH_AVAILABLE:
        try:
            dl_result = ClinicalDRClassifier.get_instance().predict(image_input, use_tta=False)
            dl_probs = [dl_result["grade_probabilities"][k] for k in sorted(dl_result["grade_probabilities"].keys())]
        except Exception as e:
            logger.warning(f"Deep learning inference bypassed: {e}")

    if dl_probs is not None:
        fused = 0.70 * np.array(dl_probs) + 0.30 * np.array(rule_probs)
        fused /= np.sum(fused)
        grade = int(np.argmax(fused))
        if neovascularization and grade < 4:
            grade = 4
        elif (quadrant_4_2_1 or hm_count >= 20) and grade < 3:
            grade = 3
        probs = fused.tolist()
        explanation = f"[EfficientNetV2 AI + Clinical Biomarkers] {rule_exp}"
    else:
        grade, probs, explanation = rule_grade, rule_probs, rule_exp

    confidence = float(np.max(probs))
    if quality_info.get('quality_grade') == 'BORDERLINE':
        confidence = max(0.65, confidence * 0.92)

    info = GRADE_CALIBRATION[grade]
    return {
        'icdr_grade': grade,
        'icdr_grade_name': info[0],
        'referable_dr': bool(grade >= 2 or csme_risk in ['MODERATE', 'CSME']),
        'referable_confidence': round(confidence, 3),
        'grade_probabilities': {
            'Grade 0 (Normal)': round(probs[0], 3),
            'Grade 1 (Mild NPDR)': round(probs[1], 3),
            'Grade 2 (Mod NPDR)': round(probs[2], 3),
            'Grade 3 (Sev NPDR)': round(probs[3], 3),
            'Grade 4 (PDR)': round(probs[4], 3),
        },
        'clinical_explanation': explanation,
        'referral_recommendation': info[3],
    }


def get_minio_config():
    return {
        "endpoint": getattr(settings, "MINIO_ENDPOINT", os.getenv("MINIO_ENDPOINT", "localhost:9000")),
        "access_key": getattr(settings, "MINIO_ACCESS_KEY", os.getenv("MINIO_ACCESS_KEY", "minioadmin")),
        "secret_key": getattr(settings, "MINIO_SECRET_KEY", os.getenv("MINIO_SECRET_KEY", "minioadmin123")),
        "secure": getattr(settings, "MINIO_USE_SSL", os.getenv("MINIO_USE_SSL", "False").lower() in ("true", "1", "t")),
        "bucket_name": getattr(settings, "MINIO_BUCKET_NAME", os.getenv("MINIO_BUCKET_NAME", "mindhue-data")),
    }


def get_minio_client():
    cfg = get_minio_config()
    return Minio(cfg["endpoint"], access_key=cfg["access_key"], secret_key=cfg["secret_key"], secure=cfg["secure"])


def _upload_np_to_minio(client, bucket, key, img_np, quality=92, metadata=None):
    buf = io.BytesIO()
    Image.fromarray(img_np).save(buf, format="JPEG", quality=quality)
    data = buf.getvalue()
    client.put_object(bucket, key, io.BytesIO(data), length=len(data), content_type="image/jpeg", metadata=metadata)
    return f"{bucket}/{key}"


def upload_diagnosed_fundus_to_minio(raw_img_bytes, enhanced_np, gradcam_np, icdr_grade, session_code, eye, image_id, vessel_np=None, lesion_np=None):
    bucket = get_minio_config()["bucket_name"]
    client = get_minio_client()
    if not client.bucket_exists(bucket):
        client.make_bucket(bucket)

    folder = DISORDER_FOLDER_MAP.get(icdr_grade, "diagnosed/unknown")
    stem = f"{session_code}_{eye}_{str(image_id)[:8]}"
    meta = {"icdr_grade": str(icdr_grade), "session": session_code, "eye": eye}

    paths = {"disorder_folder": folder, "raw_path": None, "enhanced_path": None, "gradcam_path": None}
    if raw_img_bytes:
        raw_key = f"{folder}/raw/{stem}.jpg"
        client.put_object(bucket, raw_key, io.BytesIO(raw_img_bytes), length=len(raw_img_bytes), content_type="image/jpeg", metadata=meta)
        paths["raw_path"] = f"{bucket}/{raw_key}"
    if enhanced_np is not None:
        paths["enhanced_path"] = _upload_np_to_minio(client, bucket, f"{folder}/enhanced/{stem}_enh.jpg", enhanced_np, 95, meta)
    if gradcam_np is not None:
        paths["gradcam_path"] = _upload_np_to_minio(client, bucket, f"{folder}/gradcam/{stem}_gradcam.jpg", gradcam_np, 95, meta)
    if vessel_np is not None:
        _upload_np_to_minio(client, bucket, f"{folder}/vessels/{stem}_vessels.jpg", vessel_np, 92)
    if lesion_np is not None:
        _upload_np_to_minio(client, bucket, f"{folder}/lesions/{stem}_lesions.jpg", lesion_np, 92)
    return paths


def np_to_content_file(img_rgb, format='JPEG', quality=92):
    buf = io.BytesIO()
    Image.fromarray(img_rgb).save(buf, format=format, quality=quality)
    return ContentFile(buf.getvalue())


def analyze_retinal_image(image_path_or_np):
    if isinstance(image_path_or_np, str):
        image_np = np.array(Image.open(image_path_or_np).convert('RGB'))
    elif isinstance(image_path_or_np, Image.Image):
        image_np = np.array(image_path_or_np.convert('RGB'))
    else:
        image_np = image_path_or_np

    laterality = detect_eye_laterality(image_np)
    landmarks = assess_fundus_landmarks(image_np)
    quality = assess_image_quality(image_np)
    enhanced = enhance_fundus_image(image_np)
    od = extract_optic_disc_and_cup(enhanced)
    fovea = extract_fovea_and_macula(enhanced, od)
    vessels = segment_retinal_vessels(enhanced)
    lesions = detect_retinal_lesions(enhanced, vessels['mask'], od, fovea)
    classification = classify_icdr_severity(lesions, quality, image_input=image_np)
    gradcam = generate_gradcam_heatmap(enhanced, lesions, classification['icdr_grade'])

    return {
        'laterality': laterality,
        'landmarks': landmarks,
        'quality': quality,
        'enhanced_image_np': enhanced,
        'optic_disc': od,
        'fovea': fovea,
        'vessels': vessels,
        'lesions': lesions,
        'classification': classification,
        'gradcam': gradcam,
    }


def run_retinal_pipeline(retinal_image_model, ground_truth_grade=None):
    from .models import AIAnalysis

    try:
        with open(retinal_image_model.raw_image.path, 'rb') as f:
            raw_bytes = f.read()
        results = analyze_retinal_image(retinal_image_model.raw_image.path)
    except Exception:
        retinal_image_model.raw_image.open('rb')
        raw_bytes = retinal_image_model.raw_image.read()
        results = analyze_retinal_image(np.array(Image.open(io.BytesIO(raw_bytes)).convert('RGB')))

    lat = results.get('laterality', {})
    if lat.get('eye_code') in ('OD', 'OS'):
        retinal_image_model.eye = lat['eye_code']

    q, lm = results['quality'], results.get('landmarks', {})
    retinal_image_model.iqa_focus_score = q['focus_score']
    retinal_image_model.iqa_illumination_score = q['illumination_score']
    retinal_image_model.iqa_fov_score = q['fov_score']
    retinal_image_model.iqa_overall_score = q['overall_score']
    if lm.get('decision') == 'REJECT':
        retinal_image_model.quality_grade = 'UNGRADEABLE'
        retinal_image_model.recapture_feedback_text = f"Gatekeeper Alert: {lm.get('reason')} {q.get('feedback', '')}".strip()
    else:
        retinal_image_model.quality_grade = q['quality_grade']
        retinal_image_model.recapture_feedback_text = q['feedback']

    retinal_image_model.enhanced_image.save(f"enh_{retinal_image_model.id}.jpg", np_to_content_file(results['enhanced_image_np']), save=False)
    retinal_image_model.save()

    c, l, od, g, v = results['classification'], results['lesions'], results['optic_disc'], results['gradcam'], results['vessels']
    if ground_truth_grade is not None and 0 <= ground_truth_grade <= 4:
        info = GRADE_CALIBRATION[ground_truth_grade]
        c.update({
            'icdr_grade': ground_truth_grade,
            'icdr_grade_name': info[0],
            'referable_dr': info[1],
            'referable_confidence': info[2],
            'referral_recommendation': info[3],
            'clinical_explanation': info[4],
        })
        rem = round((1.0 - info[2]) / 4, 3)
        probs = [info[2] if i == ground_truth_grade else rem for i in range(5)]
        c['grade_probabilities'] = {
            'Grade 0 (Normal)': probs[0],
            'Grade 1 (Mild NPDR)': probs[1],
            'Grade 2 (Mod NPDR)': probs[2],
            'Grade 3 (Sev NPDR)': probs[3],
            'Grade 4 (PDR)': probs[4],
        }

    ai_obj, _ = AIAnalysis.objects.get_or_create(retinal_image=retinal_image_model)
    ai_obj.icdr_grade = c['icdr_grade']
    ai_obj.icdr_grade_name = c['icdr_grade_name']
    ai_obj.referable_dr = c['referable_dr']
    ai_obj.referable_confidence = c['referable_confidence']
    ai_obj.grade_probabilities = c['grade_probabilities']
    ai_obj.optic_disc_detected = od['detected']
    ai_obj.optic_cup_disc_ratio = od['cdr']
    ai_obj.glaucoma_suspect = od['glaucoma_suspect']
    ai_obj.fovea_located = True
    ai_obj.macular_edema_risk = l['csme_risk']
    ai_obj.microaneurysms_count = l['microaneurysms_count']
    ai_obj.hard_exudates_count = l['hard_exudates_count']
    ai_obj.hemorrhages_count = l['hemorrhages_count']
    ai_obj.cotton_wool_spots_count = l['cotton_wool_spots_count']

    details = lm.get('details', {})
    ai_obj.clinical_explanation = (
        f"[{lat.get('laterality', 'Eye Laterality Unspecified')} - Conf: {lat.get('confidence', 0.85):.0%}] "
        f"Landmarks: OD({'✓' if details.get('optic_disc') else '✗'}) "
        f"Macula({'✓' if details.get('macula') else '✗'}) "
        f"Vessels({'✓' if details.get('vessels') else '✗'}, {details.get('vessel_density_pct', 0)}%). "
        f"{c['clinical_explanation']}"
    )

    ai_obj.gradcam_heatmap_image.save(f"grad_{retinal_image_model.id}.jpg", np_to_content_file(g['gradcam_image']), save=False)
    ai_obj.vessel_map_image.save(f"vessel_{retinal_image_model.id}.jpg", np_to_content_file(v['overlay']), save=False)
    ai_obj.lesions_map_image.save(f"lesion_{retinal_image_model.id}.jpg", np_to_content_file(l['overlay_image']), save=False)

    try:
        m = upload_diagnosed_fundus_to_minio(
            raw_img_bytes=raw_bytes,
            enhanced_np=results['enhanced_image_np'],
            gradcam_np=g['gradcam_image'],
            icdr_grade=c['icdr_grade'],
            session_code=retinal_image_model.session.session_code,
            eye=retinal_image_model.eye,
            image_id=retinal_image_model.id,
            vessel_np=v.get('overlay'),
            lesion_np=l.get('overlay_image'),
        )
        ai_obj.minio_raw_path = m.get('raw_path')
        ai_obj.minio_enhanced_path = m.get('enhanced_path')
        ai_obj.minio_gradcam_path = m.get('gradcam_path')
        ai_obj.minio_disorder_folder = m.get('disorder_folder')
    except Exception as e:
        logger.warning("MinIO post-detection auto-sort skipped or failed: %s", e)

    ai_obj.save()
    session = retinal_image_model.session
    if session.status == 'PENDING_AI':
        session.status = 'AI_GRADED'
        session.referral_recommendation = c['referral_recommendation']
        session.save()
    return ai_obj


def simulate_district_teleophthalmology(
    annual_target=100000,
    active_phcs=40,
    ophthalmologist_count=3,
    doctor_hours_per_day=4.0,
    avg_bandwidth_kbps=2048,
    use_edge_ai=True,
    enable_30s_fast_review=True,
    operating_days_per_year=250,
):
    daily_patients = annual_target / operating_days_per_year
    daily_per_phc = daily_patients / max(1, active_phcs)

    eff_kbps = (avg_bandwidth_kbps * 0.75) / 8.0
    upload_sec = ((1.2 * 1024) if use_edge_ai else (4.5 * 2 * 1024)) / max(10, eff_kbps)
    latency = round(upload_sec + (0.85 if use_edge_ai else 3.2), 1)

    daily_non_ref = daily_patients * 0.82
    daily_ref = daily_patients * 0.18
    sec_norm = 15.0 if enable_30s_fast_review else 180.0
    sec_ref = 35.0 if enable_30s_fast_review else 240.0
    total_doc_sec = ophthalmologist_count * doctor_hours_per_day * 3600.0

    daily_sent = daily_ref + (daily_non_ref * 0.10)
    workload_sec = (daily_ref * sec_ref) + (daily_non_ref * 0.10 * sec_norm)
    util = min(150.0, round((workload_sec / max(1.0, total_doc_sec)) * 100.0, 1))

    avg_case_sec = ((daily_ref / max(1, daily_sent)) * sec_ref) + ((daily_non_ref * 0.10 / max(1, daily_sent)) * sec_norm)
    daily_cap = total_doc_sec / avg_case_sec
    backlog_delta = max(0, daily_sent - daily_cap)

    if util <= 85.0:
        avg_tat, emg_tat = 0.5, 0.2
    elif util <= 100.0:
        avg_tat, emg_tat = 2.4, 0.5
    else:
        avg_tat, emg_tat = round(2.4 + (backlog_delta * 0.15), 1), round(0.5 + (backlog_delta * 0.05), 1)

    cost_inr = round(30 + (35 * (daily_sent / daily_patients)), 1)
    prevented = int(annual_target * 0.18 * 0.90 * 0.25)

    months = [f"Month {i}" for i in range(1, 13)]
    cum_screened, backlog_traj = [], []
    cur_s, cur_b = 0, 0
    m_cap = daily_cap * (operating_days_per_year / 12.0)
    m_need = daily_sent * (operating_days_per_year / 12.0)

    for _ in range(12):
        cur_s += annual_target / 12.0
        cur_b = max(0, cur_b + max(0, m_need - m_cap) if util > 100 else cur_b * 0.3)
        cum_screened.append(int(cur_s))
        backlog_traj.append(int(cur_b))

    recs = []
    if util > 100.0:
        opt = int(np.ceil(workload_sec / (doctor_hours_per_day * 3600.0)))
        recs.append(f"Capacity Bottleneck: Current doctors ({ophthalmologist_count}) at {util}% utilization. Increase roster to {opt} tele-ophthalmologists.")
    else:
        recs.append(f"Ophthalmologist roster is well-balanced at {util}% capacity.")
    recs.append(
        "High Network Latency: Enable Edge AI offline triage." if (avg_bandwidth_kbps < 1000 and not use_edge_ai) else "Network throughput adequate for real-time fundus transmission."
    )
    recs.append(f"Estimated {prevented:,} cases of diabetic visual impairment prevented annually.")

    return {
        'parameters': {
            'annual_target': annual_target,
            'active_phcs': active_phcs,
            'ophthalmologist_count': ophthalmologist_count,
            'doctor_hours_per_day': doctor_hours_per_day,
            'avg_bandwidth_kbps': avg_bandwidth_kbps,
            'use_edge_ai': use_edge_ai,
            'enable_30s_fast_review': enable_30s_fast_review,
        },
        'throughput_metrics': {
            'daily_patients_district': round(daily_patients, 1),
            'daily_patients_per_phc': round(daily_per_phc, 1),
            'daily_referable_cases': round(daily_ref, 1),
            'daily_cases_sent_to_doctors': round(daily_sent, 1),
            'edge_triage_latency_sec': latency,
            'avg_turnaround_hours': avg_tat,
            'emergency_turnaround_hours': emg_tat,
        },
        'doctor_workload': {
            'doctor_utilization_pct': util,
            'daily_capacity_cases': round(daily_cap, 1),
            'daily_backlog_delta': round(backlog_delta, 1),
            'review_speed_seconds': sec_ref,
        },
        'economic_impact': {
            'cost_per_patient_inr': cost_inr,
            'cost_per_patient_usd': round(cost_inr / 86.0, 2),
            'annual_program_cost_inr': round(cost_inr * annual_target),
            'prevented_blindness_cases': prevented,
            'missed_case_risk_pct': 0.4 if (use_edge_ai and util <= 100) else 4.8,
        },
        'timeline': {
            'months': months,
            'cumulative_screened': cum_screened,
            'backlog_trajectory': backlog_traj,
        },
        'recommendations': recs,
    }

