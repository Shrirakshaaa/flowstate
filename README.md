# FlowState: Real-time Collaborative Kanban Workspace

FlowState is a full-stack, real-time collaborative project management application designed for teams. It features a responsive Kanban board with drag-and-drop capability, real-time board synchronization via WebSockets, and comprehensive project activity logging. The project utilizes a Spring Boot backend and a Vite-React frontend, deployed using Docker containers.

## Live Demo
- Frontend Application: https://flowstate-j7jjt1b76-shri-raksha-s-projects.vercel.app
- Backend Web Service: https://flowstate-backend-minz.onrender.com

## Technical Stack

### Backend
- Language: Java 21
- Framework: Spring Boot 3.x
- Security: Spring Security, JSON Web Token (JWT)
- Persistence: Spring Data JPA
- Database: H2 Database (Development), PostgreSQL (Production)
- Real-time Communication: Spring WebSocket Message Broker (STOMP Protocol)
- Build Tool: Maven

### Frontend
- Library: React 19
- Build Tool: Vite
- Styling: Vanilla CSS (Custom design system)
- Networking: Axios (with interceptors for JWT authorization)
- WebSocket Client: SockJS, StompJS
- Routing: React Router Dom

### Deployment & CI/CD
- Orchestration: Docker, Docker Compose
- Continuous Integration: GitHub Actions (build validation workflow)
- Hosting Platforms: Render (Backend and PostgreSQL), Vercel (Frontend)

## Key Features

1. User Authentication: Secured with JWT. Users register and log in to manage their personal or shared workspaces.
2. Workspace Management: Logical separation of teams. Users can create workspaces, invite colleagues by email, and create projects.
3. Kanban Board: Standard four-stage pipeline (To Do, In Progress, QA / Review, Done) with HTML5 drag-and-drop functionality.
4. WebSocket Synchronization: Active workspace members receive real-time, zero-latency notifications when cards are added, moved, commented on, or updated.
5. Task Detail Drawers: Deep modification options per task, including priority labeling, member assignments, and a threaded comments section.
6. Activity Logs: Audit trail drawer listing all collaborative actions taken within a project board.

## Database Schema and Architecture

The application adopts a Controller-Service-Repository pattern. Relationships between entities are defined using JPA annotations:

- User: One-to-Many with Workspace (Owner), Many-to-Many with Workspace (Member).
- Workspace: One-to-Many with Project, Many-to-Many with User (Members).
- Project: Many-to-One with Workspace, One-to-Many with Task, One-to-Many with ActivityLog.
- Task: Many-to-One with Project, Many-to-One with User (Creator), Many-to-One with User (Assignee), One-to-Many with TaskComment.
- TaskComment: Many-to-One with Task, Many-to-One with User (Author).
- ActivityLog: Many-to-One with Project, Many-to-One with User.

## API Endpoints

### Authentication
- POST `/api/auth/register` - Create a new user account and return a JWT.
- POST `/api/auth/login` - Authenticate credentials and return user details with a JWT.

### Workspaces
- GET `/api/workspaces` - Retrieve all workspaces where the authenticated user is owner or member.
- GET `/api/workspaces/{id}` - Retrieve details of a specific workspace.
- POST `/api/workspaces` - Create a new workspace.
- POST `/api/workspaces/{id}/members` - Invite a user to a workspace using their email.

### Projects
- GET `/api/projects/workspace/{workspaceId}` - Retrieve all projects in a workspace.
- GET `/api/projects/{id}` - Retrieve project details.
- POST `/api/projects` - Create a new project.

### Tasks
- GET `/api/tasks/project/{projectId}` - Retrieve all tasks associated with a project.
- POST `/api/tasks` - Create a new task.
- PUT `/api/tasks/{id}` - Update details (title, description, priority, assignee) of a task.
- PATCH `/api/tasks/{id}/position` - Re-order or move a task to another status column.
- DELETE `/api/tasks/{id}` - Remove a task.

### Comments & Activities
- GET `/api/comments/task/{taskId}` - Get all comments for a task.
- POST `/api/comments` - Post a comment to a task.
- GET `/api/activities/project/{projectId}` - Get the activity logs for a project.

## Local Configuration and Run Guide

### Prerequisites
- Java Development Kit (JDK) 21
- Node.js (v18 or higher)
- Maven (or use the provided mvnw wrapper)

### Running the Backend
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Start the Spring Boot application on port 8081:
   ```bash
   ./mvnw spring-boot:run
   ```
3. Access the OpenAPI/Swagger interface at: `http://localhost:8081/swagger-ui/index.html`
4. Access the H2 Database Console at: `http://localhost:8081/h2-console` (JDBC URL: `jdbc:h2:mem:flowstatedb`, Username: `sa`, Password: empty)

### Running the Frontend
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server on port 5173:
   ```bash
   npm run dev
   ```
4. Access the web app at: `http://localhost:5173`

### Running via Docker Compose
To run the full stack (React web app served via Nginx, Spring Boot Java server, and a PostgreSQL database) containerized locally:
1. Make sure Docker Desktop is running on your machine.
2. In the root directory, execute:
   ```bash
   docker compose up --build
   ```
3. Open `http://localhost` in your browser.

## Cloud Deployment Configuration

The application is configured to run on cloud servers via environment variables:

### Backend Variables (Render / Docker)
- `SPRING_PROFILES_ACTIVE`: Set to `postgres` to enable the production database profile.
- `SPRING_DATASOURCE_URL`: The PostgreSQL JDBC connection string.
- `SPRING_DATASOURCE_USERNAME`: PostgreSQL database username.
- `SPRING_DATASOURCE_PASSWORD`: PostgreSQL database password.
- `FLOWSTATE_JWT_SECRET`: Random alphanumeric key used to sign and verify JWT tokens.

### Frontend Variables (Vercel)
- `VITE_API_BASE_URL`: The absolute HTTPS URL of the backend REST service.
- `VITE_WS_BASE_URL`: The absolute HTTPS/WSS URL of the WebSocket endpoint.
