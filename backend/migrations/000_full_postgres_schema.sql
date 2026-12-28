CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS api_usage_logs (
	user_id UUID, 
	api_key_id UUID, 
	endpoint VARCHAR(255) NOT NULL, 
	method VARCHAR(10) NOT NULL, 
	status_code INTEGER NOT NULL, 
	latency_ms FLOAT NOT NULL, 
	ip_address VARCHAR(45), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS ix_api_usage_logs_api_key_id ON api_usage_logs (api_key_id);

CREATE INDEX IF NOT EXISTS ix_api_usage_logs_created_at ON api_usage_logs (created_at);

CREATE INDEX IF NOT EXISTS ix_api_usage_logs_endpoint ON api_usage_logs (endpoint);

CREATE INDEX IF NOT EXISTS ix_api_usage_logs_id ON api_usage_logs (id);

CREATE INDEX IF NOT EXISTS ix_api_usage_logs_user_id ON api_usage_logs (user_id);

CREATE TABLE IF NOT EXISTS jobs (
	source VARCHAR(100) NOT NULL, 
	external_id VARCHAR(255) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	company VARCHAR(255) NOT NULL, 
	location VARCHAR(255) NOT NULL, 
	employment_type VARCHAR(100), 
	salary_min FLOAT, 
	salary_max FLOAT, 
	currency VARCHAR(10), 
	description TEXT NOT NULL, 
	requirements TEXT, 
	apply_url TEXT NOT NULL, 
	company_website VARCHAR(255), 
	posted_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_jobs_source_external_id UNIQUE (source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_jobs_company_title ON jobs (company, title);

CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs (location);

CREATE INDEX IF NOT EXISTS idx_jobs_posted_at ON jobs (posted_at);

CREATE INDEX IF NOT EXISTS idx_jobs_source ON jobs (source);

CREATE INDEX IF NOT EXISTS ix_jobs_id ON jobs (id);

CREATE INDEX IF NOT EXISTS ix_jobs_location ON jobs (location);

CREATE INDEX IF NOT EXISTS ix_jobs_posted_at ON jobs (posted_at);

CREATE INDEX IF NOT EXISTS ix_jobs_source ON jobs (source);

CREATE TABLE IF NOT EXISTS users (
	name VARCHAR(255) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	phone VARCHAR(50), 
	password_hash VARCHAR(512), 
	role VARCHAR(32) NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	is_verified BOOLEAN NOT NULL, 
	email_verified_at TIMESTAMP WITH TIME ZONE, 
	failed_login_attempts INTEGER NOT NULL, 
	locked_until TIMESTAMP WITH TIME ZONE, 
	password_changed_at TIMESTAMP WITH TIME ZONE, 
	id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE INDEX IF NOT EXISTS ix_users_id ON users (id);

CREATE TABLE IF NOT EXISTS agent_memories (
	user_id UUID NOT NULL, 
	agent VARCHAR(100) NOT NULL, 
	memory_type VARCHAR(50) NOT NULL, 
	content TEXT NOT NULL, 
	relevance_score FLOAT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_agent_memories_agent ON agent_memories (agent);

CREATE INDEX IF NOT EXISTS ix_agent_memories_id ON agent_memories (id);

CREATE INDEX IF NOT EXISTS ix_agent_memories_memory_type ON agent_memories (memory_type);

CREATE INDEX IF NOT EXISTS ix_agent_memories_user_id ON agent_memories (user_id);

CREATE TABLE IF NOT EXISTS analytics_snapshots (
	user_id UUID NOT NULL, 
	profile_score FLOAT NOT NULL, 
	readiness_score FLOAT NOT NULL, 
	average_match_score FLOAT NOT NULL, 
	excellent_matches INTEGER NOT NULL, 
	strong_matches INTEGER NOT NULL, 
	moderate_matches INTEGER NOT NULL, 
	weak_matches INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_analytics_snapshots_user_created ON analytics_snapshots (user_id, created_at);

CREATE INDEX IF NOT EXISTS ix_analytics_snapshots_id ON analytics_snapshots (id);

CREATE INDEX IF NOT EXISTS ix_analytics_snapshots_user_id ON analytics_snapshots (user_id);

CREATE TABLE IF NOT EXISTS api_keys (
	user_id UUID NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	key_hash VARCHAR(255) NOT NULL, 
	prefix VARCHAR(32) NOT NULL, 
	scopes TEXT[] NOT NULL, 
	rate_limit INTEGER NOT NULL, 
	monthly_limit INTEGER NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE, 
	last_used_at TIMESTAMP WITH TIME ZONE, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_api_keys_id ON api_keys (id);

CREATE INDEX IF NOT EXISTS ix_api_keys_is_active ON api_keys (is_active);

CREATE UNIQUE INDEX IF NOT EXISTS ix_api_keys_key_hash ON api_keys (key_hash);

CREATE INDEX IF NOT EXISTS ix_api_keys_prefix ON api_keys (prefix);

CREATE INDEX IF NOT EXISTS ix_api_keys_user_id ON api_keys (user_id);

CREATE TABLE IF NOT EXISTS application_drafts (
	user_id UUID NOT NULL, 
	job_id UUID NOT NULL, 
	status VARCHAR(50) NOT NULL, 
	generated_answers TEXT, 
	selected_resume_id UUID, 
	readiness_score FLOAT NOT NULL, 
	checklist TEXT, 
	notes TEXT, 
	submitted_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_application_drafts_job_id ON application_drafts (job_id);

CREATE INDEX IF NOT EXISTS idx_application_drafts_status ON application_drafts (status);

CREATE INDEX IF NOT EXISTS idx_application_drafts_user_id ON application_drafts (user_id);

CREATE INDEX IF NOT EXISTS ix_application_drafts_id ON application_drafts (id);

CREATE INDEX IF NOT EXISTS ix_application_drafts_job_id ON application_drafts (job_id);

CREATE INDEX IF NOT EXISTS ix_application_drafts_status ON application_drafts (status);

CREATE INDEX IF NOT EXISTS ix_application_drafts_user_id ON application_drafts (user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
	user_id UUID, 
	action VARCHAR(100) NOT NULL, 
	resource VARCHAR(100) NOT NULL, 
	resource_id VARCHAR(255), 
	details TEXT, 
	ip_address VARCHAR(45), 
	user_agent VARCHAR(512), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at);

CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs (resource);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);

CREATE INDEX IF NOT EXISTS ix_audit_logs_action ON audit_logs (action);

CREATE INDEX IF NOT EXISTS ix_audit_logs_created_at ON audit_logs (created_at);

CREATE INDEX IF NOT EXISTS ix_audit_logs_id ON audit_logs (id);

CREATE INDEX IF NOT EXISTS ix_audit_logs_resource ON audit_logs (resource);

CREATE INDEX IF NOT EXISTS ix_audit_logs_user_id ON audit_logs (user_id);

CREATE TABLE IF NOT EXISTS career_intelligence_snapshots (
	user_id UUID NOT NULL, 
	snapshot_date TIMESTAMP WITH TIME ZONE NOT NULL, 
	total_applications INTEGER NOT NULL, 
	interview_rate FLOAT NOT NULL, 
	offer_rate FLOAT NOT NULL, 
	rejection_rate FLOAT NOT NULL, 
	average_response_days FLOAT NOT NULL, 
	metrics_payload TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_career_snapshots_date ON career_intelligence_snapshots (snapshot_date);

CREATE INDEX IF NOT EXISTS idx_career_snapshots_user_id ON career_intelligence_snapshots (user_id);

CREATE INDEX IF NOT EXISTS ix_career_intelligence_snapshots_id ON career_intelligence_snapshots (id);

CREATE INDEX IF NOT EXISTS ix_career_intelligence_snapshots_snapshot_date ON career_intelligence_snapshots (snapshot_date);

CREATE INDEX IF NOT EXISTS ix_career_intelligence_snapshots_user_id ON career_intelligence_snapshots (user_id);

CREATE TABLE IF NOT EXISTS certifications (
	user_id UUID NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	issuer VARCHAR(255) NOT NULL, 
	issue_date VARCHAR(50), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_certifications_user_id ON certifications (user_id);

CREATE INDEX IF NOT EXISTS ix_certifications_id ON certifications (id);

CREATE INDEX IF NOT EXISTS ix_certifications_user_id ON certifications (user_id);

CREATE TABLE IF NOT EXISTS education (
	user_id UUID NOT NULL, 
	institution VARCHAR(255) NOT NULL, 
	degree VARCHAR(255) NOT NULL, 
	field_of_study VARCHAR(255), 
	start_date VARCHAR(50), 
	end_date VARCHAR(50), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_education_user_id ON education (user_id);

CREATE INDEX IF NOT EXISTS ix_education_id ON education (id);

CREATE INDEX IF NOT EXISTS ix_education_user_id ON education (user_id);

CREATE TABLE IF NOT EXISTS email_verification_tokens (
	user_id UUID NOT NULL, 
	token_hash VARCHAR(128) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	used_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_email_verif_token_hash ON email_verification_tokens (token_hash);

CREATE INDEX IF NOT EXISTS idx_email_verif_user_id ON email_verification_tokens (user_id);

CREATE INDEX IF NOT EXISTS ix_email_verification_tokens_id ON email_verification_tokens (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_email_verification_tokens_token_hash ON email_verification_tokens (token_hash);

CREATE INDEX IF NOT EXISTS ix_email_verification_tokens_user_id ON email_verification_tokens (user_id);

CREATE TABLE IF NOT EXISTS experience (
	user_id UUID NOT NULL, 
	company VARCHAR(255) NOT NULL, 
	role VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	start_date VARCHAR(50), 
	end_date VARCHAR(50), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_experience_user_id ON experience (user_id);

CREATE INDEX IF NOT EXISTS ix_experience_id ON experience (id);

CREATE INDEX IF NOT EXISTS ix_experience_user_id ON experience (user_id);

CREATE TABLE IF NOT EXISTS interview_preparations (
	user_id UUID NOT NULL, 
	job_id UUID, 
	role VARCHAR(255) NOT NULL, 
	preparation_type VARCHAR(100) NOT NULL, 
	generated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interview_preparations_job_id ON interview_preparations (job_id);

CREATE INDEX IF NOT EXISTS idx_interview_preparations_role ON interview_preparations (role);

CREATE INDEX IF NOT EXISTS idx_interview_preparations_type ON interview_preparations (preparation_type);

CREATE INDEX IF NOT EXISTS idx_interview_preparations_user_id ON interview_preparations (user_id);

CREATE INDEX IF NOT EXISTS ix_interview_preparations_id ON interview_preparations (id);

CREATE INDEX IF NOT EXISTS ix_interview_preparations_job_id ON interview_preparations (job_id);

CREATE INDEX IF NOT EXISTS ix_interview_preparations_preparation_type ON interview_preparations (preparation_type);

CREATE INDEX IF NOT EXISTS ix_interview_preparations_role ON interview_preparations (role);

CREATE INDEX IF NOT EXISTS ix_interview_preparations_user_id ON interview_preparations (user_id);

CREATE TABLE IF NOT EXISTS job_skills (
	job_id UUID NOT NULL, 
	skill_name VARCHAR(100) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_job_skills_job_id ON job_skills (job_id);

CREATE INDEX IF NOT EXISTS idx_job_skills_skill_name ON job_skills (skill_name);

CREATE INDEX IF NOT EXISTS ix_job_skills_id ON job_skills (id);

CREATE INDEX IF NOT EXISTS ix_job_skills_job_id ON job_skills (job_id);

CREATE INDEX IF NOT EXISTS ix_job_skills_skill_name ON job_skills (skill_name);

CREATE TABLE IF NOT EXISTS match_results (
	user_id UUID NOT NULL, 
	job_id UUID NOT NULL, 
	overall_score FLOAT NOT NULL, 
	skill_score FLOAT NOT NULL, 
	experience_score FLOAT NOT NULL, 
	education_score FLOAT NOT NULL, 
	location_score FLOAT NOT NULL, 
	role_score FLOAT NOT NULL, 
	strengths TEXT[] NOT NULL, 
	missing_skills TEXT[] NOT NULL, 
	recommendations TEXT[] NOT NULL, 
	generated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_match_results_user_job UNIQUE (user_id, job_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_match_results_user_score ON match_results (user_id, overall_score);

CREATE INDEX IF NOT EXISTS ix_match_results_id ON match_results (id);

CREATE INDEX IF NOT EXISTS ix_match_results_job_id ON match_results (job_id);

CREATE INDEX IF NOT EXISTS ix_match_results_overall_score ON match_results (overall_score);

CREATE INDEX IF NOT EXISTS ix_match_results_user_id ON match_results (user_id);

CREATE TABLE IF NOT EXISTS mock_interviews (
	user_id UUID NOT NULL, 
	role VARCHAR(255) NOT NULL, 
	score FLOAT NOT NULL, 
	feedback TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mock_interviews_created_at ON mock_interviews (created_at);

CREATE INDEX IF NOT EXISTS idx_mock_interviews_role ON mock_interviews (role);

CREATE INDEX IF NOT EXISTS idx_mock_interviews_user_id ON mock_interviews (user_id);

CREATE INDEX IF NOT EXISTS ix_mock_interviews_id ON mock_interviews (id);

CREATE INDEX IF NOT EXISTS ix_mock_interviews_role ON mock_interviews (role);

CREATE INDEX IF NOT EXISTS ix_mock_interviews_user_id ON mock_interviews (user_id);

CREATE TABLE IF NOT EXISTS oauth_connections (
	user_id UUID NOT NULL, 
	provider VARCHAR(50) NOT NULL, 
	provider_user_id VARCHAR(255), 
	access_token TEXT, 
	refresh_token TEXT, 
	expires_at TIMESTAMP WITH TIME ZONE, 
	scopes TEXT[] NOT NULL, 
	metadata TEXT, 
	status VARCHAR(50) NOT NULL, 
	last_sync_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_oauth_connections_user_provider UNIQUE (user_id, provider), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_oauth_connections_id ON oauth_connections (id);

CREATE INDEX IF NOT EXISTS ix_oauth_connections_provider ON oauth_connections (provider);

CREATE INDEX IF NOT EXISTS ix_oauth_connections_status ON oauth_connections (status);

CREATE INDEX IF NOT EXISTS ix_oauth_connections_user_id ON oauth_connections (user_id);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
	user_id UUID NOT NULL, 
	token_hash VARCHAR(128) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	used_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_token_hash ON password_reset_tokens (token_hash);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_user_id ON password_reset_tokens (user_id);

CREATE INDEX IF NOT EXISTS ix_password_reset_tokens_id ON password_reset_tokens (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_password_reset_tokens_token_hash ON password_reset_tokens (token_hash);

CREATE INDEX IF NOT EXISTS ix_password_reset_tokens_user_id ON password_reset_tokens (user_id);

CREATE TABLE IF NOT EXISTS profiles (
	user_id UUID NOT NULL, 
	summary TEXT, 
	preferred_roles TEXT[] NOT NULL, 
	preferred_locations TEXT[] NOT NULL, 
	years_of_experience INTEGER NOT NULL, 
	resume_url TEXT, 
	id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles (user_id);

CREATE INDEX IF NOT EXISTS ix_profiles_id ON profiles (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_profiles_user_id ON profiles (user_id);

CREATE TABLE IF NOT EXISTS projects (
	user_id UUID NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	description TEXT NOT NULL, 
	technologies VARCHAR[] NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects (user_id);

CREATE INDEX IF NOT EXISTS ix_projects_id ON projects (id);

CREATE INDEX IF NOT EXISTS ix_projects_user_id ON projects (user_id);

CREATE TABLE IF NOT EXISTS recruiters (
	user_id UUID NOT NULL, 
	name VARCHAR(255) NOT NULL, 
	company VARCHAR(255) NOT NULL, 
	title VARCHAR(255), 
	email VARCHAR(255), 
	linkedin_url VARCHAR(500), 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_recruiters_company ON recruiters (company);

CREATE INDEX IF NOT EXISTS idx_recruiters_created_at ON recruiters (created_at);

CREATE INDEX IF NOT EXISTS idx_recruiters_user_id ON recruiters (user_id);

CREATE INDEX IF NOT EXISTS ix_recruiters_company ON recruiters (company);

CREATE INDEX IF NOT EXISTS ix_recruiters_id ON recruiters (id);

CREATE INDEX IF NOT EXISTS ix_recruiters_user_id ON recruiters (user_id);

CREATE TABLE IF NOT EXISTS reports (
	user_id UUID NOT NULL, 
	report_type VARCHAR(50) NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	format VARCHAR(10) NOT NULL, 
	file_path VARCHAR(500) NOT NULL, 
	file_name VARCHAR(255) NOT NULL, 
	file_size INTEGER NOT NULL, 
	download_count INTEGER NOT NULL, 
	generation_duration_ms FLOAT NOT NULL, 
	summary TEXT, 
	generated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reports_generated_at ON reports (generated_at);

CREATE INDEX IF NOT EXISTS idx_reports_report_type ON reports (report_type);

CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports (user_id);

CREATE INDEX IF NOT EXISTS ix_reports_generated_at ON reports (generated_at);

CREATE INDEX IF NOT EXISTS ix_reports_id ON reports (id);

CREATE INDEX IF NOT EXISTS ix_reports_report_type ON reports (report_type);

CREATE INDEX IF NOT EXISTS ix_reports_user_id ON reports (user_id);

CREATE TABLE IF NOT EXISTS resumes (
	user_id UUID NOT NULL, 
	original_filename VARCHAR(255) NOT NULL, 
	stored_filename VARCHAR(255) NOT NULL, 
	file_type VARCHAR(100) NOT NULL, 
	file_size INTEGER NOT NULL, 
	file_path TEXT NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON resumes (user_id);

CREATE INDEX IF NOT EXISTS ix_resumes_id ON resumes (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_resumes_user_id ON resumes (user_id);

CREATE TABLE IF NOT EXISTS skill_impacts (
	user_id UUID NOT NULL, 
	skill_name VARCHAR(100) NOT NULL, 
	interviews_influenced INTEGER NOT NULL, 
	offers_influenced INTEGER NOT NULL, 
	average_match_score FLOAT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_skill_impacts_user_skill UNIQUE (user_id, skill_name), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_skill_impacts_interviews ON skill_impacts (interviews_influenced);

CREATE INDEX IF NOT EXISTS idx_skill_impacts_skill_name ON skill_impacts (skill_name);

CREATE INDEX IF NOT EXISTS idx_skill_impacts_user_id ON skill_impacts (user_id);

CREATE INDEX IF NOT EXISTS ix_skill_impacts_id ON skill_impacts (id);

CREATE INDEX IF NOT EXISTS ix_skill_impacts_skill_name ON skill_impacts (skill_name);

CREATE INDEX IF NOT EXISTS ix_skill_impacts_user_id ON skill_impacts (user_id);

CREATE TABLE IF NOT EXISTS skills (
	user_id UUID NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	confidence_score FLOAT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON skills (category);

CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills (user_id);

CREATE INDEX IF NOT EXISTS ix_skills_id ON skills (id);

CREATE INDEX IF NOT EXISTS ix_skills_user_id ON skills (user_id);

CREATE TABLE IF NOT EXISTS user_sessions (
	user_id UUID NOT NULL, 
	refresh_token_hash VARCHAR(128) NOT NULL, 
	token_family_id VARCHAR(64) NOT NULL, 
	ip_address VARCHAR(45), 
	user_agent VARCHAR(512), 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	last_used_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	revoked_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_user_sessions_family_id ON user_sessions (token_family_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions (refresh_token_hash);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);

CREATE INDEX IF NOT EXISTS ix_user_sessions_id ON user_sessions (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_user_sessions_refresh_token_hash ON user_sessions (refresh_token_hash);

CREATE INDEX IF NOT EXISTS ix_user_sessions_token_family_id ON user_sessions (token_family_id);

CREATE INDEX IF NOT EXISTS ix_user_sessions_user_id ON user_sessions (user_id);

CREATE TABLE IF NOT EXISTS webhooks (
	user_id UUID NOT NULL, 
	endpoint VARCHAR(1024) NOT NULL, 
	secret VARCHAR(255) NOT NULL, 
	events TEXT[] NOT NULL, 
	enabled BOOLEAN NOT NULL, 
	failure_count INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_webhooks_enabled ON webhooks (enabled);

CREATE INDEX IF NOT EXISTS ix_webhooks_id ON webhooks (id);

CREATE INDEX IF NOT EXISTS ix_webhooks_user_id ON webhooks (user_id);

CREATE TABLE IF NOT EXISTS workflow_executions (
	user_id UUID NOT NULL, 
	workflow_type VARCHAR(100) NOT NULL, 
	status VARCHAR(50) NOT NULL, 
	current_step VARCHAR(100), 
	steps TEXT NOT NULL, 
	context TEXT NOT NULL, 
	duration_ms FLOAT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_workflow_executions_id ON workflow_executions (id);

CREATE INDEX IF NOT EXISTS ix_workflow_executions_status ON workflow_executions (status);

CREATE INDEX IF NOT EXISTS ix_workflow_executions_user_id ON workflow_executions (user_id);

CREATE INDEX IF NOT EXISTS ix_workflow_executions_workflow_type ON workflow_executions (workflow_type);

CREATE TABLE IF NOT EXISTS agent_tasks (
	user_id UUID, 
	agent VARCHAR(100) NOT NULL, 
	workflow_execution_id UUID, 
	status VARCHAR(50) NOT NULL, 
	payload TEXT NOT NULL, 
	result TEXT, 
	error_message TEXT, 
	model_used VARCHAR(100), 
	duration_ms FLOAT, 
	retry_count INTEGER NOT NULL, 
	max_retries INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(workflow_execution_id) REFERENCES workflow_executions (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_agent_tasks_agent ON agent_tasks (agent);

CREATE INDEX IF NOT EXISTS ix_agent_tasks_id ON agent_tasks (id);

CREATE INDEX IF NOT EXISTS ix_agent_tasks_status ON agent_tasks (status);

CREATE INDEX IF NOT EXISTS ix_agent_tasks_user_id ON agent_tasks (user_id);

CREATE INDEX IF NOT EXISTS ix_agent_tasks_workflow_execution_id ON agent_tasks (workflow_execution_id);

CREATE TABLE IF NOT EXISTS application_questions (
	draft_id UUID NOT NULL, 
	question TEXT NOT NULL, 
	generated_answer TEXT, 
	user_answer TEXT, 
	answer_type VARCHAR(50) NOT NULL, 
	options TEXT, 
	is_required BOOLEAN NOT NULL, 
	is_reviewed BOOLEAN NOT NULL, 
	"order" INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(draft_id) REFERENCES application_drafts (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_application_questions_draft_id ON application_questions (draft_id);

CREATE INDEX IF NOT EXISTS idx_application_questions_type ON application_questions (answer_type);

CREATE INDEX IF NOT EXISTS ix_application_questions_answer_type ON application_questions (answer_type);

CREATE INDEX IF NOT EXISTS ix_application_questions_draft_id ON application_questions (draft_id);

CREATE INDEX IF NOT EXISTS ix_application_questions_id ON application_questions (id);

CREATE TABLE IF NOT EXISTS contact_interactions (
	recruiter_id UUID NOT NULL, 
	interaction_type VARCHAR(50) NOT NULL, 
	summary TEXT NOT NULL, 
	interaction_date TIMESTAMP WITH TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(recruiter_id) REFERENCES recruiters (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_contact_interactions_date ON contact_interactions (interaction_date);

CREATE INDEX IF NOT EXISTS idx_contact_interactions_recruiter_id ON contact_interactions (recruiter_id);

CREATE INDEX IF NOT EXISTS idx_contact_interactions_type ON contact_interactions (interaction_type);

CREATE INDEX IF NOT EXISTS ix_contact_interactions_id ON contact_interactions (id);

CREATE INDEX IF NOT EXISTS ix_contact_interactions_interaction_date ON contact_interactions (interaction_date);

CREATE INDEX IF NOT EXISTS ix_contact_interactions_interaction_type ON contact_interactions (interaction_type);

CREATE INDEX IF NOT EXISTS ix_contact_interactions_recruiter_id ON contact_interactions (recruiter_id);

CREATE TABLE IF NOT EXISTS interview_questions (
	preparation_id UUID NOT NULL, 
	category VARCHAR(100) NOT NULL, 
	difficulty VARCHAR(50) NOT NULL, 
	question TEXT NOT NULL, 
	sample_answer TEXT NOT NULL, 
	explanation TEXT NOT NULL, 
	user_answer TEXT, 
	score FLOAT, 
	feedback TEXT, 
	is_completed BOOLEAN NOT NULL, 
	evaluated_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(preparation_id) REFERENCES interview_preparations (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_questions_category ON interview_questions (category);

CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON interview_questions (difficulty);

CREATE INDEX IF NOT EXISTS idx_questions_is_completed ON interview_questions (is_completed);

CREATE INDEX IF NOT EXISTS idx_questions_preparation_id ON interview_questions (preparation_id);

CREATE INDEX IF NOT EXISTS ix_interview_questions_category ON interview_questions (category);

CREATE INDEX IF NOT EXISTS ix_interview_questions_difficulty ON interview_questions (difficulty);

CREATE INDEX IF NOT EXISTS ix_interview_questions_id ON interview_questions (id);

CREATE INDEX IF NOT EXISTS ix_interview_questions_is_completed ON interview_questions (is_completed);

CREATE INDEX IF NOT EXISTS ix_interview_questions_preparation_id ON interview_questions (preparation_id);

CREATE TABLE IF NOT EXISTS referrals (
	recruiter_id UUID NOT NULL, 
	company VARCHAR(255) NOT NULL, 
	role VARCHAR(255) NOT NULL, 
	status VARCHAR(50) NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(recruiter_id) REFERENCES recruiters (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_referrals_company ON referrals (company);

CREATE INDEX IF NOT EXISTS idx_referrals_recruiter_id ON referrals (recruiter_id);

CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals (status);

CREATE INDEX IF NOT EXISTS ix_referrals_company ON referrals (company);

CREATE INDEX IF NOT EXISTS ix_referrals_id ON referrals (id);

CREATE INDEX IF NOT EXISTS ix_referrals_recruiter_id ON referrals (recruiter_id);

CREATE INDEX IF NOT EXISTS ix_referrals_status ON referrals (status);

CREATE TABLE IF NOT EXISTS tailored_resumes (
	user_id UUID NOT NULL, 
	job_id UUID NOT NULL, 
	original_resume_id UUID, 
	title VARCHAR(255) NOT NULL, 
	summary TEXT NOT NULL, 
	content TEXT NOT NULL, 
	ats_score FLOAT NOT NULL, 
	keyword_coverage FLOAT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(original_resume_id) REFERENCES resumes (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tailored_resumes_job_id ON tailored_resumes (job_id);

CREATE INDEX IF NOT EXISTS idx_tailored_resumes_user_id ON tailored_resumes (user_id);

CREATE INDEX IF NOT EXISTS idx_tailored_resumes_user_job ON tailored_resumes (user_id, job_id);

CREATE INDEX IF NOT EXISTS ix_tailored_resumes_id ON tailored_resumes (id);

CREATE INDEX IF NOT EXISTS ix_tailored_resumes_job_id ON tailored_resumes (job_id);

CREATE INDEX IF NOT EXISTS ix_tailored_resumes_original_resume_id ON tailored_resumes (original_resume_id);

CREATE INDEX IF NOT EXISTS ix_tailored_resumes_user_id ON tailored_resumes (user_id);

CREATE TABLE IF NOT EXISTS webhook_delivery_logs (
	webhook_id UUID NOT NULL, 
	event VARCHAR(100) NOT NULL, 
	payload TEXT NOT NULL, 
	response_status INTEGER, 
	response_body TEXT, 
	duration_ms FLOAT, 
	attempt INTEGER NOT NULL, 
	success BOOLEAN NOT NULL, 
	error TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(webhook_id) REFERENCES webhooks (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS ix_webhook_delivery_logs_created_at ON webhook_delivery_logs (created_at);

CREATE INDEX IF NOT EXISTS ix_webhook_delivery_logs_event ON webhook_delivery_logs (event);

CREATE INDEX IF NOT EXISTS ix_webhook_delivery_logs_id ON webhook_delivery_logs (id);

CREATE INDEX IF NOT EXISTS ix_webhook_delivery_logs_success ON webhook_delivery_logs (success);

CREATE INDEX IF NOT EXISTS ix_webhook_delivery_logs_webhook_id ON webhook_delivery_logs (webhook_id);

CREATE TABLE IF NOT EXISTS applications (
	user_id UUID NOT NULL, 
	job_id UUID NOT NULL, 
	tailored_resume_id UUID, 
	status VARCHAR(50) NOT NULL, 
	application_date TIMESTAMP WITH TIME ZONE, 
	last_updated TIMESTAMP WITH TIME ZONE NOT NULL, 
	source VARCHAR(100), 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_applications_user_job UNIQUE (user_id, job_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(job_id) REFERENCES jobs (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(tailored_resume_id) REFERENCES tailored_resumes (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications (job_id);

CREATE INDEX IF NOT EXISTS idx_applications_status ON applications (status);

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications (user_id);

CREATE INDEX IF NOT EXISTS idx_applications_user_status ON applications (user_id, status);

CREATE INDEX IF NOT EXISTS ix_applications_id ON applications (id);

CREATE INDEX IF NOT EXISTS ix_applications_job_id ON applications (job_id);

CREATE INDEX IF NOT EXISTS ix_applications_status ON applications (status);

CREATE INDEX IF NOT EXISTS ix_applications_tailored_resume_id ON applications (tailored_resume_id);

CREATE INDEX IF NOT EXISTS ix_applications_user_id ON applications (user_id);

CREATE TABLE IF NOT EXISTS resume_performances (
	user_id UUID NOT NULL, 
	tailored_resume_id UUID, 
	applications_sent INTEGER NOT NULL, 
	interviews_received INTEGER NOT NULL, 
	offers_received INTEGER NOT NULL, 
	response_rate FLOAT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(tailored_resume_id) REFERENCES tailored_resumes (id) ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resume_performances_response_rate ON resume_performances (response_rate);

CREATE INDEX IF NOT EXISTS idx_resume_performances_resume_id ON resume_performances (tailored_resume_id);

CREATE INDEX IF NOT EXISTS idx_resume_performances_user_id ON resume_performances (user_id);

CREATE INDEX IF NOT EXISTS ix_resume_performances_id ON resume_performances (id);

CREATE INDEX IF NOT EXISTS ix_resume_performances_tailored_resume_id ON resume_performances (tailored_resume_id);

CREATE INDEX IF NOT EXISTS ix_resume_performances_user_id ON resume_performances (user_id);

CREATE TABLE IF NOT EXISTS application_events (
	application_id UUID NOT NULL, 
	event_type VARCHAR(100) NOT NULL, 
	description TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(application_id) REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_application_events_application_id ON application_events (application_id);

CREATE INDEX IF NOT EXISTS idx_application_events_created_at ON application_events (created_at);

CREATE INDEX IF NOT EXISTS ix_application_events_application_id ON application_events (application_id);

CREATE INDEX IF NOT EXISTS ix_application_events_id ON application_events (id);

CREATE TABLE IF NOT EXISTS interviews (
	application_id UUID NOT NULL, 
	interview_type VARCHAR(50) NOT NULL, 
	interview_date TIMESTAMP WITH TIME ZONE NOT NULL, 
	interview_round INTEGER NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(application_id) REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interviews_application_id ON interviews (application_id);

CREATE INDEX IF NOT EXISTS idx_interviews_interview_date ON interviews (interview_date);

CREATE INDEX IF NOT EXISTS ix_interviews_application_id ON interviews (application_id);

CREATE INDEX IF NOT EXISTS ix_interviews_id ON interviews (id);

CREATE TABLE IF NOT EXISTS outcome_events (
	user_id UUID NOT NULL, 
	application_id UUID NOT NULL, 
	outcome_type VARCHAR(50) NOT NULL, 
	occurred_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	notes TEXT, 
	metadata TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	id UUID NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE, 
	FOREIGN KEY(application_id) REFERENCES applications (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_outcome_events_application_id ON outcome_events (application_id);

CREATE INDEX IF NOT EXISTS idx_outcome_events_occurred_at ON outcome_events (occurred_at);

CREATE INDEX IF NOT EXISTS idx_outcome_events_type ON outcome_events (outcome_type);

CREATE INDEX IF NOT EXISTS idx_outcome_events_user_id ON outcome_events (user_id);

CREATE INDEX IF NOT EXISTS ix_outcome_events_application_id ON outcome_events (application_id);

CREATE INDEX IF NOT EXISTS ix_outcome_events_id ON outcome_events (id);

CREATE INDEX IF NOT EXISTS ix_outcome_events_occurred_at ON outcome_events (occurred_at);

CREATE INDEX IF NOT EXISTS ix_outcome_events_outcome_type ON outcome_events (outcome_type);

CREATE INDEX IF NOT EXISTS ix_outcome_events_user_id ON outcome_events (user_id);
