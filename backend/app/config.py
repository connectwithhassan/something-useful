from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'sales_engine.db').as_posix()}"

    OPENAI_API_KEY: str = ""
    OPENAI_AUDIT_MODEL: str = "gpt-4o-mini"
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_CLOSER_MODEL: str = "claude-3-5-sonnet-20241022"

    OUTSCRAPER_API_KEY: str = ""
    FIRECRAWL_API_KEY: str = ""

    SMARTLEAD_API_KEY: str = ""
    SMARTLEAD_CAMPAIGN_ID: str = ""
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "orders@edtechsalesengine.local"
    ORDER_ALERT_EMAIL: str = "founder@yourdomain.com"

    PADDLE_WEBHOOK_SECRET: str = ""
    LEMON_SQUEEZY_WEBHOOK_SECRET: str = ""

    CALENDLY_PKT_URL: str = "https://calendly.com/your-org/edtech-erp-pkt-6pm-10pm"
    APP_BASE_URL: str = "http://localhost:3000"
    BACKEND_BASE_URL: str = "http://localhost:8000"

    UPLOAD_DIR: Path = BASE_DIR / "uploads"


settings = Settings()
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
