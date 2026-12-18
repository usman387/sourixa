# Sourix Sourcing Private Limited - Next.js & PostgreSQL ERP

A complete, production-ready Enterprise Resource Planning (ERP) web application built with **Next.js 14**, **React 18**, **TypeScript**, and **PostgreSQL** (via **Prisma ORM**).

This system preserves the exact color scheme (`#0b2455` Navy, `#c59a2e` Gold, `#1f7a4d` Forest Green), typography, layout, and print formatting of the original Sourix ERP, while upgrading it into a full-stack architecture with **PostgreSQL Database**, comprehensive **Financial Accounts & Reports**, and **Role-Based Access Control (RBAC)**.

---

## 🌟 Key Features & Modules

1. **Dashboard (📊)**: Executive KPI cards, PO pipeline stages, customer volume distribution charts, and quick PO viewer.
2. **Buyers / Customers (🏢)**: CRM database, Incoterms, customer payment terms, currency management, consignee details, and custom shipment modes.
3. **Factories / Suppliers (🏭)**: Sourcing directory, bank remittance coordinates, payment terms, contact persons, and supplier terms.
4. **Purchase Orders (📝)**: Multi-color and multi-size matrix grid builder, trading and commission models, fabric library integration, revision tracking, carton dimensions, and formal print copy.
5. **Proforma Invoice (💵)**: Commercial quotation with automatic seller/buyer details, bank remittance coordinates, remarks, and print layout.
6. **Commercial Invoice (🚢)**: Export invoice with shipment marks, shipping quantities, unit prices, discounts, and LC details.
7. **Packing List (📦)**: Solid and ratio pack carton management, gross/net weight calculation, CBM volume calculation, and Order vs. Pack reconciliation.
8. **Time & Action Plan (⏱️)**: 16 critical merchandising and production milestones, back-calculated from factory delivery date, tracking on-time, at-risk, and delayed steps.
9. **QA Inspection (🔍)**: ISO 2859-1 (AQL) sampling plan (Level I, II, III), workmanship checklist evaluation, major and minor defect logging, defect photos, measurement sheets, and inspector sign-off.
10. **Garment Cost Sheet (🧮)**: Comprehensive fabric, trims, CMT, washing, packing, and freight breakdown with consumption, wastage %, overheads %, target price comparison, and quote currency.
11. **Accounts & Financial Management (💰 - NEW MODULE)**:
    - **Chart of Accounts (COA)**: Hierarchical account directory (Assets, Liabilities, Equity, Revenue, Expenses).
    - **Journal Vouchers (JV)**: Double-entry balanced voucher posting (validating Total Debits = Total Credits).
    - **Cash & Bank Book**: Customer receipts from buyers, supplier payments to factories, and expense vouchers.
    - **Trial Balance**: Account-wise debit/credit summary with balance verification banner.
    - **General Ledger**: Account statement with chronological debit, credit, and running balance.
    - **Profit & Loss (Income Statement)**: Revenue, Cost of Goods Sold (COGS), Gross Profit, Operating Expenses, and Net Profit/Loss.
    - **Balance Sheet**: Current & Fixed Assets, Current Liabilities, and Equity (Assets = Liabilities + Equity).
12. **Human Resources & Payroll (👥)**: Staff directory, department organization, leave requests & approval workflow, payroll register, and printable monthly salary payslips.
13. **Analytical Reports (📈)**: Order reports, profit & commission breakdown, monthly performance, T&A delay audit, and factory quality summaries.
14. **Role & User Access Control (🔐 - NEW MODULE)**:
    - Admin can assign roles to employees.
    - Dynamic sidebar: employees only see and access authorized modules.
    - Custom role creation with granular permission matrix toggles.

---

## 🚀 Quick Setup & Installation Guide (مقامی طور پر چلانے کا طریقہ)

