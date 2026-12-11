from django.urls import path
from .views import chatbot_ask, chatbot_status

urlpatterns = [
    path("chatbot/ask/", chatbot_ask, name="chatbot-ask"),
    path("chatbot/status/", chatbot_status, name="chatbot-status"),
]
