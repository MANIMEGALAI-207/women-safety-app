import os
import re
import requests

from rest_framework.decorators import api_view, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken

from .models import SOSRequest, User
from .serializers import SOSRequestSerializer


def format_phone_number(phone):
    """Format Indian mobile number for UltraMsg."""

    phone = re.sub(r'\D', '', str(phone))

    if len(phone) == 10:
        phone = '91' + phone

    if len(phone) == 12 and phone.startswith('91'):
        return phone

    return None


def send_whatsapp_sos(phone, latitude, longitude):

    instance_id = os.getenv('ULTRAMSG_INSTANCE_ID')
    token = os.getenv('ULTRAMSG_TOKEN')

    if not instance_id or not token:
        return False, "UltraMsg credentials missing"

    formatted_phone = format_phone_number(phone)

    if not formatted_phone:
        return False, "Invalid emergency contact number"

    message = (
        "🚨 EMERGENCY SOS ALERT!\n"
        "Your emergency contact needs help.\n"
        f"Current Location: https://maps.google.com/?q={latitude},{longitude}\n"
        "Please contact them immediately."
    )

    url = f"https://api.ultramsg.com/{instance_id}/messages/chat"

    payload = {
        "token": token,
        "to": formatted_phone,
        "body": message,
        "priority": 10
    }

    try:
        response = requests.post(
            url,
            data=payload,
            timeout=20
        )

        print("UltraMsg Status:", response.status_code)
        print("UltraMsg Response:", response.text)

        response.raise_for_status()

        result = response.json()

        if str(result.get('sent')).lower() == 'true':
            return True, result

        return False, result

    except requests.RequestException as error:
        print("UltraMsg Error:", str(error))
        return False, str(error)

    except ValueError:
        return False, "Invalid response from UltraMsg"


@api_view(['GET'])
def sos_list(request):

    alerts = SOSRequest.objects.filter(
        status='pending'
    ).order_by('-created_at')

    serializer = SOSRequestSerializer(
        alerts,
        many=True,
        context={'request': request}
    )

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
                return Response(
                    {'error': 'Registered user not found'},
                    status=404
                )

        # Get emergency contact from registered user
        if user:
            emergency_contact = user.emergency_contact
        else:
            emergency_contact = request.data.get('emergency_contact', '')

        if not emergency_contact:
            return Response(
                {'error': 'Emergency contact is missing'},
                status=400
            )

        latitude = request.data.get('lat')
        longitude = request.data.get('lng')

        if latitude is None or longitude is None:
            return Response(
                {'error': 'GPS location is missing'},
                status=400
            )

        # Save SOS request
        sos = SOSRequest.objects.create(
            user=user,
            lat=latitude,
            lng=longitude,
            status='pending',
            emergency_contact=emergency_contact
        )

        # Send WhatsApp alert
        whatsapp_sent, whatsapp_result = send_whatsapp_sos(
            emergency_contact,
            latitude,
            longitude
        )

        return Response({
            'id': sos.id,
            'message': 'SOS Created',
            'whatsapp_sent': whatsapp_sent,
            'whatsapp_response': whatsapp_result
        }, status=201)

    except Exception as error:

        print("SOS Error:", str(error))

        return Response({
            'error': str(error)
        }, status=500)


@api_view(['PATCH'])
def resolve_sos(request, sos_id):

    try:
        sos = SOSRequest.objects.get(id=sos_id)

        sos.status = 'resolved'
        sos.save()

        return Response({
            'message': 'Resolved successfully'
        })

    except SOSRequest.DoesNotExist:

        return Response({
            'error': 'SOS not found'
        }, status=404)


@api_view(['POST'])
@parser_classes([MultiPartParser, FormParser])
def upload_audio(request, sos_id):

    try:
        sos = SOSRequest.objects.get(id=sos_id)

        if 'audio' in request.FILES:

            sos.audio = request.FILES['audio']
            sos.save()

            return Response({
                'message': 'Audio uploaded successfully'
            }, status=200)

        return Response({
            'error': 'No audio file'
        }, status=400)

    except SOSRequest.DoesNotExist:

        return Response({
            'error': 'SOS not found'
        }, status=404)


@api_view(['POST'])
def register_user(request):

    try:
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        emergency_contact = request.data.get('emergency_contact', '')

        if User.objects.filter(username=username).exists():

            return Response({
                'error': 'Username already exists'
            }, status=400)

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            emergency_contact=emergency_contact
        )

        refresh = RefreshToken.for_user(user)

        return Response({
            'user': {
                'id': user.id,
                'username': user.username
            },
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        }, status=201)

    except Exception as error:

        return Response({
            'error': str(error)
        }, status=500)


@api_view(['POST'])
def login_user(request):

    try:
        username = request.data.get('username')
        password = request.data.get('password')

        user = authenticate(
            username=username,
            password=password
        )

        if user is None:

            return Response({
                'error': 'Invalid username or password'
            }, status=401)

        refresh = RefreshToken.for_user(user)

        return Response({
            'user': {
                'id': user.id,
                'username': user.username
            },
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        }, status=200)

    except Exception as error:

        return Response({
            'error': str(error)
        }, status=500)q