### 1. Prerequisites (ضروری سافٹ ویئر)
- **Node.js**: v18.0.0 or higher ([Download Node.js](https://nodejs.org/))
- **PostgreSQL**: v13 or higher (or Docker)
- **Git** (optional)

---

### 2. Step-by-Step Installation (مرحلہ وار طریقہ کار)

#### Step 1: Extract the ZIP file
Extract `sourix-erp-nextjs.zip` into your desired folder and open the folder in your terminal / command prompt:
```bash
cd sourix-erp-nextjs
```

#### Step 2: Install NPM Dependencies
```bash
npm install
```

#### Step 3: Configure Environment Variables
Copy the `.env.example` file to `.env`:
```bash
cp .env.example .env
```
Open `.env` in any text editor and update your PostgreSQL connection string:
```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/sourix_erp?schema=public"
JWT_SECRET="sourix_erp_jwt_secret_super_secure_key_2026_pk"
PORT=3000
```

> **Optional (Docker 1-Click PostgreSQL):**
> If you have Docker installed, you can start a local PostgreSQL container with one command:
> ```bash
> docker compose up -d
> ```

#### Step 4: Run Database Migrations & Seed Initial Data
Run the following commands to create all database tables in PostgreSQL and load all demo data:
```bash
# Push schema directly to PostgreSQL
npx prisma db push

# Seed initial buyers, factories, POs, accounts, employees, and roles
npm run prisma:seed
```

*(Alternatively, you can import the raw SQL file `sql/schema.sql` directly into pgAdmin, DBeaver, Supabase, or psql).*

#### Step 5: Start the Development Server
```bash
npm run dev
```
Open your browser and navigate to:
```
http://localhost:3000
```

---

## 🔑 Default Login Credentials (پہلے سے موجود لاگ ان تفصیلات)

You can log in directly at `http://localhost:3000/login` or click any **1-Click Quick Login** button on the login screen:

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **👑 Super Admin** | `admin@sourix.com` | `admin123` | **Full Access** to all modules, settings & role assignment |
| **📝 Merchandiser** | `hina@sourix.com` | `user123` | Buyers, Factories, POs, Proforma, Cost Sheet, T&A, Reports |
| **💰 Accounts & Finance** | `zain@sourix.com` | `user123` | Accounts, COA, Journal, Cash/Bank, Financial Reports, Payroll |
| **🔍 QA/QC Manager** | `omar@sourix.com` | `user123` | QA Inspections, AQL Audits, PO viewer, Reports |
| **🚢 Shipping Officer** | `ayesha@sourix.com` | `user123` | Packing List, Commercial Invoice, T&A, PO viewer |

---

## 📂 Project Architecture

```
sourix-erp-nextjs/
├── app/
│   ├── layout.tsx                     # Root Next.js layout & metadata
│   ├── page.tsx                       # Main ERP single-page application
│   ├── login/page.tsx                 # Authentication & Quick Role selector
│   └── api/                           # Next.js API Backend Route Handlers
│       ├── auth/                      # Login, logout, session verification
│       ├── buyers/                    # Buyer CRM endpoints
│       ├── factories/                 # Supplier endpoints
│       ├── purchase-orders/           # PO CRUD endpoints
│       ├── accounts/                  # Chart of accounts, journal, reports
│       │   ├── chart/                 # COA management
│       │   ├── journal/               # Balanced double-entry posting
│       │   ├── payments/              # Cash & bank receipts/payments
│       │   └── reports/               # Trial Balance, Ledger, P&L, Balance Sheet
│       ├── hr/                        # Employees, leaves, salary slips
│       ├── roles/                     # Role management & permissions
│       ├── users/                     # User management & role assignment
│       └── cost-sheets/               # Garment costing endpoints
├── components/                        # Modular React UI Components
│   ├── Sidebar.tsx                    # Role-aware navigation sidebar
│   ├── Header.tsx                     # User badge, dark mode, quick logout
│   ├── Dashboard.tsx                  # Executive analytics dashboard
│   ├── BuyersModule.tsx               # Customer CRM module
│   ├── FactoriesModule.tsx            # Factory supplier module
│   ├── PurchaseOrdersModule.tsx       # PO matrix builder & formal PO document
│   ├── ProformaInvoiceModule.tsx      # PI generation & bank remit details
│   ├── CommercialInvoiceModule.tsx    # Commercial export invoice
│   ├── PackingListModule.tsx          # Solid & ratio pack list manager
│   ├── TimeActionModule.tsx           # 16-milestone T&A critical path
│   ├── QAInspectionModule.tsx         # AQL inspection & defect logging
│   ├── CostSheetModule.tsx            # Garment pre-production costing
│   ├── AccountsModule.tsx             # Complete financial accounts & reports
│   ├── HRModule.tsx                   # Human resources, leaves & salary slips
│   ├── ReportsModule.tsx              # Analytics & filtering reports
│   ├── UserRoleManagement.tsx         # Admin role assignment & permission matrix
│   └── Toast.tsx                      # Toast notification system
├── lib/
│   ├── types.ts                       # Complete TypeScript interfaces
│   ├── rbac.ts                        # Permissions list, default roles, checkers
│   ├── prisma.ts                      # Prisma client singleton
│   ├── auth.ts                        # JWT token & bcrypt hashing utilities
│   ├── initialData.ts                 # Seed datasets from the original ERP
│   └── utils.ts                       # AQL calculator, matrix math, date utils
├── prisma/
│   ├── schema.prisma                  # PostgreSQL database relational schema
│   └── seed.ts                        # Database seeding script
├── sql/
│   └── schema.sql                     # Raw PostgreSQL DDL script
├── public/
│   └── logo.png                       # Official Sourix Sourcing company logo
├── styles/
│   └── globals.css                    # Exact color scheme, layout & print styles
├── docker-compose.yml                 # PostgreSQL container configuration
├── .env.example                       # Environment variables template
├── package.json                       # Dependencies & scripts
└── tsconfig.json                      # TypeScript configuration
```

---

##  اردو ہدایات (Urdu Instructions)

1. **فائل کو ان زپ (Unzip) کریں:**
   `sourix-erp-nextjs.zip` فائل کو ایکسٹریکٹ کریں اور ٹرمینل یا کمانڈ پرامپٹ میں فولڈر کھولیں۔
2. **لائبریریز انسٹال کریں:**
   ```bash
   npm install
   ```
3. **ڈیٹا بیس کنکشن سیٹ کریں:**
   `.env.example` کو رینیم کر کے `.env` بنائیں اور اپنے PostgreSQL کا کنکشن اسٹرنگ لکھیں:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/sourix_erp?schema=public"
   ```
4. **ڈیٹا بیس ٹیبلز بنائیں اور ڈیٹا لوڈ کریں:**
   ```bash
   npx prisma db push
   npm run prisma:seed
   ```
5. **ای آر پی شروع کریں:**
   ```bash
   npm run dev
   ```
   براؤزر میں `http://localhost:3000` کھولیں۔ آپ کے سامنے پورا ای آر پی بمع اکاؤنٹس، رپورٹس، اور ایڈمن رول کنٹرول کے ساتھ آن لائن ہو جائے گا۔

---

*Sourix Sourcing Private Limited ERP — Next.js & PostgreSQL Edition*
