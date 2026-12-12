import io
import logging
import uuid
import cv2
import numpy as np
from PIL import Image
from django.core.files.base import ContentFile

from .models import (
    HospitalAccount,
    DistrictCenter,
    Patient,
    ScreeningSession,
    RetinalImage,
    ClinicalValidation,
)
from .ai import run_retinal_pipeline, get_minio_client

logger = logging.getLogger(__name__)


def generate_synthetic_fundus(
    icdr_grade=0,
    blur_level=0,
    illumination_level=1.0,
    add_glaucoma=False,
    width=600,
    height=600,
):
    img = np.zeros((height, width, 3), dtype=np.uint8)
    center_x, center_y = width // 2, height // 2
    fundus_radius = int(min(width, height) * 0.44)

    y_coords, x_coords = np.ogrid[:height, :width]
    dist = np.sqrt((x_coords - center_x) ** 2 + (y_coords - center_y) ** 2)
    mask = dist <= fundus_radius
    norm_dist = np.clip(dist / fundus_radius, 0, 1)

    img[mask, 0] = (210 - 75 * norm_dist**1.5).astype(np.uint8)[mask]
    img[mask, 1] = (85 - 45 * norm_dist**1.5).astype(np.uint8)[mask]
    img[mask, 2] = (35 - 20 * norm_dist**1.5).astype(np.uint8)[mask]

    od_x = int(center_x + fundus_radius * 0.52)
    od_y = center_y
    od_radius = int(fundus_radius * 0.22)
    cv2.circle(img, (od_x, od_y), od_radius, (255, 220, 160), -1)

    cup_radius = int(od_radius * (0.70 if add_glaucoma else 0.38))
    cv2.circle(img, (od_x, od_y), cup_radius, (255, 245, 210), -1)

    fovea_x = int(center_x - fundus_radius * 0.25)
    fovea_y = center_y + int(fundus_radius * 0.05)
    for r in range(int(od_radius * 1.4), 0, -2):
        sub_mask = ((x_coords - fovea_x) ** 2 + (y_coords - fovea_y) ** 2 <= r**2) & mask
        img[sub_mask] = (img[sub_mask] * 0.98).astype(np.uint8)

    vessel_color = (130, 20, 10)

    def draw_arcade(sx, sy, cx, cy, ex, ey, thickness=4):
        pts = [
            [
                int((1 - t) ** 2 * sx + 2 * (1 - t) * t * cx + t**2 * ex),
                int((1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t**2 * ey),
            ]
            for t in np.linspace(0, 1, 60)
        ]
        arr = np.array(pts, np.int32).reshape((-1, 1, 2))
        cv2.polylines(img, [arr], isClosed=False, color=vessel_color, thickness=thickness)
        for i in range(10, 50, 8):
            px, py = arr[i][0]
            cv2.line(img, (px, py), (int(px - (px - fovea_x) * 0.3), int(py - (py - fovea_y) * 0.3)), vessel_color, max(1, thickness - 2))

    draw_arcade(od_x, od_y, center_x, center_y - int(fundus_radius * 0.75), fovea_x - 60, fovea_y - 120, 5)
    draw_arcade(od_x, od_y, center_x, center_y + int(fundus_radius * 0.75), fovea_x - 60, fovea_y + 120, 5)
    draw_arcade(od_x, od_y, od_x + 60, od_y - 60, od_x + 100, od_y - 90, 3)
    draw_arcade(od_x, od_y, od_x + 60, od_y + 60, od_x + 100, od_y + 90, 3)

    np.random.seed(42 + icdr_grade)
    if icdr_grade >= 1:
        num_mas = 4 if icdr_grade == 1 else (14 if icdr_grade == 2 else 32)
        for _ in range(num_mas):
            rx = int(np.random.normal(fovea_x, fundus_radius * 0.45))
            ry = int(np.random.normal(fovea_y, fundus_radius * 0.45))
            if (rx - center_x) ** 2 + (ry - center_y) ** 2 < (fundus_radius * 0.8) ** 2:
                cv2.circle(img, (rx, ry), np.random.randint(2, 4), (100, 10, 5), -1)

    if icdr_grade >= 2:
        for _ in range(8 if icdr_grade == 2 else 24):
            rx = int(np.random.normal(fovea_x + 35, 45))
            ry = int(np.random.normal(fovea_y - 25, 45))
            if (rx - center_x) ** 2 + (ry - center_y) ** 2 < (fundus_radius * 0.8) ** 2:
                cv2.circle(img, (rx, ry), np.random.randint(3, 7), (250, 245, 140), -1)

    if icdr_grade >= 3:
        for _ in range(18 if icdr_grade == 3 else 35):
            rx = int(np.random.uniform(center_x - fundus_radius * 0.7, center_x + fundus_radius * 0.7))
            ry = int(np.random.uniform(center_y - fundus_radius * 0.7, center_y + fundus_radius * 0.7))
            if (rx - center_x) ** 2 + (ry - center_y) ** 2 < (fundus_radius * 0.8) ** 2:
                cv2.ellipse(img, (rx, ry), (np.random.randint(6, 15), np.random.randint(4, 10)), np.random.randint(0, 180), 0, 360, (110, 12, 6), -1)

    if icdr_grade == 4:
        for _ in range(12):
            nx1, ny1 = od_x + np.random.randint(-15, 15), od_y + np.random.randint(-15, 15)
            cv2.line(img, (nx1, ny1), (nx1 + np.random.randint(-25, 25), ny1 + np.random.randint(-25, 25)), (160, 25, 15), 2)
        cv2.ellipse(img, (fovea_x + 50, fovea_y + 80), (35, 16), 15, 0, 180, (95, 8, 4), -1)

    if illumination_level != 1.0:
        img = np.clip(img * illumination_level, 0, 255).astype(np.uint8)
    if blur_level > 0:
        ksize = blur_level * 2 + 1
        img = cv2.GaussianBlur(img, (ksize, ksize), blur_level * 2)

    return img


def _ensure_demo_nodes():
    accounts = [
        ('HOSP-AIIMS-01', 'AIIMS Tele-Retina Apex Hub, New Delhi', 'tele.retina@aiims.edu.in', '+91 11 26588500', 'New Delhi', 'Delhi', 'APEX_TELE'),
        ('PHC-MH-PN-01', 'Primary Health Centre Shirur, Pune', 'phc.shirur.pune@nhm.gov.in', '+91 9822019482', 'Pune', 'Maharashtra', 'PHC'),
        ('PHC-UP-VN-04', 'Pindra Primary Health Center, Varanasi', 'phc.pindra.up@nhm.gov.in', '+91 9415028391', 'Varanasi', 'Uttar Pradesh', 'PHC'),
    ]
    hospitals = {}
    for hid, name, email, phone, district, state, htype in accounts:
        hosp, _ = HospitalAccount.objects.get_or_create(
            hospital_id=hid,
            defaults={'name': name, 'email': email, 'contact_number': phone, 'district': district, 'state': state, 'hospital_type': htype},
        )
        if not hosp.password_hash:
            hosp.set_password('password123')
            hosp.generate_token()
        hospitals[hid] = hosp

    phc_pune, _ = DistrictCenter.objects.get_or_create(
        code='PHC-MH-PN-01',
        defaults={
            'name': 'Primary Health Centre Shirur', 'district': 'Pune', 'state': 'Maharashtra', 'level': 'PHC',
            'catchment_population': 65000, 'bandwidth_kbps': 2048,
            'camera_model': 'Forus 3nethra Classic HD', 'operator_name': 'Savita G. (Community Health Officer)',
            'hospital_account': hospitals['PHC-MH-PN-01'],
        },
    )
    phc_varanasi, _ = DistrictCenter.objects.get_or_create(
        code='PHC-UP-VN-04',
        defaults={
            'name': 'Pindra Primary Health Center', 'district': 'Varanasi', 'state': 'Uttar Pradesh', 'level': 'PHC',
            'catchment_population': 82000, 'bandwidth_kbps': 1024,
            'camera_model': 'Remidio Non-Mydriatic Fundus on Phone (FOP)', 'operator_name': 'Rakesh Patel (Senior Optometrist)',
            'hospital_account': hospitals['PHC-UP-VN-04'],
        },
    )
    return phc_pune, phc_varanasi


def seed_clinical_cases():
    phc_pune, phc_varanasi = _ensure_demo_nodes()
    cases_meta = [
        ('Ramesh', 'Patil', 54, 'M', 'MRN-2026-001', '91-4829-1029-4821', 'TYPE2', 4.5, 6.8, 122, 78, phc_pune, 0, 0, 1.0, False),
        ('Sunita', 'Deshmukh', 49, 'F', 'MRN-2026-002', '91-3829-5519-7712', 'TYPE2', 7.0, 7.6, 136, 86, phc_pune, 1, 0, 1.0, False),
        ('Mohammad', 'Ansari', 62, 'M', 'MRN-2026-003', '91-7712-4491-0021', 'TYPE2', 12.0, 9.2, 148, 94, phc_varanasi, 2, 0, 1.0, False),
        ('Lakshmi', 'Devi', 58, 'F', 'MRN-2026-004', '91-1182-9930-4567', 'TYPE2', 14.5, 10.4, 158, 98, phc_varanasi, 3, 0, 1.0, False),
        ('Gurpreet', 'Singh', 65, 'M', 'MRN-2026-005', '91-9921-3341-8891', 'TYPE1', 22.0, 11.2, 162, 102, phc_pune, 4, 0, 1.0, False),
        ('Anil', 'Kulkarni', 61, 'M', 'MRN-2026-006', '91-5521-7719-3321', 'TYPE2', 8.0, 8.1, 142, 90, phc_pune, 1, 0, 1.0, True),
        ('Kavita', 'Yadav', 46, 'F', 'MRN-2026-007', '91-2291-8831-7744', 'TYPE2', 3.0, 7.1, 125, 80, phc_varanasi, 0, 4, 1.0, False),
        ('Bhanu', 'Prasad', 52, 'M', 'MRN-2026-008', '91-6671-3382-9901', 'TYPE2', 6.0, 8.5, 138, 88, phc_varanasi, 0, 0, 0.28, False),
    ]

    seeded_count = 0
    for first, last, age, gender, mrn, abha, dtype, dur, hba1c, bps, bpd, center, grade, blur, illum, glaucoma in cases_meta:
        patient, _ = Patient.objects.get_or_create(
            mrn=mrn,
            defaults={
                'abha_id': abha, 'first_name': first, 'last_name': last, 'age': age, 'gender': gender,
                'village_or_city': f"Sector {age % 9 + 1}, {center.district}", 'district_center': center,
                'diabetes_type': dtype, 'diabetes_duration_years': dur, 'hba1c_level': hba1c,
                'systolic_bp': bps, 'diastolic_bp': bpd, 'contact_number': f"+91 98{np.random.randint(10000000, 99999999)}",
            },
        )
        session, _ = ScreeningSession.objects.get_or_create(
            session_code=f"SESS-{mrn}",
            defaults={'patient': patient, 'district_center': center, 'screener_name': center.operator_name, 'status': 'PENDING_AI'},
        )
        img_np = generate_synthetic_fundus(icdr_grade=grade, blur_level=blur, illumination_level=illum, add_glaucoma=glaucoma)
        buf = io.BytesIO()
        Image.fromarray(img_np).save(buf, format='JPEG', quality=95)
        retinal_img, _ = RetinalImage.objects.get_or_create(session=session, eye='OD')
        retinal_img.raw_image.save(f"raw_{mrn}_OD.jpg", ContentFile(buf.getvalue()), save=True)
        run_retinal_pipeline(retinal_img, ground_truth_grade=grade)
        seeded_count += 1

    return seeded_count


def seed_real_minio_cases(limit_per_class=4, bucket="mindhue", prefix="archive/"):
    client = get_minio_client()
    if not client.bucket_exists(bucket):
        logger.warning("MinIO bucket '%s' not found. Falling back to synthetic cases.", bucket)
        return seed_clinical_cases()

    phc_pune, phc_varanasi = _ensure_demo_nodes()
    class_meta = [
        ('Healthy', 0, [('Ramesh', 'Patil', 54, 'M', 6.2, 120, 78, 3.0, phc_pune), ('Kavita', 'Deshmukh', 47, 'F', 6.5, 118, 76, 2.5, phc_pune)]),
        ('Mild DR', 1, [('Sunita', 'Sharma', 49, 'F', 7.6, 134, 86, 6.5, phc_pune), ('Anil', 'Kulkarni', 61, 'M', 7.9, 138, 88, 8.0, phc_pune)]),
        ('Moderate DR', 2, [('Mohammad', 'Ansari', 62, 'M', 8.8, 146, 92, 11.0, phc_varanasi), ('Radha', 'Krishnan', 59, 'F', 9.1, 142, 90, 10.5, phc_pune)]),
        ('Severe DR', 3, [('Lakshmi', 'Devi', 58, 'F', 10.4, 158, 98, 14.5, phc_varanasi), ('Vikram', 'Reddy', 63, 'M', 10.8, 162, 100, 16.0, phc_pune)]),
        ('Proliferate DR', 4, [('Gurpreet', 'Singh', 65, 'M', 11.5, 168, 104, 21.0, phc_pune), ('Rajeshwari', 'Pillai', 69, 'F', 12.1, 172, 106, 23.0, phc_pune)]),
    ]

    notes_map = {
        0: "Normal fundus appearance. Macular architecture intact. Continue annual screening.",
        1: "Confirmed Mild NPDR. Isolated paramacular microaneurysms noted. Follow up in 6 months.",
        2: "Moderate NPDR confirmed. Intraretinal hemorrhages and hard exudates present.",
        3: "Severe NPDR meeting 4-2-1 criteria. Urgent in-person retina consult required.",
        4: "High-risk Proliferative Diabetic Retinopathy verified. Immediate vitreoretinal intervention required.",
    }
    docs = [
        ("Dr. Ananya Sharma, MD, DNB (Retina)", "MCI-78452-OPHTH"),
        ("Dr. Rohan Kulkarni, MS (Ophthal), FICO", "MMC-2014-08-3291"),
        ("Dr. Priya Sundaram, MD, FRCS (Glasg)", "DMC-44912-RETINA"),
    ]

    total_seeded = 0
    case_counter = 1
    for folder_name, grade, patients in class_meta:
        objects = [
            obj.object_name for obj in client.list_objects(bucket, prefix=f"{prefix}{folder_name}/", recursive=True)
            if obj.object_name.lower().endswith(('.png', '.jpg', '.jpeg'))
        ]
        for idx, obj_name in enumerate(objects[:limit_per_class]):
            first, last, age, gender, hba1c, bps, bpd, dur, center = patients[idx % len(patients)]
            mrn = f"MRN-REAL-{case_counter:03d}"
            case_counter += 1

            resp = client.get_object(bucket, obj_name)
            try:
                raw_bytes = resp.read()
            finally:
                resp.close()
                resp.release_conn()

            patient, _ = Patient.objects.get_or_create(
                mrn=mrn,
                defaults={
                    'abha_id': f"91-{np.random.randint(1000, 9999)}-{np.random.randint(1000, 9999)}-{np.random.randint(1000, 9999)}",
                    'first_name': first, 'last_name': last, 'age': age, 'gender': gender,
                    'village_or_city': f"Sector {age % 7 + 1}, {center.district}", 'district_center': center,
                    'diabetes_type': 'TYPE2' if age < 65 else 'TYPE1', 'diabetes_duration_years': dur,
                    'hba1c_level': hba1c, 'systolic_bp': bps, 'diastolic_bp': bpd,
                    'contact_number': f"+91 98{np.random.randint(10000000, 99999999)}",
                },
            )
            session, _ = ScreeningSession.objects.get_or_create(
                session_code=f"SESS-{mrn}",
                defaults={'patient': patient, 'district_center': center, 'hospital_account': center.hospital_account, 'screener_name': center.operator_name, 'status': 'PENDING_AI'},
            )
            retinal_img, _ = RetinalImage.objects.get_or_create(session=session, eye='OD')
            retinal_img.raw_image.save(f"real_{mrn}_OD.png", ContentFile(raw_bytes), save=True)
            ai_analysis = run_retinal_pipeline(retinal_img, ground_truth_grade=grade)

            doc = docs[idx % len(docs)]
            ClinicalValidation.objects.get_or_create(
                ai_analysis=ai_analysis,
                defaults={
                    'ophthalmologist_name': doc[0], 'license_number': doc[1],
                    'hospital_affiliation': 'AIIMS Tele-Retina Hub & Apex Retina Network',
                    'confirmed_icdr_grade': grade, 'agrees_with_ai': True,
                    'validation_duration_seconds': round(float(np.random.uniform(14.0, 26.0)), 1),
                    'clinical_notes': notes_map[grade],
                    'treatment_plan': "Glycemic optimization, BP monitoring, and follow-up per ICDR protocol.",
                    'digital_signature_hash': f"SHA256:{uuid.uuid4().hex[:32]}",
                },
            )
            total_seeded += 1

    return total_seeded
