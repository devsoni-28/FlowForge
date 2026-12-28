# FlowForge

A visual API workflow automation platform built using the MERN stack.

FlowForge enables users to create, connect, and execute API workflows through a visual interface without writing integration scripts.

## Tech Stack

**Frontend**
- React
- Vite
- React Router
- CSS

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose

## Project Structure

```text
FlowForge/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── src/
│   │   └── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js and npm
- MongoDB Atlas account or MongoDB instance
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/devsoni-28/FlowForge.git
cd FlowForge
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Start the backend development server:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`

Health Check: `http://localhost:5000/health`

### 3. Frontend Setup

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL: `http://localhost:5173`

## Environment Variables

| Variable | Application | Description |
|---|---|---|
| PORT | Backend | Express server port |
| MONGODB_URI | Backend | MongoDB connection string |
| VITE_API_URL | Frontend | Backend API base URL |

Never commit actual environment files or credentials to GitHub.

## Current Development Status

- [x] React frontend initialized.
- [x] Express backend initialized.
- [x] MongoDB Atlas connection configured.
- [x] React Router configured.
- [x] Dashboard and application layout created.
- [x] Backend health-check endpoint implemented.
- [x] Frontend-backend communication established.
- [ ] User authentication.
- [ ] Workflow management.
- [ ] Visual workflow editor.
- [ ] Workflow execution engine.
- [ ] Execution history.

## Project Goal

Build a production-oriented visual API workflow automation platform with workflow creation, API integrations, conditional logic, execution monitoring, and error handling.