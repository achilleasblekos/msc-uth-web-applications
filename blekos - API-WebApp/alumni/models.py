from django.db import models
from django.contrib.auth.models import User

# Create your models here.

class Alumni(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='alumni')
    name = models.CharField(max_length=100)
    surname = models.CharField(max_length=100)
    # Τα παρακάτω πεδία γίνονται προαιρετικά
    admission_year = models.PositiveIntegerField(null=True, blank=True)
    graduation_date = models.DateField(null=True, blank=True)
    degree_grade = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    origin_region = models.CharField(max_length=100, blank=True)
    origin_city = models.CharField(max_length=100, blank=True)
    address_street = models.CharField(max_length=100, blank=True)
    address_number = models.CharField(max_length=10, blank=True)
    address_city = models.CharField(max_length=100, blank=True)
    address_zip = models.CharField(max_length=10, blank=True)
    address_country = models.CharField(max_length=50, blank=True)
    email = models.EmailField()
    website = models.URLField(blank=True)

    def __str__(self):
        return f"{self.name} {self.surname}"

class Phone(models.Model):
    MOBILE = 'Mobile'
    LANDLINE = 'Landline'
    PHONE_TYPE_CHOICES = [
        (MOBILE, 'Mobile'),
        (LANDLINE, 'Landline'),
    ]
    alumni = models.ForeignKey(Alumni, related_name="phones", on_delete=models.CASCADE)
    type = models.CharField(max_length=10, choices=PHONE_TYPE_CHOICES)
    number = models.CharField(max_length=20)

    def __str__(self):
        return f"{self.type}: {self.number}"

class SocialMedia(models.Model):
    alumni = models.ForeignKey(Alumni, related_name="socials", on_delete=models.CASCADE)
    type = models.CharField(max_length=20)  # π.χ. 'Linkedin', 'Facebook', 'X', 'Instagram'
    url = models.URLField()

    def __str__(self):
        return f"{self.type}: {self.url}"

class Employment(models.Model):
    alumni = models.ForeignKey(Alumni, related_name="employments", on_delete=models.CASCADE)
    employer = models.CharField(max_length=100)
    site = models.URLField(blank=True)  # Προαιρετικό πεδίο για τον ιστότοπο του εργοδότη
    period_from = models.DateField()
    period_to = models.DateField(null=True, blank=True)  # ή null αν είναι ακόμα ενεργός
    is_current = models.BooleanField(default=False)      # αν είναι ενεργή εργασία
    field_name = models.CharField(max_length=100)
    related_to_studies = models.BooleanField(default=False)
    employer_latitude = models.CharField(max_length=20, blank=True)
    employer_longitude = models.CharField(max_length=20, blank=True)

    def __str__(self):
        return f"{self.employer} ({self.period_from}-{self.period_to or 'Present'})"

