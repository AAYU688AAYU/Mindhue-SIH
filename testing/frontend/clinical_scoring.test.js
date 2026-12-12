import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function classifyReferableDR(icdrGrade) {
  return icdrGrade >= 2;
}

function determineClinicalUrgency(icdrGrade, macularEdemaRisk = false) {
  if (icdrGrade === 4) return 'EMERGENCY';
  if (icdrGrade === 3 || macularEdemaRisk) return 'URGENT';
  if (icdrGrade === 2) return 'PRIORITY';
  return 'ROUTINE';
}

function evaluateIQAQuality(iqaScore) {
  return iqaScore >= 70.0 ? 'GRADEABLE' : 'UNGRADEABLE';
}

describe('WHO & ICDR Clinical Decision Rules & Triage Test Suite', () => {
  it('categorizes Non-Referable vs Referable DR according to WHO standards', () => {
    assert.equal(classifyReferableDR(0), false);
    assert.equal(classifyReferableDR(1), false);
    assert.equal(classifyReferableDR(2), true);
    assert.equal(classifyReferableDR(3), true);
    assert.equal(classifyReferableDR(4), true);
  });

  it('assigns appropriate clinical urgency for patient triage', () => {
    assert.equal(determineClinicalUrgency(0), 'ROUTINE');
    assert.equal(determineClinicalUrgency(1), 'ROUTINE');
    assert.equal(determineClinicalUrgency(2), 'PRIORITY');
    assert.equal(determineClinicalUrgency(3), 'URGENT');
    assert.equal(determineClinicalUrgency(4), 'EMERGENCY');
  });

  it('escalates urgency to URGENT if high macular edema risk is detected', () => {
    assert.equal(determineClinicalUrgency(2, true), 'URGENT');
  });

  it('evaluates fundus IQA thresholds correctly', () => {
    assert.equal(evaluateIQAQuality(94.2), 'GRADEABLE');
    assert.equal(evaluateIQAQuality(70.0), 'GRADEABLE');
    assert.equal(evaluateIQAQuality(69.9), 'UNGRADEABLE');
    assert.equal(evaluateIQAQuality(42.1), 'UNGRADEABLE');
  });

  it('validates mock screening fixture data integrity', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'mock_clinical_data.json');
    const data = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

    assert.ok(data.hospital_node);
    assert.ok(data.district_centers.length > 0);
    assert.ok(data.patients.length > 0);
    assert.ok(data.screening_sessions.length > 0);

    const session = data.screening_sessions[0];
    assert.equal(session.status, 'VALIDATED');
    const img = session.images[0];
    assert.equal(img.ai_analysis.icdr_grade, 1);
    assert.equal(img.ai_analysis.is_referable, false);
    assert.equal(img.ai_analysis.iqa_quality, 'GRADEABLE');
  });
});
