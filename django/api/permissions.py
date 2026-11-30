from rest_framework import exceptions, permissions


def granted(claims: dict) -> set[str]:
    """`scope` and `permissions` are space-separated strings: split them, never substring-match."""
    return set(f"{claims.get('scope') or ''} {claims.get('permissions') or ''}".split())


class InsufficientScope(exceptions.PermissionDenied):
    default_detail = "insufficient_scope"
    default_code = "insufficient_scope"

    def __init__(self, scope: str):
        super().__init__()
        # DRF copies `auth_header` into the response's WWW-Authenticate header.
        self.auth_header = f'Bearer error="insufficient_scope", scope="{scope}"'


class HasScope(permissions.BasePermission):
    """Allows the request when the token grants the view's `required_scope`.

    Add it to a view with `permission_classes = [HasScope]` and `required_scope = "read:orders"`.
    """

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False  # no valid token: DRF answers 401
        required = view.required_scope
        if required not in granted(request.auth):
            raise InsufficientScope(required)
        return True
