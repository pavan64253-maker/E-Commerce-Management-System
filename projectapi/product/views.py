from django.db.models import Q
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from category.models import Category
from .models import Product
from .serializers import ProductSerializer


def _normalize_product_payload(data):
    payload = data.copy() if hasattr(data, "copy") else dict(data)
    if "category" not in payload and "category_id" in payload:
        payload["category"] = payload["category_id"]
    if "stock" not in payload and "quantity" in payload:
        payload["stock"] = payload["quantity"]
    if payload.get("sku") == "":
        payload["sku"] = None
    return payload


@api_view(["GET", "POST"])
def product_list_create(request):
    if request.method == "GET":
        qs = Product.objects.select_related("category", "inventory").all().order_by("-id")
        category_id = request.query_params.get("category")
        if category_id:
            qs = qs.filter(category_id=category_id)
        active = request.query_params.get("active")
        if active in ("true", "True", "1"):
            qs = qs.filter(is_active=True)
        elif active in ("false", "False", "0"):
            qs = qs.filter(is_active=False)
        serializer = ProductSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    payload = _normalize_product_payload(request.data)
    serializer = ProductSerializer(data=payload)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PUT", "DELETE"])
def product_detail(request, id):
    try:
        product = Product.objects.select_related("category", "inventory").get(id=id)
    except Product.DoesNotExist:
        return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        serializer = ProductSerializer(product)
        return Response(serializer.data, status=status.HTTP_200_OK)

    if request.method == "PUT":
        payload = _normalize_product_payload(request.data)
        serializer = ProductSerializer(product, data=payload, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    product.delete()
    return Response(
        {"message": f"Product with id {id} deleted successfully"},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def products_by_category(request, category_id):
    if not Category.objects.filter(id=category_id).exists():
        return Response({"error": "Category not found"}, status=status.HTTP_404_NOT_FOUND)
    products = (
        Product.objects.select_related("category", "inventory")
        .filter(category_id=category_id)
        .order_by("-id")
    )
    serializer = ProductSerializer(products, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
def search_products(request):
    query = (
        request.query_params.get("name")
        or request.query_params.get("q")
        or ""
    ).strip()
    qs = Product.objects.select_related("category", "inventory").all()
    if query:
        qs = qs.filter(
            Q(name__icontains=query)
            | Q(description__icontains=query)
            | Q(sku__icontains=query)
            | Q(category__name__icontains=query)
        )
    serializer = ProductSerializer(qs.order_by("-id"), many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
