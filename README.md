# SyncScript 📚

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-blue)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18.0%2B-61dafb)](https://reactjs.org/)

> A collaborative research & citation engine for academic teams to build shared knowledge vaults with real-time synchronization and enterprise-grade security.

## 🎯 Overview

SyncScript transforms academic collaboration by providing a unified platform where researchers can create **Knowledge Vaults** - shared repositories of verified sources, annotated PDFs, and cross-referenced citations. Built for scale from day one, it handles thousands of concurrent interactions with real-time synchronization and immutable audit trails.

### Key Features

- 🔐 **Enterprise Security** - Role-based access control with JWT authentication
- 📄 **Smart PDF Management** - Upload, annotate, and collaborate on research papers
- 📝 **Auto-Citation Generation** - Generate citations in APA, MLA, and IEEE formats
- 👥 **Collaborative Vaults** - Invite team members with granular permissions
- 📊 **Audit Trails** - Complete tracking of all system operations
- ⚡ **High Performance** - Rate limiting and optimized database queries
- 🔄 **Real-Time Sync** - WebSocket-ready architecture for live collaboration

## 📋 Table of Contents

- [Getting Started](#-getting-started)
- [Architecture](#-architecture)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Security](#-security)
- [Database Schema](#-database-schema)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

## 🚀 Getting Started

### Prerequisites

- Node.js >= 16.0.0
- PostgreSQL >= 14.0
- npm or yarn

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/syncscript.git
cd syncscript

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Set up database
npm run db:setup

# Start development server
npm run dev
```

Visit `http://localhost:3000` to see the application.

## 🏗️ Architecture

SyncScript uses a modern full-stack architecture:

```
┌─────────────────────────────────────────────────────────┐
│                     Client Layer                        │
│              React + TypeScript + Tailwind              │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                   API Gateway                           │
│        Express.js + JWT Auth + Rate Limiting            │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                 Business Logic                          │
│         Controllers + Services + Middleware             │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                  Data Layer                             │
│      PostgreSQL + File Storage + Audit Logs             │
└─────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Security First** - Every endpoint protected with authentication and authorization
2. **Scalability** - Stateless architecture ready for horizontal scaling
3. **Auditability** - Immutable logs for compliance and debugging
4. **Performance** - Optimized queries and rate limiting for stability

## ✨ Features

### Knowledge Vaults

Create collaborative spaces for research teams:

- **Multi-user workspaces** with role-based permissions
- **Member management** - Invite via email with specific roles
- **Vault organization** - Categorize papers and resources
- **Access control** - Owner, Contributor, and Viewer roles

### Paper Management

Comprehensive research paper handling:

- **PDF Upload** - Drag-and-drop interface with metadata extraction
- **Annotations** - Collaborative notes with page positioning
- **Metadata** - Authors, publication year, DOI, journal info
- **Full-text search** - Quick discovery of relevant papers

### Citation Engine

Professional citation generation:

```javascript
// Example: Generate APA citation
const citation = generateCitation(paper, 'APA');
// Output: Smith, J. (2024). Research Title. Journal Name. https://doi.org/10.1234/example
```

- **Multiple formats** - APA, MLA, IEEE
- **Bulk export** - Download all citations at once
- **Copy to clipboard** - One-click citation copying

### Security Features

Enterprise-grade protection:

- **JWT Authentication** - Secure token-based auth with 24-hour expiration
- **Role-Based Access Control** - Granular permissions at every level
- **Rate Limiting** - Multi-tier protection against abuse
- **Audit Logging** - Complete history of all operations
- **IP Tracking** - Security monitoring and compliance

## 🛠️ Tech Stack

### Backend

| Technology | Purpose |
|------------|---------|
| Node.js + Express | High-performance server |
| PostgreSQL | Relational database with JSONB |
| JWT | Stateless authentication |
| Multer | File upload handling |
| express-rate-limit | API protection |
| bcrypt | Password hashing |

### Frontend

| Technology | Purpose |
|------------|---------|
| React 18 | Modern UI framework |
| TypeScript | Type-safe development |
| Tailwind CSS | Utility-first styling |
| React Router | Client-side routing |
| Axios | HTTP client with interceptors |

### DevOps

- **Docker** - Containerization
- **PM2** - Process management
- **GitHub Actions** - CI/CD pipeline
- **ESLint** - Code quality

## 📦 Installation

### Development Setup

```bash
# 1. Clone repository
git clone https://github.com/yourusername/syncscript.git
cd syncscript

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install

# 4. Set up PostgreSQL database
createdb syncscript_dev

# 5. Run database migrations
cd ../backend
npm run db:migrate

# 6. Start backend server (port 5000)
npm run dev

# 7. Start frontend server (port 3000)
cd ../frontend
npm run dev
```

### Production Setup

```bash
# Build frontend
cd frontend
npm run build

# Start production server
cd ../backend
npm run start
```

## ⚙️ Configuration

### Environment Variables

Create `.env` file in the backend directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=syncscript_dev
DB_USER=your_username
DB_PASSWORD=your_password

# Authentication
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=24h

# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760  # 10MB

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=1000

# AWS S3 (Optional)
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_BUCKET_NAME=your_bucket
```

### Database Configuration

```sql
-- Create database
CREATE DATABASE syncscript_dev;

-- Run migrations
-- All tables will be created automatically on first run
```

## 💻 Usage

### User Registration & Login

```javascript
// Register new user
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@university.edu",
  "password": "SecurePass123!"
}

// Login
POST /api/auth/login
{
  "email": "john@university.edu",
  "password": "SecurePass123!"
}
```

### Creating a Vault

```javascript
// Create vault
POST /api/vaults
Headers: Authorization: Bearer <token>
{
  "title": "Machine Learning Research",
  "description": "Papers on neural networks and deep learning"
}
```

### Uploading Papers

```javascript
// Upload paper with metadata
POST /api/papers
Headers: Authorization: Bearer <token>
Content-Type: multipart/form-data

FormData:
- file: paper.pdf
- vaultId: 1
- title: "Deep Learning Applications"
- authors: "Smith, J., Doe, A."
- publicationYear: 2024
- journal: "Nature AI"
- doi: "10.1234/example"
```

### Adding Annotations

```javascript
// Create annotation
POST /api/annotations
Headers: Authorization: Bearer <token>
{
  "paperId": 1,
  "pageNumber": 5,
  "xPosition": 100.5,
  "yPosition": 200.3,
  "width": 150,
  "height": 30,
  "annotationText": "Key finding: accuracy improved by 15%",
  "annotationType": "highlight"
}
```

## 📚 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get current user |

### Vault Endpoints

| Method | Endpoint | Description | Role Required |
|--------|----------|-------------|---------------|
| GET | `/api/vaults` | List all user vaults | Any |
| POST | `/api/vaults` | Create new vault | Any |
| GET | `/api/vaults/:id` | Get vault details | Viewer+ |
| PUT | `/api/vaults/:id` | Update vault | Owner |
| DELETE | `/api/vaults/:id` | Delete vault | Owner |

### Paper Endpoints

| Method | Endpoint | Description | Role Required |
|--------|----------|-------------|---------------|
| GET | `/api/papers/vault/:vaultId` | List vault papers | Viewer+ |
| POST | `/api/papers` | Upload paper | Contributor+ |
| GET | `/api/papers/:id` | Get paper details | Viewer+ |
| PUT | `/api/papers/:id` | Update paper | Contributor+ |
| DELETE | `/api/papers/:id` | Delete paper | Contributor+ |
| GET | `/api/papers/:id/download` | Download PDF | Viewer+ |

### Citation Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/citations/paper/:id?format=APA` | Generate citation |
| GET | `/api/citations/vault/:id?format=MLA` | Generate all vault citations |

### Member Management

| Method | Endpoint | Description | Role Required |
|--------|----------|-------------|---------------|
| GET | `/api/vault-members/:vaultId` | List members | Viewer+ |
| POST | `/api/vault-members` | Add member | Owner |
| PUT | `/api/vault-members/:id/role` | Update role | Owner |
| DELETE | `/api/vault-members/:id` | Remove member | Owner |

## 🔐 Security

### Role-Based Access Control

| Role | Permissions |
|------|-------------|
| **Owner** | Full control: manage members, edit vault, delete resources |
| **Contributor** | Add/edit papers, create annotations, view all content |
| **Viewer** | Read-only access to papers and annotations |

### Rate Limits

| Endpoint Type | Limit |
|--------------|-------|
| General API | 1000 requests / 15 min |
| Authentication | 10 requests / 15 min |
| File Uploads | 20 uploads / hour |
| Vault Creation | 5 vaults / hour |

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Database
    
    User->>Frontend: Enter credentials
    Frontend->>API: POST /auth/login
    API->>Database: Verify credentials
    Database-->>API: User found
    API-->>Frontend: JWT token
    Frontend->>Frontend: Store token
    Frontend->>API: Authenticated requests
    API->>API: Verify JWT
    API-->>Frontend: Protected resource
```

## 🗄️ Database Schema

### Core Tables

**users** - User accounts
```sql
id, name, email, password_hash, created_at
```

**vaults** - Research workspaces
```sql
id, title, description, owner_id, created_at, updated_at
```

**vault_members** - Membership and roles
```sql
id, vault_id, user_id, role, invited_by, joined_at
```

**papers** - Research documents
```sql
id, vault_id, title, authors, publication_year, journal, doi,
abstract, file_path, uploaded_by, uploaded_at, metadata
```

**annotations** - Collaborative notes
```sql
id, paper_id, user_id, page_number, x_position, y_position,
width, height, annotation_text, annotation_type, created_at
```

**citations** - Generated citations
```sql
id, paper_id, citation_type, citation_text, created_at
```

**audit_logs** - System activity
```sql
id, user_id, vault_id, action, resource_type, resource_id,
old_values, new_values, ip_address, user_agent, created_at
```

### Relationships

```
users ──┬─< vault_members >── vaults
        ├─< papers
        ├─< annotations
        └─< audit_logs

vaults ─┬─< papers
        ├─< vault_members
        └─< audit_logs

papers ─┬─< annotations
        └─< citations
```

## 🗺️ Roadmap

### ✅ Completed (v1.0)

- [x] User authentication and authorization
- [x] Vault creation and management
- [x] PDF upload and storage
- [x] Citation generation (APA, MLA, IEEE)
- [x] Role-based access control
- [x] Audit logging
- [x] Rate limiting

### 🚧 In Progress (v1.1)

- [ ] Real-time collaboration via WebSockets
- [ ] Redis caching layer
- [ ] AWS S3 integration
- [ ] Enhanced search functionality

### 📅 Planned (v2.0)

- [ ] AI-powered metadata extraction
- [ ] Advanced analytics dashboard
- [ ] Mobile application (React Native)
- [ ] Integration with academic databases
- [ ] Machine learning citation recommendations
- [ ] Export to reference managers (Zotero, Mendeley)

### 🔮 Future Enhancements

- [ ] Multi-language support
- [ ] Automated plagiarism detection
- [ ] Collaborative writing tools
- [ ] Video annotation support
- [ ] GraphQL API
- [ ] Blockchain-based verification

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Development Process

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Code Style

- Use ESLint configuration provided
- Write meaningful commit messages
- Add tests for new features
- Update documentation as needed

### Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# Run linting
npm run lint
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Project Lead** - Architecture & Backend Development
- **Frontend Developer** - UI/UX Implementation
- **Database Architect** - Schema Design & Optimization
- **DevOps Engineer** - Deployment & Infrastructure

## 📧 Contact

- **Project Website**: [https://syncscript.dev](https://syncscript.dev)
- **Email**: support@syncscript.dev
- **Twitter**: [@SyncScript](https://twitter.com/syncscript)
- **Discord**: [Join our community](https://discord.gg/syncscript)

## 🙏 Acknowledgments

- Built for **Hackfest x Datathon** case study challenge
- Inspired by academic collaboration needs
- Special thanks to the research community

---

<div align="center">

**⭐ Star us on GitHub if you find this project useful! ⭐**

Made with ❤️ for researchers everywhere

</div>
