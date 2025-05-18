from app import app
from app import load_sql
from app import db

@app.cli.command("init-db")
def init_db_command():
    with app.app_context():
        # load_sql() # Optional - if you're loading from an SQL schema
        db.create_all()
    print("Initialized the database.")

if __name__ == "__main__":
    app.run()
