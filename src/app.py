# Import necessary libraries
import datetime  # full module
from datetime import timedelta  # optional, if you use it
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from sqlalchemy import or_, and_
from config import config_data as config
import psycopg
from sqlalchemy import text, exists, and_, func
from flask_mail import Mail, Message
import random
import string
from werkzeug.security import generate_password_hash
from sqlalchemy.exc import IntegrityError
from werkzeug.security import generate_password_hash, check_password_hash
import re


# Set up debug mode and host configuration
DEBUG = False
HOST = "127.0.0.1" if DEBUG else "0.0.0.0"

# Initialize the Flask app
app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing (CORS)

# Configure global application data (app_name, interface)
app_data = {}
app_data['app_name'] = config['app_name']
app_data['interface'] = config['interface']

# Configure the database URI using credentials from the config
db_username = config['db_username']
db_password = config['db_password']
db_host = config['db_host']
db_port = config['db_port']
db_name = config['db_name']
app.config['SQLALCHEMY_DATABASE_URI'] = f'postgresql://{db_username}:{db_password}@{db_host}:{db_port}/{db_name}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False  # Disable modification tracking to save resources

# Configure mail
app.config['MAIL_SERVER']=config['MAIL_SERVER']
app.config['MAIL_PORT'] = config['MAIL_PORT']
app.config['MAIL_USERNAME'] = config['MAIL_USERNAME']
app.config['MAIL_PASSWORD'] = config['MAIL_PASSWORD']
app.config['MAIL_USE_TLS'] = config['MAIL_USE_TLS']
app.config['MAIL_USE_SSL'] = config['MAIL_USE_SSL']
app.config['MAIL_DEFAULT_SENDER'] = config['MAIL_DEFAULT_SENDER']
mail = Mail(app)

# Initialize the SQLAlchemy object to interact with the database
db = SQLAlchemy(app)

# Define the 'User' model for the users table
class User(db.Model):
    __tablename__ = 'users'
    user_id = db.Column(db.BigInteger, primary_key=True)
    username = db.Column(db.String(255), nullable=False, unique=True)
    password = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=False, unique=True)
    session_id = db.Column(db.String(255), nullable=True)
    is_online = db.Column(db.Boolean, default=False)
    last_seen = db.Column(db.DateTime(timezone=True))

    def __repr__(self):
        return f"<User {self.username} (ID: {self.user_id})>"

# Define the 'Quiz' model for the quizzes table
class Quiz(db.Model):
    __tablename__ = 'quizzes'
    qz_id = db.Column(db.BigInteger, primary_key=True)  # Quiz ID
    q_name = db.Column(db.String(255), nullable=False)  # Quiz name
    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     nullable=False)
    q_desc = db.Column(db.String(255))  # Quiz description
    public = db.Column(db.Boolean, nullable=False)  # Flag if quiz is public

    user = db.relationship('User', backref='quizzes', lazy=True)  # Relationship to User

    def __repr__(self):
        return f"<Quiz {self.q_name} by User ID {self.u_id}>"

# Define the 'Question' model for the questions table
class Question(db.Model):
    __tablename__ = 'questions'
    qu_id = db.Column(db.BigInteger, primary_key=True)  # Question ID
    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     nullable=False)
    qz_id = db.Column(db.BigInteger, db.ForeignKey('quizzes.qz_id', ondelete='CASCADE', onupdate='CASCADE'),
                      nullable=False)

    q_desc = db.Column(db.String(255))  # Description of the question
    q_ques = db.Column(db.String(255))  # The question text

    quiz = db.relationship('Quiz', backref='questions', lazy=True)

    def __repr__(self):
        return f"<Question {self.qu_id} from Quiz {self.qz_id} by User {self.u_id}>"

# Define the 'Answer' model for the answers table
class Answer(db.Model):
    __tablename__ = 'answers'
    a_id = db.Column(db.BigInteger, primary_key=True)  # Answer ID
    qu_id = db.Column(db.BigInteger, db.ForeignKey('questions.qu_id', ondelete='CASCADE', onupdate='CASCADE'),
                      nullable=False)
    qz_id = db.Column(db.BigInteger, db.ForeignKey('quizzes.qz_id', ondelete='CASCADE', onupdate='CASCADE'),
                      nullable=False)
    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     nullable=False)

    a_ans = db.Column(db.String(255))  # Answer text
    a_correct = db.Column(db.Boolean, nullable=False)  # Flag to indicate if this is the correct answer

    question = db.relationship('Question', backref='answers', lazy=True)

    def __repr__(self):
        return f"<Answer {self.a_id} (Correct: {self.a_correct}) to Question {self.qu_id} (Quiz {self.qz_id}, User {self.u_id})>"

# Define the 'User_Settings' model for the user_settings table
class User_Settings(db.Model):
    __tablename__ = 'user_settings'
    u_set_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                         primary_key=True)
    twofa = db.Column(db.Boolean, nullable=False, default=False)  # Boolean to indicate light or dark mode
    invites = db.Column(db.Integer, nullable=False, default=1)  # 0 is noone, 1 is friends only, 2 is everyone

    user = db.relationship('User', backref='user_settings', lazy=True)

    def __repr__(self):
        return f"<User_Settings {self.u_set_id} (Invites: {self.invites})>"

# Define the 'Statistics' model for the statistics table
class Statistics(db.Model):
    __tablename__ = 'statistics'
    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     primary_key=True)
    correct_answers = db.Column(db.BigInteger, nullable=False)  # Amount of correct answers
    quizzes_won = db.Column(db.BigInteger, nullable=False)  # Amount of quizzes won
    quizzes_played = db.Column(db.BigInteger, nullable=False)  # Amount of quizzes played

    user = db.relationship('User', backref='statistics', lazy=True)

    def __repr__(self):
        return f"<Statistics {self.u_id} (Correct Answers: {self.correct_answers})>"


class Collaborator(db.Model):
    __tablename__ = 'collaborators'

    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     primary_key=True)
    qz_id = db.Column(db.BigInteger, db.ForeignKey('quizzes.qz_id', ondelete='CASCADE', onupdate='CASCADE'),
                      primary_key=True)

    # Define relationships
    user = db.relationship('User', backref=db.backref('collaborators', lazy=True))
    quiz = db.relationship('Quiz', backref=db.backref('collaborators', lazy=True))


class Instance(db.Model):
    __tablename__ = 'quiz_instances'

    q_i_id = db.Column(db.BigInteger, primary_key=True)
    qz_id = db.Column(db.BigInteger, db.ForeignKey('quizzes.qz_id', ondelete='CASCADE', onupdate='CASCADE'),
                      nullable=False)
    host_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                        nullable=False)

    curr_q_id = db.Column(db.BigInteger, nullable=False)
    max_players = db.Column(db.Integer, nullable=False)
    question_time = db.Column(db.Integer, nullable=False)
    pre_question_time = db.Column(db.Integer, nullable=False)
    instance_data_json = db.Column(db.JSON, nullable=False)
    lbdata = db.Column(db.JSON, nullable=False)
    status = db.Column(db.String(255), nullable=False)
    nexttime = db.Column(db.DateTime, nullable=True)

    host = db.relationship('User', backref='quiz_instances', lazy=True)
    quiz = db.relationship('Quiz', backref='quiz_instances', lazy=True)
    performances = db.relationship('Performance', backref='quiz_instances', lazy=True)


class Performance(db.Model):
    __tablename__ = 'quiz_performances'

    u_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
                     primary_key=True)
    q_i_id = db.Column(db.BigInteger, db.ForeignKey('quiz_instances.q_i_id', ondelete='CASCADE', onupdate='CASCADE'),
                       primary_key=True)

    score = db.Column(db.Integer, nullable=False)
    correct_answers = db.Column(db.Integer, nullable=False)
    selected_answer = db.Column(db.Integer, nullable=False)
    recent_answer = db.Column(db.DateTime, nullable=True)

    instance = db.relationship('Instance', backref='quiz_performances', lazy=True, viewonly=True)
    player = db.relationship('User', backref='quiz_performances', lazy=True)


class CollaboratorRole(db.Model):
    __tablename__ = 'collaborator_roles'
    u_id = db.Column(db.BigInteger, primary_key=True)
    qz_id = db.Column(db.BigInteger, primary_key=True)
    role = db.Column(db.String(50), nullable=False)

    __table_args__ = (
        db.CheckConstraint("role IN ('viewer', 'editor')"),
        db.ForeignKeyConstraint(
            ['u_id', 'qz_id'],
            ['collaborators.u_id', 'collaborators.qz_id'],
            ondelete='CASCADE',
            onupdate='CASCADE'
        ),
    )

    def __repr__(self):
        return f"<CollaboratorRole User ID {self.u_id}, Quiz ID {self.qz_id}, Role: {self.role}>"

class Verification(db.Model):
    __tablename__ = 'verifications'

    code = db.Column(db.BigInteger, primary_key=True)
    info = db.Column(db.JSON, nullable=False)
    type = db.Column(db.String(255), nullable=False)
    exp_date = db.Column(db.DateTime, nullable=True)

class FriendRequest(db.Model):
    __tablename__ = 'friend_requests'
    request_id = db.Column(db.BigInteger, primary_key=True)
    from_user_id = db.Column(
        db.BigInteger,
        db.ForeignKey('users.user_id', ondelete='CASCADE'),
        nullable=False
    )
    to_user_id = db.Column(
        db.BigInteger,
        db.ForeignKey('users.user_id', ondelete='CASCADE'),
        nullable=False
    )
    status = db.Column(db.String(10), nullable=False)
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    from_user = db.relationship('User', foreign_keys=[from_user_id], backref='sent_friend_requests')
    to_user = db.relationship('User', foreign_keys=[to_user_id], backref='received_friend_requests')

    __table_args__ = (
        db.UniqueConstraint('from_user_id', 'to_user_id', name='unique_friend_request'),
        db.CheckConstraint("status IN ('pending', 'accepted', 'rejected')"),
    )

class Friend(db.Model):
    __tablename__ = 'friends'
    user_id = db.Column(
        db.BigInteger,
        db.ForeignKey('users.user_id', ondelete='CASCADE'),
        primary_key=True
    )
    friend_id = db.Column(
        db.BigInteger,
        db.ForeignKey('users.user_id', ondelete='CASCADE'),
        primary_key=True
    )
    since = db.Column(db.DateTime, server_default=db.func.now())

    user = db.relationship('User', foreign_keys=[user_id], backref=db.backref('friends', passive_deletes=True))
    friend = db.relationship('User', foreign_keys=[friend_id], backref=db.backref('friend_of', passive_deletes=True))

