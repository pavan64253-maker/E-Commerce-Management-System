from django.urls import path
from .views import order_status_detail, orders_by_status

urlpatterns = [
    path("orders/status/<str:status_name>/", orders_by_status, name="orders-by-status"),
    path("orders/<int:id>/status/", order_status_detail, name="order-status-detail"),
]
