from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AlumniViewSet, PhoneViewSet, SocialMediaViewSet, EmploymentViewSet,
    AlumniEmploymentDetail, RegisterView
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

router = DefaultRouter()
router.register(r'alumni', AlumniViewSet)
router.register(r'phones', PhoneViewSet)
router.register(r'socials', SocialMediaViewSet)
router.register(r'jobs', EmploymentViewSet)  # jobs = employments

urlpatterns = [
    # JWT authentication endpoints
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

     # Endpoint εγγραφής
    path('register/', RegisterView.as_view(), name='register'),

    # Nested custom endpoint για job συγκεκριμένου alumni
    path('alumni/<int:alumni_id>/jobs/<int:job_id>/', AlumniEmploymentDetail.as_view(), name='alumni-job-detail'),

    # Όλα τα υπόλοιπα μέσω router (CRUD, search, count, jobs κλπ)
    path('', include(router.urls)),
]
