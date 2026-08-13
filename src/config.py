"""Environment-backed application configuration.

Copy ``.env.example`` to ``.env`` for local development. Production secrets
must be supplied by the process manager or hosting platform.
"""

import os

from dotenv import load_dotenv


load_dotenv()


def _boolean(name, default=False):
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


mail_username = os.getenv("MAIL_USERNAME")
mail_password = os.getenv("MAIL_PASSWORD")

config_data = {
    "DATABASE_URL": os.getenv("DATABASE_URL"),
    "db_username": os.getenv("DB_USERNAME", "app"),
    "db_password": os.getenv("DB_PASSWORD", "app"),
    "db_host": os.getenv("DB_HOST", "localhost"),
    "db_port": os.getenv("DB_PORT", "5432"),
    "db_name": os.getenv("DB_NAME", "library"),
    "MAIL_SERVER": os.getenv("MAIL_SERVER", "smtp.gmail.com"),
    "MAIL_PORT": int(os.getenv("MAIL_PORT", "465")),
    "MAIL_USERNAME": mail_username,
    "MAIL_DEFAULT_SENDER": os.getenv(
        "MAIL_DEFAULT_SENDER", mail_username or "noreply@localhost"
    ),
    "MAIL_PASSWORD": mail_password,
    "MAIL_USE_TLS": _boolean("MAIL_USE_TLS"),
    "MAIL_USE_SSL": _boolean("MAIL_USE_SSL", default=True),
    "MAIL_SUPPRESS_SEND": _boolean(
        "MAIL_SUPPRESS_SEND", default=not bool(mail_password)
    ),
    "PUBLIC_BASE_URL": os.getenv("PUBLIC_BASE_URL", "http://localhost:5173").rstrip("/"),
    "app_name": os.getenv("APP_NAME", "Kahootn't"),
    "interface": os.getenv("APP_INTERFACE", ""),
}