class PasswordResetLog(db.Model):
    __tablename__ = 'password_reset_log'
    id = db.Column(db.BigInteger, primary_key=True)
    user_id = db.Column(db.BigInteger, db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'), nullable=False)

    requested_at = db.Column(db.DateTime(timezone=True), default=datetime.datetime.now(datetime.timezone.utc))

    user = db.relationship('User', backref=db.backref('password_reset_logs', passive_deletes=True))

class Favorites(db.Model):
    __tablename__ = 'favorites'
    u_id = db.Column(
        db.BigInteger,
        db.ForeignKey('users.user_id', ondelete='CASCADE', onupdate='CASCADE'),
        primary_key = True,
        nullable = False
    )
    qz_id = db.Column(
        db.BigInteger,
        db.ForeignKey('quizzes.qz_id', ondelete='CASCADE', onupdate='CASCADE'),
        primary_key = True,
        nullable=False
    )

    user = db.relationship('User', foreign_keys=[u_id], backref='User')
    quiz = db.relationship('Quiz', foreign_keys=[qz_id], backref='Favorite')


# Helper function to load SQL schema if needed
def load_sql():
    try:
        sql_file_path = '../sql/schema.sql'  # Path to SQL schema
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
                cursor.execute(sql_script)  # Execute the SQL script
                conn.commit()
        print("SQL script executed successfully.")
    except Exception as e:
        print(f"Error executing SQL script: {e}")

# Helper function to get the next available question ID
def get_next_question_id():
    result = db.session.execute(text("SELECT COALESCE(MAX(qu_id), 0) FROM questions"))
    max_id = result.scalar()
    return max_id + 1

# Helper function to get the next available quiz ID
def get_next_quiz_id():
    result = db.session.execute(text("SELECT COALESCE(MAX(qz_id), 0) FROM quizzes"))
    return result.scalar() + 1

# Helper function to get the next available answer ID
def get_next_answer_id():
    result = db.session.execute(text("SELECT COALESCE(MAX(a_id), 0) FROM answers"))
    return result.scalar() + 1

def get_next_user_id():
    result = db.session.execute(text("SELECT COALESCE(MAX(user_id), 0) FROM users"))
    return result.scalar() + 1

def validate_username(username : string):
    length = len(username)
    if length < 4:
        return "Username must be at least 4 characters long!"
    if length > 15:
        return "Username must be less than 15 characters long!"
    if username.startswith("DeletedUser"):
        return "You cannot name yourself 'DeletedUser'. Please try another name."
    return None

def validate_email(email : string):
    if "@" not in email:
        return "Email must contain an @ symbol"
    if "." not in email:
        return "Email must contain a dot (.)"
    return None


def validate_password(password: string):
    length = len(password)
    if len(password) < 8:
        return "Password must be at least 8 characters long!"
    if length > 20:
        return "Password must be less than 20 characters long!"
    if not any(c.isdigit() for c in password):
        return "Password must contain a number!"
    if " " in password:
        return "Password must not contain spaces!"

    specials = set("&-!{}@/\\()$%.'")
    if not any(c in specials for c in password):
        return ("Password must include one of the special characters: "
                "!, {, }, (, ), -, @, /, \\, ., &, $, %")
    return None

def validate_quiz_name(quiz_name: string):
    length = len(quiz_name)
    if length > 25:
        return "Quiz name must be less than 25 characters long!"
    return None

def validate_question(question: string):
    length = len(question)
    if length > 60:
        return "Question must be less than 60 characters long!"
    return None

def validate_answer(answer: string):
    length = len(answer)
    if length > 25:
        return "Answer must be less than 25 characters long!"
    return None

def validate_quiz(quiz_name : string, questions):
    not_valid = validate_quiz_name(quiz_name)
    if not_valid : return not_valid
    for question in questions:
        not_valid = validate_question(question["question"])
        if not_valid: return not_valid
        answer = question["answer"]
        if answer not in question["options"]: return "Answer must be one of the options!"
        for answer in question["options"]:
            not_valid = validate_answer(answer)
            if not_valid : return not_valid
    return None


@app.route('/api/create_quiz', methods=['POST'])
def create_quiz():
    try:
        data = request.get_json()
        print("\n=== Incoming create_quiz payload ===")
        print(data)

        session_id = data.get("session_id")
        quiz_name = data.get("quizName")
        questions = data.get("questions", [])
        is_public = data.get("isPublic", False)
        collaborators_info = data.get("collaborators", [])

        if not session_id or not quiz_name or questions is None:
            return jsonify({"message": "Missing required fields"}), 400

        not_valid = validate_quiz(quiz_name, questions)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session. Please log in again."}), 403

        user_id = user.user_id
        quiz_id = get_next_quiz_id()

        print(f"✅ Creating new quiz | ID: {quiz_id} | Name: {quiz_name}")

        new_quiz = Quiz(
            qz_id=quiz_id,
            q_name=quiz_name,
            u_id=user_id,
            q_desc="Autogenerated quiz",
            public=is_public
        )
        db.session.add(new_quiz)

        next_answer_id = get_next_answer_id()
        next_question_id = (db.session.query(func.max(Question.qu_id)).scalar() or 0) + 1

        for q_data in questions:
            new_question_id = next_question_id
            next_question_id += 1

            new_question = Question(
                qu_id=new_question_id,
                qz_id=quiz_id,
                u_id=user_id,
                q_ques=q_data["question"],
                q_desc=""
            )
            db.session.add(new_question)

            for a_data in q_data["options"]:
                if not a_data:
                    continue

                is_correct = a_data == q_data["answer"]

                new_answer = Answer(
                    a_id=next_answer_id,
                    a_ans=a_data,
                    a_correct=is_correct,
                    qu_id=new_question_id,
                    qz_id=quiz_id,
                    u_id=user_id
                )
                db.session.add(new_answer)
                next_answer_id += 1

        db.session.commit()
        print("✅ Quiz and questions committed. Now adding collaborators...")

        added_collabs = []

        for entry in collaborators_info:
            collab_id = entry.get("user_id")
            role = entry.get("role")

            if not isinstance(collab_id, int) or role not in ["viewer", "editor"]:
                print(f"❌ Skipping invalid collaborator entry: {entry}")
                continue

            if collab_id == user_id:
                continue  # Do not add creator as collaborator

            # Ensure the user exists
            collab_user = User.query.filter_by(user_id=collab_id).first()
            if not collab_user:
                print(f"❌ Skipping non-existent user ID: {collab_id}")
                continue

            # Add to collaborators if not already present
            if not Collaborator.query.filter_by(u_id=collab_id, qz_id=quiz_id).first():
                skip=False
                for verification in Verification.query.filter_by(type="collab").all():
                    if verification.info.get("recipid") == collab_id and verification.info.get("quiz_id")==quiz_id:
                        print(f"[ADD COLLABORATORS] Skipping: user {collab_id} already invited.")
                        skip=True
                        break
                if skip:
                    continue
                settings = User_Settings.query.filter_by(u_set_id=collab_id).first()
                match settings.invites:
                    case 0:
                        skip = True
                    case 1:
                        skip = db.session.query(
                            exists().where(
                                db.or_(
                                    db.and_(Friend.user_id == user.user_id, Friend.friend_id == collab_id),
                                    db.and_(Friend.user_id == collab_id, Friend.friend_id == user.user_id)
                                )
                            )
                        ).scalar()
                if skip:
                    continue
                code = random.randint(111111, 999999)
                while db.session.query(exists().where(Verification.code == code)).scalar():
                    code = random.randint(111111, 999999)

                newjson = {
                    "sender": user.username,
                    "recipient": collab_user.username,
                    "sendid": user.user_id,
                    "recipid": collab_id,
                    "quiz_id": quiz_id,
                    "type": role
                }
                verification = Verification(
                    code=code,
                    type="collab",
                    exp_date=datetime.datetime.now() + timedelta(hours=24),
                    info=newjson
                )
                db.session.add(verification)
                db.session.commit()
                msg = Message(
                    subject="Collaboration invite",
                    recipients=[user.email],
                )
                msg.html = (
                    "<div style='font-family: Arial, sans-serif; color: #333;'>"
                    f"<h1 style='color: #4A90E2;'>Hi {collab_user.username}!</h1>"
                    f"<p>{user.username} has invited you to collaborate on their quiz \"{quiz_name}\"</p>"
                    f"<p>To accept, <a href='http://team9.ua-ppdb.me/confirm/{code}' style='color: #4A90E2;'>follow this link</a></p>"
                    f"<p>This link expires in 24 hours</p>"
                    "<p>— The Kahootn't Team</p>"
                    "</div>"
                )
                try:
                    mail.send(msg)
                except Exception:
                    return jsonify({"message": "e-mail failed"}), 500


            added_collabs.append({ "user_id": collab_id, "role": role })

        db.session.commit()
        print(f"✅ Collaborators added: {added_collabs}")

        return jsonify({
            "message": "Quiz created successfully.",
            "quiz_id": quiz_id,
            "public": is_public,
            "added_collaborators": added_collabs
        }), 200

    except Exception as e:
        db.session.rollback()
        print(f"❌ Error during create_quiz: {e}")
        return jsonify({"message": "Failed to create quiz.", "error": str(e)}), 500



@app.route('/api/get_Browse_Quizzes', methods=['GET'])
def get_Browse_Quizzes():
    session_id = request.args.get('session_id')
    if not session_id:
        return jsonify({"message": "Session ID is missing"}), 400

    try:
        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session ID"}), 400

        current_user_id = user.user_id

        # Get IDs of quizzes where the user is a collaborator
        collaborator_quiz_ids = db.session.query(Collaborator.qz_id).filter_by(u_id=current_user_id).subquery()

        # Fetch quizzes that are public, owned by the user, or collaborated on
        quizzes = Quiz.query.filter(
            db.or_(
                Quiz.public == True,
                Quiz.u_id == current_user_id,
                Quiz.qz_id.in_(collaborator_quiz_ids)
            )
        ).all()

        result = []

        for quiz in quizzes:
            quiz_data = {
                'id': quiz.qz_id,
                'name': quiz.q_name,
                'isPublic': quiz.public,
                'isOwner': (quiz.u_id == current_user_id),
                'creator': quiz.user.username if quiz.user else "Unknown",
                'questions': []
            }

            for question in quiz.questions:
                sorted_answers = sorted(question.answers, key=lambda a: a.a_id)

                answers = [
                    {'answer_id': answer.a_id, 'answer_text': answer.a_ans}
                    for answer in sorted_answers
                ]

                correct_answer = next(
                    (answer.a_ans for answer in sorted_answers if answer.a_correct),
                    None
                )

                quiz_data['questions'].append({
                    'text': question.q_ques,
                    'answers': answers,
                    'correctAnswer': correct_answer
                })

            result.append(quiz_data)

        return jsonify(result), 200

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"message": "Failed to retrieve quizzes"}), 500


# Route to get quizzes created by the logged-in user
@app.route('/api/get_my_quizzes', methods=['GET'])
def get_my_quizzes():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        # Fetch user using session_id
        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "User not found"}), 404

        user_id = user.user_id  # Assuming 'user_id' is used here

        # Get quizzes created by the user
        quizzes = Quiz.query.filter_by(u_id=user_id).all()
        result = []

        for quiz in quizzes:
            quiz_data = {
                'quiz_id': quiz.qz_id,
                'quiz_name': quiz.q_name,
                'isPublic': quiz.public,
                'questions': []
            }

            for question in quiz.questions:
                sorted_answers = sorted(question.answers, key=lambda a: a.a_id)

                answers = [
                    {'answer_id': answer.a_id, 'answer_text': answer.a_ans}
                    for answer in sorted_answers
                ]

                correct_answer = next(
                    (answer.a_ans for answer in sorted_answers if answer.a_correct), None
                )

                question_data = {
                    'question_id': question.qu_id,
                    'question_text': question.q_ques,
                    'answers': answers,
                    'correctAnswer': correct_answer
                }

                quiz_data['questions'].append(question_data)

            result.append(quiz_data)

        return jsonify(result), 200

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"message": "Failed to retrieve quizzes."}), 500

# Route to delete a quiz by its ID
@app.route('/api/delete_quiz/<int:quiz_id>', methods=['DELETE'])
def delete_quiz(quiz_id):
    try:
        quiz = Quiz.query.filter_by(qz_id=quiz_id).first()

        if not quiz:
            return jsonify({"message": "Quiz not found."}), 404

        # Delete related collaborators
        collaborators = Collaborator.query.filter_by(qz_id=quiz_id).all()
        for collab in collaborators:
            db.session.delete(collab)

        # Delete related questions and answers
        questions = Question.query.filter_by(qz_id=quiz_id).all()
        for question in questions:
            answers = Answer.query.filter_by(qu_id=question.qu_id, qz_id=quiz_id).all()
            for answer in answers:
                db.session.delete(answer)
            db.session.delete(question)

        # Delete the quiz itself
        db.session.delete(quiz)
        db.session.commit()

        return jsonify({"message": "Quiz, questions, answers, and collaborators deleted successfully."}), 200

    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to delete quiz."}), 500

# Route to get user settings by user ID
@app.route('/api/get_user_settings', methods=['GET'])
def get_user_settings(u_id="test_user"):
    try:
        user_settings = User_Settings.query.filter_by(u_set_id=u_id).first()
        result=[]

        if not user_settings:
            return jsonify({"message": "User settings not found."}), 404  # Return error if user settings is not found

        user_settings_data = {
            'id': user_settings.u_set_id,
            'theme': user_settings.theme
        }

        result.append(user_settings_data)

        return jsonify(result), 200  # Return user_settings in JSON format

    except Exception as e:
        print(f"Error: {e}")
        db.session.rollback()  # Rollback in case of error
        return jsonify({"message": "Failed to get user settings"}), 500  # Return error if any issue occurs

