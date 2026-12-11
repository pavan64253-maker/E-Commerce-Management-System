from django.urls import path
from .views import add_to_cart, cart_dispatch, clear_customer_cart

urlpatterns = [
    path("cart/", add_to_cart, name="cart-add"),
    path("cart/clear/<int:customer_id>/", clear_customer_cart, name="cart-clear"),
    path("cart/<int:id>/", cart_dispatch, name="cart-customer-or-item"),
]
