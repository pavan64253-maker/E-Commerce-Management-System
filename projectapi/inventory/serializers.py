from rest_framework import serializers
from .models import Inventory


class InventorySerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
    category_id = serializers.IntegerField(source="product.category_id", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True)
    product_price = serializers.DecimalField(
        source="product.price", max_digits=10, decimal_places=2, read_only=True
    )
    sku = serializers.CharField(source="product.sku", read_only=True)
    is_active = serializers.BooleanField(source="product.is_active", read_only=True)
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = Inventory
        fields = [
            "id",
            "product",
            "product_id",
            "product_name",
            "category_id",
            "category_name",
            "product_price",
            "sku",
            "is_active",
            "quantity",
            "low_stock_threshold",
            "is_low_stock",
            "updated_at",
        ]

    def get_is_low_stock(self, obj):
        return obj.is_low_stock
