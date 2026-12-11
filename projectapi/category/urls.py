from django.urls import path
from .views import (
    category_list_create,
    category_detail,
    insert_category,
    get_all_category,
    get_category_by_id,
    update_category_by_id,
    delete_category_by_id,
)

urlpatterns = [
    # PDF RESTful endpoints
    path("categories/", category_list_create, name="category-list-create"),
    path("categories/<int:id>/", category_detail, name="category-detail"),
    # Legacy endpoints
    path("category/insert/", insert_category),
    path("category/display/", get_all_category),
    path("category/display/<int:id>/", get_category_by_id),
    path("category/update/<int:id>/", update_category_by_id),
    path("category/delete/<int:id>/", delete_category_by_id),
]
