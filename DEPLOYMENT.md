# Deployment guide

## Backend

Set these environment variables:

- `DJANGO_SECRET_KEY`: a long random secret
- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS`: comma-separated public hosts
- `CORS_ALLOWED_ORIGINS`: comma-separated frontend origins
- `CSRF_TRUSTED_ORIGINS`: comma-separated HTTPS origins
- `DATABASE_URL`: PostgreSQL connection URL

Local Docker deployment:

1. Copy `.env.example` to `.env`.
2. Run `docker compose up --build`.
3. Open `http://localhost:8000/api/docs/`.

The Docker setup starts PostgreSQL and Django with Gunicorn.

## Frontend

1. Copy `frontend/.env.example` to `frontend/.env`.
2. Set `VITE_API_URL` to the public backend URL.
3. Run `npm install` and `npm run build`.
4. Deploy the `frontend/dist` folder to a static host.

## Render

The included `render.yaml` defines the Django web service and PostgreSQL database. Add the public frontend origin to `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` before deployment.