@app.route('/api/get_statistics', methods=['GET'])
def get_statistics():
    try:
        username = request.args.get('username')
        if not username:
            return jsonify({"message": "Username is missing"}), 400

        # Find the user by username
        user = User.query.filter_by(username=username).first()

        if not user:
            return jsonify({"message": "Invalid username"}), 404

        # Query statistics using the user's user_id, not username
        statistics = Statistics.query.filter_by(u_id=user.user_id).first()

        if not statistics:
            return jsonify({"message": "Statistics not found."}), 404  # Return error if statistics is not found

        # Prepare statistics data for the response
        statistics_data = {
            'id': statistics.u_id,
            'correct_answers': statistics.correct_answers,
            'quizzes_won': statistics.quizzes_won,
            'quizzes_played': statistics.quizzes_played
        }

        return jsonify(statistics_data), 200  # Return statistics data in JSON format

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"message": "Failed to get statistics"}), 500  # Return error if any issue occurs

@app.route('/api/get_settings', methods=['GET'])
def get_settings():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "session_id is missing"}), 400

        # Find the user by username
        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid username"}), 404

        # Query statistics using the user's user_id, not username
        settings = User_Settings.query.filter_by(u_set_id=user.user_id).first()

        if not settings:
            return jsonify({"message": "Settings not found."}), 404  # Return error if settings is not found

        # Prepare settings data for the response
        settings_data = {
            'twofa': settings.twofa,
            'invites': settings.invites
        }

        return jsonify(settings_data), 200  # Return settings data in JSON format

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"message": "Failed to get statistics"}), 500  # Return error if any issue occurs

def make_session_id(username):
    return username+"_"+datetime.datetime.now().strftime("%d%m%y_%H%M%S")

@app.route('/api/reset_statistics/<string:session_id>', methods=['POST'])
def reset_stats(session_id):
    try:
        if not session_id:
            return jsonify({"message": "Session_id is missing"}), 400

        # Find the user by session_id
        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid session_id"}), 404

        # Query statistics using the user's user_id, not session_id
        statistics = Statistics.query.filter_by(u_id=user.user_id).first()

        if not statistics:
            return jsonify({"message": "Statistics not found."}), 404  # Return error if statistics is not found

        statistics.correct_answers = 0
        statistics.quizzes_won = 0
        statistics.quizzes_played = 0

        db.session.commit()  # Commit the transaction

        return jsonify({"message": "Statistics reset successfully."}), 200

    except Exception as e:
        print(f"Error: {e}")
        return jsonify({"message": "Failed to reset statistics"}), 500  # Return error if any issue occurs

# Route to create a new user
@app.route('/api/pre_create_user', methods=['POST'])
def pre_create_user():
    try:
        user_data = request.get_json()  # Get the user data from the request body
        if not user_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        username = user_data.get("name")
        email = user_data.get("email").lower()
        password = user_data.get("password")
        user_exists = db.session.query(exists().where(User.username == username)).scalar()

        not_valid = validate_username(username)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        not_valid = validate_email(email)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        not_valid = validate_password(password)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        if user_exists:
            return jsonify({"message": "username already taken!"}), 404  # Return error response
        user_exists = db.session.query(exists().where(func.lower(User.username) == func.lower(username))).scalar()
        if user_exists:
            existing=db.session.query(User).filter(func.lower(User.username) == func.lower(username)).first()
            return jsonify({"message": "username too similar to existing username \""+existing.username+"\"!"}), 404  # Return error response
        user_exists = db.session.query(exists().where(User.email == email)).scalar()
        if user_exists:
            return jsonify({"message": "email already taken!"}), 404  # Return error response
        code=random.randint(000000,999999)
        code_exists=db.session.query(exists().where(Verification.code == code)).scalar()
        while code_exists:
            code = random.randint(000000, 999999)
            code_exists = db.session.query(exists().where(Verification.code == code)).scalar()
        new_user = Verification(
            code=code,
            type="create_user",
            exp_date=datetime.datetime.now() + timedelta(minutes=15),
            info = user_data
        )
        db.session.add(new_user)

        msg = Message(
            subject="Complete your account!",
            recipients=[email],
        )

        msg.html = (
            f"<div style='font-family: Arial, sans-serif; color: #333;'>"
            f"<h2 style='color: #4A90E2;'>Hi {username}!</h2>"
            f"<p>Here's your verification code:</p>"
            f"<div style='background-color: #f0f0f0; padding: 1em; border: 1px dashed #4A90E2;'>"
            f"<strong>{code}</strong></div>"
            f"<p>Enter it on the site or <a href='http://team9.ua-ppdb.me/confirm/{code}' style='color: #4A90E2;'>click here to confirm</a>.</p>"
            f"<p>— The Kahootn't Team</p></div>"
        )
        try:
            mail.send(msg)
        except Exception:
            return jsonify({"message": "e-mail failed"}), 500  # Return error response

        db.session.commit()
        return jsonify({"message": "user precreated successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error creating User: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to precreate user"}), 500  # Return error response


def create_user(user_data):
    try:
        username = user_data.get("name")
        email = user_data.get("email").lower()
        pre_pass = user_data.get("password")
        password = generate_password_hash(pre_pass, method='pbkdf2:sha256', salt_length=16)

        twofa = user_data.get("twofa")
        uid = get_next_user_id()

        user_exists = db.session.query(exists().where(User.username == username)).scalar()

        if user_exists:
            return jsonify({"message": "username already taken!"}), 404  # Return error response
        user_exists = db.session.query(exists().where(func.lower(User.username) == func.lower(username))).scalar()
        if user_exists:
            existing=db.session.query(User).filter(func.lower(User.username) == func.lower(username)).first()
            return jsonify({"message": "username too similar to existing username \""+existing.username+"\"!"}), 404  # Return error response
        user_exists = db.session.query(exists().where(User.email == email)).scalar()
        if user_exists:
            return jsonify({"message": "email already taken!"}), 404  # Return error response

        new_user = User(
            username=username,
            password=password,
            email=email,
            user_id = uid
        )
        db.session.add(new_user)

        msg = Message(
            subject="Welcome to Kahootn't!",
            recipients=[email],
        )

        msg.html = (
                "<div style='font-family: Arial, sans-serif; color: #333;'>"
                "<h1 style='color: #4A90E2;'>Welcome to Kahootn't, " + username + "!</h1>"
                                                                                  "<p>We're excited to have you on board!</p>"
                                                                                  "<p>Have fun, learn lots, and may the best quizmaster win!</p>"
                                                                                  "<p>— The Kahootn't Team</p>"
                                                                                  "</div>"
        )

        try:
            mail.send(msg)
        except Exception:
            return jsonify({"message": "e-mail failed"}), 500  # Return error response

        db.session.commit()

        new_statistics = Statistics(
            u_id=new_user.user_id,
            correct_answers=0,
            quizzes_won=0,
            quizzes_played=0
        )
        new_user_settings = User_Settings(
            u_set_id=new_user.user_id,
            twofa=twofa,
            invites=1
        )
        db.session.add(new_statistics)
        db.session.add(new_user_settings)
        db.session.commit()  # Commit the transaction
        session_id=make_session_id(username)
        theuser=User.query.filter_by(username=username).first()
        theuser.session_id=session_id
        db.session.commit()
        return jsonify({"message": "User created successfully.", "session_id": session_id}), 201  # Return success response

    except Exception as e:
        print(f"Error creating User: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to create user"}), 500  # Return error response

