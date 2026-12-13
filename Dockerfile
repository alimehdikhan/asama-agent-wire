# One container: FastAPI serves the API under /api and the built React app for everything else.
# Used for the Render deployment (render.yaml); works on any Docker host.
#   docker build -t asama-agent-wire .
#   docker run -p 7860:7860 -e GROQ_API_KEY=... asama-agent-wire

# ---- 1. Build the frontend ------------------------------------------------------------------
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- 2. Backend + built frontend ------------------------------------------------------------
FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:0.11 /uv /usr/local/bin/uv
ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never

RUN useradd -m -u 1000 user
WORKDIR /app

# Dependencies first, so code changes don't reinstall them.
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --frozen --no-dev --no-install-project

COPY backend/ ./
COPY --from=web /web/dist ./static

# Download the embedding model at build time, so the container starts fast.
RUN .venv/bin/python -c "from fastembed import TextEmbedding; TextEmbedding('BAAI/bge-small-en-v1.5', cache_dir='/app/models')"

RUN mkdir -p /app/data && chown -R user:user /app
USER user

# GROQ_API_KEY comes from the host's secrets, never from the image.
ENV APP_ENV=prod \
    LLM_PROVIDER=groq \
    STATIC_DIR=/app/static \
    EMBEDDING_CACHE_DIR=/app/models \
    SEED_ON_STARTUP=true \
    DATABASE_URL=sqlite+aiosqlite:////app/data/asama.db

# Hosts like Render set $PORT; default to 7860 otherwise.
EXPOSE 7860
CMD ["sh", "-c", "exec .venv/bin/uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
