from app import app
from app import load_sql
from app import db

if __name__ == "__main__":
    with app.app_context():
        load_sql()  # Optional - if you're loading from an SQL schema
        db.create_all()  # Create database tables
    app.run()