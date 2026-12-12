# MindHue

AI-assisted Diabetic Retinopathy screening and tele-ophthalmology workstation for Primary Health Centres and district hubs.

## Structure

```
backend/
  backend/      Django settings, URLs, WSGI
  api/
    models.py       Hospital, center, patient, screening, AI analysis, validation models
    serializers.py  DRF serializers
    views.py        Auth, screening CRUD, analytics, simulation, seeding endpoints
    urls.py         API routes
    vision.py       IQA, CLAHE enhancement, laterality, landmarks, segmentation, lesions, Grad-CAM
    ai.py           EfficientNetV2 classifier, ICDR pipeline, MinIO archival, district simulator
    seed_helper.py  Synthetic and MinIO benchmark case seeder
frontend/
  src/
    App.jsx         App shell and route state
    api.js          API client and media URL helper
    components/     Header, Sidebar, AuthModal, ReportModal, ErrorBoundary, LoadingSkeleton
    pages/          Dashboard, NewAnalysis, PatientReports, Workstation, FastReview,
                    RetinalInspector, DistrictSimulator, Specialists, Assistant, About
testing/
  run_all_tests.sh  Runs lint, frontend build, node unit tests, and Django tests
```

## Quick Start

### Backend
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
python backend/manage.py migrate
python backend/manage.py seed_clinical_data --synthetic
python backend/manage.py runserver 127.0.0.1:8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo Credentials
- `HOSP-AIIMS-01` / `password123` (`tele.retina@aiims.edu.in`)
- `PHC-MH-PN-01` / `password123`
- `PHC-UP-VN-04` / `password123`

## Tests
```bash
./testing/run_all_tests.sh
```
