
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0003_aianalysis_minio_disorder_folder_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='hospitalaccount',
            name='auth_provider',
            field=models.CharField(default='credentials', help_text='Authentication Provider (credentials / google / abdm)', max_length=30),
        ),
        migrations.AddField(
            model_name='hospitalaccount',
            name='doctor_name',
            field=models.CharField(blank=True, default='Dr. Retinal Specialist', help_text='Attending Physician / Specialist Name', max_length=150, null=True),
        ),
        migrations.AddField(
            model_name='hospitalaccount',
            name='medical_reg_no',
            field=models.CharField(blank=True, default='NMC-2024-MED-09821', help_text='National Medical Commission / State Council Registration No.', max_length=50, null=True),
        ),
        migrations.AddField(
            model_name='hospitalaccount',
            name='reset_token',
            field=models.CharField(blank=True, help_text='Clinical password reset authorization token or OTP', max_length=128, null=True),
        ),
        migrations.AddField(
            model_name='hospitalaccount',
            name='reset_token_expires_at',
            field=models.DateTimeField(blank=True, help_text='Expiry timestamp for reset authorization', null=True),
        ),
    ]
