FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

ENV NF_DATA_DIR=/tmp/nfdata
ENV NF_TEMP_DIR=/tmp
ENV PYTHONUNBUFFERED=1

EXPOSE 8000

CMD ["sh", "-c", "uvicorn nf_extractor.app:app --host 0.0.0.0 --port ${PORT:-8000}"]
