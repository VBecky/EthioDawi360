-- Run this as a PostgreSQL superuser (for example through pgAdmin or psql).
-- Skip CREATE ROLE if the role already exists.

CREATE ROLE ethio WITH LOGIN PASSWORD 'ethio';
CREATE DATABASE ethiodawi360 OWNER ethio;
