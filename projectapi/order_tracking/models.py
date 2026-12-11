from django.db import models
from order.models import Order, ORDER_STATUS_CHOICES


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="status_history"
    )
    status = models.CharField(max_length=30, choices=ORDER_STATUS_CHOICES)
    remarks = models.CharField(max_length=255, blank=True, default="")
    updated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["updated_at", "id"]
        verbose_name_plural = "Order Status Histories"

    def __str__(self):
        return f"Order #{self.order_id} -> {self.status}"