# Route to log in
@app.route('/api/pre_log_in', methods=['POST'])
def pre_log_in():
    try:
        login_data = request.get_json()
        if not login_data:
            return jsonify({"message": "Invalid JSON."}), 400

        identifier = login_data.get("identifier", "").strip()
        password = login_data.get("password", "")
        code = login_data.get("code")

        if not identifier:
            return jsonify({"message": "missing identifier."}), 400
        if not password:
            return jsonify({"message": "missing password."}), 400

        # Case-insensitive regex match (PostgreSQL only)
        thisuser = db.session.query(User).filter(
            or_(
                User.username.op("~*")(f'^{re.escape(identifier)}$'),
                User.email.op("~*")(f'^{re.escape(identifier)}$')
            )
        ).first()

        if not thisuser:
            return jsonify({"message": f"User with identifier \"{identifier}\" does not exist!"}), 404

        if not check_password_hash(thisuser.password, password):
            return jsonify({"message": "Incorrect password"}), 401

        newsessionid = make_session_id(thisuser.username)

        user_settings = User_Settings.query.filter_by(u_set_id=thisuser.user_id).first()
        if user_settings and user_settings.twofa:
            now = datetime.datetime.now()
            Verification.query.filter(Verification.exp_date < now).delete(synchronize_session=False)

            if code:
                verification = Verification.query.filter_by(type="log_in", code=code).first()
                if verification and verification.info.get("identifier", "").lower() == identifier.lower():
                    thisuser.session_id = newsessionid
                    db.session.commit()
                    db.session.delete(verification)
                    db.session.commit()
                    return jsonify({"message": "Logged in successfully.", "session_id": newsessionid}), 200
                return jsonify({"message": "Incorrect verification code"}), 401

            code = random.randint(111111, 999999)
            while db.session.query(exists().where(Verification.code == code)).scalar():
                code = random.randint(111111, 999999)

            verification = Verification(
                code=code,
                type="log_in",
                exp_date=datetime.datetime.now() + timedelta(minutes=15),
                info=login_data
            )
            db.session.add(verification)
            db.session.commit()

            msg = Message(
                subject="Your verification code!",
                recipients=[thisuser.email],
            )

            msg.html = (
                f"<div style='font-family: Arial, sans-serif; color: #333;'>"
                f"<h2 style='color: #4A90E2;'>Hi {thisuser.username}!</h2>"
                f"<p>Here's your verification code:</p>"
                f"<div style='background-color: #f0f0f0; padding: 1em; border: 1px dashed #4A90E2;'>"
                f"<strong>{code}</strong></div>"
                f"<p>Enter it on the site or <a href='http://team9.ua-ppdb.me/confirm/{code}' style='color: #4A90E2;'>click here to confirm</a>.</p>"
                f"<p>— The Kahootn't Team</p></div>"
            )

            try:
                mail.send(msg)
            except Exception:
                return jsonify({"message": "e-mail failed"}), 500

            return jsonify({"message": "Verification required."}), 201

        thisuser.session_id = newsessionid
        db.session.commit()
        return jsonify({"message": "Logged in successfully.", "session_id": newsessionid}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Failed to log in."}), 500


# Route to verify things
@app.route('/api/do_verification', methods=['POST'])
def do_verification():
    try:
        verification_data = request.get_json()  # Get the quiz data from the request body
        if not verification_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        code = verification_data.get("code")

        if not code:
            return jsonify({"message": "missing code."}), 400  # Return error if no JSON is provided


        time = datetime.datetime.now()
        Verification.query.filter(Verification.exp_date < time).delete(synchronize_session=False)

        verification = Verification.query.filter_by(code=code).first()
        if not verification:
            return jsonify({"message": "Incorrect verification code"}), 401  # Return error response
        match verification.type:
            case "create_user":
                thing=create_user(verification.info)
                db.session.delete(verification)
                db.session.commit()
                return thing
            case "log_in":
                try:
                    time = datetime.datetime.now()
                    identifier = verification.info.get("identifier")
                    thisuser = db.session.query(User).filter_by(username=identifier).first()
                    Verification.query.filter(Verification.exp_date < time).delete(synchronize_session=False)
                    session_id = verification.info.get("session_id")
                    thisuser.session_id = session_id
                    db.session.commit()  # Commit the transaction
                    print(session_id)
                    db.session.delete(verification)
                    db.session.commit()
                    return jsonify({"message": "Logged in successfully.", "code": session_id}), 200  # Return success response
                except Exception as e:
                    print(f"Error logging in: {e}")
                    db.session.rollback()  # Rollback transaction in case of error
                    return jsonify({"message": "Failed to log in."}), 500  # Return error response
            case "collab":
                try:
                    session_id = verification_data.get("session_id")
                    if not session_id:
                        return jsonify({"message": "missing session_id."}), 400  # Return error if no JSON is provided
                    thisuser = User.query.filter_by(session_id=session_id).first()
                    if not thisuser:
                        return jsonify({"message": "Incorrect session id"}), 404  # Return error response
                    uid = verification.info.get("recipid")
                    if uid!=thisuser.user_id:
                        return jsonify({"message": "not your invite"}), 404  # Return error response
                    quiz_id = verification.info.get("quiz_id")
                    new_collab = Collaborator(u_id=uid, qz_id=quiz_id)
                    db.session.add(new_collab)
                    db.session.add(CollaboratorRole(qz_id=quiz_id, u_id=uid, role="viewer"))
                    existing_role = CollaboratorRole.query.filter_by(u_id=uid, qz_id=quiz_id).first()
                    role=verification.info.get("type")
                    if existing_role:
                        existing_role.role = role
                        print(f"🔁 Updated role for user {uid} to {role}")
                    else:
                        db.session.add(CollaboratorRole(u_id=uid, qz_id=quiz_id, role=role))
                        print(f"➕ Added new collaborator with role {role} for user {uid}")
                    db.session.delete(verification)
                    db.session.commit()
                    return jsonify({"message": "Collaborator added successfully."}), 200  # Return success response
                except Exception as e:
                    print(f"Error accepting collab: {e}")
                    db.session.rollback()  # Rollback transaction in case of error
                    return jsonify({"message": "Failed to accept collab."}), 500
            case "email":
                try:
                    session_id = verification_data.get("session_id")
                    if not session_id:
                        return jsonify({"message": "missing session_id."}), 400  # Return error if no JSON is provided
                    thisuser = User.query.filter_by(session_id=session_id).first()
                    if not thisuser:
                        return jsonify({"message": "Incorrect session id"}), 404  # Return error response
                    email=verification.info.get("email")
                    uid=verification.info.get("user")
                    if uid != thisuser.user_id:
                        return jsonify({"message": "not your code"}), 404  # Return error response
                    thisuser.email=email
                    db.session.commit()
                    return jsonify({"message": "email updated successfully."}), 200  # Return success response
                except Exception as e:
                    print(f"Error changing email: {e}")
                    db.session.rollback()  # Rollback transaction in case of error
                    return jsonify({"message": "Failed to change email."}), 500
            case _:
                session_id = verification_data.get("session_id")
                if not session_id:
                    return jsonify({"message": "missing session_id."}), 400  # Return error if no JSON is provided
                thisuser = User.query.filter_by(session_id=session_id).first()
                if not thisuser:
                    return jsonify({"message": "Incorrect session id"}), 404  # Return error response

                return jsonify({"message": "Incorrect verification type"}), 401  # Return error response

    except Exception as e:
        print(f"Error verifying: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "Failed to verify."}), 500  # Return error response


# Route to log in
@app.route('/api/reset_password', methods=['POST'])
def reset_password():
    try:
        login_data = request.get_json()
        if not login_data:
            return jsonify({"message": "Invalid JSON."}), 400

        identifier = login_data.get("identifier", "").strip()
        if not identifier:
            return jsonify({"message": "missing identifier."}), 400

        # Use case-insensitive regex match (PostgreSQL)
        thisuser = db.session.query(User).filter(
            or_(
                User.username.op("~*")(f'^{re.escape(identifier)}$'),
                User.email.op("~*")(f'^{re.escape(identifier)}$')
            )
        ).first()

        if not thisuser:
            return jsonify({"message": f"User with identifier \"{identifier}\" does not exist!"}), 404

        # Count today's requests
        now = datetime.datetime.utcnow()
        start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
        reset_count = PasswordResetLog.query.filter(
            PasswordResetLog.user_id == thisuser.user_id,
            PasswordResetLog.requested_at >= start_of_day
        ).count()

        if reset_count >= 3:
            return jsonify({"message": "Password reset limit reached. Try again tomorrow."}), 429

        # Generate new password
        new_password = (
            ''.join(random.choices(string.digits, k=1)) +
            ''.join(random.choices(string.punctuation, k=1)) +
            ''.join(random.choices(string.ascii_letters + string.digits + string.punctuation, k=10))
        )
        new_password=new_password.replace("\\","|")
        msg = Message(
            subject="Your new password!",
            recipients=[thisuser.email],
        )
        msg.html = (
            f"<div style='font-family: Arial, sans-serif; color: #333;'>"
            f"<h2 style='color: #4A90E2;'>Welcome back, {thisuser.username}!</h2>"
            f"<p>We've generated a new password for your account:</p>"
            f"<div style='background-color: #f0f0f0; padding: 1em; border: 1px dashed #4A90E2;'>"
            f"<strong>{new_password}</strong></div>"
            f"<p>Please change it after logging in.</p>"
            f"<p>— The Kahootn't Team</p></div>"
        )

        try:
            mail.send(msg)
        except Exception:
            return jsonify({"message": "e-mail failed"}), 500

        # Only log and update password after email is sent successfully
        thisuser.password = generate_password_hash(new_password, method='pbkdf2:sha256', salt_length=16)
        reset_log = PasswordResetLog(user_id=thisuser.user_id)
        db.session.add(reset_log)

        db.session.commit()
        return jsonify({"message": "Password reset successfully."}), 200

    except Exception as e:
        print(f"Error resetting password: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to reset password."}), 500


# Route to check if logged in
@app.route('/api/isloggedin', methods=['POST'])
def isloggedin():
    try:
        if not request.is_json:
            return jsonify({"message": "no JSON provided."}), 415  # Return error if no JSON is provided
        login_data = request.get_json()  # Get the quiz data from the request body
        if not login_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        session_id = login_data.get("session_id")

        if not session_id:
            return jsonify({"message": "missing session_id."}), 400  # Return error if no JSON is provided
        user = db.session.query(User).filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "invalid session_id"}), 404  # Return error response
        name=user.username
        return jsonify({"message": name}), 200  # Return success response

    except Exception as e:
        print(f"Error Fetching user data: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "Failed to log in."}), 500  # Return error response

@app.route('/api/get_user', methods=['GET'])
def get_user():
    try:
        # Retrieve session_id from query parameters
        session_id = request.args.get('session_id')

        # Check if session_id is provided, otherwise return a 400 Bad Request response
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        # Find the user by session_id in the database
        user = User.query.filter_by(session_id=session_id).first()

        # If no user is found, return a 404 Not Found response
        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        # Prepare user data without exposing sensitive information (e.g., password)
        user_data = {
            'user_id': user.user_id,
            'username': user.username,
            'email': user.email,
            # We avoid returning the password or other sensitive info.
        }

        # Return the user data in JSON format with a 200 OK status
        return jsonify(user_data), 200

    except Exception as e:
        # Log the error for debugging purposes
        print(f"Error fetching user data: {e}")

        # Return a generic error message to the client
        return jsonify({"message": "Failed to fetch user data", "error": "Internal server error"}), 500

@app.route('/api/get_username', methods=['GET'])
def get_username():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        return jsonify({"username": user.username}), 200

    except Exception as e:
        print(f"Error fetching username: {e}")
        return jsonify({"message": "Failed to fetch username", "error": str(e)}), 500

@app.route('/api/get_invites', methods=['GET'])
def get_invites():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        invites={
            "invites": []
        }

        for invite in Verification.query.filter_by(type="collab").all():
            print(invite.code)
            print(invite.info.get("recipid"))
            print(user.user_id)
            if invite.info.get("recipid")==user.user_id:
                print("yay")
                quiz=Quiz.query.filter_by(qz_id=invite.info.get("quiz_id")).first()
                invites["invites"].append({
                    "quiz_name": quiz.q_name,
                    "quiz_owner": quiz.user.username,
                    "sender": invite.info.get("sender"),
                    "role": invite.info.get("type"),
                    "code": invite.code
                })

        return jsonify(invites), 200

    except Exception as e:
        print(f"Error fetching invites: {e}")
        return jsonify({"message": "Failed to fetch invites", "error": str(e)}), 500


@app.route('/api/delete_user', methods=['DELETE'])
def delete_user():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        user_id = user.user_id

        # Step 1: Get all quizzes owned by user
        quizzes = Quiz.query.filter_by(u_id=user_id).all()
        quiz_ids = [quiz.qz_id for quiz in quizzes]

        # Step 2: Delete collaborators for those quizzes
        if quiz_ids:
            Collaborator.query.filter(Collaborator.qz_id.in_(quiz_ids)).delete(synchronize_session=False)

        # Step 3: Delete user's collaborators, answers, questions, stats, settings
        Collaborator.query.filter_by(u_id=user_id).delete()
        Answer.query.filter_by(u_id=user_id).delete()
        Question.query.filter_by(u_id=user_id).delete()
        Statistics.query.filter_by(u_id=user_id).delete()
        User_Settings.query.filter_by(u_set_id=user_id).delete()

        # Step 4: Delete quizzes after collaborators are removed
        Quiz.query.filter_by(u_id=user_id).delete()

        # Step 5: Delete user
        db.session.delete(user)
        db.session.commit()

        return jsonify({"message": "User deleted successfully"}), 200

    except Exception as e:
        print(f"Error deleting user: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to delete user", "error": str(e)}), 500

@app.route('/api/update_user', methods=['PUT'])
def update_user():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        user_data = request.get_json()
        if not user_data:
            return jsonify({"message": "Invalid JSON"}), 400

        # Prepare new values
        new_username = user_data.get('username', user.username)
        new_email = user_data.get('email', user.email)
        new_password = user_data.get('password')
        new_twofa = user_data.get('twofa')
        new_invites = user_data.get('invites')

        not_valid = validate_username(new_username)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        not_valid = validate_email(new_email)
        if not_valid:
            return jsonify({"message": not_valid}), 400

        if new_password:
            not_valid = validate_password(new_password)
            if not_valid:
                return jsonify({"message": not_valid}), 400

        # Apply updates
        user.username = new_username
        if user.email!=new_email:
            code = random.randint(111111, 999999)
            while db.session.query(exists().where(Verification.code == code)).scalar():
                code = random.randint(111111, 999999)
            newjson = {
                "email": new_email,
                "user": user.user_id
            }
            verification = Verification(
                code=code,
                type="email",
                exp_date=datetime.datetime.now() + timedelta(minutes=15),
                info=newjson
            )
            db.session.add(verification)
            msg = Message(
                subject="confirm email",
                recipients=[new_email],
            )
            msg.html = (
                "<div style='font-family: Arial, sans-serif; color: #333;'>"
                f"<h1 style='color: #4A90E2;'>Hi {user.username}!</h1>"
                f"<p>Please confirm your email</p>"
                f"<p>Click on <a href='http://team9.ua-ppdb.me/confirm/{code}' style='color: #4A90E2;'>this link</a></p>"
                f"<p>This link expires in 15 minutes</p>"
                "<p>— The Kahootn't Team</p>"
                "</div>"
            )
            try:
                mail.send(msg)
            except Exception:
                db.session.rollback()
                return jsonify({"message": "e-mail failed"}), 500

        if new_password and new_password.strip():
            user.password = generate_password_hash(new_password, method='pbkdf2:sha256', salt_length=16)

        settings = User_Settings.query.filter_by(u_set_id=user.user_id).first()
        if settings:
            settings.twofa = new_twofa
            settings.invites = max(0,min(2,new_invites))

        db.session.commit()
        return jsonify({"message": "User updated successfully"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"message": "Failed to update user", "error": str(e)}), 500

# API endpoint to check if username exists
@app.route('/api/check_username', methods=['GET'])
def check_username():
    username = request.args.get('username')  # Get the 'username' from query parameters
    session_id = request.args.get('session_id')
    if not session_id:
        return jsonify({"message": "Session ID is missing"}), 400

    user_id = User.query.filter_by(session_id=session_id).first().user_id
    if not username:
        return jsonify({"error": "Username is required"}), 400

    # Query the database to check if the username exists
    user = User.query.filter_by(username=username).first()

    if user and user.user_id != user_id:
        # Username exists
        return jsonify({"exists": True}), 200
    else:
        # Username does not exist
        return jsonify({"exists": False}), 200

@app.route('/api/check_current_password', methods=['GET'])
def check_current_password():
    try:
        session_id = request.args.get('session_id')
        password = request.args.get('password')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()

        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        if check_password_hash(user.password, password):
            return jsonify({"message": "Password is correct"}), 200
        else:
            return jsonify({"message": "Password is incorrect"}), 401

    except Exception as e:
        print(f"Error checking password: {e}")
        return jsonify({"message": "Failed to check password", "error": str(e)}), 500

