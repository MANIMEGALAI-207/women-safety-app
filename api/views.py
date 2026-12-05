
import os
import logging
import requests

from rest_framework.decorators import api_view, parser_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser

from django.contrib.auth import authenticate

from rest_framework_simplejwt.tokens import RefreshToken

from .models import SOSRequest, User
from .serializers import SOSRequestSerializer


logger = logging.getLogger(__name__)


# --------------------------------
# WHATSAPP MESSAGE FUNCTION
# --------------------------------

def send_whatsapp_sos(phone, latitude, longitude):

    access_token = os.getenv("WHATSAPP_ACCESS_TOKEN")
    phone_number_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID")

    template_name = os.getenv("WHATSAPP_TEMPLATE_NAME", "sos_alert")
    template_language = os.getenv("WHATSAPP_TEMPLATE_LANGUAGE", "en_US")

    if not access_token or not phone_number_id:
        logger.error("WhatsApp credentials missing")
        return False

    # Phone number formatting
    phone = ''.join(filter(str.isdigit, str(phone)))

    if len(phone) == 10:
        phone = "91" + phone

    if len(phone) < 10:
        logger.error("Invalid emergency contact number")
        return False

    # Google Maps location
    location = f"https://maps.google.com/?q={latitude},{longitude}"

    # Meta WhatsApp Cloud API
    url = f"https://graph.facebook.com/v25.0/{phone_number_id}/messages"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }

    payload = {
        "messaging_product": "whatsapp",
        "to": phone,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {
                "code": template_language
            },
            "components": [
                {
                    "type": "body",
                    "parameters": [
                        {
                            "type": "text",
                            "text": location
                        }
                    ]
                }
            ]
        }
    }

    try:

        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=15
        )

        logger.info(
            "WhatsApp API status: %s",
            response.status_code
        )

        if response.ok:
            logger.info("WhatsApp SOS message accepted")
            return True

        logger.error(
            "WhatsApp API error: %s",
            response.text
        )

        return False

    except requests.RequestException as error:

        logger.error("WhatsApp sending failed: %s", error)
        return False


# --------------------------------
# SOS LIST
# --------------------------------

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


# --------------------------------
# CREATE SOS
# --------------------------------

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

        # Emergency contact

        emergency_contact = request.data.get(
            'emergency_contact', ''
        )

        if user and user.emergency_contact:
            emergency_contact = user.emergency_contact

        # Save SOS in database

        sos = SOSRequest.objects.create(

            user=user,

            lat=request.data.get('lat', 0.0),

            lng=request.data.get('lng', 0.0),

            status='pending',

            emergency_contact=emergency_contact

        )

        logger.info(
            "SOS created. ID: %s",
            sos.id
        )

        # Send WhatsApp alert

        whatsapp_sent = False

        if emergency_contact:

            whatsapp_sent = send_whatsapp_sos(
                emergency_contact,
                sos.lat,
                sos.lng
            )

        else:

            logger.warning(
                "SOS created without emergency contact"
            )

        return Response({

            'id': sos.id,

            'message': 'SOS Created',

            'whatsapp_sent': whatsapp_sent

        }, status=201)

    except Exception as error:

        logger.exception("SOS creation failed")

        return Response({

            'error': str(error)

        }, status=500)


# --------------------------------
# RESOLVE SOS
# --------------------------------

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


# --------------------------------
# UPLOAD AUDIO
# --------------------------------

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


# --------------------------------
# REGISTER USER
# --------------------------------

@api_view(['POST'])
def register_user(request):

    try:

        username = request.data.get('username')

        email = request.data.get('email')

        password = request.data.get('password')

        emergency_contact = request.data.get(
            'emergency_contact', ''
        )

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

            'refresh': str(refresh),

        }, status=201)

    except Exception as error:

        return Response({

            'error': str(error)

        }, status=500)


# --------------------------------
# LOGIN USER
# --------------------------------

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

            'refresh': str(refresh),

        }, status=200)

    except Exception as error:

        return Response({

            'error': str(error)

        }, status=500)
