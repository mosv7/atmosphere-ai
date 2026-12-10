FROM node:24-bookworm-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
COPY frontend/scripts ./scripts
RUN npm ci
COPY frontend/ ./
ENV NEXT_TELEMETRY_DISABLED=1 BACKEND_URL=http://127.0.0.1:8000
RUN npm run build

FROM python:3.13-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libstdc++6 tini && rm -rf /var/lib/apt/lists/*
COPY --from=web /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY backend/requirements.lock.txt ./
# Only install serving dependencies. Versions come from the training environment's lock.
RUN pip install --no-cache-dir -c requirements.lock.txt fastapi uvicorn sqlalchemy 'psycopg[binary]' alembic pydantic-settings httpx apscheduler pandas numpy joblib scikit-learn lightgbm tenacity
COPY backend/app ./app
COPY backend/alembic ./alembic
COPY backend/alembic.ini ./
COPY infrastructure/render/model.joblib infrastructure/render/register_model.py infrastructure/render/start.sh ./
RUN echo "7cae88e40bccf8de9cf9579a06eaed895bebbd2fb91a73ea96d2c913925115df  model.joblib" | sha256sum -c -
COPY --from=web /web/.next/standalone /web
COPY --from=web /web/.next/static /web/.next/static
COPY --from=web /web/public /web/public
RUN useradd --create-home atmosphere && mkdir -p /web/.next/cache && chown atmosphere /web/.next/cache
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=10000 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
USER atmosphere
EXPOSE 10000
ENTRYPOINT ["/usr/bin/tini", "-g", "--", "bash", "/app/start.sh"]
