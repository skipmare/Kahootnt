CREATE TABLE IF NOT EXISTS users (
    user_id BIGSERIAL PRIMARY KEY,            -- Unique user identifier
    username VARCHAR(255) NOT NULL UNIQUE,    -- User's username
    password VARCHAR(255) NOT NULL,           -- Hashed password
    email VARCHAR(255) NOT NULL UNIQUE,       -- Unique email
    session_id VARCHAR(255) UNIQUE,           -- Session tracking
    is_online BOOLEAN DEFAULT FALSE,          -- Online status
    last_seen TIMESTAMPTZ                     -- Last activity timestamp (timezone-aware)
);

CREATE TABLE IF NOT EXISTS password_reset_log (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS quizzes (
    q_name varchar(255) NOT NULL,
    qz_id BIGSERIAL PRIMARY KEY,
    u_id bigint NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE, -- Referencing user_id instead of username
    q_desc varchar(255),
    public boolean NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
    qu_id BIGSERIAL PRIMARY KEY,
    u_id bigint NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    qz_id bigint NOT NULL REFERENCES quizzes(qz_id) ON DELETE CASCADE ON UPDATE CASCADE,
    q_desc varchar(255),
    q_ques varchar(255)
);

CREATE TABLE IF NOT EXISTS answers (
    a_id BIGSERIAL PRIMARY KEY,
    qz_id bigint NOT NULL,
    qu_id bigint NOT NULL,
    u_id bigint NOT NULL,
    a_ans varchar(255),
    a_correct boolean NOT NULL,
    FOREIGN KEY (qu_id) REFERENCES questions(qu_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (qz_id) REFERENCES quizzes(qz_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (u_id) REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS statistics (
    u_id bigint NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE, -- Referencing user_id
    correct_answers bigint NOT NULL,
    quizzes_won bigint NOT NULL,
    quizzes_played bigint NOT NULL,
    PRIMARY KEY (u_id)
);

CREATE TABLE IF NOT EXISTS user_settings (
    u_set_id bigint NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE, -- Referencing user_id
    twofa boolean NOT NULL DEFAULT FALSE,
    invites INT NOT NULL DEFAULT 1,
    PRIMARY KEY (u_set_id)
);

CREATE TABLE IF NOT EXISTS collaborators (
    u_id bigint NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    qz_id bigint NOT NULL REFERENCES quizzes(qz_id) ON DELETE CASCADE ON UPDATE CASCADE,
    PRIMARY KEY (u_id, qz_id)
);

CREATE TABLE IF NOT EXISTS collaborator_roles (
    u_id bigint NOT NULL,
    qz_id bigint NOT NULL,
    role varchar(50) NOT NULL CHECK (role IN ('viewer', 'editor')),
    PRIMARY KEY (u_id, qz_id),
    FOREIGN KEY (u_id, qz_id) REFERENCES collaborators(u_id, qz_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_instances (
    q_i_id bigint PRIMARY KEY,
    qz_id bigint NOT NULL REFERENCES quizzes(qz_id),
    curr_q_id bigint NOT NULL,
    host_id bigint NOT NULL REFERENCES users(user_id),
    max_players INT NOT NULL,
    question_time INT NOT NULL,
    pre_question_time INT NOT NULL,
    instance_data_json JSON NOT NULL,
    status varchar(255) NOT NULL,
    nexttime TIMESTAMP,
    lbdata JSON
);

CREATE TABLE IF NOT EXISTS quiz_performances (
    q_i_id bigint NOT NULL REFERENCES quiz_instances(q_i_id),
    score INT NOT NULL,
    correct_answers INT NOT NULL,
    u_id bigint NOT NULL REFERENCES users(user_id),
    selected_answer INT NOT NULL,
    recent_answer TIMESTAMP,
    PRIMARY KEY (q_i_id, u_id)
);

CREATE TABLE IF NOT EXISTS verifications (
    code bigint PRIMARY KEY,
    type varchar(255) NOT NULL,
    exp_date TIMESTAMP,
    info JSON
);

CREATE TABLE IF NOT EXISTS favorites (
    u_id bigint NOT NULL REFERENCES users(user_id) ON DELETE CASCADE ON UPDATE CASCADE,
    qz_id bigint NOT NULL REFERENCES quizzes(qz_id) ON DELETE CASCADE ON UPDATE CASCADE,
    PRIMARY KEY (u_id, qz_id)
);