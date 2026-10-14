# UniSmart AI — PostgreSQL Database Guide

## Overview
This directory contains the database migration scripts, initial schema definitions, seed data fixtures, and relational diagrams for **UniSmart AI**.

## Directory Structure
- `schema/`: Full, sequential DDL scripts defining the 28 relational tables in Third Normal Form (3NF).
- `migrations/`: Forward-only, incremental schema modifications.
- `seeds/`: Baseline demo data (roles, permissions, sample faculties, synthetic student records).
- `diagrams/`: Mermaid Entity-Relationship Diagrams (ERD) and relational mapping specifications.
- `backups/`: Disaster recovery instructions and backup utilities.

## Execution
Refer to [docs/04-database/migration-guide.md](../docs/04-database/migration-guide.md) for step-by-step schema installation commands.
