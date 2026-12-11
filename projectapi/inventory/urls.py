from django.urls import path
from .views import inventory_list, inventory_detail, low_stock_products

urlpatterns = [
    path("inventory/", inventory_list, name="inventory-list"),
    path("inventory/low-stock/", low_stock_products, name="inventory-low-stock"),
    path("inventory/<int:product_id>/", inventory_detail, name="inventory-detail"),
]
