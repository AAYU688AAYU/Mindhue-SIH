from rest_framework import serializers
from .models import (
    HospitalAccount,
    DistrictCenter,
    Patient,
    ScreeningSession,
    RetinalImage,
    AIAnalysis,
    ClinicalValidation,
    DistrictSimulationRun,
)


class HospitalAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = HospitalAccount
        fields = [
            'id', 'hospital_id', 'name', 'email', 'contact_number',
            'district', 'state', 'hospital_type', 'is_active', 'registered_at',
            'doctor_name', 'medical_reg_no', 'auth_provider',
        ]


class HospitalRegisterSerializer(serializers.Serializer):
    hospital_id = serializers.CharField(max_length=50)
    name = serializers.CharField(max_length=250)
    email = serializers.EmailField()
    contact_number = serializers.CharField(max_length=20)
    district = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100, default='Maharashtra')
    hospital_type = serializers.CharField(max_length=20, default='PHC')
    doctor_name = serializers.CharField(max_length=150, required=False, default="Dr. Retinal Specialist")
    medical_reg_no = serializers.CharField(max_length=50, required=False, default="NMC-2024-MED-09821")
    password = serializers.CharField(write_only=True, min_length=6)

    def validate_hospital_id(self, value):
        if HospitalAccount.objects.filter(hospital_id__iexact=value.strip()).exists():
            raise serializers.ValidationError("Hospital ID already registered.")
        return value.strip()

    def validate_email(self, value):
        if HospitalAccount.objects.filter(email__iexact=value.strip()).exists():
            raise serializers.ValidationError("Email already registered.")
        return value.strip().lower()


class HospitalLoginSerializer(serializers.Serializer):
    hospital_id = serializers.CharField(max_length=150, required=False, allow_blank=True)
    email = serializers.CharField(max_length=150, required=False, allow_blank=True)
    identifier = serializers.CharField(max_length=150, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        ident = attrs.get('identifier') or attrs.get('email') or attrs.get('hospital_id')
        if not ident or not ident.strip():
            raise serializers.ValidationError({"identifier": "Please provide Hospital ID or Email."})
        attrs['resolved_identifier'] = ident.strip()
        return attrs


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.CharField(max_length=150)

    def validate_email(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Please provide your registered Email or Hospital ID.")
        return value.strip()


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.CharField(max_length=150)
    token = serializers.CharField(max_length=50)
    new_password = serializers.CharField(write_only=True, min_length=6)


class GoogleAuthSerializer(serializers.Serializer):
    email = serializers.EmailField()
    name = serializers.CharField(max_length=200, required=False, default='Verified Healthcare Specialist')
    google_id = serializers.CharField(max_length=100, required=False, default='')
    district = serializers.CharField(max_length=100, required=False, default='New Delhi')
    state = serializers.CharField(max_length=100, required=False, default='Delhi')


class DistrictCenterSerializer(serializers.ModelSerializer):
    hospital_account_details = HospitalAccountSerializer(source='hospital_account', read_only=True)

    class Meta:
        model = DistrictCenter
        fields = '__all__'


class ClinicalValidationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicalValidation
        fields = '__all__'


class AIAnalysisSerializer(serializers.ModelSerializer):
    validation = ClinicalValidationSerializer(read_only=True)

    class Meta:
        model = AIAnalysis
        fields = '__all__'


class RetinalImageSerializer(serializers.ModelSerializer):
    ai_analysis = AIAnalysisSerializer(read_only=True)
    raw_image_url = serializers.SerializerMethodField()
    enhanced_image_url = serializers.SerializerMethodField()

    class Meta:
        model = RetinalImage
        fields = '__all__'

    def _build_url(self, field):
        if not field:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(field.url) if request else field.url

    def get_raw_image_url(self, obj):
        return self._build_url(obj.raw_image)

    def get_enhanced_image_url(self, obj):
        return self._build_url(obj.enhanced_image)


class PatientSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    district_center_name = serializers.CharField(source='district_center.name', read_only=True)
    screenings_count = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = '__all__'

    def get_screenings_count(self, obj):
        return obj.screenings.count()


class ScreeningSessionSerializer(serializers.ModelSerializer):
    patient_details = PatientSerializer(source='patient', read_only=True)
    district_center_name = serializers.CharField(source='district_center.name', read_only=True)
    images_count = serializers.SerializerMethodField()
    highest_icdr_grade = serializers.SerializerMethodField()
    referable_flag = serializers.SerializerMethodField()

    class Meta:
        model = ScreeningSession
        fields = '__all__'

    def get_images_count(self, obj):
        return obj.images.count()

    def get_highest_icdr_grade(self, obj):
        grades = [img.ai_analysis.icdr_grade for img in obj.images.all() if hasattr(img, 'ai_analysis')]
        return max(grades) if grades else 0

    def get_referable_flag(self, obj):
        return any(hasattr(img, 'ai_analysis') and img.ai_analysis.referable_dr for img in obj.images.all())


class ScreeningSessionDetailSerializer(serializers.ModelSerializer):
    patient = PatientSerializer(read_only=True)
    district_center = DistrictCenterSerializer(read_only=True)
    images = RetinalImageSerializer(many=True, read_only=True)

    class Meta:
        model = ScreeningSession
        fields = '__all__'


class DistrictSimulationRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = DistrictSimulationRun
        fields = '__all__'
