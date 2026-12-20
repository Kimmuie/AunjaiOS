# AunjaiOS — System Architecture

## 1. Project Overview

- **Project Name:** AunjaiOS
- **Project Type:** Full-stack Business Management System
- **Purpose:** Centralized air conditioning service business management.
- **Target Users:** Business Owners, Administrators, Team Leaders, Technicians.

## 2. Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | Next.js | [ ] |
| Language | TypeScript | [ ] |
| Styling | Tailwind CSS | [ ] |
| Backend | ASP.NET Core Web API | .NET 10 |
| Language | C# | [ ] |
| Database | PostgreSQL | [ ] |
| ORM | Entity Framework Core | [ ] |
| Authentication | [ ] | [ ] |
| Version Control | Git / GitHub | [ ] |

## 3. High-Level Architecture

```text
User / Browser
      |
      v
Next.js Frontend
      |
      | HTTP / REST API
      v
ASP.NET Core Web API
      |
      v
Application Layer
      |
      v
Domain Layer

Infrastructure Layer
      |
      v
PostgreSQL Database
```

## 4. Backend Architecture

### Domain
Responsibilities:
- Core business entities
- Business rules
- Domain logic
- Enumerations

### Application
Responsibilities:
- Use cases
- Business workflows
- Service interfaces
- Validation
- DTOs

### Infrastructure
Responsibilities:
- Database access
- Entity Framework Core
- Repository implementations
- External integrations

### API
Responsibilities:
- HTTP endpoints
- Controllers / API endpoints
- Authentication
- Authorization
- Dependency injection
- API configuration

## 5. Frontend Architecture

- App Router:
- Shared Layouts:
- Shared Components:
- Feature Modules:
- API Client:
- State Management:
- Form Validation:
- Authentication Handling:

## 6. Database Design

### Main Entities

- User
- Role
- Team
- Technician
- Customer
- ServiceJob
- JobAssignment
- Quotation
- Payment
- Receipt
- Commission
- LoyaltyAccount
- LoyaltyTransaction

### Database Conventions

- Primary Key:
- Foreign Key:
- Naming Convention:
- Timestamp Convention:
- Soft Delete Policy:
- Audit Fields:

## 7. API Conventions

- Base URL: /api/v1
- HTTP Methods: GET, POST, PUT, PATCH, DELETE
- Response Format: [ ]
- Error Handling: [ ]
- Pagination: [ ]
- Authentication: [ ]
- Authorization: [ ]

## 8. Security

- Authentication:
- Role-Based Access Control:
- Team-Level Data Access:
- Password Security:
- Input Validation:
- Audit Logging:
- Sensitive Data Protection:

## 9. Deployment Architecture

- Frontend Hosting: [ ]
- Backend Hosting: [ ]
- Database Hosting: [ ]
- File Storage: [ ]
- Domain / HTTPS: [ ]
- CI/CD: [ ]
- Backup Strategy: [ ]

## 10. Architecture Decisions

| Decision | Choice | Reason |
|---|---|---|
| Architecture | Modular Monolith | [ ] |
| Backend | ASP.NET Core | [ ] |
| Database | PostgreSQL | [ ] |
| ORM | EF Core | [ ] |
| API | REST | [ ] |