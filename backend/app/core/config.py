import os
from dotenv import load_dotenv


load_dotenv()


class Settings:
    project_name: str = "Retail Campaign API"
    environment: str = os.getenv("ENV", "dev")
    google_api_key: str | None = os.getenv("GOOGLE_API_KEY")
    langsmit_project: str | None = os.getenv("LANGSMITH_PROJECT")
    langsmit_api_key: str | None = os.getenv("LANGSMITH_API_KEY")
    langsmit_endpoint: str | None = os.getenv("LANGSMITH_ENDPOINT")


settings = Settings()



