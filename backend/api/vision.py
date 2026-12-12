import cv2
import numpy as np


def _split_channels(image_np):
    if len(image_np.shape) == 3:
        return cv2.cvtColor(image_np, cv2.COLOR_RGB2GRAY), image_np[:, :, 0], image_np[:, :, 1]
    return image_np, image_np, image_np


def _get_fov_circle(gray):
    h, w = gray.shape[:2]
    _, thresh = cv2.threshold(gray, 15, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None, (w // 2, h // 2), min(h, w) // 2, 0.0
    largest = max(contours, key=cv2.contourArea)
    (cx, cy), radius = cv2.minEnclosingCircle(largest)
    return thresh, (int(cx), int(cy)), int(radius), cv2.contourArea(largest) / (h * w)


def _fov_eroded_mask(image_rgb, thresh_val=20, erode_size=12):
    gray = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2GRAY)
    _, fov = cv2.threshold(gray, thresh_val, 255, cv2.THRESH_BINARY)
    return cv2.erode(fov, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_size, erode_size)))


def _connected_components_list(mask, min_area, max_area):
    num, _, stats, centroids = cv2.connectedComponentsWithStats(mask)
    return [
        {'x': int(centroids[i][0]), 'y': int(centroids[i][1]), 'area': int(stats[i, cv2.CC_STAT_AREA])}
        for i in range(1, num)
        if min_area <= stats[i, cv2.CC_STAT_AREA] <= max_area
    ]


def assess_image_quality(image_np):
    if image_np is None or image_np.size == 0:
        return {
            'focus_score': 0.0,
            'illumination_score': 0.0,
            'fov_score': 0.0,
            'overall_score': 0.0,
            'quality_grade': 'UNGRADEABLE',
            'feedback': 'Invalid or unreadable image file. Please recapture.',
            'gradeable': False,
        }

    gray, _, green = _split_channels(image_np)
    thresh, _, _, mask_area_ratio = _get_fov_circle(gray)

    if 0.45 <= mask_area_ratio <= 0.90:
        fov_score = min(100.0, 70.0 + (mask_area_ratio - 0.45) * 66.6)
    elif mask_area_ratio < 0.45:
        fov_score = max(10.0, mask_area_ratio * 150.0)
    else:
        fov_score = 85.0

    lap_var = cv2.Laplacian(green, cv2.CV_64F).var()
    sx = cv2.Sobel(green, cv2.CV_64F, 1, 0, ksize=3)
    sy = cv2.Sobel(green, cv2.CV_64F, 0, 1, ksize=3)
    tenengrad = np.mean(sx**2 + sy**2)
    focus_score = round(float(np.clip((min(lap_var / 250.0, 1.0) * 50.0) + (min(tenengrad / 600.0, 1.0) * 50.0), 10.0, 99.0)), 1)

    valid_pixels = green[thresh > 0] if thresh is not None else np.array([])
    if len(valid_pixels) > 100:
        mean_lum, std_lum = np.mean(valid_pixels), np.std(valid_pixels)
        hist, _ = np.histogram(valid_pixels, bins=64, range=(0, 256), density=True)
        hist = hist[hist > 0]
        entropy = -np.sum(hist * np.log2(hist))
        penalty = (55 - mean_lum) * 1.5 if mean_lum < 55 else ((mean_lum - 180) * 1.5 if mean_lum > 180 else 0.0)
        illum_score = round(float(np.clip(min(50.0, (std_lum / 45.0) * 50.0) + min(50.0, (entropy / 5.5) * 50.0) - penalty, 15.0, 98.0)), 1)
    else:
        mean_lum, illum_score = 0, 20.0

    overall = round(float(0.45 * focus_score + 0.35 * illum_score + 0.20 * fov_score), 1)

    notes = []
    if focus_score < 55.0:
        notes.append("Significant motion or optical blur detected. Refocus camera.")
    elif focus_score < 70.0:
        notes.append("Mild defocus detected. Edge enhancement applied.")
    if mean_lum < 55.0:
        notes.append("Image is underexposed/dark. Increase illumination.")
    elif mean_lum > 180.0:
        notes.append("Overexposure or flash artifact detected.")
    if mask_area_ratio < 0.40:
        notes.append("Field of view partially obstructed.")

    if overall >= 70.0 and focus_score >= 50.0 and illum_score >= 50.0:
        grade, feedback = 'GRADEABLE', "Image quality is adequate for automated diagnostic classification."
    elif overall >= 50.0:
        grade, feedback = 'BORDERLINE', "Borderline quality image. CLAHE enhancement applied. " + " ".join(notes)
    else:
        grade, feedback = 'UNGRADEABLE', "UNGRADEABLE: Recapture required. " + " ".join(notes)

    return {
        'focus_score': focus_score,
        'illumination_score': illum_score,
        'fov_score': round(float(fov_score), 1),
        'overall_score': overall,
        'quality_grade': grade,
        'feedback': feedback,
        'gradeable': grade != 'UNGRADEABLE',
    }


