from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from order.models import Order, ORDER_STATUS_CHOICES
from order.serializers import OrderSerializer, OrderStatusHistorySerializer
from order.views import restore_order_stock
from .models import OrderStatusHistory

VALID_STATUSES = {choice[0] for choice in ORDER_STATUS_CHOICES}


@api_view(["GET", "PUT"])
def order_status_detail(request, id):
    try:
        order = (
            Order.objects.select_related("customer")
            .prefetch_related("status_history", "items")
            .get(id=id)
        )
    except Order.DoesNotExist:
        return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        history = OrderStatusHistorySerializer(
            order.status_history.all(), many=True
        ).data
        return Response(
            {
                "order_id": order.id,
                "customer_id": order.customer_id,
                "customer_name": order.customer.name,
                "status": order.status,
                "total_amount": str(order.total_amount),
                "updated_at": order.updated_at,
                "history": history,
            },
            status=status.HTTP_200_OK,
        )

    raw_status = request.data.get("status")
    if not raw_status:
        return Response(
            {"error": "status is required"}, status=status.HTTP_400_BAD_REQUEST
        )

    new_status = str(raw_status).strip().upper()
    if new_status not in VALID_STATUSES:
        return Response(
            {
                "error": f"Invalid status '{new_status}'. Valid options: {[c[0] for c in ORDER_STATUS_CHOICES]}"
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if order.status == "CANCELLED" and new_status != "CANCELLED":
        return Response(
            {"error": "Cancelled order status cannot be changed"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if order.status == "DELIVERED" and new_status == "CANCELLED":
        return Response(
            {"error": "Delivered order cannot be cancelled"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    remarks = request.data.get("remarks", f"Status updated to {new_status}")
    with transaction.atomic():
        if new_status == "CANCELLED" and order.status != "CANCELLED":
            restore_order_stock(order)
        if new_status != order.status or request.data.get("remarks"):
            order.status = new_status
            order.save()
            OrderStatusHistory.objects.create(
                order=order, status=new_status, remarks=remarks
            )

    order.refresh_from_db()
    history = OrderStatusHistorySerializer(order.status_history.all(), many=True).data
    return Response(
        {
            "order_id": order.id,
            "status": order.status,
            "updated_at": order.updated_at,
            "history": history,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def orders_by_status(request, status_name):
    normalized = status_name.strip().upper()
    if normalized not in VALID_STATUSES:
        return Response(
            {
                "error": f"Invalid status '{status_name}'. Valid options: {[c[0] for c in ORDER_STATUS_CHOICES]}"
            },
            status=status.HTTP_400_BAD_REQUEST,
        )
    orders = (
        Order.objects.select_related("customer")
        .prefetch_related("items__product__category", "status_history")
        .filter(status=normalized)
        .order_by("-created_at", "-id")
    )
    serializer = OrderSerializer(orders, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
