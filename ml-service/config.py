import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("PORT", os.getenv("ML_SERVICE_PORT", "8000")))
HOST = os.getenv("HOST", "0.0.0.0")
CORS_ORIGINS = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8080,http://127.0.0.1:8080").split(",")
DEBUG = os.getenv("DEBUG", "false").lower() == "true"
