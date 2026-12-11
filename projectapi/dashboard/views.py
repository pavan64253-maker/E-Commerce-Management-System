from datetime import timedelta
from django.db.models import Avg, Count, F, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from customer.models import Customer
from category.models import Category
from product.models import Product
from inventory.models import Inventory
from order.models import Order, OrderItem, ORDER_STATUS_CHOICES


@api_view(["GET"])
def dashboard_overview(request):
    total_customers = Customer.objects.count()
    total_categories = Category.objects.count()
    total_products = Product.objects.count()
    active_products = Product.objects.filter(is_active=True).count()
    total_orders = Order.objects.count()

    status_counts = {choice[0]: 0 for choice in ORDER_STATUS_CHOICES}
    for row in Order.objects.values("status").annotate(count=Count("id")):
        status_counts[row["status"]] = row["count"]

    active_orders = (
        total_orders - status_counts["DELIVERED"] - status_counts["CANCELLED"]
    )
    revenue_agg = (
        Order.objects.exclude(status="CANCELLED").aggregate(total=Sum("total_amount"))
    )
    total_revenue = float(revenue_agg["total"] or 0)

    low_stock_qs = Inventory.objects.select_related("product", "product__category").filter(
        quantity__lte=F("low_stock_threshold")
    )
    low_stock_count = low_stock_qs.count()
    out_of_stock_count = Inventory.objects.filter(quantity=0).count()

    recent_orders = [
        {
            "id": o.id,
            "customer_id": o.customer_id,
            "customer_name": o.customer.name,
            "status": o.status,
            "total_amount": float(o.total_amount),
            "created_at": o.created_at,
        }
        for o in Order.objects.select_related("customer").order_by("-created_at", "-id")[:5]
    ]

    low_stock_items = [
        {
            "product_id": inv.product_id,
            "product_name": inv.product.name,
            "category_name": inv.product.category.name,
            "quantity": inv.quantity,
            "low_stock_threshold": inv.low_stock_threshold,
        }
        for inv in low_stock_qs.order_by("quantity")[:5]
    ]

    return Response(
        {
            "total_customers": total_customers,
            "total_categories": total_categories,
            "total_products": total_products,
            "active_products": active_products,
            "total_orders": total_orders,
            "active_orders": active_orders,
            "delivered_orders": status_counts["DELIVERED"],
            "cancelled_orders": status_counts["CANCELLED"],
            "total_revenue": round(total_revenue, 2),
            "low_stock_count": low_stock_count,
            "out_of_stock_count": out_of_stock_count,
            "orders_by_status": status_counts,
            "recent_orders": recent_orders,
            "low_stock_products": low_stock_items,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def dashboard_orders(request):
    total_orders = Order.objects.count()
    non_cancelled = Order.objects.exclude(status="CANCELLED")
    avg_val = non_cancelled.aggregate(avg=Avg("total_amount"))["avg"] or 0

    since_7d = timezone.now() - timedelta(days=7)
    recent_7d = Order.objects.filter(created_at__gte=since_7d).count()

    breakdown = {
        choice[0]: {"status": choice[0], "label": choice[1], "count": 0, "amount": 0.0}
        for choice in ORDER_STATUS_CHOICES
    }
    for row in Order.objects.values("status").annotate(
        count=Count("id"), amount=Sum("total_amount")
    ):
        st = row["status"]
        if st in breakdown:
            breakdown[st]["count"] = row["count"]
            breakdown[st]["amount"] = round(float(row["amount"] or 0), 2)

    return Response(
        {
            "total_orders": total_orders,
            "average_order_value": round(float(avg_val), 2),
            "recent_orders_7d": recent_7d,
            "status_breakdown": list(breakdown.values()),
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def dashboard_products(request):
    total_products = Product.objects.count()
    active_products = Product.objects.filter(is_active=True).count()
    inactive_products = total_products - active_products

    total_stock_units = (
        Inventory.objects.aggregate(total=Sum("quantity"))["total"] or 0
    )
    low_stock_count = Inventory.objects.filter(
        quantity__lte=F("low_stock_threshold")
    ).count()
    out_of_stock_count = Inventory.objects.filter(quantity=0).count()

    by_category = [
        {
            "category_id": cat.id,
            "category_name": cat.name,
            "product_count": cat.product_count,
            "total_stock": cat.total_stock or 0,
        }
        for cat in Category.objects.annotate(
            product_count=Count("products", distinct=True),
            total_stock=Sum("products__inventory__quantity"),
        ).order_by("-product_count", "name")
    ]

    top_selling = [
        {
            "product_id": row["product_id"],
            "product_name": row["product__name"],
            "category_name": row["product__category__name"],
            "units_sold": row["units_sold"],
            "revenue": round(float(row["revenue"] or 0), 2),
        }
        for row in OrderItem.objects.exclude(order__status="CANCELLED")
        .values("product_id", "product__name", "product__category__name")
        .annotate(
            units_sold=Sum("quantity"),
            revenue=Sum(F("price") * F("quantity")),
        )
        .order_by("-units_sold")[:10]
    ]

    return Response(
        {
            "total_products": total_products,
            "active_products": active_products,
            "inactive_products": inactive_products,
            "total_stock_units": total_stock_units,
            "low_stock_count": low_stock_count,
            "out_of_stock_count": out_of_stock_count,
            "products_by_category": by_category,
            "top_selling_products": top_selling,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def dashboard_sales(request):
    non_cancelled = Order.objects.exclude(status="CANCELLED")
    total_revenue = float(
        non_cancelled.aggregate(total=Sum("total_amount"))["total"] or 0
    )
    delivered_revenue = float(
        Order.objects.filter(status="DELIVERED").aggregate(total=Sum("total_amount"))[
            "total"
        ]
        or 0
    )
    pending_revenue = float(
        non_cancelled.exclude(status="DELIVERED").aggregate(total=Sum("total_amount"))[
            "total"
        ]
        or 0
    )
    cancelled_value = float(
        Order.objects.filter(status="CANCELLED").aggregate(total=Sum("total_amount"))[
            "total"
        ]
        or 0
    )
    total_items_sold = (
        OrderItem.objects.exclude(order__status="CANCELLED").aggregate(
            total=Sum("quantity")
        )["total"]
        or 0
    )

    sales_by_category = [
        {
            "category_id": row["product__category_id"],
            "category_name": row["product__category__name"],
            "units_sold": row["units_sold"],
            "revenue": round(float(row["revenue"] or 0), 2),
        }
        for row in OrderItem.objects.exclude(order__status="CANCELLED")
        .values("product__category_id", "product__category__name")
        .annotate(
            units_sold=Sum("quantity"),
            revenue=Sum(F("price") * F("quantity")),
        )
        .order_by("-revenue")
    ]

    daily_sales = [
        {
            "date": row["day"].isoformat() if row["day"] else None,
            "orders": row["orders"],
            "revenue": round(float(row["revenue"] or 0), 2),
        }
        for row in non_cancelled.annotate(day=TruncDate("created_at"))
        .values("day")
        .annotate(orders=Count("id"), revenue=Sum("total_amount"))
        .order_by("-day")[:14]
    ]

    return Response(
        {
            "total_revenue": round(total_revenue, 2),
            "delivered_revenue": round(delivered_revenue, 2),
            "pending_revenue": round(pending_revenue, 2),
            "cancelled_value": round(cancelled_value, 2),
            "total_items_sold": total_items_sold,
            "sales_by_category": sales_by_category,
            "daily_sales": daily_sales,
        },
        status=status.HTTP_200_OK,
    )
