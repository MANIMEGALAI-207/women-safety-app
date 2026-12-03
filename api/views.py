from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from .models import SOSRequest, User
from .serializers import SOSRequestSerializer
import requests

@api_view(['GET'])
@permission_classes([IsAuthenticated]) # 🔒 Login thevai
def sos_list(request):
    # 💡 Police na ellar alerts ah paakalam, illa na avanga alerts mattum
    if request.user.is_police:
        alerts = SOSRequest.objects.filter(status='pending').order_by('-created_at')
    else:
        alerts = SOSRequest.objects.filter(status='pending', user=request.user).order_by('-created_at')
    
    serializer = SOSRequestSerializer(alerts, many=True)
    return Response(serializer.data)

@api_view(['POST'])
def sos_create(request):
    try:
        username = request.data.get('username')
        user = None
        
        if username and username != 'Guest':
            try:
                user = User.objects.get(username=username)
            except User.DoesNotExist:
                pass
        
        sos = SOSRequest.objects.create(
            user=user,
            lat=request.data.get('lat', 0.0),
            lng=request.data.get('lng', 0.0),
            status='pending'
        )

        instance_id = 'instance195825'
        token = 'xjh2ioq07cf1otfg'
        
        phone = None
        
        if user and user.emergency_contact:
            phone = user.emergency_contact
        elif request.data.get('emergency_contact'):
            phone = request.data.get('emergency_contact')
        
        if phone:
            phone = ''.join(filter(str.isdigit, str(phone)))
            if len(phone) == 10: 
                phone = '91' + phone
        else:
            phone = '918015047743'  # Fallback
        
        message = f"🚨 SOS Alert! I need help. Location: https://maps.google.com/?q={sos.lat},{sos.lng}"

        url = f"https://api.ultramsg.com/{instance_id}/messages/chat"
        payload = {
            "token": token,
            "to": phone,
            "body": message
        }
        
        try:
            requests.post(url, data=payload, timeout=10)
        except Exception as whatsapp_error:
            print(f"WhatsApp API Error Exception: {whatsapp_error}")

        return Response({'id': sos.id, 'message': 'SOS Created'}, status=201)
    except Exception as e:
        return Response({'error': str(e)}, status=500)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated]) # 🔒 Login thevai
def resolve_sos(request, sos_id):
    try:
        # Police na ellathayum resolve pannalam, illa na avanga alert ah mattum
        if request.user.is_police:
            sos = SOSRequest.objects.get(id=sos_id)
        else:
            sos = SOSRequest.objects.get(id=sos_id, user=request.user)
            
        sos.status = 'resolved'
        sos.save()
        return Response({'message': 'Resolved successfully'})
    except SOSRequest.DoesNotExist:
        return Response({'error': 'SOS not found'}, status=404)

@api_view(['POST'])
@parser_classes([MultiPartParser, FormParser])
def upload_audio(request, sos_id):
    try:
        sos = SOSRequest.objects.get(id=sos_id)
        if 'audio' in request.FILES:
            sos.audio = request.FILES['audio']
            sos.save()
            return Response({'message': 'Audio uploaded successfully'}, status=200)
        return Response({'error': 'No audio file'}, status=400)
    except SOSRequest.DoesNotExist:
        return Response({'error': 'SOS not found'}, status=404)

@api_view(['POST'])
def register_user(request):
    try:
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        emergency_contact = request.data.get('emergency_contact', '')
        is_police = request.data.get('is_police', False) # 💡 Police flag
        
        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username already exists'}, status=400)
        
        user = User.objects.create_user(
            username=username, 
            email=email, 
            password=password,
            emergency_contact=emergency_contact,
            is_police=is_police
        )
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': {'id': user.id, 'username': user.username, 'is_police': user.is_police},
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=201)
    except Exception as e:
        return Response({'error': str(e)}, status=500)

@api_view(['POST'])
def login_user(request):
    try:
        username = request.data.get('username')
        password = request.data.get('password')
        
        user = authenticate(username=username, password=password)
        
        if user is None:
            return Response({'error': 'Invalid username or password'}, status=401)
        
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'user': {'id': user.id, 'username': user.username, 'is_police': user.is_police},
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=200)
    except Exception as e:
        return Response({'error': str(e)}, status=500)