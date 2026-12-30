from fastapi import FastAPI, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.database import get_db

app = FastAPI(title="Adaptive LMS API")

@app.get("/")
def root():
    return {"message": "Adaptive LMS FastAPI backend is running!"}

@app.get("/health/db")
def test_db_connection(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT tablename FROM pg_tables WHERE schemaname='public';"))
    tables = [row[0] for row in result.fetchall()]
    return {"status": "connected", "tables": tables}