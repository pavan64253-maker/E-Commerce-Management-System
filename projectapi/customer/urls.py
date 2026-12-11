from django.urls import path
from .views import (
    customer_list_create,
    customer_detail,
    insert_customer,
    get_all_customer,
    get_customer_by_id,
    update_customer_by_id,
    delete_customer_by_id,
)

urlpatterns = [
    # PDF RESTful endpoints
    path("customers/", customer_list_create, name="customer-list-create"),
    path("customers/<int:id>/", customer_detail, name="customer-detail"),
    # Legacy endpoints
    path("customer/insert/", insert_customer),
    path("customer/display/", get_all_customer),
    path("customer/display/<int:id>/", get_customer_by_id),
    path("customer/update/<int:id>/", update_customer_by_id),
    path("customer/delete/<int:id>/", delete_customer_by_id),
]
