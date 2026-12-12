#!/usr/bin/env bash
set -o errexit

pip install --upgrade pip
pip install torch torchvision --extra-index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt

mkdir -p staticfiles media
python manage.py collectstatic --no-input
python manage.py migrate --no-input

python -c "
import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()
try:
    from api.seed_helper import seed_clinical_cases
    seed_clinical_cases()
except Exception as e:
    print('Seed notice:', e)
"
