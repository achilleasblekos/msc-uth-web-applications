from django.contrib import admin
from .models import Alumni, Phone, SocialMedia, Employment

# Register your models here.

class PhoneInline(admin.TabularInline):
    model = Phone
    extra = 1

class SocialMediaInline(admin.TabularInline):
    model = SocialMedia
    extra = 1

class EmploymentInline(admin.TabularInline):
    model = Employment
    extra = 1

class AlumniAdmin(admin.ModelAdmin):
    inlines = [PhoneInline, SocialMediaInline, EmploymentInline]
    list_display = ('name', 'surname', 'email', 'admission_year', 'degree_grade')
    search_fields = ('name', 'surname', 'email')

admin.site.register(Alumni, AlumniAdmin)
admin.site.register(Phone)
admin.site.register(SocialMedia)
admin.site.register(Employment)
