from rest_framework import serializers
from django.db import transaction
from django.contrib.auth.models import User
from .models import *

class PhoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = Phone
        fields = ['id', 'type', 'number']

class SocialMediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialMedia
        fields = ['id', 'type', 'url']

class EmploymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employment
        fields = ['id', 'employer', 'site', 'period_from', 'period_to', 'is_current', 'field_name', 'related_to_studies', 'employer_latitude', 'employer_longitude']  

class UserRegistrationSerializer(serializers.ModelSerializer):
    name = serializers.CharField(write_only=True)
    surname = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'password', 'email', 'name', 'surname']
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Name is required.")
        return value

    def validate_surname(self, value):
        if not value.strip():
            raise serializers.ValidationError("Surname is required.")
        return value

    def validate_password(self, value):
        if not value.strip():
            raise serializers.ValidationError("Password is required.")
        return value
    

    @transaction.atomic
    def create(self, validated_data):
        alumni_name = validated_data.pop('name')
        alumni_surname = validated_data.pop('surname')
        
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )
        
        Alumni.objects.create(
            user=user,
            name=alumni_name,
            surname=alumni_surname,
            email=validated_data['email']
        )
        
        return user

class AlumniSerializer(serializers.ModelSerializer):
    phones = PhoneSerializer(many=True, required=False)
    socials = SocialMediaSerializer(many=True, required=False)
    employments = EmploymentSerializer(many=True, required=False)
    user = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Alumni
        fields = [
            'id', 'user', 'name', 'surname', 'admission_year', 'graduation_date', 
            'degree_grade', 'origin_region', 'origin_city', 
            'address_street', 'address_number', 'address_city', 
            'address_zip', 'address_country', 'email', 'website',
            'phones', 'socials', 'employments'
        ]

    def validate(self, attrs):
        admission_year = attrs.get('admission_year', getattr(self.instance, 'admission_year', None))
        graduation_date = attrs.get('graduation_date', getattr(self.instance, 'graduation_date', None))

        if admission_year and graduation_date:
            if graduation_date.year < admission_year:
                raise serializers.ValidationError({
                    "graduation_date": "Graduation date cannot be before the admission year."
                })
        return attrs
    
    def create(self, validated_data):
        phones_data = validated_data.pop('phones', [])
        socials_data = validated_data.pop('socials', [])
        employments_data = validated_data.pop('employments', [])
        
        alumni = Alumni.objects.create(**validated_data)
        
        for phone_data in phones_data:
            Phone.objects.create(alumni=alumni, **phone_data)
        
        for social_data in socials_data:
            SocialMedia.objects.create(alumni=alumni, **social_data)
        
        for employment_data in employments_data:
            Employment.objects.create(alumni=alumni, **employment_data)
        
        return alumni

    def update(self, instance, validated_data):
        phones_data = validated_data.pop('phones', [])
        socials_data = validated_data.pop('socials', [])
        employments_data = validated_data.pop('employments', [])

        # --- Ενημέρωση βασικών πεδίων του Alumni ---
        instance.name = validated_data.get('name', instance.name)
        instance.surname = validated_data.get('surname', instance.surname)
        instance.admission_year = validated_data.get('admission_year', instance.admission_year)
        instance.graduation_date = validated_data.get('graduation_date', instance.graduation_date)
        instance.degree_grade = validated_data.get('degree_grade', instance.degree_grade)
        instance.origin_region = validated_data.get('origin_region', instance.origin_region)
        instance.origin_city = validated_data.get('origin_city', instance.origin_city)
        instance.address_street = validated_data.get('address_street', instance.address_street)
        instance.address_number = validated_data.get('address_number', instance.address_number)
        instance.address_city = validated_data.get('address_city', instance.address_city)
        instance.address_zip = validated_data.get('address_zip', instance.address_zip)
        instance.address_country = validated_data.get('address_country', instance.address_country)
        instance.email = validated_data.get('email', instance.email)
        instance.website = validated_data.get('website', instance.website)
        instance.save()

        # --- Διαχείριση των nested πεδίων (Phones, Socials, Employments) ---

        # Συνάρτηση για διαχείριση προσθήκης/ενημέρωσης/διαγραφής
        def manage_nested_objects(model_class, data, parent_instance):
            current_ids = {item.get('id') for item in data if item.get('id')}
            existing_ids = set(model_class.objects.filter(alumni=parent_instance).values_list('id', flat=True))
            
            # Διαγραφή όσων λείπουν
            ids_to_delete = existing_ids - current_ids
            if ids_to_delete:
                model_class.objects.filter(id__in=ids_to_delete, alumni=parent_instance).delete()

            # Ενημέρωση ή Δημιουργία
            for item_data in data:
                item_id = item_data.get('id')
                if item_id:
                    # Ενημέρωση υπάρχοντος
                    item_instance = model_class.objects.get(id=item_id, alumni=parent_instance)
                    for key, value in item_data.items():
                        setattr(item_instance, key, value)
                    item_instance.save()
                else:
                    # Δημιουργία νέου
                    model_class.objects.create(alumni=parent_instance, **item_data)

        # Εφαρμογή της λογικής για κάθε nested μοντέλο
        manage_nested_objects(Phone, phones_data, instance)
        manage_nested_objects(SocialMedia, socials_data, instance)
        manage_nested_objects(Employment, employments_data, instance)
        
        return instance