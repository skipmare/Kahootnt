from flask import Flask, jsonify, request, render_template
from config import config_data as config
from flask_sqlalchemy import SQLAlchemy
import psycopg
from sqlalchemy import inspect


DEBUG = False
HOST = "127.0.0.1" if DEBUG else "0.0.0.0"

# Initialize the Flask app
app = Flask(__name__)

# Configure global application data
app_data = {}
app_data['app_name'] = config['app_name']
app_data['interface'] = config['interface']

# Configure the database
db_username = config['db_username']
db_password = config['db_password']
db_host = config['db_host']
db_port = config['db_port']
db_name = config['db_name']
app.config['SQLALCHEMY_DATABASE_URI'] = f'postgresql://{db_username}:{db_password}@{db_host}:{db_port}/{db_name}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize the database
db = SQLAlchemy(app)

class User(db.Model):
    __tablename__ = 'users'  # Explicitly specify the correct table name

    username = db.Column(db.String(255), primary_key=True)  # Username
    password = db.Column(db.String(255), nullable=False) # Password

class Quiz(db.Model):
    __tablename__ = 'quizzes'

    qz_id = db.Column(db.BigInteger, nullable=False) # Quiz ID
    q_name = db.Column(db.String(255), nullable=False) # Quiz name
    u_id = db.Column(db.String(255), db.ForeignKey('users.username'), nullable=False) # User ID
    q_desc = db.Column(db.String(255)) # Quiz description
    public = db.Column(db.Boolean, nullable=False) # Public quiz or not

    user = db.relationship('User', backref='quizzes', lazy=True) # User

    __table_args__ = (
        db.PrimaryKeyConstraint('qz_id', 'u_id'),
    )

    def __repr__(self):
        return f"<Quiz {self.q_name} - {self.u_id}>"

class Question(db.Model):
    __tablename__ = 'questions'

    qu_id = db.Column(db.BigInteger, nullable=False) # Question ID
    u_id = db.Column(db.String(255), nullable=False) # User ID
    qz_id = db.Column(db.BigInteger, nullable=False) # Quiz ID

    q_desc = db.Column(db.String(255)) # Question description
    q_ques = db.Column(db.String(255)) # Question text

    __table_args__ = (
        db.PrimaryKeyConstraint('qu_id', 'qz_id', 'u_id'),
        db.ForeignKeyConstraint(
            ['qz_id', 'u_id'],
            ['quizzes.qz_id', 'quizzes.u_id'],
            ondelete='CASCADE',
            onupdate='CASCADE'
        ),
    )

    quiz = db.relationship('Quiz', backref='questions', lazy=True)

    def __repr__(self):
        return f"<Question {self.qu_id} from Quiz {self.qz_id} by {self.u_id}>"

class Answer(db.Model):
    __tablename__ = 'Answers'

    a_id = db.Column(db.BigInteger, nullable=False) # Answer ID
    qu_id = db.Column(db.BigInteger, nullable=False) # Question ID
    qz_id = db.Column(db.BigInteger, nullable=False) # Quiz ID
    u_id = db.Column(db.String(255), nullable=False) # User ID

    a_ans = db.Column(db.String(255)) # Answer text
    a_correct = db.Column(db.Boolean, nullable=False) # Correct answer

    __table_args__ = (
        db.PrimaryKeyConstraint('a_id', 'qu_id', 'qz_id', 'u_id'),
        db.ForeignKeyConstraint(
            ['qu_id', 'qz_id', 'u_id'],
            ['questions.qu_id', 'questions.qz_id', 'questions.u_id'],
            ondelete='CASCADE',
            onupdate='CASCADE'
        ),
    )

    question = db.relationship('Question', backref='answers', lazy=True) # Question

    def __repr__(self):
        return f"<Answer {self.a_id} (Correct: {self.a_correct}) to Question {self.qu_id} (Quiz {self.qz_id}, User {self.u_id})>"


