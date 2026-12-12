from django.core.management.base import BaseCommand
from api.seed_helper import seed_clinical_cases, seed_real_minio_cases


class Command(BaseCommand):
    help = 'Seeds clinical benchmark retinal cases.'

    def add_arguments(self, parser):
        parser.add_argument('--synthetic', action='store_true')
        parser.add_argument('--count', type=int, default=4)

    def handle(self, *args, **options):
        if options['synthetic']:
            count = seed_clinical_cases()
        else:
            count = seed_real_minio_cases(limit_per_class=options['count'])
        self.stdout.write(self.style.SUCCESS(f"Seeded {count} clinical cases."))
