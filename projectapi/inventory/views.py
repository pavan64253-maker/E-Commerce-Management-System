from django.db.models import F
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from product.models import Product
from .models import Inventory
from .serializers import InventorySerializer


def _sync_missing_inventories():
    missing_products = Product.objects.filter(inventory__isnull=True)
    if missing_products.exists():
        Inventory.objects.bulk_create(
            [Inventory(product=p, quantity=0) for p in missing_products]
        )


@api_view(["GET"])
def inventory_list(request):
    _sync_missing_inventories()
    inventories = (
        Inventory.objects.select_related("product", "product__category")
        .all()
        .order_by("quantity", "product__name")
    )
    serializer = InventorySerializer(inventories, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET", "PUT"])
def inventory_detail(request, product_id):
    try:
        product = Product.objects.select_related("category").get(id=product_id)
    except Product.DoesNotExist:
        return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)

    inv, _ = Inventory.objects.get_or_create(product=product, defaults={"quantity": 0})

    if request.method == "GET":
        serializer = InventorySerializer(inv)
        return Response(serializer.data, status=status.HTTP_200_OK)

    data = request.data
    if "adjustment" in data and "quantity" not in data and "stock" not in data:
        try:
            delta = int(data["adjustment"])
        except (TypeError, ValueError):
            return Response(
                {"error": "adjustment must be an integer"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        new_qty = inv.quantity + delta
        if new_qty < 0:
            return Response(
                {"error": "Stock quantity cannot become negative"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        inv.quantity = new_qty
    elif "quantity" in data or "stock" in data:
        raw_qty = data.get("quantity", data.get("stock"))
        try:
            new_qty = int(raw_qty)
        except (TypeError, ValueError):
            return Response(
                {"error": "quantity must be a non-negative integer"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if new_qty < 0:
            return Response(
                {"error": "quantity cannot be negative"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        inv.quantity = new_qty

    if "low_stock_threshold" in data:
        try:
            threshold = int(data["low_stock_threshold"])
        except (TypeError, ValueError):
            return Response(
                {"error": "low_stock_threshold must be a non-negative integer"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if threshold < 0:
            return Response(
                {"error": "low_stock_threshold cannot be negative"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        inv.low_stock_threshold = threshold

    inv.save()
    serializer = InventorySerializer(inv)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
def low_stock_products(request):
    _sync_missing_inventories()
    threshold_param = request.query_params.get("threshold")
    qs = Inventory.objects.select_related("product", "product__category")
    if threshold_param is not None:
        try:
            threshold_val = int(threshold_param)
        except (TypeError, ValueError):
            return Response(
                {"error": "threshold must be an integer"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        qs = qs.filter(quantity__lte=threshold_val)
    else:
        qs = qs.filter(quantity__lte=F("low_stock_threshold"))

    serializer = InventorySerializer(qs.order_by("quantity", "product__name"), many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
