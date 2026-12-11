from django.urls import path
from .views import order_list_create, order_detail, customer_orders

urlpatterns = [
    path("orders/", order_list_create, name="order-list-create"),
    path("orders/customer/<int:customer_id>/", customer_orders, name="customer-orders"),
    path("orders/<int:id>/", order_detail, name="order-detail"),
]
