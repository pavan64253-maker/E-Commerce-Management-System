from django.urls import path
from .views import (
    product_list_create,
    product_detail,
    products_by_category,
    search_products,
)

urlpatterns = [
    path("products/", product_list_create, name="product-list-create"),
    path("products/search/", search_products, name="product-search"),
    path(
        "products/category/<int:category_id>/",
        products_by_category,
        name="products-by-category",
    ),
    path("products/<int:id>/", product_detail, name="product-detail"),
]
