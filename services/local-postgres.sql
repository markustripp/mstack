-- Disposable development and CI logins only. Never publish this server's port.
CREATE ROLE auth_owner LOGIN PASSWORD 'local-auth-owner';
CREATE ROLE auth_runtime LOGIN PASSWORD 'local-auth-runtime';
CREATE ROLE template_owner LOGIN PASSWORD 'local-template-owner';
CREATE ROLE template_runtime LOGIN PASSWORD 'local-template-runtime';

CREATE DATABASE auth OWNER auth_owner;
REVOKE ALL ON DATABASE auth FROM PUBLIC;
GRANT CONNECT ON DATABASE auth TO auth_runtime;
\connect auth
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO auth_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE auth_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO auth_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE auth_owner IN SCHEMA public
  GRANT USAGE ON SEQUENCES TO auth_runtime;

CREATE DATABASE apps;
REVOKE ALL ON DATABASE apps FROM PUBLIC;
GRANT CONNECT ON DATABASE apps TO template_owner, template_runtime;
\connect apps
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA template AUTHORIZATION template_owner;
ALTER ROLE template_owner IN DATABASE apps SET search_path TO template;
ALTER ROLE template_runtime IN DATABASE apps SET search_path TO template;
GRANT USAGE ON SCHEMA template TO template_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE template_owner IN SCHEMA template
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO template_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE template_owner IN SCHEMA template
  GRANT USAGE ON SEQUENCES TO template_runtime;
