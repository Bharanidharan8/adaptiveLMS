-- 1. Users & Roles (RBAC)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('STUDENT', 'EDUCATOR', 'SME', 'REGIONAL_MANAGER')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Batches & Enrollments (For Educator & Regional Manager views)
CREATE TABLE batches (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    region VARCHAR(100),
    educator_id INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE batch_students (
    batch_id INT REFERENCES batches(id) ON DELETE CASCADE,
    student_id INT REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (batch_id, student_id)
);

-- 3. Courses & Lab Problems (Created/Approved by SME)
CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    sme_id INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE lab_problems (
    id SERIAL PRIMARY KEY,
    course_id INT REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    topic_tag VARCHAR(100) NOT NULL, -- e.g., 'Python Loops', 'Java OOP'
    problem_statement TEXT NOT NULL,
    starter_code TEXT,
    language VARCHAR(30) NOT NULL,   -- 'PYTHON', 'JAVA', 'SQL'
    difficulty VARCHAR(20) DEFAULT 'MEDIUM' CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Student Code Submissions
CREATE TABLE submissions (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES users(id) ON DELETE CASCADE,
    lab_id INT REFERENCES lab_problems(id) ON DELETE CASCADE,
    submitted_code TEXT NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'ERROR')),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. 3-Stage Diagnostic Error Events (Your Unique Feature!)
CREATE TABLE error_diagnostic_events (
    id SERIAL PRIMARY KEY,
    submission_id INT REFERENCES submissions(id) ON DELETE CASCADE,
    student_id INT REFERENCES users(id) ON DELETE CASCADE,
    lab_id INT REFERENCES lab_problems(id) ON DELETE CASCADE,
    stage_reached INT NOT NULL CHECK (stage_reached IN (1, 2, 3)),
    error_category VARCHAR(30) CHECK (error_category IN ('SILLY_TYPO', 'SYNTAX', 'LOGICAL', 'RUNTIME')),
    closeness_score INT,             -- e.g., 95 for missing colon/semicolon
    mcq_passed BOOLEAN,              -- Used in Stage 2
    used_fix_all BOOLEAN DEFAULT FALSE, -- True if Stage 3 reached
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Escalation Alerts (To Educator / SME when Stage 3 is hit)
CREATE TABLE escalation_alerts (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES users(id) ON DELETE CASCADE,
    lab_id INT REFERENCES lab_problems(id) ON DELETE CASCADE,
    topic_tag VARCHAR(100) NOT NULL,
    recipient_role VARCHAR(30) NOT NULL CHECK (recipient_role IN ('EDUCATOR', 'SME')),
    message TEXT NOT NULL,
    is_resolved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);