from decimal import Decimal
from django.db import transaction
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from customer.models import Customer
from product.models import Product
from inventory.models import Inventory
from cart.models import Cart
from order_tracking.models import OrderStatusHistory
from .models import Order, OrderItem, ORDER_STATUS_CHOICES
from .serializers import OrderSerializer

VALID_STATUSES = {choice[0] for choice in ORDER_STATUS_CHOICES}


def restore_order_stock(order):
    """Restore inventory quantities for all items in a cancelled order."""
    product_ids = [item.product_id for item in order.items.all()]
    inventories = {
        inv.product_id: inv
        for inv in Inventory.objects.select_for_update().filter(
            product_id__in=product_ids
        )
    }
    for item in order.items.all():
        inv = inventories.get(item.product_id)
        if inv:
            inv.quantity += item.quantity
            inv.save()


@api_view(["GET", "POST"])
def order_list_create(request):
    if request.method == "GET":
        qs = (
            Order.objects.select_related("customer")
            .prefetch_related("items__product__category", "status_history")
            .all()
            .order_by("-created_at", "-id")
        )
        customer_id = request.query_params.get("customer_id")
        if customer_id:
            qs = qs.filter(customer_id=customer_id)
        order_status = request.query_params.get("status")
        if order_status:
            qs = qs.filter(status=order_status.upper())
        serializer = OrderSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    customer_id = request.data.get("customer_id") or request.data.get("customer")
    if not customer_id:
        return Response(
            {"error": "customer_id is required"}, status=status.HTTP_400_BAD_REQUEST
        )

    try:
        customer = Customer.objects.get(id=customer_id)
    except Customer.DoesNotExist:
        return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)

    raw_items = request.data.get("items")
    using_cart = raw_items is None

    with transaction.atomic():
        order_lines = []
        cart = None

        if using_cart:
            cart = Cart.objects.filter(customer=customer).first()
            if not cart or not cart.items.exists():
                return Response(
                    {"error": "Customer cart is empty. Add items or provide items list."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for ci in cart.items.select_related("product"):
                order_lines.append((ci.product_id, ci.quantity))
        else:
            if not isinstance(raw_items, list) or len(raw_items) == 0:
                return Response(
                    {"error": "Order must contain at least one item"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            merged = {}
            for entry in raw_items:
                pid = entry.get("product_id") or entry.get("product")
                qty = entry.get("quantity", 1)
                if not pid:
                    return Response(
                        {"error": "Each item must specify product_id"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                try:
                    qty = int(qty)
                except (TypeError, ValueError):
                    return Response(
                        {"error": "Item quantity must be a positive integer"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if qty <= 0:
                    return Response(
                        {"error": "Item quantity must be greater than 0"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                merged[int(pid)] = merged.get(int(pid), 0) + qty
            order_lines = list(merged.items())

        product_ids = [pid for pid, _ in order_lines]
        products = {
            p.id: p for p in Product.objects.filter(id__in=product_ids)
        }
        if len(products) != len(product_ids):
            missing = set(product_ids) - set(products.keys())
            return Response(
                {"error": f"Product(s) not found: {sorted(missing)}"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Ensure inventory rows exist and lock them for update
        for pid in product_ids:
            Inventory.objects.get_or_create(
                product_id=pid, defaults={"quantity": 0}
            )
        inventories = {
            inv.product_id: inv
            for inv in Inventory.objects.select_for_update().filter(
                product_id__in=product_ids
            )
        }

        total_amount = Decimal("0.00")
        for pid, qty in order_lines:
            product = products[pid]
            if not product.is_active:
                return Response(
                    {"error": f"Product '{product.name}' is inactive"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            inv = inventories[pid]
            if inv.quantity < qty:
                return Response(
                    {
                        "error": f"Insufficient stock for '{product.name}'. Available: {inv.quantity}, Requested: {qty}"
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            total_amount += product.price * qty

        shipping_address = request.data.get("shipping_address") or customer.address
        notes = request.data.get("notes", "")

        order = Order.objects.create(
            customer=customer,
            status="PLACED",
            total_amount=total_amount,
            shipping_address=shipping_address,
            notes=notes,
        )

        for pid, qty in order_lines:
            product = products[pid]
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=qty,
                price=product.price,
            )
            inv = inventories[pid]
            inv.quantity -= qty
            inv.save()

        OrderStatusHistory.objects.create(
            order=order,
            status="PLACED",
            remarks="Order placed successfully",
        )

        if using_cart and cart:
            cart.items.all().delete()

    order = (
        Order.objects.select_related("customer")
        .prefetch_related("items__product__category", "status_history")
        .get(id=order.id)
    )
    serializer = OrderSerializer(order)
    return Response(serializer.data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PUT", "DELETE"])
def order_detail(request, id):
    try:
        order = (
            Order.objects.select_related("customer")
            .prefetch_related("items__product__category", "status_history")
            .get(id=id)
        )
    except Order.DoesNotExist:
        return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)

    if request.method == "PUT":
        new_status = request.data.get("status")
        if new_status is not None:
            new_status = str(new_status).upper()
            if new_status not in VALID_STATUSES:
                return Response(
                    {
                        "error": f"Invalid status '{new_status}'. Valid options: {sorted(VALID_STATUSES)}"
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if order.status == "CANCELLED" and new_status != "CANCELLED":
                return Response(
                    {"error": "Cancelled order status cannot be changed"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        with transaction.atomic():
            if "shipping_address" in request.data:
                order.shipping_address = request.data["shipping_address"]
            if "notes" in request.data:
                order.notes = request.data["notes"]
            if new_status is not None and new_status != order.status:
                if new_status == "CANCELLED":
                    restore_order_stock(order)
                order.status = new_status
                OrderStatusHistory.objects.create(
                    order=order,
                    status=new_status,
                    remarks=request.data.get("remarks", f"Order status updated to {new_status}"),
                )
            order.save()

        order.refresh_from_db()
        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # DELETE -> Cancel order
    if order.status == "DELIVERED":
        return Response(
            {"error": "Delivered order cannot be cancelled"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if order.status == "CANCELLED":
        return Response(
            {"error": "Order is already cancelled"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        restore_order_stock(order)
        order.status = "CANCELLED"
        order.save()
        OrderStatusHistory.objects.create(
            order=order,
            status="CANCELLED",
            remarks="Order cancelled and stock restored",
        )

    order.refresh_from_db()
    serializer = OrderSerializer(order)
    return Response(
        {"message": f"Order #{id} cancelled successfully", "order": serializer.data},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def customer_orders(request, customer_id):
    if not Customer.objects.filter(id=customer_id).exists():
        return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)

    orders = (
        Order.objects.select_related("customer")
        .prefetch_related("items__product__category", "status_history")
        .filter(customer_id=customer_id)
        .order_by("-created_at", "-id")
    )
    serializer = OrderSerializer(orders, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