@app.route('/api/check_email', methods=['GET'])
def check_email():
    try:
        email = request.args.get('email')
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user_id = User.query.filter_by(session_id=session_id).first().user_id
        if not email:
            return jsonify({"message": "Email is missing"}), 400

        user = User.query.filter_by(email=email).first()

        if user and user.user_id != user_id:
            return jsonify({"exists": True}), 200
        else:
            return jsonify({"exists": False}), 200

    except Exception as e:
        print(f"Error checking email: {e}")
        return jsonify({"message": "Failed to check email", "error": str(e)}), 500

# Route to create a new quiz instance
@app.route('/api/create_instance', methods=['POST'])
def create_instance():
    try:
        quiz_instance = request.get_json()  # Get the user data from the request body
        if not quiz_instance:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        sessionid = quiz_instance.get("session_id")
        qzid = quiz_instance.get("quiz_id")
        qiid = quiz_instance.get("code")
        maxplayers = quiz_instance.get("max_players")
        questiontime = quiz_instance.get("question_time")
        prequestiontime = quiz_instance.get("pre_question_time")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        quiz_exists = db.session.query(exists().where(Quiz.qz_id == qzid)).scalar()
        if not quiz_exists:
            return jsonify({"message": "bad quiz id"}), 500  # Return error response
        old_instance = Instance.query.filter_by(host_id = user.user_id).first()
        if old_instance:
            for performance in old_instance.performances:
                db.session.delete(performance)
            db.session.delete(old_instance)
            print("already doing a quiz so it will be deleted")
            #return jsonify({"message": "already an an active instance with given id"}), 500  # Return error response
        db.session.commit()
        hostid = user.user_id
        quiz=Quiz.query.filter_by(qz_id=qzid).first()
        quiz_data = {
            'id': quiz.qz_id,
            'name': quiz.q_name,
            'questions': []
        }

        for question in quiz.questions:
            answers = [answer.a_ans for answer in sorted(question.answers, key=lambda a: a.a_id)]
            correct_answer = next(
                (answer.a_ans for answer in question.answers if answer.a_correct),
                None
            )
            correct_answer_index = answers.index(correct_answer)

            quiz_data['questions'].append({
                'text': question.q_ques,
                'id': question.qu_id,
                'answers': answers,
                'correctAnswer': correct_answer,
                'correctAnswerIndex': correct_answer_index  # <-- add this
            })

        new_instance = Instance(
            host_id=hostid,
            qz_id=qzid,
            q_i_id=qiid,
            max_players = maxplayers,
            curr_q_id = -1,
            question_time = questiontime,
            pre_question_time = prequestiontime,
            instance_data_json = quiz_data,
            status = "not started",
            nexttime=datetime.datetime.now(),
            lbdata=[]
        )

        db.session.add(new_instance)
        db.session.commit()

        return jsonify({"message": "Quiz instance created successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error creating quiz instance: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to create quiz instance"}), 500  # Return error response

# Route to add a player to a quiz instance
@app.route('/api/add_player', methods=['POST'])
def add_player():
    try:
        player_data = request.get_json()  # Get the user data from the request body
        if not player_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        sessionid = player_data.get("session_id")
        qiid = player_data.get("instance_id")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        instance = Instance.query.filter_by(q_i_id = qiid).first()
        if not instance:
            return jsonify({"message": "quiz instance doesnt exist"}), 500  # Return error response
        performance = Performance.query.filter_by(u_id = user.user_id, q_i_id = qiid).first()
        if performance:
            db.session.delete(performance)
            db.session.commit()
            print("already playing but this is a test so idfc")
            #return jsonify({"message": "already playing a quiz"}), 500  # Return error response
        if instance.status!="not started":
            return jsonify({"message": "quiz instance already started"}), 500  # Return error response
        playerid=user.user_id
        new_performance = Performance(
            u_id=playerid,
            q_i_id=qiid,
            score = 0,
            selected_answer = -1,
            correct_answers = 0,
            recent_answer = datetime.datetime.now()
        )
        db.session.add(new_performance)
        db.session.commit()

        return jsonify({"message": "Player added successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error adding player: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to add player"}), 500  # Return error response

# Route to remove a player from a quiz instance
@app.route('/api/remove_player', methods=['DELETE'])
def remove_player():
    try:
        sessionid = request.args.get("session_id")
        qiid = request.args.get("instance_id")
        username = request.args.get("username")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        instance = Instance.query.filter_by(q_i_id = qiid).first()
        if not instance:
            return jsonify({"message": "quiz instance doesnt exist"}), 500  # Return error response
        if instance.host_id==user.user_id:
            if username:
                remove_user=User.query.filter_by(username=username).first()
                performance = Performance.query.filter_by(u_id=remove_user.user_id, q_i_id=qiid).first()
                if not performance:
                    return jsonify({"message": "performance doesnt exist"}), 404  # Return success response
                db.session.delete(performance)
                db.session.commit()
                return jsonify({"message": "Player "+username+" removed successfully."}), 200  # Return success response

        performance = Performance.query.filter_by(u_id = user.user_id, q_i_id = qiid).first()
        if not performance:
            return jsonify({"message": "performance doesnt exist"}), 404 # Return success response

        db.session.delete(performance)
        db.session.commit()

        return jsonify({"message": "Player removed successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error removing player: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to remove player"}), 500  # Return error response

# Route to remove a quiz instance
@app.route('/api/remove_instance', methods=['DELETE'])
def remove_instance():
    try:
        sessionid = request.args.get("session_id")
        qiid = request.args.get("instance_id")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        instance = Instance.query.filter_by(q_i_id = qiid, host_id = user.user_id).first()
        if not instance:
            return jsonify({"message": "instance doesnt exist"}), 404 # Return success response
        for performance in instance.performances:
            db.session.delete(performance)
        db.session.delete(instance)
        db.session.commit()
        return jsonify({"message": "instance removed successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error removing instance: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to remove instance"}), 500  # Return error response

@app.route('/api/reject_invite', methods=['DELETE'])
def reject_invite():
    try:
        sessionid = request.args.get("session_id")
        code = request.args.get("code")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        verification = Verification.query.filter_by(code=code).first()
        if verification.info.get("recipid")==user.user_id:
            db.session.delete(verification)
            db.session.commit()
            return jsonify({"message": "invite rejected successfully."}), 200  # Return success response
        return jsonify({"message": "invite not found ."}), 404  # Return error response

    except Exception as e:
        print(f"Error removing instance: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to remove instance"}), 500  # Return error response


# Route to alter a quiz instance's settings
@app.route('/api/instance_settings', methods=['POST'])
def instance_settings():
    try:
        new_data = request.get_json()  # Get the user data from the request body
        if not new_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        sessionid = new_data.get("session_id")
        qiid = new_data.get("instance_id")
        questiontime = new_data.get("question_time")
        prequestiontime = new_data.get("pre_question_time")
        maxplayers = new_data.get("max_players")
        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        instance = Instance.query.filter_by(q_i_id = qiid).first()
        if not instance:
            return jsonify({"message": "quiz instance doesnt exist"}), 500  # Return error response
        if instance.host_id!=user.user_id:
            return jsonify({"message": "not your quiz"}), 500  # Return error response
        if maxplayers<len(instance.performances):
            return jsonify({"message": "max players cannot be lower than player count"}), 500  # Return error response
        instance.question_time=questiontime
        instance.pre_question_time=prequestiontime
        instance.max_players=maxplayers
        db.session.commit()

        return jsonify({"message": "settings updated successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error adding player: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to update settings"}), 500  # Return error response

# Route to select an answer as a player in a quiz instance
@app.route('/api/select_answer', methods=['POST'])
def select_answer():
    try:
        player_data = request.get_json()  # Get the user data from the request body
        if not player_data:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        sessionid = player_data.get("session_id")
        selectedanswer = player_data.get("selected_answer")
        qiid = player_data.get("instance_id")

        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        performance = Performance.query.filter_by(u_id=user.user_id, q_i_id=qiid).first()
        if not performance:
            return jsonify({"message": "this user is not playing this quiz"}), 500  # Return error response

        if performance.selected_answer!=selectedanswer:
            performance.recent_answer=datetime.datetime.now()

        performance.selected_answer=selectedanswer

        db.session.commit()
        return jsonify({"message": "Selected answer updated successfully."}), 200  # Return success response

    except Exception as e:
        print(f"Error selecting answer: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to select answer"}), 500  # Return error response

# Route to advance a quiz in a quiz instance (host)
@app.route('/api/advance_quiz', methods=['POST'])
def advance_quiz():
    try:
        quiz_instance = request.get_json()  # Get the user data from the request body
        if not quiz_instance:
            return jsonify({"message": "Invalid JSON."}), 400  # Return error if no JSON is provided

        sessionid = quiz_instance.get("session_id")
        qiid = quiz_instance.get("instance_id")

        user = User.query.filter_by(session_id=sessionid).first()
        if not user:
            return jsonify({"message": "bad session id"}), 500  # Return error response
        instance=Instance.query.filter_by(host_id=user.user_id, q_i_id=qiid).first()
        if not instance:
            return jsonify({"message": "user is not hosting this quiz"}), 500  # Return error response
        ends = instance.curr_q_id == len(instance.instance_data_json["questions"]) - 1

        match instance.status:
            case "not started":
                instance.curr_q_id+=1
                instance.nexttime = datetime.datetime.now() + timedelta(seconds=instance.pre_question_time)
                instance.status = "prequestion"
            case "midlb":
                instance.nexttime = datetime.datetime.now() + timedelta(seconds=instance.pre_question_time)
                instance.status = "prequestion"
            case "question_data":
                instance.status="midlb"
                instance.curr_q_id += 1

                if instance.curr_q_id == len(instance.instance_data_json["questions"]):
                    instance.status = "endlb"
                    thelb=instance.lbdata
                    scoredict=dict()
                    for thing in thelb["users"]:
                        if thing["score"] in scoredict:
                            scoredict[thing["score"]].append(thing["name"])
                        else:
                            scoredict[thing["score"]] = [thing["name"]]

                    for performance in instance.performances:
                        statistics=Statistics.query.filter_by(u_id=performance.player.user_id).first()
                        statistics.correct_answers+=performance.correct_answers
                        for thing in scoredict:
                            if performance.player.username==scoredict[thing][0]:
                                statistics.quizzes_won+=1
                            break
                        statistics.quizzes_played+=1

            case "question":
                question = instance.instance_data_json["questions"][instance.curr_q_id]
                correct = 0
                for i in range(len(question["answers"])):
                    answer = question["answers"][i]
                    if answer == question["correctAnswer"]:
                        correct = i
                        break

                for performance in instance.performances:
                    if performance.selected_answer == correct:
                        diff=instance.nexttime-performance.recent_answer
                        performance.score += diff.total_seconds()/instance.question_time*1000
                        performance.correct_answers += 1
                db.session.commit()
                lb = {'users': []}
                lbdict = dict()
                usertoscoredict = dict()
                for performance in instance.performances:
                    diff = instance.nexttime - performance.recent_answer
                    newscore= diff.total_seconds() / instance.question_time * 1000
                    usertoscoredict[performance.player.username] = [performance.selected_answer,newscore]
                    if performance.score in lbdict:
                        lbdict[performance.score].add(performance.player.username)
                    else:
                        lbdict[performance.score] = {performance.player.username}
                for key in lbdict:
                    for player in lbdict[key]:
                        lb['users'].append({
                            'name': player,
                            'score': key,
                            'answer': usertoscoredict[player][0],
                            'newpoints': usertoscoredict[player][1]
                        })

                instance.status = "question_data"
                instance.lbdata = lb

            case "endlb":
                for performance in instance.performances:
                    db.session.delete(performance)
                db.session.delete(instance)
            case "prequestion":
                for performance in instance.performances:
                    performance.selected_answer = -1  # Reset answer
                instance.nexttime = datetime.datetime.now()+timedelta(seconds=instance.question_time)
                instance.status = "question"
        db.session.commit()
        return jsonify({"message": "Quiz instance advanced successfully."}), 200  # Return success response
    except Exception as e:
        print(f"Error advancing quiz instance: {e}")
        db.session.rollback()  # Rollback transaction in case of error
        return jsonify({"message": "failed to advance quiz instance"}), 500  # Return error response

