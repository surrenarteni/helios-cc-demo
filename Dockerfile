FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Railway injects PORT — default to 8080
ENV PORT=8080
EXPOSE ${PORT}

# Use gunicorn with thread workers; --timeout 0 prevents worker kill during long SSE streams
CMD gunicorn --workers=1 --threads=10 --worker-class=gthread --timeout 0 --bind "0.0.0.0:${PORT}" server:app
