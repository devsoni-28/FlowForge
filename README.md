# FlowForge

A visual API workflow automation platform that allows users to build, connect, and execute API workflows without writing integration scripts.

## Overview

FlowForge enables users to create automated workflows using a visual drag-and-drop editor. Users can connect different nodes to define how data moves between APIs and services.

## Technology Stack

**Frontend**
- React.js
- JavaScript
- Vite

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB

## Project Structure

```text
FlowForge/
├── frontend/    # React application
├── backend/     # Express API server
├── .gitignore
├── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.

Health check: `http://localhost:5000/health`

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Current Development Status

- [x] Initial project setup
- [x] Express backend initialization
- [x] React frontend initialization
- [x] Backend health check
- [x] Git configuration files
- [ ] MongoDB integration
- [ ] User authentication
- [ ] Workflow management
- [ ] Visual workflow editor
- [ ] Workflow execution engine

## Project Purpose

Built as an industry-oriented full-stack development project to demonstrate REST API development, frontend architecture, database design, authentication, and workflow execution.

## License

This project is currently under development.
```