@app.route('/api/get_status', methods=['GET'])
def get_status():
    try:
        #alter this so it takes the code as an argument obviously
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400
        qiid = request.args.get('code')
        if not qiid:
            return jsonify({"message": "code is missing"}), 400
        isHost = request.args.get('isHost')
        if not isHost:
            return jsonify({"message": "isHost is missing"}), 400
        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session ID"}), 404
        instance = Instance.query.filter_by(q_i_id = qiid).first()
        if not instance:
            return jsonify({"message": "quiz with code "+str(qiid)+" does not exist"}), 404
        if isHost =="true":
            if instance.host_id!=user.user_id:
                return jsonify({"message": "You are not hosting this quiz"}), 404
        else:
            performance_exists = db.session.query(exists().where(db.or_(Performance.u_id == user.user_id, Performance.q_i_id == qiid))).scalar()
            if not performance_exists:
                return jsonify({"message": "You are not in this quiz"}), 404
        returnvalue={}
        match instance.status:
            case "question":
                question = instance.instance_data_json["questions"][instance.curr_q_id]
                nu=datetime.datetime.now()
                advance=nu>instance.nexttime
                delta=instance.nexttime-nu
                timeleft=delta.total_seconds()
                answered=0
                for performance in instance.performances:
                    answered+=int(performance.selected_answer!=-1)
                returnvalue = {
                    "answers": question["answers"],
                    "advance": advance,
                    "status": instance.status,
                    "timeleft": timeleft,
                    "answered": answered,
                    "players": len(instance.performances)
                }
            case "not started":
                returnvalue = {
                    "advance": False,
                    "length":len(instance.instance_data_json["questions"]),
                    "players": [],
                    "status": instance.status,
                    "qtime": instance.question_time,
                    "pqtime": instance.pre_question_time,
                    "mplayers": instance.max_players

                }
                for performance in instance.performances:
                    returnvalue["players"].append(performance.player.username)
            case "question_data":

                question = instance.instance_data_json["questions"][instance.curr_q_id]
                correct = 0
                for i in range(len(question["answers"])):
                    answer = question["answers"][i]
                    if answer == question["correctAnswer"]:
                        correct = i
                        break
                result = ""
                score = 0
                if isHost == 'false':
                    for player in instance.lbdata["users"]:
                        if user.username == player["name"]:
                            if player["answer"] == -1:
                                result = "no answer"
                            elif question["answers"][player["answer"]] == question["correctAnswer"]:
                                result = "correct"
                                score = player["newpoints"]
                            else:
                                result = "incorrect"
                            break
                returnvalue = {
                    "correct": question["correctAnswer"],
                    "lb": instance.lbdata['users'],
                    "advance": False,
                    "status": instance.status,
                    "correctID": correct,
                    "result": result,
                    "score": score,
                }
            case "midlb":
                question = instance.instance_data_json["questions"][instance.curr_q_id]
                correct = 0
                for i in range(len(question["answers"])):
                    answer = question["answers"][i]
                    if answer == question["correctAnswer"]:
                        correct = i
                        break
                result=""
                score=0
                if isHost=='false':
                    for player in instance.lbdata["users"]:
                        if user.username==player["name"]:
                            if player["answer"]==-1:
                                result="no answer"
                            elif question["answers"][player["answer"]]==question["correctAnswer"]:
                                result="correct"
                                score=player["newpoints"]
                            else:
                                result="incorrect"
                            break
                returnvalue = {
                    "correct": question["correctAnswer"],
                    "lb": instance.lbdata['users'],
                    "advance": False,
                    "status": instance.status,
                    "correctID": correct,
                    "result": result,
                    "score": score
                }
            case "endlb": #==podium
                returnvalue = {
                    "lb": instance.lbdata['users'],
                    "advance": False,
                    "status": instance.status
                }
            case "prequestion":
                nu=datetime.datetime.now()
                advance=nu>instance.nexttime
                delta=instance.nexttime-nu
                timeleft=delta.total_seconds()
                question = instance.instance_data_json["questions"][instance.curr_q_id]
                returnvalue = {
                    "question": question["text"],
                    "id": instance.curr_q_id + 1,
                    "advance": advance,
                    "status": instance.status,
                    "length": len(instance.instance_data_json["questions"]),
                    "timeleft": timeleft
                }
        return jsonify(returnvalue), 200

    except Exception as e:
        # Log the error for debugging purposes
        print(f"Error fetching status data: {e}")

        # Return a generic error message to the client
        return jsonify({"message": "Failed to fetch status data", "error": "Internal server error"}), 500

@app.route('/api/update_quiz', methods=['PUT'])
def update_quiz():
    try:
        data = request.get_json()
        print("\n=== Incoming update_quiz payload ===")
        print(data)

        session_id = data.get('session_id')
        quiz_id = data.get('quiz_id')
        quiz_name = data.get('quiz_name')
        is_public = data.get('is_public')
        questions = data.get('questions')

        if not session_id or not quiz_id or not quiz_name or questions is None:
            print("❌ Missing required fields")
            return jsonify({"message": "Missing required fields"}), 400

        not_valid = validate_quiz_name(quiz_name)
        if not_valid:
            print(f"❌ Invalid quiz name: {not_valid}")
            return jsonify({"message": not_valid}), 400

        user = User.query.filter_by(session_id=session_id).first()
        print(f"✅ User found: {user.user_id}")
        if not user:
            print("❌ User not found")
            return jsonify({"message": "User not found"}), 404

        quiz = Quiz.query.filter_by(qz_id=quiz_id).first()

        if not quiz:
            print("❌ Quiz not found")
            return jsonify({"message": "Quiz not found"}), 404

        is_owner = quiz.u_id == user.user_id
        is_collaborator = db.session.query(Collaborator).filter_by(qz_id=quiz_id, u_id=user.user_id).first() is not None

        if not (is_owner or is_collaborator):
            print("❌ Unauthorized: not owner or collaborator")
            return jsonify({"message": "Unauthorized"}), 403

        print(f"✅ Updating quiz: {quiz.qz_id} | Title: {quiz_name} | Public: {is_public}")
        quiz.q_name = quiz_name
        quiz.public = is_public

        # Track new ID generators once
        next_question_id = (db.session.query(func.max(Question.qu_id)).scalar() or 0) + 1
        next_answer_id = (db.session.query(func.max(Answer.a_id)).scalar() or 0) + 1

        for i, q_data in enumerate(questions):
            print(f"\n--- Processing Question {i + 1} ---")
            print(q_data)

            question_id = q_data.get('question_id')

            if question_id:  # Existing question
                print(f"🔁 Existing question: ID {question_id}")
                question = Question.query.filter_by(qu_id=question_id, qz_id=quiz_id).first()
                if not question:
                    print("⚠️ Question not found in DB, skipping...")
                    continue

                question.q_ques = q_data['question_text']

                for ans in question.answers:
                    ans.a_correct = False

                for a_data in q_data['answers']:
                    print(f"➡️ Updating answer ID {a_data['answer_id']}: {a_data['answer_text']}")
                    answer = Answer.query.filter_by(a_id=a_data['answer_id'], qu_id=question.qu_id).first()
                    if answer:
                        answer.a_ans = a_data['answer_text']
                        if a_data['answer_id'] == q_data['correct_answer_id']:
                            answer.a_correct = True
                    else:
                        print(f"⚠️ Answer ID {a_data['answer_id']} not found")

            else:  # New question
                print("➕ Creating new question")
                new_question_id = next_question_id
                next_question_id += 1
                print(f"🆕 Assigned Question ID: {new_question_id}")

                new_question = Question(
                    qu_id=new_question_id,
                    q_ques=q_data['question_text'],
                    qz_id=quiz.qz_id,
                    u_id=quiz.u_id
                )
                db.session.add(new_question)

                for a_data in q_data['answers']:
                    is_correct = a_data['answer_id'] == q_data['correct_answer_id']
                    new_answer = Answer(
                        a_id=next_answer_id,
                        a_ans=a_data['answer_text'],
                        a_correct=is_correct,
                        qu_id=new_question_id,
                        qz_id=quiz.qz_id,
                        u_id=quiz.u_id
                    )
                    db.session.add(new_answer)
                    print(f"🆕 Adding answer ID {next_answer_id} | Correct: {is_correct} | Text: {a_data['answer_text']}")
                    next_answer_id += 1

        db.session.commit()
        print("✅ Quiz update committed successfully.")
        return jsonify({"message": "Quiz updated successfully"}), 200

    except Exception as e:
        print(f"❌ Error during update_quiz: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to update quiz"}), 500


    except Exception as e:
        print(f"❌ Error during update_quiz: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to update quiz"}), 500

@app.route('/api/delete_question/<int:question_id>', methods=['DELETE'])
def delete_question(question_id):
    try:
        # Find the question
        question = Question.query.get(question_id)
        if not question:
            return jsonify({"message": "Question not found"}), 404

        # Optional: delete related answers if cascade isn't set
        for answer in question.answers:
            db.session.delete(answer)

        db.session.delete(question)
        db.session.commit()

        return jsonify({"message": "Question deleted successfully"}), 200

    except Exception as e:
        print(f"Error deleting question: {e}")
        db.session.rollback()
        return jsonify({"message": "Failed to delete question"}), 500##################

@app.route('/api/keep_quizzes_delete', methods=['DELETE'])
def keep_quizzes_delete():
    try:
        session_id = request.args.get('session_id')
        if not session_id:
            return jsonify({"message": "Session ID is missing"}), 400

        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session ID"}), 404

        # 1. Generate unique DeletedUser_XXXXXXXX username
        def generate_unique_username():
            while True:
                rand_str = ''.join(random.choices(string.digits, k=8))
                new_username = f"DeletedUser_{rand_str}"
                if not User.query.filter_by(username=new_username).first():
                    return new_username

        # 2. Generate random email and password
        random_email = f"{''.join(random.choices(string.ascii_letters + string.digits, k=12))}@deleted.com"
        random_password = ''.join(random.choices(string.ascii_letters + string.digits + "!@#$%^&*", k=16))

        # 3. Anonymize user
        user.username = generate_unique_username()
        user.email = random_email
        user.password = random_password
        user.session_id = None  # Invalidate session

        # 4. Delete associated (but not quiz-related) data
        Statistics.query.filter_by(u_id=user.user_id).delete()
        User_Settings.query.filter_by(u_set_id=user.user_id).delete()
        Collaborator.query.filter_by(u_id=user.user_id).delete()

        db.session.commit()

        return jsonify({"message": "User anonymized and account deactivated, quizzes retained"}), 200

    except Exception as e:
        db.session.rollback()
        print(f"Error during anonymized delete: {e}")
        return jsonify({"message": "Failed to anonymize user", "error": str(e)}), 500

@app.route('/api/search_users', methods=['GET'])
def search_users():
    try:
        query = request.args.get('query', '').strip()
        session_id = request.args.get('session_id', '').strip()
        quiz_id = request.args.get('quiz_id', '').strip()
        exclude_ids_str = request.args.get('exclude_ids', '').strip()

        # Parse quiz_id
        if quiz_id:
            try:
                quiz_id = int(quiz_id)
            except ValueError:
                return jsonify({"message": "Invalid quiz_id format"}), 400
        else:
            quiz_id = None

        # Parse exclude_ids passed from frontend
        exclude_ids = set()
        if exclude_ids_str:
            try:
                exclude_ids = {int(uid) for uid in exclude_ids_str.split(',') if uid}
            except ValueError:
                return jsonify({"message": "Invalid exclude_ids format"}), 400

        print(f"Received query: '{query}', session_id: '{session_id}', quiz_id: '{quiz_id}', exclude_ids from frontend: {exclude_ids}")

        if not query:
            return jsonify({"message": "Missing query parameter"}), 400
        if not session_id:
            return jsonify({"message": "Missing session_id"}), 400

        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            return jsonify({"message": "Invalid session"}), 401

        current_user_id = user.user_id
        exclude_ids.add(current_user_id)

        if quiz_id:
            quiz = Quiz.query.filter_by(qz_id=quiz_id).first()
            if not quiz:
                return jsonify({"message": "Quiz not found"}), 404

            owner_id = quiz.u_id
            collaborator_ids = db.session.query(Collaborator.u_id).filter_by(qz_id=quiz_id).all()
            collaborator_ids = {uid for (uid,) in collaborator_ids}

            exclude_ids.update({owner_id})
            exclude_ids.update(collaborator_ids)

            print(f"Excluding user IDs due to quiz: {exclude_ids}")
        else:
            print(f"Excluding user IDs (no quiz): {exclude_ids}")

        # Final query
        users = User.query.filter(
            User.username.ilike(f"{query}%"),
            ~User.user_id.in_(exclude_ids),
            ~User.username.ilike("DeletedUser%")  # Exclude usernames starting with "DeletedUser"
        ).order_by(User.username.asc()).limit(10).all()

        result = [{"user_id": u.user_id, "username": u.username} for u in users]
        return jsonify(result), 200

    except Exception as e:
        print(f"Error in /api/search_users: {e}")
        return jsonify({"message": "Internal server error", "error": str(e)}), 500


