from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Matches your docker-compose.yml credentials
DATABASE_URL = "postgresql://postgres:postgrespassword@127.0.0.1:5433/adaptive_lms"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency to get a DB session per request
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()