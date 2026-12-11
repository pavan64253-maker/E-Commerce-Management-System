import os
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .rag_engine import answer_rag_query, build_knowledge_chunks


@api_view(["POST"])
def chatbot_ask(request):
    query = (request.data.get("query") or request.data.get("message") or "").strip()
    if not query:
        return Response(
            {"error": "query is required"}, status=status.HTTP_400_BAD_REQUEST
        )

    api_key = request.data.get("api_key")
    try:
        top_k = int(request.data.get("top_k", 5))
    except (TypeError, ValueError):
        top_k = 5
    top_k = max(1, min(top_k, 10))

    result = answer_rag_query(query=query, api_key=api_key, top_k=top_k)
    return Response(result, status=status.HTTP_200_OK)


@api_view(["GET"])
def chatbot_status(request):
    chunks = build_knowledge_chunks()
    counts = {}
    for c in chunks:
        counts[c["type"]] = counts.get(c["type"], 0) + 1

    return Response(
        {
            "status": "ready",
            "total_indexed_chunks": len(chunks),
            "chunks_by_type": counts,
            "gemini_configured": bool(os.environ.get("GEMINI_API_KEY")),
            "default_mode": "gemini-rag" if os.environ.get("GEMINI_API_KEY") else "local-rag",
        },
        status=status.HTTP_200_OK,
    )
