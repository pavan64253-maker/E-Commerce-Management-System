from collections import Counter
import math
import os
import re
from django.db.models import Count, F, Sum
from category.models import Category
from customer.models import Customer
from inventory.models import Inventory
from order.models import Order, ORDER_STATUS_CHOICES
from product.models import Product

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does",
    "for", "from", "get", "give", "have", "how", "i", "in", "is", "it",
    "list", "me", "my", "of", "on", "or", "please", "show", "tell", "that",
    "the", "their", "them", "there", "these", "this", "to", "us", "was",
    "what", "which", "who", "with", "you", "your", "about", "all", "any",
}


def _tokenize(text):
    raw_tokens = re.findall(r"[a-z0-9_]+", (text or "").lower())
    tokens = []
    for tok in raw_tokens:
        if tok in STOP_WORDS:
            continue
        if len(tok) > 3 and tok.endswith("s") and not tok.endswith("ss"):
            tok = tok[:-1]
        tokens.append(tok)
    return tokens


def build_knowledge_chunks():
    """Build live RAG knowledge chunks from MySQL store tables and domain rules."""
    chunks = []

    # 1. Dashboard / Store Overview chunk
    total_customers = Customer.objects.count()
    total_categories = Category.objects.count()
    total_products = Product.objects.count()
    total_orders = Order.objects.count()
    total_revenue = float(
        Order.objects.exclude(status="CANCELLED").aggregate(total=Sum("total_amount"))["total"]
        or 0
    )
    low_stock_count = Inventory.objects.filter(
        quantity__lte=F("low_stock_threshold")
    ).count()
    out_of_stock_count = Inventory.objects.filter(quantity=0).count()

    status_counts = {c[0]: 0 for c in ORDER_STATUS_CHOICES}
    for row in Order.objects.values("status").annotate(cnt=Count("id")):
        status_counts[row["status"]] = row["cnt"]
    status_summary = ", ".join(f"{k}: {v}" for k, v in status_counts.items())

    chunks.append(
        {
            "id": "store-overview",
            "type": "Dashboard",
            "title": "Store Overview & Sales KPIs",
            "content": (
                f"Store summary: {total_customers} total customers, {total_categories} categories, "
                f"{total_products} products, {total_orders} orders, total non-cancelled revenue "
                f"Rs.{total_revenue:.2f}. Low stock products: {low_stock_count}, out of stock: "
                f"{out_of_stock_count}. Orders by status: {status_summary}."
            ),
            "meta": {
                "total_customers": total_customers,
                "total_categories": total_categories,
                "total_products": total_products,
                "total_orders": total_orders,
                "total_revenue": round(total_revenue, 2),
                "low_stock_count": low_stock_count,
                "out_of_stock_count": out_of_stock_count,
                "orders_by_status": status_counts,
            },
        }
    )

    # 2. Categories
    for cat in Category.objects.annotate(prod_count=Count("products")).all():
        chunks.append(
            {
                "id": f"category-{cat.id}",
                "type": "Category",
                "title": f"Category #{cat.id}: {cat.name}",
                "content": (
                    f"Category {cat.name} (ID {cat.id}), active={cat.is_active}, "
                    f"products={cat.prod_count}. Description: {cat.description or 'N/A'}."
                ),
            }
        )

    # 3. Products + Inventory
    for prod in Product.objects.select_related("category", "inventory").all():
        inv = getattr(prod, "inventory", None)
        qty = inv.quantity if inv else 0
        thresh = inv.low_stock_threshold if inv else 10
        stock_flag = (
            "OUT_OF_STOCK"
            if qty == 0
            else ("LOW_STOCK" if qty <= thresh else "IN_STOCK")
        )
        chunks.append(
            {
                "id": f"product-{prod.id}",
                "type": "Product & Inventory",
                "title": f"Product #{prod.id}: {prod.name}",
                "content": (
                    f"Product {prod.name} (ID {prod.id}, SKU {prod.sku or 'N/A'}) in category "
                    f"{prod.category.name}. Price: Rs.{float(prod.price):.2f}. Active: {prod.is_active}. "
                    f"Inventory stock: {qty} units (low-stock threshold {thresh}, status {stock_flag}). "
                    f"Description: {prod.description or 'No description'}."
                ),
                "meta": {
                    "product_id": prod.id,
                    "name": prod.name,
                    "price": float(prod.price),
                    "stock": qty,
                    "threshold": thresh,
                    "is_low_stock": qty <= thresh,
                },
            }
        )

    # 4. Customers
    for cust in Customer.objects.annotate(order_count=Count("orders")).all():
        spent = float(
            cust.orders.exclude(status="CANCELLED").aggregate(total=Sum("total_amount"))["total"]
            or 0
        )
        chunks.append(
            {
                "id": f"customer-{cust.id}",
                "type": "Customer",
                "title": f"Customer #{cust.id}: {cust.name}",
                "content": (
                    f"Customer {cust.name} (ID {cust.id}), email {cust.email}, phone {cust.phone}, "
                    f"city {cust.city}, age {cust.age}, address {cust.address}. "
                    f"Total orders: {cust.order_count}, total spent: Rs.{spent:.2f}."
                ),
            }
        )

    # 5. Orders + Tracking History
    orders = (
        Order.objects.select_related("customer")
        .prefetch_related("items__product", "status_history")
        .order_by("-created_at", "-id")[:50]
    )
    for ord_obj in orders:
        items_text = ", ".join(
            f"{it.product.name} x{it.quantity} (@Rs.{float(it.price):.2f})"
            for it in ord_obj.items.all()
        )
        history_text = " -> ".join(
            f"{h.status}" for h in ord_obj.status_history.all()
        )
        chunks.append(
            {
                "id": f"order-{ord_obj.id}",
                "type": "Order & Tracking",
                "title": f"Order #{ord_obj.id} — {ord_obj.customer.name} ({ord_obj.status})",
                "content": (
                    f"Order #{ord_obj.id} for customer {ord_obj.customer.name} (customer ID {ord_obj.customer_id}). "
                    f"Current status: {ord_obj.status}. Total amount: Rs.{float(ord_obj.total_amount):.2f}. "
                    f"Shipping address: {ord_obj.shipping_address or 'N/A'}. "
                    f"Items: {items_text or 'None'}. "
                    f"Tracking history: {history_text or ord_obj.status}."
                ),
            }
        )

    # 6. Store Policies & System Knowledge
    chunks.extend(
        [
            {
                "id": "policy-order-tracking",
                "type": "Policy",
                "title": "Order Lifecycle & Tracking Stages",
                "content": (
                    "Order tracking pipeline supports 7 statuses in order: PLACED, CONFIRMED, "
                    "PACKED, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, and CANCELLED. "
                    "Customers or admins can check status via GET /api/orders/<id>/status/ "
                    "and update status via PUT /api/orders/<id>/status/."
                ),
            },
            {
                "id": "policy-cancellation-inventory",
                "type": "Policy",
                "title": "Order Cancellation & Inventory Restoration Policy",
                "content": (
                    "Placing an order atomically validates and deducts product inventory stock. "
                    "Cancelling an order via DELETE /api/orders/<id>/ or updating status to CANCELLED "
                    "automatically restores all ordered item quantities back to Inventory. "
                    "Delivered orders cannot be cancelled, and cancelled orders cannot be reopened."
                ),
            },
        ]
    )

    return chunks