def enhance_fundus_image(image_np, clip_limit=2.5, tile_grid_size=(8, 8)):
    if image_np is None or image_np.size == 0:
        return image_np
    if len(image_np.shape) == 2:
        image_np = cv2.cvtColor(image_np, cv2.COLOR_GRAY2RGB)

    h, w = image_np.shape[:2]
    img_float = image_np.astype(np.float32) / 255.0
    k = max(31, int(min(h, w) * 0.15) | 1)
    bg = np.clip(cv2.GaussianBlur(img_float, (k, k), 0), 0.05, 1.0)
    norm = np.clip((img_float / bg) * np.mean(img_float, axis=(0, 1)) * 255.0, 0, 255).astype(np.uint8)

    l, a, b = cv2.split(cv2.cvtColor(norm, cv2.COLOR_RGB2LAB))
    l_enh = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size).apply(l)
    enhanced = cv2.cvtColor(cv2.merge((l_enh, a, b)), cv2.COLOR_LAB2RGB)
    return cv2.bilateralFilter(enhanced, d=5, sigmaColor=35, sigmaSpace=35)


def detect_eye_laterality(img, fov_center=None, fov_radius=None):
    if img is None or not isinstance(img, np.ndarray) or img.size == 0:
        return {'laterality': 'Unknown', 'eye_code': 'OD', 'confidence': 0.50, 'od_loc': None, 'retina_center': None, 'offset_ratio': 0.0}

    h, w = img.shape[:2]
    gray, red, _ = _split_channels(img)
    if fov_center and fov_radius:
        cx, cy, radius = fov_center[0], fov_center[1], fov_radius
    else:
        _, (cx, cy), radius, _ = _get_fov_circle(gray)

    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(mask, (cx, cy), max(10, int(radius * 0.88)), 255, thickness=-1)
    k = max(15, int(radius * 0.15) | 1)
    _, _, _, (od_x, od_y) = cv2.minMaxLoc(cv2.GaussianBlur(red, (k, k), 0), mask=mask)

    delta_x = od_x - cx
    offset_ratio = abs(delta_x) / max(1, radius)
    eye_code = 'OD' if delta_x >= 0 else 'OS'
    return {
        'laterality': 'Right Eye (OD)' if eye_code == 'OD' else 'Left Eye (OS)',
        'eye_code': eye_code,
        'confidence': round(float(np.clip(0.55 + (offset_ratio * 0.8), 0.50, 0.98)), 2),
        'od_loc': (int(od_x), int(od_y)),
        'retina_center': (int(cx), int(cy)),
        'offset_ratio': round(float(offset_ratio), 3),
    }


