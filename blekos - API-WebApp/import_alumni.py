import os
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'alumni_project.settings')
django.setup()

from alumni.models import Alumni, Phone, SocialMedia, Employment

def mm_yyyy_to_date(s):
    # Μετατρέπει "12/2021" σε "2021-12-01", "Present" σε None
    if s == "Present":
        return None
    if '/' in s:
        mm, yyyy = s.split('/')
        return f"{yyyy}-{mm.zfill(2)}-01"
    return "2000-01-01"  # default αν λείπει τιμή

with open('alumni.json', encoding='utf-8') as f:
    data = json.load(f)

graduates = data.get("graduates", [])

for grad in graduates:
    alumni = Alumni.objects.create(
        name=grad["name"],
        surname=grad["surname"],
        admission_year=int(grad["admissionYear"]),
        graduation_date=mm_yyyy_to_date(grad["graduationDate"]),
        degree_grade=float(grad["degreeGrade"]),
        origin_region=grad["origin"]["region"],
        origin_city=grad["origin"]["city"],
        address_street=grad["currentAddress"]["street"],
        address_number=grad["currentAddress"]["number"],
        address_city=grad["currentAddress"]["city"],
        address_zip=grad["currentAddress"]["zip"],
        address_country=grad["currentAddress"]["country"],
        email=grad["email"],
        website=grad.get("website", ""),
    )

    for phone in grad.get("phones", []):
        Phone.objects.create(
            alumni=alumni,
            type=phone["type"],
            number=phone["number"]
        )

    for sm_type, sm_url in (grad.get("socialMedia") or {}).items():
        SocialMedia.objects.create(
            alumni=alumni,
            type=sm_type,
            url=sm_url
        )

    for emp in grad.get("employments", []):
        Employment.objects.create(
            alumni=alumni,
            employer=emp["employer"],
            site=emp["site"],
            period_from=mm_yyyy_to_date(emp["period"]["from"]),
            period_to=mm_yyyy_to_date(emp["period"]["to"]),
            is_current=(emp["period"]["to"] == "Present"),
            field_name=emp["field"]["name"],
            related_to_studies=(emp["field"]["relatedToStudies"].lower() == "yes"),
            employer_latitude=emp["employerGeoCoordinates"]["latitude"] if emp.get("employerGeoCoordinates") else "",
            employer_longitude=emp["employerGeoCoordinates"]["longitude"] if emp.get("employerGeoCoordinates") else "",
        )

print("Έγινε εισαγωγή όλων των αποφοίτων από το alumni.json!")
