from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status


class ChatbotRAGTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_rag_chatbot_retrieval_and_status(self):
        # Seed sample category, product, customer, and order
        cat_res = self.client.post(
            "/api/categories/", {"name": "Audio"}, format="json"
        )
        cat_id = cat_res.data["id"]

        prod_res = self.client.post(
            "/api/products/",
            {
                "category": cat_id,
                "name": "Wireless Earbuds",
                "price": "1999.00",
                "stock": 2,
                "low_stock_threshold": 5,
            },
            format="json",
        )
        prod_id = prod_res.data["id"]

        cust_res = self.client.post(
            "/api/customers/",
            {
                "name": "Ananya",
                "email": "ananya@example.com",
                "phone": "9998887776",
                "address": "42 Jubilee Hills",
                "city": "Hyderabad",
                "age": 26,
            },
            format="json",
        )
        cust_id = cust_res.data["id"]

        self.client.post(
            "/api/orders/",
            {
                "customer_id": cust_id,
                "items": [{"product_id": prod_id, "quantity": 1}],
            },
            format="json",
        )

        # Check chatbot status endpoint
        st_res = self.client.get("/api/chatbot/status/")
        self.assertEqual(st_res.status_code, status.HTTP_200_OK)
        self.assertEqual(st_res.data["status"], "ready")
        self.assertGreater(st_res.data["total_indexed_chunks"], 0)

        # Ask about low stock
        ask_low = self.client.post(
            "/api/chatbot/ask/",
            {"query": "Which products are low stock?"},
            format="json",
        )
        self.assertEqual(ask_low.status_code, status.HTTP_200_OK)
        self.assertIn("Wireless Earbuds", ask_low.data["answer"])
        self.assertTrue(len(ask_low.data["sources"]) > 0)

        # Ask about customer / order
        ask_cust = self.client.post(
            "/api/chatbot/ask/",
            {"query": "Tell me about Ananya order"},
            format="json",
        )
        self.assertEqual(ask_cust.status_code, status.HTTP_200_OK)
        self.assertIn("Ananya", ask_cust.data["answer"])