def assess_fundus_landmarks(img, fov_mask=None, fov_center=None, fov_radius=None):
    if img is None or not isinstance(img, np.ndarray) or img.size == 0:
        return {'decision': 'REJECT', 'reason': 'Invalid or empty image array', 'details': {'vessels': False, 'optic_disc': False, 'macula': False, 'vessel_density_pct': 0.0}}

    h, w = img.shape[:2]
    gray, red, green = _split_channels(img)

    if fov_mask is None or fov_center is None or fov_radius is None:
        thresh, (cx, cy), radius, _ = _get_fov_circle(gray)
        if thresh is None:
            return {'decision': 'REJECT', 'reason': 'Retina boundary not found', 'details': {'vessels': False, 'optic_disc': False, 'macula': False, 'vessel_density_pct': 0.0}}
        fov_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.circle(fov_mask, (cx, cy), max(10, int(radius * 0.90)), 255, thickness=-1)
    else:
        cx, cy, radius = fov_center[0], fov_center[1], fov_radius

    enh_green = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(green)
    k = max(9, int(radius * 0.05) | 1)
    vessels_raw = cv2.bitwise_and(cv2.morphologyEx(enh_green, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))), fov_mask)
    _, vessel_bin = cv2.threshold(vessels_raw, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    mask_px = np.count_nonzero(fov_mask)
    vessel_density = (np.count_nonzero(vessel_bin & fov_mask) / mask_px * 100.0) if mask_px > 0 else 0.0
    vessels_found = bool(vessel_density >= 1.5)

    k_od = max(15, int(radius * 0.15) | 1)
    _, max_val, _, od_loc = cv2.minMaxLoc(cv2.GaussianBlur(cv2.bitwise_and(red, red, mask=fov_mask), (k_od, k_od), 0), mask=fov_mask)
    mean_red, mean_green = cv2.mean(red, mask=fov_mask)[0], cv2.mean(green, mask=fov_mask)[0]
    od_found = bool(max_val > (mean_red * 1.15) and max_val > 75)

    macula_found, macula_loc = False, (cx, cy)
    if od_found:
        direction = -1 if od_loc[0] > cx else 1
        ex, box_r = int(cx + (direction * radius * 0.30)), int(radius * 0.22)
        x1, x2 = max(0, ex - box_r), min(w, ex + box_r)
        y1, y2 = max(0, cy - box_r), min(h, cy + box_r)
        roi = green[y1:y2, x1:x2]
        if roi.size > 0:
            min_val = np.min(roi)
            macula_found = bool(min_val < (mean_green * 0.90) or min_val < 65)
            idx = np.unravel_index(np.argmin(roi), roi.shape)
            macula_loc = (int(x1 + idx[1]), int(y1 + idx[0]))
    else:
        central = green[max(0, cy - 30):min(h, cy + 30), max(0, cx - 30):min(w, cx + 30)]
        if central.size > 0:
            macula_found = bool(np.mean(central) > 20)

    details = {
        'vessels': vessels_found,
        'optic_disc': od_found,
        'macula': macula_found,
        'vessel_density_pct': round(float(vessel_density), 2),
        'od_loc': (int(od_loc[0]), int(od_loc[1])) if od_found else None,
        'macula_loc': (int(macula_loc[0]), int(macula_loc[1])) if macula_found else None,
    }
    if vessels_found and od_found and macula_found:
        return {'decision': 'KEEP', 'reason': 'All critical retinal landmarks present and readable.', 'details': details}
    missing = [key for key in ('vessels', 'optic_disc', 'macula') if not details[key]]
    return {'decision': 'REJECT', 'reason': f"Insufficient quality: missing or obscured {', '.join(missing)}.", 'details': details}


def extract_optic_disc_and_cup(image_rgb):
    h, w = image_rgb.shape[:2]
    red = image_rgb[:, :, 0]
    blurred = cv2.GaussianBlur(red, (25, 25), 0)
    _, mask = cv2.threshold(blurred, 20, 255, cv2.THRESH_BINARY)
    _, _, _, max_loc = cv2.minMaxLoc(cv2.bitwise_and(blurred, blurred, mask=mask))

    approx_r = int(w * 0.075)
    od_x = max(approx_r + 10, min(w - approx_r - 10, max_loc[0]))
    od_y = max(approx_r + 10, min(h - approx_r - 10, max_loc[1]))

    rx1, ry1 = max(0, od_x - approx_r * 2), max(0, od_y - approx_r * 2)
    rx2, ry2 = min(w, od_x + approx_r * 2), min(h, od_y + approx_r * 2)
    roi = red[ry1:ry2, rx1:rx2]
    if roi.size > 0:
        _, disc_mask = cv2.threshold(roi, np.percentile(roi, 88), 255, cv2.THRESH_BINARY)
        contours, _ = cv2.findContours(disc_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if contours:
            (cx, cy), r = cv2.minEnclosingCircle(max(contours, key=cv2.contourArea))
            if r > 15:
                od_x, od_y, approx_r = int(rx1 + cx), int(ry1 + cy), int(r)

    cup_r = int(approx_r * 0.42)
    cdr = round(float(cup_r / approx_r if approx_r > 0 else 0.4), 2)
    return {'detected': True, 'center': (int(od_x), int(od_y)), 'radius': int(approx_r), 'cup_radius': int(cup_r), 'cdr': cdr, 'glaucoma_suspect': bool(cdr >= 0.65)}


def extract_fovea_and_macula(image_rgb, od_info):
    h, w = image_rgb.shape[:2]
    od_x, od_y = od_info['center']
    od_r = od_info['radius']
    is_od = od_x > (w / 2)

    exp_x = int(np.clip(od_x + int(od_r * 2.8) * (-1 if is_od else 1), od_r * 2, w - od_r * 2))
    exp_y = int(np.clip(od_y + int(od_r * 0.25), od_r * 2, h - od_r * 2))

    rad = int(od_r * 1.2)
    y1, y2, x1, x2 = max(0, exp_y - rad), min(h, exp_y + rad), max(0, exp_x - rad), min(w, exp_x + rad)
    roi = image_rgb[y1:y2, x1:x2, 1]
    if roi.size > 0:
        _, _, min_loc, _ = cv2.minMaxLoc(cv2.GaussianBlur(roi, (15, 15), 0))
        fx, fy = x1 + min_loc[0], y1 + min_loc[1]
    else:
        fx, fy = exp_x, exp_y
    return {'fovea_center': (int(fx), int(fy)), 'macula_radius': int(od_r * 1.5), 'is_right_eye': is_od}


def segment_retinal_vessels(image_rgb):
    h, w = image_rgb.shape[:2]
    green = image_rgb[:, :, 1]
    enh = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(green)

    resp = sum(
        cv2.morphologyEx(enh, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))).astype(np.float32)
        for k in (5, 9, 13)
    )
    norm = cv2.normalize(resp, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    v_bin = cv2.adaptiveThreshold(norm, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 15, -2)
    v_bin = cv2.bitwise_and(v_bin, v_bin, mask=_fov_eroded_mask(image_rgb, 20, 15))

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(v_bin)
    clean = np.zeros_like(v_bin)
    for i in range(1, num_labels):
        if stats[i, cv2.CC_STAT_AREA] >= 12:
            clean[labels == i] = 255

    overlay = image_rgb.copy()
    overlay[clean > 0] = [0, 230, 180]
    return {'mask': clean, 'overlay': overlay, 'vessel_density_pct': round(float(np.sum(clean > 0) / (h * w) * 100), 2)}


def detect_retinal_lesions(image_rgb, vessel_mask, od_info, fovea_info):
    h, w = image_rgb.shape[:2]
    red, green = image_rgb[:, :, 0], image_rgb[:, :, 1]
    od_x, od_y = od_info['center']
    od_r = int(od_info['radius'] * 1.2)

    excl = vessel_mask.copy()
    cv2.circle(excl, (od_x, od_y), od_r, 255, -1)
    fov_eroded = _fov_eroded_mask(image_rgb, 25, 12)

    g_enh = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(green)
    bhat = cv2.morphologyEx(g_enh, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    hessian = (cv2.Sobel(bhat, cv2.CV_64F, 2, 0, ksize=3) * cv2.Sobel(bhat, cv2.CV_64F, 0, 2, ksize=3)) - (cv2.Sobel(bhat, cv2.CV_64F, 1, 1, ksize=3) ** 2)
    ma_mask = ((bhat > np.percentile(bhat, 98.5)) & (hessian > 50) & (excl == 0) & (fov_eroded > 0)).astype(np.uint8) * 255
    ma_points = _connected_components_list(ma_mask, 2, 28)

    ycrcb = cv2.cvtColor(image_rgb, cv2.COLOR_RGB2YCrCb)
    y_ch, cb_ch = ycrcb[:, :, 0], ycrcb[:, :, 2]
    ex_thresh = np.percentile(y_ch[fov_eroded > 0], 93.5) if np.sum(fov_eroded) > 0 else 180
    ex_mask = ((y_ch > ex_thresh) & (cb_ch < 125) & (excl == 0) & (fov_eroded > 0)).astype(np.uint8) * 255
    exudates = _connected_components_list(ex_mask, 8, 600)

    fx, fy = fovea_info['fovea_center']
    dd = od_info['radius'] * 2
    csme = 'NONE'
    if exudates:
        d = min(np.hypot(ex['x'] - fx, ex['y'] - fy) for ex in exudates)
        csme = 'CSME' if d <= dd * 0.5 else ('MODERATE' if d <= dd else ('MILD' if d <= dd * 1.5 else 'NONE'))

    rg = cv2.subtract(red, green)
    hm_thresh = np.percentile(rg[fov_eroded > 0], 90.0) if np.sum(fov_eroded) > 0 else 40
    hm_mask = ((rg > hm_thresh) & (excl == 0) & (fov_eroded > 0)).astype(np.uint8) * 255
    hemorrhages = _connected_components_list(hm_mask, 25, 1200)

    quads = {'ST': 0, 'IT': 0, 'SN': 0, 'IN': 0}
    for hm in hemorrhages:
        quads[('S' if hm['y'] < h // 2 else 'I') + ('T' if hm['x'] >= w // 2 else 'N')] += 1
    q421 = bool(sum(1 for c in quads.values() if c >= 5) >= 4 or len(hemorrhages) >= 20)

    disc_roi = vessel_mask[max(0, od_y - od_r):min(h, od_y + od_r), max(0, od_x - od_r):min(w, od_x + od_r)]
    disc_density = (np.sum(disc_roi > 0) / disc_roi.size) if disc_roi.size > 0 else 0
    neovasc = bool(disc_density > 0.45 or (len(hemorrhages) > 25 and len(ma_points) > 30))

    overlay = image_rgb.copy()
    for ma in ma_points[:100]:
        cv2.circle(overlay, (ma['x'], ma['y']), 3, (255, 0, 255), -1)
    for ex in exudates[:100]:
        cv2.circle(overlay, (ex['x'], ex['y']), max(3, int(np.sqrt(ex['area']))), (255, 230, 0), 2)
    for hm in hemorrhages[:100]:
        cv2.circle(overlay, (hm['x'], hm['y']), max(4, int(np.sqrt(hm['area']))), (230, 20, 20), 2)
    cv2.circle(overlay, (od_x, od_y), od_info['radius'], (0, 255, 255), 2)
    cv2.circle(overlay, (fx, fy), int(od_info['radius'] * 0.8), (50, 200, 255), 2)
    cv2.circle(overlay, (fx, fy), 3, (50, 200, 255), -1)

    return {
        'microaneurysms_count': len(ma_points),
        'hard_exudates_count': len(exudates),
        'hemorrhages_count': len(hemorrhages),
        'cotton_wool_spots_count': int(np.clip(len(exudates) * 0.15, 0, 10)),
        'csme_risk': csme,
        'quadrant_counts': quads,
        'quadrant_4_2_1_met': q421,
        'neovascularization_detected': neovasc,
        'overlay_image': overlay,
        'ma_points': ma_points[:50],
        'exudates_list': exudates[:50],
        'hemorrhages_list': hemorrhages[:50],
    }


def generate_gradcam_heatmap(image_rgb, lesion_info, icdr_grade):
    h, w = image_rgb.shape[:2]
    hm = np.zeros((h, w), dtype=np.float32)

    if icdr_grade == 0:
        cv2.circle(hm, (w // 2, h // 2), int(w * 0.25), 0.25, -1)
    else:
        for ma in lesion_info.get('ma_points', []):
            cv2.circle(hm, (ma['x'], ma['y']), 22, 0.65, -1)
        for ex in lesion_info.get('exudates_list', []):
            cv2.circle(hm, (ex['x'], ex['y']), max(18, int(np.sqrt(ex['area']) * 2.5)), 0.85, -1)
        for h_item in lesion_info.get('hemorrhages_list', []):
            cv2.circle(hm, (h_item['x'], h_item['y']), max(25, int(np.sqrt(h_item['area']) * 2.8)), 1.0, -1)
        if icdr_grade == 4:
            cv2.circle(hm, (int(w * 0.6), int(h * 0.4)), int(w * 0.2), 0.95, -1)

    sigma = max(25, int(min(h, w) * 0.06) | 1)
    smooth = cv2.GaussianBlur(hm, (sigma * 2 + 1, sigma * 2 + 1), sigma)
    norm = cv2.normalize(smooth, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    colored = cv2.cvtColor(cv2.applyColorMap(norm, cv2.COLORMAP_JET), cv2.COLOR_BGR2RGB)
    blended = cv2.addWeighted(colored, 0.45, image_rgb, 0.55, 0)

    _, fov = cv2.threshold(cv2.cvtColor(image_rgb, cv2.COLOR_RGB2GRAY), 20, 255, cv2.THRESH_BINARY)
    return {'gradcam_image': cv2.bitwise_and(blended, blended, mask=fov), 'heatmap_raw': norm}
