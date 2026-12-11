from django.urls import path
from .views import (
    dashboard_overview,
    dashboard_orders,
    dashboard_products,
    dashboard_sales,
)

urlpatterns = [
    path("dashboard/", dashboard_overview, name="dashboard-overview"),
    path("dashboard/orders/", dashboard_orders, name="dashboard-orders"),
    path("dashboard/products/", dashboard_products, name="dashboard-products"),
    path("dashboard/sales/", dashboard_sales, name="dashboard-sales"),
]
