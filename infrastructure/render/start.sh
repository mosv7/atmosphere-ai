#!/usr/bin/env bash
set -eu

# Render supplies a libpq URI. SQLAlchemy needs the psycopg 3 driver.
case "${DATABASE_URL:?Missing database connection}" in
  postgresql://*) export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgresql://}" ;;
  postgres://*) export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgres://}" ;;
esac

alembic upgrade head
python register_model.py
uvicorn app.main:app --host 127.0.0.1 --port 8000 &
node /web/server.js &
wait -n
