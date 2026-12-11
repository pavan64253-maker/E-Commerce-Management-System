from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status


class EcommerceAPISuiteTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_full_ecommerce_workflow(self):
        # 1. Customer CRUD
        res = self.client.post(
            "/api/customers/",
            {
                "name": "Ravi Kumar",
                "email": "ravi@example.com",
                "phone": "9876543210",
                "address": "12 MG Road",
                "city": "Hyderabad",
                "age": 28,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        customer_id = res.data["id"]

        res = self.client.get("/api/customers/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        res = self.client.put(
            f"/api/customers/{customer_id}/",
            {"city": "Bengaluru"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["city"], "Bengaluru")

        # 2. Category CRUD
        res = self.client.post(
            "/api/categories/",
            {"name": "Electronics", "description": "Gadgets and devices"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        category_id = res.data["id"]

        # 3. Product CRUD + Search + By Category
        res = self.client.post(
            "/api/products/",
            {
                "category": category_id,
                "name": "Smartphone Pro",
                "description": "5G smartphone",
                "price": "25000.00",
                "sku": "PHONE-001",
                "stock": 15,
                "low_stock_threshold": 5,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        product_id = res.data["id"]
        self.assertEqual(res.data["stock"], 15)

        res = self.client.get(f"/api/products/category/{category_id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        res = self.client.get("/api/products/search/?name=phone")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        # 4. Inventory APIs
        res = self.client.get("/api/inventory/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data[0]["quantity"], 15)

        res = self.client.put(
            f"/api/inventory/{product_id}/",
            {"quantity": 4, "low_stock_threshold": 5},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["quantity"], 4)

        res = self.client.get("/api/inventory/low-stock/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        # Restore stock to 10 for cart/order test
        self.client.put(f"/api/inventory/{product_id}/", {"quantity": 10}, format="json")

        # 5. Cart APIs
        res = self.client.post(
            "/api/cart/",
            {"customer_id": customer_id, "product_id": product_id, "quantity": 2},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        cart_item_id = res.data["id"]

        res = self.client.get(f"/api/cart/{customer_id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total_items"], 2)

        res = self.client.put(
            f"/api/cart/{cart_item_id}/", {"quantity": 3}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["quantity"], 3)

        # 6. Order APIs (place from cart)
        res = self.client.post(
            "/api/orders/",
            {"customer_id": customer_id, "notes": "Deliver fast"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        order_id = res.data["id"]
        self.assertEqual(res.data["status"], "PLACED")
        self.assertEqual(float(res.data["total_amount"]), 75000.0)

        # Stock should now be 10 - 3 = 7
        res = self.client.get(f"/api/inventory/{product_id}/")
        self.assertEqual(res.data["quantity"], 7)

        # Cart should be cleared
        res = self.client.get(f"/api/cart/{customer_id}/")
        self.assertEqual(res.data["total_items"], 0)

        # 7. Order Tracking APIs
        res = self.client.put(
            f"/api/orders/{order_id}/status/",
            {"status": "SHIPPED", "remarks": "Dispatched via courier"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["status"], "SHIPPED")

        res = self.client.get(f"/api/orders/{order_id}/status/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["history"]), 2)

        res = self.client.get("/api/orders/status/SHIPPED/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        res = self.client.get(f"/api/orders/customer/{customer_id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

        # 8. Dashboard APIs
        res = self.client.get("/api/dashboard/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total_customers"], 1)
        self.assertEqual(res.data["total_orders"], 1)
        self.assertEqual(res.data["total_revenue"], 75000.0)

        res = self.client.get("/api/dashboard/orders/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        res = self.client.get("/api/dashboard/products/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        res = self.client.get("/api/dashboard/sales/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        # 9. Cancel order -> restores stock to 10
        res = self.client.delete(f"/api/orders/{order_id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        res = self.client.get(f"/api/inventory/{product_id}/")
        self.assertEqual(res.data["quantity"], 10)
