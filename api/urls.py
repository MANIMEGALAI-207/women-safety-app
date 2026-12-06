from django.urls import path
from . import views

urlpatterns = [
    path('sos/list/', views.sos_list, name='sos_list'),
    path('sos/create/', views.sos_create, name='sos_create'),
    path('sos/<int:sos_id>/resolve/', views.resolve_sos, name='resolve_sos'),
    path('sos/<int:sos_id>/upload-audio/', views.upload_audio, name='upload_audio'),
    
    # 💡 PUTHU LINE: Live Location Update-ku
    path('sos/<int:sos_id>/update-location/', views.update_sos_location, name='update_location'),
    
    path('auth/register/', views.register_user, name='register'),
    path('auth/login/', views.login_user, name='login'),
]