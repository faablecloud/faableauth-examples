from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import HasScope


class PublicView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"message": "Public endpoint: no token needed."})


class PrivateView(APIView):
    # Uses the defaults from settings: FaableAuthentication + IsAuthenticated.

    def get(self, request):
        claims = request.auth
        return Response(
            {
                "message": "Private endpoint: your access token is valid.",
                "sub": claims["sub"],
                "scope": claims.get("scope", ""),
                "permissions": claims.get("permissions", ""),
            }
        )


class OrdersView(APIView):
    permission_classes = [HasScope]
    required_scope = "read:orders"

    def get(self, request):
        return Response(
            {
                "orders": [
                    {"id": "ord_1001", "item": "Coffee beans", "quantity": 2},
                    {"id": "ord_1002", "item": "Grinder", "quantity": 1},
                ],
                "sub": request.user.sub,
            }
        )
