# Evalia (formerly IAAPAS)
Intelligent Adaptive Academic Practice & Performance Analytics System

Evalia is a full-stack educational platform built exclusively with an Oracle DB, Node.js/Express Backend, and a modern React/Vite Frontend. It offers students adaptive questioning, moving-average analytical profiling, leaderboards, and streak gamification. Admins have a robust portal to manage users and curriculum efficiently.

## Prerequisites
- Node.js (v18+)
- Oracle Database (e.g. Oracle 21c Express Edition)

## Local Development Setup

### 1. Database Setup
Ensure you have Oracle Database running locally.
Run the SQL scripts located in `server/src/db/` to initialize:
1. `schema.sql` (Creates Tables & Constraints)
2. `triggers.sql` (Creates Business Logic Triggers)
3. `procedures.sql` (Creates the Adaptive Logic Engine)
4. `views.sql` (Creates Analytical Dashboard Views)

### 2. Backend Config
1. Navigate to the `server/` directory and run `npm install`.
2. Create/modify the `.env` file referencing your Oracle credentials. Example:
   ```env
   ORACLE_USER=Dhruv
   ORACLE_PASSWORD=pass123
   ORACLE_CONNECTION_STRING=localhost:1521/XEPDB1
   ```

### 3. Launch the Application!
Run the provided Windows Batch file in the root folder:
```
start_evalia.bat
```
This automatically launches both the backend and frontend at:
- **UI**: http://localhost:5173
- **API**: http://localhost:5000

## Docker Production Deployment
Evalia includes a fully containerized deployment plan using `docker-compose`. Ensure your physical Oracle DB is reachable from the Docker containers (via `host.docker.internal`).
```bash
docker-compose up --build -d
```
The application UI will serve directly on port `80`.