@app.route('/api/add_collaborators', methods=['POST'])
def add_collaborators():
    try:
        data = request.get_json()
        quiz_id = data.get("quiz_id")
        user_ids = data.get("user_ids")  # list of ints
        session_id = data.get("session_id")  # list of ints
        if not session_id:
            return jsonify({"message": "Missing session_id"}), 400

        sender = User.query.filter_by(session_id=session_id).first()
        if not sender:
            return jsonify({"message": "Invalid session"}), 401
        isCollaborator = Collaborator.query.filter_by(u_id=sender.user_id, qz_id=quiz_id).first()

        if not quiz_id or not isinstance(user_ids, list) or not all(isinstance(uid, int) for uid in user_ids):
            return jsonify({"message": "quiz_id must be provided and user_ids must be a list of integers"}), 400

        print(f"[ADD COLLABORATORS] quiz_id: {quiz_id}")
        print(f"[ADD COLLABORATORS] user_ids: {user_ids}")

        quiz = Quiz.query.filter_by(qz_id=quiz_id).first()
        if not quiz:
            return jsonify({"message": f"Quiz with ID {quiz_id} not found."}), 404
        if not isCollaborator:
            if not quiz.u_id==sender.user_id:
                return jsonify({"message": "You do not have permission to add collaborators to this quiz!"}), 401

        added = []
        time = datetime.datetime.now()
        Verification.query.filter(Verification.exp_date < time).delete(synchronize_session=False)
        db.session.commit()
        for uid in user_ids:
            user = User.query.filter_by(user_id=uid).first()
            if not user:
                print(f"[ADD COLLABORATORS] Skipping: user {uid} not found.")
                continue

            existing = Collaborator.query.filter_by(u_id=uid, qz_id=quiz_id).first()
            if existing:
                print(f"[ADD COLLABORATORS] Skipping: user {uid} already a collaborator.")
                continue
            skip=False
            for verification in Verification.query.filter_by(type="collab").all():
                if verification.info.get("recipid")==uid and verification.info.get("quiz_id")==quiz_id:
                    print(f"[ADD COLLABORATORS] Skipping: user {uid} already invited.")
                    skip=True
                    break
            if skip:
                continue
            settings = User_Settings.query.filter_by(u_set_id=uid).first()
            match settings.invites:
                case 0:
                    skip=True
                case 1:
                    skip = db.session.query(
                        exists().where(
                            db.or_(
                                db.and_(Friend.user_id == sender.user_id, Friend.friend_id == uid),
                                db.and_(Friend.user_id == uid, Friend.friend_id == sender.user_id)
                            )
                        )
                    ).scalar()
            if skip:
                continue
            code = random.randint(111111, 999999)
            while db.session.query(exists().where(Verification.code == code)).scalar():
                code = random.randint(111111, 999999)

            newjson={
                "sender": sender.username,
                "recipient": user.username,
                "sendid": sender.user_id,
                "recipid": user.user_id,
                "quiz_id": quiz_id,
                "type": "viewer"
            }
            verification = Verification(
                code=code,
                type="collab",
                exp_date=datetime.datetime.now() + timedelta(hours=24),
                info=newjson
            )
            db.session.add(verification)
            db.session.commit()
            msg = Message(
                subject="Collaboration invite",
                recipients=[user.email],
            )
            msg.html = (
                "<div style='font-family: Arial, sans-serif; color: #333;'>"
                f"<h1 style='color: #4A90E2;'>Hi {user.username}!</h1>"
                f"<p>{sender.username} has invited you to collaborate on their quiz \"{quiz.q_name}\"</p>"
                f"<p>To accept, <a href='http://team9.ua-ppdb.me/confirm/{code}' style='color: #4A90E2;'>follow this link</a></p>"
                f"<p>This link expires in 24 hours</p>"
                "<p>— The Kahootn't Team</p>"
                "</div>"
            )
            try:
                mail.send(msg)
            except Exception:
                return jsonify({"message": "e-mail failed"}), 500

            '''
            new_collab = Collaborator(u_id=uid, qz_id=quiz_id)
            db.session.add(new_collab)

            # Default role to "viewer"
            db.session.add(CollaboratorRole(qz_id=quiz_id, u_id=uid, role="viewer"))
            '''
            added.append(uid)

        db.session.commit()

        return jsonify({
            "message": f"Added {len(added)} new collaborators with default role 'viewer'.",
            "added_user_ids": added
        }), 200

    except Exception as e:
        db.session.rollback()
        print(f"[ADD COLLABORATORS] Error: {e}")
        return jsonify({"message": "Internal server error", "error": str(e)}), 500


@app.route('/api/update_collaborator_role', methods=['POST'])
def update_collaborator_role():
    try:
        data = request.get_json()
        quiz_id = data.get("quiz_id")
        user_id = data.get("user_id")
        role = data.get("role")

        if not quiz_id or not user_id or role not in ["viewer", "editor"]:
            return jsonify({"message": "quiz_id, user_id and valid role are required."}), 400

        # Check collaborator exists
        collab = Collaborator.query.filter_by(u_id=user_id, qz_id=quiz_id).first()
        if not collab:
            return jsonify({"message": "Collaborator does not exist."}), 404

        # Update or insert role
        role_entry = CollaboratorRole.query.filter_by(u_id=user_id, qz_id=quiz_id).first()
        if role_entry:
            role_entry.role = role
            print(f"[UPDATE COLLABORATOR] Updated user {user_id} to role '{role}'")
        else:
            db.session.add(CollaboratorRole(u_id=user_id, qz_id=quiz_id, role=role))
            print(f"[UPDATE COLLABORATOR] Added role '{role}' for user {user_id}")

        db.session.commit()
        return jsonify({"message": "Role updated successfully."}), 200

    except Exception as e:
        db.session.rollback()
        print(f"[UPDATE COLLABORATOR] Error: {e}")
        return jsonify({"message": "Internal server error", "error": str(e)}), 500
@app.route('/api/get_collaborators', methods=['GET'])
def get_collaborators():
    try:
        quiz_id = request.args.get('quiz_id')
        if not quiz_id:
            return jsonify({"message": "Missing quiz_id parameter"}), 400

        # Join Collaborator and CollaboratorRole to get roles too
        collaborators = db.session.query(Collaborator, CollaboratorRole).\
            outerjoin(CollaboratorRole,
                (Collaborator.u_id == CollaboratorRole.u_id) &
                (Collaborator.qz_id == CollaboratorRole.qz_id)
            ).\
            filter(Collaborator.qz_id == quiz_id).all()

        result = []
        for collab, role in collaborators:
            result.append({
                "user_id": collab.u_id,
                "username": collab.user.username,
                "role": role.role if role else "editor"  # Default if missing
            })
        for verification in Verification.query.filter_by(type="collab").all():
            if verification.info.get("quiz_id")==int(quiz_id):
                result.append({
                    "user_id": verification.info.get("recipid"),
                    "username":verification.info.get("recipient"),
                    "role": "invited"
                })

        print(f"[GET COLLABORATORS] Quiz ID {quiz_id}: Found {len(result)} collaborators")
        return jsonify(result), 200

    except Exception as e:
        print(f"[GET COLLABORATORS] Error: {e}")
        db.session.rollback()
        return jsonify({"message": "Internal server error", "error": str(e)}), 500



@app.route('/api/remove_collaborator', methods=['POST'])
def remove_collaborator():
    try:
        collaborator_id = request.json.get('collaborator_id')
        quiz_id = request.json.get('quiz_id')
        session_id = request.json.get('session_id', '').strip()

        print(f"Received request: collaborator_id={collaborator_id}, quiz_id={quiz_id}, session_id={session_id}")

        if not collaborator_id or not quiz_id or not session_id:
            return jsonify({"message": "Missing parameters"}), 400

        # Validate session
        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            print("Invalid session")
            return jsonify({"message": "Invalid session"}), 401

        current_user_id = user.user_id

        # Check quiz ownership
        quiz = Quiz.query.filter_by(qz_id=quiz_id).first()
        if not quiz:
            return jsonify({"message": "Quiz not found"}), 404

        is_owner = quiz.u_id == current_user_id
        is_self = current_user_id == collaborator_id

        if not is_owner and not is_self:
            print("Permission denied: not owner and not removing self")
            return jsonify({"message": "You can only remove yourself from a quiz you don't own"}), 403

        # Attempt to remove the collaborator
        # Attempt to remove the collaborator
        collaborator = Collaborator.query.filter_by(u_id=collaborator_id, qz_id=quiz_id).first()
        if not collaborator:
            print("Collaborator not found")
            return jsonify({"message": "Collaborator not found in this quiz"}), 404

        # Remove both collaborator and their role
        db.session.delete(collaborator)

        role_entry = CollaboratorRole.query.filter_by(u_id=collaborator_id, qz_id=quiz_id).first()
        if role_entry:
            db.session.delete(role_entry)

        db.session.commit()

        print(f"✅ Successfully removed collaborator {collaborator_id} from quiz {quiz_id}")

        # Check if quiz has any collaborators left
        remaining_collaborators = Collaborator.query.filter_by(qz_id=quiz_id).count()

        if remaining_collaborators == 0:
            # Get the quiz owner
            quiz_owner = User.query.filter_by(user_id=quiz.u_id).first()
            if quiz_owner and quiz_owner.username.startswith("DeletedUser"):
                print(f"Deleting quiz {quiz_id} because owner is '{quiz_owner.username}' and no collaborators remain.")
                db.session.delete(quiz)
                db.session.commit()

        return jsonify({"message": "Collaborator removed successfully"}), 200

    except Exception as e:
        print(f"❌ Error in /api/remove_collaborator: {e}")
        db.session.rollback()
        return jsonify({"message": "Internal server error", "error": str(e)}), 500


@app.route('/api/get_collaborating_quizzes', methods=['GET'])
def get_collaborating_quizzes():
    session_id = request.args.get("session_id")
    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify([]), 403

    collaborations = db.session.query(Collaborator, CollaboratorRole).outerjoin(
        CollaboratorRole,
        (Collaborator.u_id == CollaboratorRole.u_id) &
        (Collaborator.qz_id == CollaboratorRole.qz_id)
    ).filter(Collaborator.u_id == user.user_id).all()

    result = []
    for collab, role in collaborations:
        quiz = Quiz.query.filter_by(qz_id=collab.qz_id).first()
        if not quiz:
            continue
        questions = Question.query.filter_by(qz_id=quiz.qz_id).all()
        quiz_data = {
            "quiz_id": quiz.qz_id,
            "quiz_name": quiz.q_name,
            "isPublic": quiz.public,
            "role": role.role if role else "viewer",  # important!
            "questions": []
        }

        for question in questions:
            answers = Answer.query.filter_by(qu_id=question.qu_id).all()
            correct = next((a.a_ans for a in answers if a.a_correct), "")
            quiz_data["questions"].append({
                "question_id": question.qu_id,
                "question_text": question.q_ques,
                "correctAnswer": correct,
                "answers": [
                    {"answer_id": a.a_id, "answer_text": a.a_ans} for a in answers
                ]
            })

        result.append(quiz_data)

    return jsonify(result), 200