def retrieve_relevant_chunks(query, chunks, top_k=5):
    """Rank chunks using TF-IDF cosine similarity plus exact entity/keyword boosts."""
    q_tokens = _tokenize(query)
    q_lower = query.lower()

    if not chunks:
        return []

    doc_tokens_list = [_tokenize(f"{c['title']} {c['content']}") for c in chunks]
    num_docs = len(chunks)

    df = Counter()
    for tokens in doc_tokens_list:
        for t in set(tokens):
            df[t] += 1

    idf = {
        term: math.log((num_docs + 1) / (freq + 1)) + 1.0
        for term, freq in df.items()
    }

    q_tf = Counter(q_tokens)
    q_vec = {t: cnt * idf.get(t, 1.0) for t, cnt in q_tf.items()}
    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0

    # Extract numeric IDs like "#3" or "order 3"
    mentioned_ids = set(re.findall(r"(?:#|\border\s+|\bproduct\s+|\bcustomer\s+)(\d+)", q_lower))

    scored = []
    for chunk, d_tokens in zip(chunks, doc_tokens_list):
        d_tf = Counter(d_tokens)
        d_vec = {t: cnt * idf.get(t, 1.0) for t, cnt in d_tf.items()}
        d_norm = math.sqrt(sum(v * v for v in d_vec.values())) or 1.0

        dot = sum(q_vec.get(t, 0.0) * d_vec.get(t, 0.0) for t in q_vec)
        score = dot / (q_norm * d_norm)

        # Domain-aware boosts for strong intent signals
        ctype = chunk["type"]
        if any(w in q_lower for w in ("low stock", "low-stock", "out of stock", "restock")):
            if chunk.get("meta", {}).get("is_low_stock"):
                score += 0.45
            if ctype == "Dashboard":
                score += 0.15
        if any(w in q_lower for w in ("revenue", "sales", "summary", "dashboard", "total", "overview", "kpi")):
            if ctype == "Dashboard":
                score += 0.45
        if any(w in q_lower for w in ("cancel", "policy", "tracking stage", "status flow")):
            if ctype == "Policy":
                score += 0.35
        for mid in mentioned_ids:
            if f"-{mid}" == chunk["id"][-len(f"-{mid}"):]:
                score += 0.55

        scored.append((round(min(score, 0.99), 4), chunk))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    results = []
    for score, chunk in scored[:top_k]:
        results.append(
            {
                "id": chunk["id"],
                "type": chunk["type"],
                "title": chunk["title"],
                "score": score,
                "content": chunk["content"],
            }
        )
    return results


