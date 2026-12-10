from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from .permissions import IsAdminUserRole
from .serializers import UserSerializer, UserRegistrationSerializer

User = get_user_model()


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT serializer to include user data"""
    
    def get_token(self, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['full_name'] = user.full_name
        token['role'] = user.role
        return token
    
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['full_name'] = user.full_name
        token['role'] = user.role
        return token


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT login endpoint"""
    serializer_class = CustomTokenObtainPairSerializer


class UserViewSet(viewsets.ViewSet):
    """User management endpoints"""
    permission_classes = [AllowAny]
    
    @action(detail=False, methods=['post'], permission_classes=[IsAdminUserRole])
    def register(self, request):
        """Register a new user"""
        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {'message': 'User registered successfully'},
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'], permission_classes=[IsAdminUserRole])
    def manage(self, request):
        """Retrieve and manage users"""
        serializer = UserSerializer(User.objects.all().order_by('-created_at'), many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['patch'], permission_classes=[IsAdminUserRole])
    def role(self, request):
        """Update user role"""
        user_id = request.data.get('id')
        role = request.data.get('role')
        if role not in ('ADMIN', 'STAFF', 'VIEWER'):
            return Response({'role': 'Choose ADMIN, STAFF, or VIEWER.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        user.role = role
        user.save(update_fields=['role'])
        return Response(UserSerializer(user).data)

    @action(detail=False, methods=['get', 'patch'], permission_classes=[IsAuthenticated])
    def me(self, request):
        """Retrieve and update own profile"""
        if request.method == 'PATCH':
            full_name = request.data.get('full_name', '').strip()
            if not full_name:
                return Response({'full_name': 'Full name is required.'}, status=status.HTTP_400_BAD_REQUEST)
            request.user.full_name = full_name
            request.user.save(update_fields=['full_name'])

        return Response(UserSerializer(request.user).data)