FROM python:3.11-alpine

# Install build dependencies for psycopg2 if needed
RUN apk add --no-cache gcc musl-dev postgresql-dev libpq

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