def _synthesize_local_rag_answer(query, retrieved, chunks):
    """Deterministic grounded answer synthesis from retrieved context chunks."""
    q_lower = query.lower()

    # Check specific analytical intents grounded in retrieved/live chunks
    if any(w in q_lower for w in ("low stock", "low-stock", "out of stock", "restock")):
        low_items = [
            c for c in chunks
            if c["type"] == "Product & Inventory" and c.get("meta", {}).get("is_low_stock")
        ]
        if not low_items:
            return "All products currently have healthy stock levels above their low-stock thresholds."
        lines = [f"Found {len(low_items)} low-stock product(s):"]
        for item in low_items[:8]:
            m = item["meta"]
            status_txt = "OUT OF STOCK" if m["stock"] == 0 else f"{m['stock']} left"
            lines.append(f"- {m['name']} (#{m['product_id']}): {status_txt} (threshold: {m['threshold']})")
        return "\n".join(lines)

    if any(w in q_lower for w in ("revenue", "sales", "summary", "dashboard", "overview", "stat", "kpi")):
        ov = next((c for c in chunks if c["id"] == "store-overview"), None)
        if ov:
            return ov["content"]

    top_useful = [r for r in retrieved if r["score"] > 0]
    if not top_useful:
        ov = next((c for c in chunks if c["id"] == "store-overview"), None)
        fallback_note = ov["content"] if ov else ""
        return (
            "I couldn't find an exact match for that query in the store records. "
            f"Here is the current store snapshot:\n{fallback_note}\n\n"
            "Try asking about specific customers, products, low-stock items, orders (#id), or sales summary."
        )

    lines = ["Based on your live store database, here is what I found:"]
    for item in top_useful[:4]:
        lines.append(f"- [{item['type']}] {item['content']}")
    return "\n".join(lines)


def _generate_with_gemini(query, retrieved, api_key):
    """Generate a natural RAG answer via Google GenAI SDK using retrieved context."""
    from google import genai

    context_block = "\n\n".join(
        f"[{idx + 1}] ({item['type']}) {item['title']}\n{item['content']}"
        for idx, item in enumerate(retrieved)
    )
    system_instruction = (
        "You are CommerceFlow AI, a helpful E-Commerce Order & Inventory Management assistant. "
        "Answer ONLY using the retrieved store database context provided below. "
        "If the answer is not in the context, state clearly what is missing. Keep answers concise and accurate."
    )
    prompt = f"Retrieved Store Context:\n{context_block}\n\nUser Question: {query}"

    client = genai.Client(api_key=api_key)
    interaction = client.interactions.create(
        model="gemini-4-hydrogen",
        input=prompt,
        system_instruction=system_instruction,
    )
    return interaction.output_text


def answer_rag_query(query, api_key=None, top_k=5):
    chunks = build_knowledge_chunks()
    retrieved = retrieve_relevant_chunks(query, chunks, top_k=top_k)

    resolved_key = (api_key or os.environ.get("GEMINI_API_KEY") or "").strip()
    if resolved_key:
        try:
            answer = _generate_with_gemini(query, retrieved, resolved_key)
            if answer:
                return {
                    "query": query,
                    "answer": answer,
                    "mode": "gemini-rag",
                    "model": "gemini-4-hydrogen",
                    "total_indexed_chunks": len(chunks),
                    "sources": retrieved,
                }
        except Exception as exc:
            local_answer = _synthesize_local_rag_answer(query, retrieved, chunks)
            return {
                "query": query,
                "answer": f"{local_answer}\n\n(Note: Gemini API unavailable: {exc}; served via Local Grounded RAG.)",
                "mode": "local-rag-fallback",
                "model": "tfidf-grounded-synthesizer",
                "total_indexed_chunks": len(chunks),
                "sources": retrieved,
            }

    local_answer = _synthesize_local_rag_answer(query, retrieved, chunks)
    return {
        "query": query,
        "answer": local_answer,
        "mode": "local-rag",
        "model": "tfidf-grounded-synthesizer",
        "total_indexed_chunks": len(chunks),
        "sources": retrieved,
    }
