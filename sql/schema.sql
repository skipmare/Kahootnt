CREATE TABLE IF NOT EXISTS "users" (
    username varchar(255) NOT NULL UNIQUE,
    password varchar(255) NOT NULL,
    email varchar(255) NOT NULL UNIQUE,
    PRIMARY KEY ("username")
    );

CREATE TABLE IF NOT EXISTS "quizzes" (
    q_name varchar(255) NOT NULL,
    qz_id bigint NOT NULL,
    u_id varchar(255) NOT NULL REFERENCES users(username) ON DELETE CASCADE ON UPDATE CASCADE,
    q_desc varchar(255),
    public boolean NOT NULL,
    PRIMARY KEY (qz_id, u_id)
    );

CREATE TABLE IF NOT EXISTS "questions" (
    qu_id bigint NOT NULL,
    u_id varchar(255) NOT NULL REFERENCES quizzes(u_id) ON DELETE CASCADE ON UPDATE CASCADE,
    qz_id bigint NOT NULL REFERENCES quizzes(qz_id) ON DELETE CASCADE ON UPDATE CASCADE,
    q_desc varchar(255),
    q_ques varchar(255),
    PRIMARY KEY (qu_id, qz_id, u_id)
    );

CREATE TABLE IF NOT EXISTS "Answers" (
     a_id bigint NOT NULL,
     qz_id bigint NOT NULL,
     qu_id bigint NOT NULL,
     u_id varchar(255) NOT NULL,
     a_ans varchar(255),
     a_correct boolean NOT NULL,
     PRIMARY KEY (a_id, qu_id, qz_id, u_id),
     FOREIGN KEY (qu_id, qz_id, u_id)
         REFERENCES questions(qu_id, qz_id, u_id) ON DELETE CASCADE ON UPDATE CASCADE
    );

CREATE TABLE IF NOT EXISTS "statistics" (
    u_id varchar(255) NOT NULL UNIQUE REFERENCES users(username) ON DELETE CASCADE ON UPDATE CASCADE,
    corect_answers bigint NOT NULL,
    quizzes_won bigint NOT NULL,
    quizzes_played bigint NOT NULL,
    PRIMARY KEY (u_id)
    );

CREATE TABLE IF NOT EXISTS "user_settings" (
    u_set_id varchar(255) NOT NULL UNIQUE REFERENCES users(username) ON DELETE CASCADE ON UPDATE CASCADE,
    theme boolean NOT NULL,
    PRIMARY KEY (u_set_id)
    );

CREATE TABLE IF NOT EXISTS "collaborators" (
    u_id varchar(255) NOT NULL,
    qz_id bigint NOT NULL,
    constraint qz_id FOREIGN KEY (qz_id, u_id) REFERENCES quizzes(qz_id, u_id) ON DELETE CASCADE ON UPDATE CASCADE,
    PRIMARY KEY (u_id, qz_id)
    );
