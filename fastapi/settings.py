from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_issuer(domain: str) -> str:
    """`acme.auth.faable.link` -> `https://acme.auth.faable.link`; a URL with a protocol is kept.

    The issuer never has a trailing slash: it must equal the token's `iss` claim exactly.
    """
    domain = domain.strip().rstrip("/")
    if not domain.startswith(("https://", "http://")):
        domain = f"https://{domain}"
    return domain


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    faable_auth_domain: str
    faable_auth_audience: str
    faable_auth_client_id: str = ""
    port: int = 8000

    @property
    def issuer(self) -> str:
        return normalize_issuer(self.faable_auth_domain)


settings = Settings()
