from rest_framework import serializers
from .models import Product
from inventory.models import Inventory


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    stock = serializers.IntegerField(write_only=True, required=False, min_value=0)
    low_stock_threshold = serializers.IntegerField(
        write_only=True, required=False, min_value=0
    )
    current_stock = serializers.SerializerMethodField(read_only=True)
    threshold = serializers.SerializerMethodField(read_only=True)
    is_low_stock = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "category_name",
            "name",
            "description",
            "price",
            "sku",
            "image_url",
            "is_active",
            "stock",
            "low_stock_threshold",
            "current_stock",
            "threshold",
            "is_low_stock",
            "created_at",
            "updated_at",
        ]

    def get_current_stock(self, obj):
        inv = getattr(obj, "inventory", None)
        return inv.quantity if inv else 0

    def get_threshold(self, obj):
        inv = getattr(obj, "inventory", None)
        return inv.low_stock_threshold if inv else 10

    def get_is_low_stock(self, obj):
        inv = getattr(obj, "inventory", None)
        if not inv:
            return True
        return inv.is_low_stock

    def validate_sku(self, value):
        if value == "":
            return None
        return value

    def create(self, validated_data):
        stock = validated_data.pop("stock", 0)
        threshold = validated_data.pop("low_stock_threshold", 10)
        product = Product.objects.create(**validated_data)
        Inventory.objects.create(
            product=product,
            quantity=stock,
            low_stock_threshold=threshold,
        )
        return product

    def update(self, instance, validated_data):
        stock = validated_data.pop("stock", None)
        threshold = validated_data.pop("low_stock_threshold", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()

        if stock is not None or threshold is not None:
            inv, _ = Inventory.objects.get_or_create(product=instance)
            if stock is not None:
                inv.quantity = stock
            if threshold is not None:
                inv.low_stock_threshold = threshold
            inv.save()
        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Expose friendly `stock` and `low_stock_threshold` in responses too
        data["stock"] = data.pop("current_stock")
        data["low_stock_threshold"] = data.pop("threshold")
        return data
