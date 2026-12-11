from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("customer.urls")),
    path("api/", include("category.urls")),
    path("api/", include("product.urls")),
    path("api/", include("inventory.urls")),
    path("api/", include("cart.urls")),
    path("api/", include("order_tracking.urls")),
    path("api/", include("order.urls")),
    path("api/", include("dashboard.urls")),
    path("api/", include("chatbot.urls")),
]
