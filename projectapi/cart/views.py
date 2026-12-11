from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from customer.models import Customer
from product.models import Product
from inventory.models import Inventory
from .models import Cart, CartItem
from .serializers import CartSerializer, CartItemSerializer


@api_view(["POST"])
def add_to_cart(request):
    customer_id = request.data.get("customer_id") or request.data.get("customer")
    product_id = request.data.get("product_id") or request.data.get("product")
    raw_qty = request.data.get("quantity", 1)

    if not customer_id or not product_id:
        return Response(
            {"error": "customer_id and product_id are required"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        quantity = int(raw_qty)
    except (TypeError, ValueError):
        return Response(
            {"error": "quantity must be a positive integer"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if quantity <= 0:
        return Response(
            {"error": "quantity must be greater than 0"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        customer = Customer.objects.get(id=customer_id)
    except Customer.DoesNotExist:
        return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)

    try:
        product = Product.objects.select_related("inventory").get(id=product_id)
    except Product.DoesNotExist:
        return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)

    if not product.is_active:
        return Response(
            {"error": "Inactive product cannot be added to cart"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    inv, _ = Inventory.objects.get_or_create(product=product, defaults={"quantity": 0})
    cart, _ = Cart.objects.get_or_create(customer=customer)
    existing_item = CartItem.objects.filter(cart=cart, product=product).first()
    desired_qty = (existing_item.quantity if existing_item else 0) + quantity

    if inv.quantity < desired_qty:
        return Response(
            {
                "error": f"Insufficient stock for {product.name}. Available: {inv.quantity}"
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if existing_item:
        existing_item.quantity = desired_qty
        existing_item.save()
        cart_item = existing_item
        resp_status = status.HTTP_200_OK
    else:
        cart_item = CartItem.objects.create(
            cart=cart, product=product, quantity=quantity
        )
        resp_status = status.HTTP_201_CREATED

    serializer = CartItemSerializer(cart_item)
    return Response(serializer.data, status=resp_status)


@api_view(["GET", "PUT", "DELETE"])
def cart_dispatch(request, id):
    if request.method == "GET":
        return _view_customer_cart(id)
    return _cart_item_detail(request, id)


def _view_customer_cart(customer_id):
    try:
        customer = Customer.objects.get(id=customer_id)
    except Customer.DoesNotExist:
        return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)

    cart, _ = Cart.objects.get_or_create(customer=customer)
    cart = Cart.objects.prefetch_related(
        "items__product__category", "items__product__inventory"
    ).get(id=cart.id)
    serializer = CartSerializer(cart)
    return Response(serializer.data, status=status.HTTP_200_OK)


def _cart_item_detail(request, id):
    try:
        cart_item = CartItem.objects.select_related(
            "product", "product__inventory"
        ).get(id=id)
    except CartItem.DoesNotExist:
        return Response(
            {"error": "Cart item not found"}, status=status.HTTP_404_NOT_FOUND
        )

    if request.method == "DELETE":
        cart_item.delete()
        return Response(
            {"message": "Product removed from cart"}, status=status.HTTP_200_OK
        )

    raw_qty = request.data.get("quantity")
    if raw_qty is None:
        return Response(
            {"error": "quantity is required"}, status=status.HTTP_400_BAD_REQUEST
        )
    try:
        quantity = int(raw_qty)
    except (TypeError, ValueError):
        return Response(
            {"error": "quantity must be an integer"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if quantity <= 0:
        cart_item.delete()
        return Response(
            {"message": "Product removed from cart"}, status=status.HTTP_200_OK
        )

    inv, _ = Inventory.objects.get_or_create(
        product=cart_item.product, defaults={"quantity": 0}
    )
    if inv.quantity < quantity:
        return Response(
            {
                "error": f"Insufficient stock for {cart_item.product.name}. Available: {inv.quantity}"
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    cart_item.quantity = quantity
    cart_item.save()
    serializer = CartItemSerializer(cart_item)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["DELETE"])
def clear_customer_cart(request, customer_id):
    try:
        customer = Customer.objects.get(id=customer_id)
    except Customer.DoesNotExist:
        return Response({"error": "Customer not found"}, status=status.HTTP_404_NOT_FOUND)

    cart = Cart.objects.filter(customer=customer).first()
    if cart:
        cart.items.all().delete()
    return Response(
        {"message": "Customer cart cleared successfully"}, status=status.HTTP_200_OK
    )
