FROM node:24-bookworm-slim AS ui
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim-bookworm
WORKDIR /app/backend
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m careerlens
COPY backend/app ./app
COPY --from=ui /app/frontend/dist /app/frontend/dist
USER careerlens
CMD ["sh","-c","exec python -m uvicorn app.production:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]
