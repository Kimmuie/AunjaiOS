# AunjaiOS — Features & Business Requirements

## 1. Project Purpose

AunjaiOS is an internal business management system for an air conditioning service company.

The system centralizes:
- Customer management
- Service operations
- Technician coordination
- Quotations and receipts
- Payments and financial records
- Technician commissions
- Customer loyalty programs
- Business reports

## 2. User Roles & Permissions

| Role | Responsibilities | Access |
|---|---|---|
| Owner | Manage entire business | Full access |
| Administrator | Manage daily operations | [Define] |
| Team Leader | Manage assigned team | [Define] |
| Technician | Perform assigned jobs | [Define] |

### Permission Rules

- [Define what each role can view]
- [Define what each role can create]
- [Define what each role can edit]
- [Define what each role can approve]
- [Define what each role cannot access]

## 3. Feature Modules

### 3.1 Dashboard
- [Feature]
- [Feature]
- [Feature]

### 3.2 Customer Management
- Create customer profiles
- Edit customer information
- View service history
- View payment history
- View loyalty progress

### 3.3 Service Job Management
- Create service jobs
- Assign technicians and teams
- Manage job statuses
- Track service history
- Handle customer confirmation
- Handle owner approval

### 3.4 Quotation Management
- Create quotations
- Add service items and prices
- Send quotations to customers
- Track customer approval / rejection
- Convert approved quotations into service jobs where applicable

### 3.5 Technician Management
- Manage technician profiles
- Organize teams
- Assign team leaders
- View technician availability
- Track job assignments

### 3.6 Technician Workflow
- View assigned jobs
- View customer and service details
- Update job progress
- Submit job completion details
- Upload service photos

### 3.7 Payment & Receipt Management
- Record payments
- Verify payment transactions
- Generate receipts
- Track payment status
- Prevent duplicate payment records

### 3.8 Commission Management
- Configure commission rules
- Calculate technician commissions
- Review commission amounts
- Owner approval
- Track commission payment status

### 3.9 Loyalty Program
- Track qualifying cleaning visits
- Reward customers after five qualifying visits
- Redeem free cleaning reward
- Start a new loyalty cycle after redemption
- View loyalty history

### 3.10 Finance & Reports
- Revenue reports
- Expense records
- Payment summaries
- Commission summaries
- Monthly and yearly reports

### 3.11 System Settings
- User management
- Role and permission management
- Team management
- Business information
- Service pricing
- Commission settings
- Loyalty settings

## 4. Critical Business Rules

1. Technicians can only view jobs assigned to their teams.
2. Technicians can only access owner-approved jobs.
3. Unconfirmed quotations are not revenue.
4. Revenue is recorded only after payment verification.
5. Prevent duplicate payment transactions.
6. Job completion and payment verification are separate statuses.
7. Commission amounts require owner approval.
8. Technicians can only view their own approved commission information.
9. Loyalty progress only counts qualifying completed cleaning visits.
10. Customers receive a free cleaning reward after five qualifying visits.
11. Redeeming a reward starts a new loyalty cycle.
12. Technicians never collect customer payments; payments go directly to the business account.
13. Historical financial records must be preserved.

## 5. Main Business Workflows

### Service Job Workflow
[Describe the process from job creation to completion]

### Quotation Workflow
[Describe quotation creation, customer response, and approval]

### Payment Workflow
[Describe payment submission, verification, and receipt generation]

### Commission Workflow
[Describe commission calculation and owner approval]

### Loyalty Workflow
[Describe visit accumulation and reward redemption]

## 6. Status Definitions

| Module | Status | Meaning |
|---|---|---|
| Service Job | [ ] | [ ] |
| Quotation | [ ] | [ ] |
| Payment | [ ] | [ ] |
| Commission | [ ] | [ ] |
| Loyalty | [ ] | [ ] |

## 7. Notifications

| Event | Recipient | Notification |
|---|---|---|
| New job | [ ] | [ ] |
| Job assigned | [ ] | [ ] |
| Quotation response | [ ] | [ ] |
| Payment verified | [ ] | [ ] |
| Commission approved | [ ] | [ ] |
| Loyalty reward earned | [ ] | [ ] |

## 8. Non-Functional Requirements

- Responsive desktop, tablet, and mobile interfaces.
- Secure authentication and authorization.
- Reliable financial transactions.
- Data validation.
- Audit logs.
- Database backup and recovery.
- Maintainable and scalable architecture.
- Good performance and usability.

## 9. Out of Scope

- [Feature not included]
- [Feature not included]

## 10. Future Improvements

- [Future feature]
- [Future feature]
- [Future feature]