@app.route('/api/check_collab_permissions', methods=['GET'])
def check_collab_permissions():
    try:
        session_id = request.args.get('session_id')
        quiz_id_raw = request.args.get('quiz_id')

        print(f"[check_collab_permissions] Raw input → session_id: {session_id}, quiz_id: {quiz_id_raw}")

        if not session_id or not quiz_id_raw:
            print("[check_collab_permissions] ❌ Missing session_id or quiz_id")
            return jsonify({"message": "Missing session_id or quiz_id"}), 400

        try:
            quiz_id = int(quiz_id_raw)
        except ValueError:
            print(f"[check_collab_permissions] ❌ quiz_id is not a valid int: {quiz_id_raw}")
            return jsonify({"message": "Invalid quiz_id"}), 400

        user = User.query.filter_by(session_id=session_id).first()
        if not user:
            print(f"[check_collab_permissions] ❌ No user found with session_id={session_id}")
            return jsonify({"message": "Invalid session ID"}), 403

        print(f"[check_collab_permissions] ✅ Found user {user.username} (user_id={user.user_id})")

        quiz = Quiz.query.filter_by(qz_id=quiz_id).first()
        if not quiz:
            print(f"[check_collab_permissions] ❌ No quiz found with ID={quiz_id}")
            return jsonify({"message": "Quiz not found"}), 404

        print(f"[check_collab_permissions] ✅ Quiz '{quiz.q_name}' found, owned by user_id={quiz.u_id}")

        # Owner always has editor access
        if quiz.u_id == user.user_id:
            print("[check_collab_permissions] ✅ User is the owner — granting editor access")
            return jsonify({
                "role": "owner",
                "editable": True,
                "has_access": True
            }), 200

        # Check collaborator
        collab = Collaborator.query.filter_by(u_id=user.user_id, qz_id=quiz_id).first()
        if not collab:
            print(f"[check_collab_permissions] ❌ User {user.user_id} is NOT a collaborator on quiz {quiz_id}")
            return jsonify({
                "role": "none",
                "editable": False,
                "has_access": False
            }), 200

        print(f"[check_collab_permissions] ✅ User is a collaborator")

        role_entry = CollaboratorRole.query.filter_by(u_id=user.user_id, qz_id=quiz_id).first()
        role = role_entry.role if role_entry else "viewer"
        print(f"[check_collab_permissions] ℹ️ Collaborator role is '{role}'")

        return jsonify({
            "role": role,
            "editable": role == "editor",
            "has_access": True
        }), 200

    except Exception as e:
        print(f"[check_collab_permissions] ❌ Exception occurred: {e}")
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

@app.route('/api/send_friend_request', methods=['POST'])
def send_friend_request():
    data = request.json
    session_id = data.get("session_id")
    to_user_id = data.get("to_user_id")

    sender = User.query.filter_by(session_id=session_id).first()
    if not sender:
        return jsonify({"error": "Invalid session"}), 401

    if sender.user_id == to_user_id:
        return jsonify({"error": "Cannot send request to yourself"}), 400

    # Check if already friends
    existing_friend = Friend.query.filter_by(user_id=sender.user_id, friend_id=to_user_id).first()
    if existing_friend:
        return jsonify({"error": "Already friends"}), 400

    # Check for existing request
    existing_request = FriendRequest.query.filter(
        or_(
            and_(FriendRequest.from_user_id == sender.user_id, FriendRequest.to_user_id == to_user_id),
            and_(FriendRequest.from_user_id == to_user_id, FriendRequest.to_user_id == sender.user_id),
        )
    ).first()
    if existing_request:
        return jsonify({"error": "Request already exists"}), 400

    new_request = FriendRequest(
        from_user_id=sender.user_id,
        to_user_id=to_user_id,
        status="pending"
    )
    db.session.add(new_request)
    db.session.commit()

    return jsonify({"message": "Request sent"}), 200

@app.route('/api/friend_requests', methods=['GET'])
def get_friend_requests():
    session_id = request.args.get("session_id")
    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify({"error": "Invalid session"}), 401

    incoming = FriendRequest.query.filter_by(to_user_id=user.user_id, status="pending").all()
    outgoing = FriendRequest.query.filter_by(from_user_id=user.user_id, status="pending").all()

    return jsonify({
        "incoming": [
            {"user_id": req.from_user_id, "username": db.session.get(User, req.from_user_id).username}
            for req in incoming
        ],
        "outgoing": [
            {"user_id": req.to_user_id, "username": db.session.get(User, req.to_user_id).username}
            for req in outgoing
        ]
    })

@app.route('/api/respond_friend_request', methods=['POST'])
def respond_friend_request():
    data = request.json
    session_id = data.get("session_id")
    from_user_id = data.get("from_user_id")
    action = data.get("action")  # "accept" or "reject"

    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify({"error": "Invalid session"}), 401

    friend_request = FriendRequest.query.filter_by(
        from_user_id=from_user_id, to_user_id=user.user_id, status="pending"
    ).first()

    if not friend_request:
        return jsonify({"error": "Request not found"}), 404

    if action == "accept":
        db.session.add(Friend(user_id=user.user_id, friend_id=from_user_id))
        db.session.add(Friend(user_id=from_user_id, friend_id=user.user_id))
    # For both accept or reject, delete the request
    db.session.delete(friend_request)

    db.session.commit()
    return jsonify({"message": f"Request {action}ed"}), 200


@app.route('/api/friends', methods=['GET'])
def get_friends():
    session_id = request.args.get("session_id")
    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify({"error": "Invalid session"}), 401

    now = datetime.datetime.now(datetime.timezone.utc)
    timeout = timedelta(minutes=3)  # 3 minutes timeout

    friends = Friend.query.filter_by(user_id=user.user_id).all()
    result = []
    for f in friends:
        friend_user = db.session.get(User, f.friend_id)

        is_recent = (
            friend_user.last_seen and
            (now - friend_user.last_seen) <= timeout
        )
        is_online = friend_user.is_online and is_recent

        result.append({
            "user_id": friend_user.user_id,
            "username": friend_user.username,
            "is_online": is_online
        })

    return jsonify({"friends": result})



@app.route('/api/cancel_friend_request', methods=['POST'])
def cancel_friend_request():
    data = request.json
    session_id = data.get("session_id")
    other_user_id = data.get("to_user_id")

    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify({"error": "Invalid session"}), 401

    # Try both directions (sent or received)
    request_to_cancel = FriendRequest.query.filter(
        FriendRequest.status == "pending",
        (
            (FriendRequest.from_user_id == user.user_id) & (FriendRequest.to_user_id == other_user_id)
        ) | (
            (FriendRequest.from_user_id == other_user_id) & (FriendRequest.to_user_id == user.user_id)
        )
    ).first()

    if not request_to_cancel:
        return jsonify({"error": "Friend request not found"}), 404

    db.session.delete(request_to_cancel)
    db.session.commit()
    return jsonify({"message": "Friend request canceled"}), 200

@app.route('/api/remove_friend', methods=['POST'])
def remove_friend():
    data = request.get_json()
    session_id = data.get("session_id")
    friend_id = data.get("friend_id")

    user = User.query.filter_by(session_id=session_id).first()
    if not user:
        return jsonify({"error": "Invalid session"}), 401

    # Remove both directions of friendship
    Friend.query.filter_by(user_id=user.user_id, friend_id=friend_id).delete()
    Friend.query.filter_by(user_id=friend_id, friend_id=user.user_id).delete()
    db.session.commit()

    return jsonify({"message": "Friend removed"}), 200
@app.route('/api/get_active_instance', methods=['GET'])
def get_active_instance():
    user_id = request.args.get("user_id")
    instance = Instance.query.filter(
        (Instance.host_id == user_id) |
        (Instance.performances.any(Performance.u_id == user_id)),
        Instance.status != "finished"
    ).first()

    if not instance:
        return jsonify({"message": "No active instance"}), 404

    return jsonify({
        "instance_id": instance.q_i_id,
        "status": instance.status,
        "host_id": instance.host_id
    }), 200

@app.before_request
def update_user_activity():
    session_id = request.args.get("session_id") or (request.get_json().get("session_id") if request.is_json else None)
    if session_id:
        user = User.query.filter_by(session_id=session_id).first()
        if user:
            user.is_online = True
            user.last_seen = datetime.datetime.now(datetime.timezone.utc)  # timezone-aware
            db.session.commit()
@app.route("/api/verify_user_email", methods=["POST"])
def verify_user_email():
    data = request.get_json()
    username = data.get("username", "").strip().lower()
    email = data.get("email", "").strip().lower()

    if not username or not email:
        return jsonify({"message": "Missing username or email."}), 400

    user = db.session.query(User).filter(
        func.lower(User.username) == username,
        func.lower(User.email) == email
    ).first()

    if user:
        return jsonify({"message": "User verified."}), 200
    else:
        return jsonify({"message": "No user matches that username and email."}), 404

@app.route("/api/add_favorite", methods=["POST"])
def add_favorite():
    data = request.get_json()
    session_id = data.get("session_id")
    quiz = data.get("qz_id")
    user = User.query.filter_by(session_id=session_id).first()
    user_id = user.user_id


    # Check if the quiz is already in favorites
    existing_favorite = Favorites.query.filter_by(u_id=user_id, qz_id=quiz).first()
    if existing_favorite:
        Favorites.query.filter_by(u_id=user_id, qz_id=quiz).delete()
        db.session.commit()
        return jsonify({
            "success": True,
            "message": "Removed quiz from favorites"
        }), 400

    # Check the amount of favorites
    try:
        favorite_count = Favorites.query.filter_by(u_id=user_id).count()

        if favorite_count >= 10:
            return jsonify({
                "success": False,
                "message": "You can only add up to 10 favorites"
        }), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": f"Error adding favorite: {str(e)}"
        }), 500



    # Add the new favorite
    try:
        new_favorite = Favorites(u_id=user_id, qz_id=quiz)
        db.session.add(new_favorite)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Quiz added to favorites"
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": f"Error adding favorite: {str(e)}"
        }), 500

@app.route("/api/get_favorites", methods=["GET"])
def get_favorites():
    # For GET requests, use request.args instead of request.get_json()
    session_id = request.args.get('session_id')
    print(f"Session ID received: {session_id}")
    user = User.query.filter_by(session_id=session_id).first()
    print(f"User found: {user}")
    user_id = user.user_id

    if not user:
        return jsonify({
            "success": False,
            "message": "Missing user ID parameter"
        }), 400

    try:
        favorites = db.session.query(Quiz).join(
            Favorites, Quiz.qz_id == Favorites.qz_id
        ).filter(
            Favorites.u_id == user_id
        ).all()

        result = []

        for quiz in favorites:
            quiz_data = {
                'id': quiz.qz_id,
                'name': quiz.q_name,
                'isPublic': quiz.public,
                'isOwner': (quiz.u_id == user_id),
                'creator': quiz.user.username if quiz.user else "Unknown",
                'questions': []
            }

            for question in quiz.questions:
                answers = [answer.a_ans for answer in question.answers]
                correct_answer = next(
                    (answer.a_ans for answer in question.answers if answer.a_correct),
                    None
                )

                quiz_data['questions'].append({
                    'text': question.q_ques,
                    'answers': answers,
                    'correctAnswer': correct_answer
                })

            result.append(quiz_data)

        return jsonify(result), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error retrieving favorites: {str(e)}"
        }), 500


##################
# RUN DEV SERVER #
if __name__ == "__main__":
    print("Starting development server...")
    with app.app_context():
        # db.drop_all()
        load_sql()  # Optional - if you're loading from an SQL schema
        db.create_all()  # Create database tables

        # 🔥 Drop all quiz instances and related performances
        print("🧹 Clearing quiz instances and performances...")
        Performance.query.delete()
        Instance.query.delete()
        #Verification.query.delete()
        db.session.commit()
        print("✅ All instances and performances deleted.")

        print("\n🧑‍💻 Users:")
        for user in User.query.all():
            print(user.username, user.user_id, user.email, user.password)

        print("\n📚 Quizzes:")
        for quiz in Quiz.query.all():
            print(quiz.q_name, quiz.qz_id, quiz.u_id)

        print("\n❓ Questions:")

    app.run(HOST, debug=DEBUG)
