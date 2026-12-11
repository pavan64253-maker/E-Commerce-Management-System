class SimpleCORSMiddleware:
    """Allow cross-origin requests from local React development servers."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.method == "OPTIONS":
            from django.http import HttpResponse

            response = HttpResponse(status=200)
        else:
            response = self.get_response(request)

        origin = request.META.get("HTTP_ORIGIN")
        response["Access-Control-Allow-Origin"] = origin if origin else "*"
        response["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        response["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With"
        response["Access-Control-Allow-Credentials"] = "true"
        return response