class Statistic(db.Model):
    __tablename__ = 'statistics'

    u_id = db.Column(db.String(255), db.ForeignKey('users.username', ondelete='CASCADE', onupdate='CASCADE'),
                     primary_key=True, unique=True) # User ID
    corect_answers = db.Column(db.BigInteger, nullable=False)  # Amount of correct answers
    quizzes_won = db.Column(db.BigInteger, nullable=False) #  Amount of quizzes won
    quizzes_played = db.Column(db.BigInteger, nullable=False) # Amount of quizzes played

    user = db.relationship('User', backref=db.backref('statistics', cascade='all, delete-orphan', uselist=False)) # User

    def __repr__(self):
        return f"<Statistic for {self.u_id}: Correct={self.corect_answers}, Won={self.quizzes_won}, Played={self.quizzes_played}>"

class UserSetting(db.Model):
    __tablename__ = 'user_settings'

    u_set_id = db.Column(db.String(255), db.ForeignKey('users.username', ondelete='CASCADE', onupdate='CASCADE'),
                         primary_key=True, unique=True) # User ID
    theme = db.Column(db.Boolean, nullable=False) # Dark theme

    user = db.relationship('User', backref=db.backref('settings', cascade='all, delete-orphan', uselist=False)) # User

    def __repr__(self):
        return f"<UserSetting for {self.u_set_id}: Theme={'Dark' if self.theme else 'Light'}>"

class Collaborator(db.Model):
    __tablename__ = 'collaborators' # Explicitly specify the correct table name

    u_id = db.Column(db.String(255), nullable=False) # Collaborator's username
    qz_id = db.Column(db.BigInteger, nullable=False) # Quiz ID

    __table_args__ = (
        db.PrimaryKeyConstraint('u_id', 'qz_id'),
        db.ForeignKeyConstraint(
            ['qz_id', 'u_id'],
            ['quizzes.qz_id', 'quizzes.u_id'],
            ondelete='CASCADE',
            onupdate='CASCADE',
            name='qz_id'
        ),
    )

    quiz = db.relationship('Quiz', backref='collaborators', lazy=True) # Quiz

    def __repr__(self):
        return f"<Collaborator {self.u_id} on Quiz {self.qz_id}>"

# Load SQL before app runs
def load_sql():
    try:
        sql_file_path = '../sql/schema.sql'
        with open(sql_file_path, 'r') as file:
            sql_script = file.read()
        with psycopg.connect(
            dbname=db_name,
            user=db_username,
            password=db_password,
            host=db_host,
            port=db_port
        ) as conn:
            with conn.cursor() as cursor:
                cursor.execute(sql_script)
                conn.commit()
        print("SQL script executed successfully.")
    except Exception as e:
        print(f"Error executing SQL script: {e}")

# Initialize the database and load the SQL before the app starts
with app.app_context():
    # Drop and recreate the database schema
    db.drop_all()
    load_sql()
    db.create_all()

    db.session.commit()



############
# REST API #
############

########
# VIEW #
########

# Home route (renders index page)
@app.route('/')
def index():
    app_data['interface'] = ""
    return render_template('index.html', app_data=app_data)
'''
# Server-Side Rendered HTML views using different UI frameworks
@app.route("/ssr/classic")
def show_classic():
    app_data['interface'] = "(pure html/classic)"

    books = Books.query.all()
    books_data = [{'id': b.id, 'title': b.title, 'author': b.author} for b in books]
    # Render quote_objects "server-side" using Jinja 2 template system
    return render_template('classic.html', app_data=app_data, books=books_data)

@app.route("/ssr/ajax")
def show_quotes_ajax():
    app_data['interface'] = "(ajax)"
    # Render quote_objects "server-side" using Jinja 2 template system
    return render_template('ajax.html', app_data=app_data)

@app.route("/ssr/react")
def show_quotes_react():
    app_data['interface'] = "(react)"
    # Render quote_objects "server-side" using Jinja 2 template system
    return render_template('react.html', app_data=app_data)

@app.route("/ssr/vue")
def show_quotes_vue():
    app_data['interface'] = "(vue)"
    # Render quote_objects "server-side" using Jinja 2 template system
    return render_template('vue.html', app_data=app_data)
'''
##################
# RUN DEV SERVER #
##################
if __name__ == "__main__":
    app.run(HOST, debug=DEBUG)