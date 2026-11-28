-- ============================================================================
-- Design Forge — Core Relational Database Schema (MySQL)
-- ============================================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS design_forge
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE design_forge;

-- ----------------------------------------------------------------------------
-- 0. Users Table
-- Stores registered user accounts with secure password hashes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 1. Problems Table
-- Stores curated Low-Level Design (LLD) practice problems
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS problems (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
  category VARCHAR(100) NOT NULL DEFAULT 'OBJECT_ORIENTED_DESIGN',
  requirements JSON NOT NULL,
  constraints JSON NOT NULL,
  evaluation_rubrics JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_problem_slug (slug),
  INDEX idx_problem_difficulty (difficulty)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Attempts Table
-- Tracks a learner's progression and attempt lifecycle for a specific problem
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attempts (
  id VARCHAR(64) PRIMARY KEY,
  problem_id VARCHAR(64) NOT NULL,
  learner_id VARCHAR(100) NOT NULL,
  user_id VARCHAR(64) NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  status ENUM('STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EVALUATING', 'COMPLETED', 'ABANDONED') NOT NULL DEFAULT 'STARTED',
  draft_content JSON NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE,
  INDEX idx_learner_attempts (learner_id, problem_id),
  INDEX idx_attempt_status (status),
  INDEX idx_attempts_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Submissions Table
-- Stores candidate design submissions (supports text design, extensible for diagrams & code)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS submissions (
  id VARCHAR(64) PRIMARY KEY,
  attempt_id VARCHAR(64) NOT NULL,
  format_type VARCHAR(50) NOT NULL DEFAULT 'TEXT_DESIGN',
  content JSON NOT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
  INDEX idx_submission_attempt (attempt_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Evaluations Table
-- Stores overall evaluation status, score, and summary
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluations (
  id VARCHAR(64) PRIMARY KEY,
  attempt_id VARCHAR(64) NOT NULL,
  submission_id VARCHAR(64) NOT NULL,
  evaluator_type ENUM('DETERMINISTIC', 'AI_GEMINI', 'HYBRID') NOT NULL DEFAULT 'HYBRID',
  status ENUM('PENDING', 'EVALUATING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PENDING',
  overall_score DECIMAL(5,2) NULL,
  summary TEXT NULL,
  evaluated_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (attempt_id) REFERENCES attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
  INDEX idx_evaluation_attempt (attempt_id),
  INDEX idx_evaluation_submission (submission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Evaluation Feedbacks Table
-- Detailed rubric-dimensional feedback with concrete evidence and actionable guidance
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evaluation_feedbacks (
  id VARCHAR(64) PRIMARY KEY,
  evaluation_id VARCHAR(64) NOT NULL,
  criterion VARCHAR(100) NOT NULL,
  score DECIMAL(5,2) NOT NULL,
  evidence TEXT NOT NULL,
  concern TEXT NULL,
  suggestion TEXT NOT NULL,
  confidence DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (evaluation_id) REFERENCES evaluations(id) ON DELETE CASCADE,
  INDEX idx_feedback_evaluation (evaluation_id),
  INDEX idx_feedback_criterion (criterion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
