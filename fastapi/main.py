from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from auth import AUDIENCE, Claims, require_scope
from settings import settings

app = FastAPI(
    title="Faable Auth + FastAPI example",
    # The Authorize button in /docs: Authorization Code + PKCE with a public client.
    swagger_ui_init_oauth={
        "clientId": settings.faable_auth_client_id,
        "usePkceWithAuthorizationCodeGrant": True,
        # Faable only issues an access token for your API when the audience is asked for.
        "additionalQueryStringParams": {"audience": AUDIENCE},
    },
)

# Bearer tokens, no cookies: any origin may call the API with an Authorization header.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["Authorization"],
)


@app.get("/api/public")
def public():
    return {"message": "Public endpoint: no token needed."}


@app.get("/api/private")
def private(claims: Claims):
    return {
        "message": "Private endpoint: your access token is valid.",
        "sub": claims["sub"],
        "scope": claims.get("scope", ""),
        "permissions": claims.get("permissions", ""),
    }


@app.get("/api/orders")
def orders(claims: Annotated[dict, Depends(require_scope("read:orders"))]):
    return {
        "orders": [
            {"id": "ord_1001", "item": "Coffee beans", "quantity": 2},
            {"id": "ord_1002", "item": "Grinder", "quantity": 1},
        ],
        "sub": claims["sub"],
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=settings.port, reload=True)
