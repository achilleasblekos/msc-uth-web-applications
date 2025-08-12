from rest_framework import viewsets, permissions, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User

from .models import Alumni, Phone, SocialMedia, Employment
from .serializers import (
    AlumniSerializer, PhoneSerializer, SocialMediaSerializer, EmploymentSerializer, UserRegistrationSerializer
)

class IsOwnerOrAdmin(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # Στο μοντέλο Alumni το πεδίο user μπορεί να είναι null
        if obj.user:
            return obj.user == request.user or request.user.is_staff
        # Αν δεν υπάρχει user, μόνο ο admin μπορεί να το αλλάξει
        return request.user.is_staff
    

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = UserRegistrationSerializer

# ======================== AlumniViewSet =========================
class AlumniViewSet(viewsets.ModelViewSet):
    queryset = Alumni.objects.all().order_by('id')
    serializer_class = AlumniSerializer

    # Δίνουμε permission ανάλογα με το action:
    def get_permissions(self):
        # Τα παρακάτω actions είναι ΠΑΝΤΑ προσβάσιμα (public GET):
        if self.action in ['list', 'retrieve', 'jobs', 'count', 'all_alumni']:
            return [permissions.AllowAny()]
        # Τα υπόλοιπα (POST/PUT/DELETE) χρειάζονται login
        return [permissions.IsAuthenticated(), IsOwnerOrAdmin()]
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        user_to_delete = instance.user

        self.perform_destroy(instance)

        if user_to_delete:
            user_to_delete.delete()
            
        return Response(status=status.HTTP_204_NO_CONTENT)

    # GET /api/v1/alumni/count/
    @action(detail=False, methods=['get'])
    def count(self, request):
        return Response({'count': Alumni.objects.count()})

    # GET /api/v1/alumni/<id>/jobs/
    @action(detail=True, methods=['get'])
    def jobs(self, request, pk=None):
        alumni = self.get_object()
        serializer = EmploymentSerializer(alumni.employments.all(), many=True)
        return Response(serializer.data)
    
    # GET /api/v1/alumni/all/ (χωρίς pagination)
    @action(detail=False, methods=['get'], url_path='all')
    def all_alumni(self, request):
        queryset = self.get_queryset()
        serializer = AlumniSerializer(queryset, many=True)
        return Response(serializer.data)

    # Αναζήτηση με φίλτρα & pagination
    def get_queryset(self):
        queryset = super().get_queryset()
        name = self.request.query_params.get('name') 
        surname = self.request.query_params.get('surname')
        admission_year = self.request.query_params.get('admission_year')
        graduation_year = self.request.query_params.get('graduation_year')
        graduation_month = self.request.query_params.get('graduation_month')
        country = self.request.query_params.get('country')
        email = self.request.query_params.get('email')
        degree_grade = self.request.query_params.get('degree_grade')
        current_job = self.request.query_params.get('current_job')
        if current_job:
            queryset = queryset.filter(
                employments__employer__icontains=current_job,
                employments__is_current=True
            ).distinct()
        if degree_grade:
            queryset = queryset.filter(degree_grade__gte=degree_grade)
        if email:
            queryset = queryset.filter(email__icontains=email)
        if name:
            queryset = queryset.filter(name__icontains=name)
        if surname:
            queryset = queryset.filter(surname__icontains=surname)
        if admission_year:
            queryset = queryset.filter(admission_year=admission_year)
        if graduation_year:
            queryset = queryset.filter(graduation_date__year=graduation_year)
        if graduation_month:
            queryset = queryset.filter(graduation_date__month=graduation_month)
        if country:
            queryset = queryset.filter(address_country__icontains=country)
        return queryset

# ======================== EmploymentViewSet =========================
class EmploymentViewSet(viewsets.ModelViewSet):
    queryset = Employment.objects.all()
    serializer_class = EmploymentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

# ======================== PhoneViewSet & SocialMediaViewSet =========================
class PhoneViewSet(viewsets.ModelViewSet):
    queryset = Phone.objects.all()
    serializer_class = PhoneSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class SocialMediaViewSet(viewsets.ModelViewSet):
    queryset = SocialMedia.objects.all()
    serializer_class = SocialMediaSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

# =========== Custom APIView για /alumni/<alumni_id>/jobs/<job_id>/ ===========
class AlumniEmploymentDetail(APIView):
    """
    GET, PUT, DELETE για εργασία συγκεκριμένου αποφοίτου.
    URL: /api/v1/alumni/<alumni_id>/jobs/<job_id>/
    """
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_object(self, alumni_id, job_id):
        alumni = get_object_or_404(Alumni, pk=alumni_id)
        job = get_object_or_404(Employment, pk=job_id, alumni=alumni)
        return job

    def get(self, request, alumni_id, job_id):
        job = self.get_object(alumni_id, job_id)
        serializer = EmploymentSerializer(job)
        return Response(serializer.data)

    def put(self, request, alumni_id, job_id):
        job = self.get_object(alumni_id, job_id)
        serializer = EmploymentSerializer(job, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, alumni_id, job_id):
        job = self.get_object(alumni_id, job_id)
        job.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
