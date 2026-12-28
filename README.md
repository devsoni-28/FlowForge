# FlowForge

A visual API workflow automation platform built using the MERN stack.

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
│   ├── src/
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── .env
│   └── package.json
│
├── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Git

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/devsoni-28/FlowForge.git
cd FlowForge
```

### 2. Backend Setup

Open a terminal in the backend directory:

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Start the backend:

```bash
npm run dev
```

Backend runs at `http://localhost:5000`.

Health check: `http://localhost:5000/health`

### 3. Frontend Setup

Open another terminal in the frontend directory:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Current Development Status

- Project structure initialized.
- React frontend configured.
- Express backend configured.
- MongoDB Atlas connected.
- Frontend-to-backend communication established.
- Authentication and workflow functionality are upcoming.