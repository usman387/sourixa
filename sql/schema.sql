-- =============================================================================
-- Sourix Sourcing Private Limited - ERP Database Schema (PostgreSQL)
-- Compatible with PostgreSQL 13, 14, 15, 16
-- =============================================================================

-- Drop tables if exist (in reverse dependency order)
DROP TABLE IF EXISTS "payment_receipts" CASCADE;
DROP TABLE IF EXISTS "journal_lines" CASCADE;
DROP TABLE IF EXISTS "journal_entries" CASCADE;
DROP TABLE IF EXISTS "accounts" CASCADE;
DROP TABLE IF EXISTS "salary_slips" CASCADE;
DROP TABLE IF EXISTS "leave_requests" CASCADE;
DROP TABLE IF EXISTS "time_action_plans" CASCADE;
DROP TABLE IF EXISTS "packing_lists" CASCADE;
DROP TABLE IF EXISTS "commercial_invoices" CASCADE;
DROP TABLE IF EXISTS "proforma_invoices" CASCADE;
DROP TABLE IF EXISTS "qa_inspections" CASCADE;
DROP TABLE IF EXISTS "cost_sheets" CASCADE;
DROP TABLE IF EXISTS "purchase_orders" CASCADE;
DROP TABLE IF EXISTS "factories" CASCADE;
DROP TABLE IF EXISTS "buyers" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;
DROP TABLE IF EXISTS "roles" CASCADE;
DROP TABLE IF EXISTS "employees" CASCADE;

DROP TYPE IF EXISTS "AccountType" CASCADE;

CREATE TYPE "AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');

-- -----------------------------------------------------------------------------
-- 1. ROLES & USERS (RBAC)
-- -----------------------------------------------------------------------------
CREATE TABLE "roles" (
    "id" VARCHAR(64) PRIMARY KEY,
    "name" VARCHAR(64) NOT NULL UNIQUE,
    "description" TEXT,
    "isSystem" BOOLEAN DEFAULT false,
    "permissions" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "employees" (
    "id" VARCHAR(64) PRIMARY KEY,
    "n" VARCHAR(128) NOT NULL,
    "d" VARCHAR(128) NOT NULL,
    "g" VARCHAR(128) NOT NULL,
    "j" VARCHAR(32) NOT NULL,
    "s" DOUBLE PRECISION NOT NULL,
    "p" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "users" (
    "id" VARCHAR(64) PRIMARY KEY,
    "email" VARCHAR(128) NOT NULL UNIQUE,
    "passwordHash" VARCHAR(255) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "roleId" VARCHAR(64) NOT NULL REFERENCES "roles"("id") ON DELETE RESTRICT,
    "employeeId" VARCHAR(64) UNIQUE REFERENCES "employees"("id") ON DELETE SET NULL,
    "isActive" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 2. BUYERS & FACTORIES
-- -----------------------------------------------------------------------------
CREATE TABLE "buyers" (
    "id" VARCHAR(64) PRIMARY KEY,
    "name" VARCHAR(255) NOT NULL,
    "brand" VARCHAR(128),
    "addr" TEXT NOT NULL,
    "city" VARCHAR(128) NOT NULL,
    "country" VARCHAR(128) NOT NULL,
    "cur" VARCHAR(16) DEFAULT 'USD',
    "bmodel" VARCHAR(64) DEFAULT 'Retailer',
    "btype" VARCHAR(64) DEFAULT 'Trading',
    "margin" DOUBLE PRECISION DEFAULT 10,
    "inco" VARCHAR(32) DEFAULT 'FOB',
    "ship" VARCHAR(32) DEFAULT 'Sea',
    "pterm" VARCHAR(128) NOT NULL,
    "cons" VARCHAR(255),
    "consAddr" TEXT,
    "dport" VARCHAR(128),
    "bank" VARCHAR(128),
    "swift" VARCHAR(64),
    "acct" VARCHAR(128),
    "tol" DOUBLE PRECISION DEFAULT 5,
    "season" VARCHAR(64),
    "size" VARCHAR(64),
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "factories" (
    "id" VARCHAR(64) PRIMARY KEY,
    "name" VARCHAR(255) NOT NULL,
    "addr" TEXT NOT NULL,
    "city" VARCHAR(128) NOT NULL,
    "country" VARCHAR(128) DEFAULT 'Pakistan',
    "cname" VARCHAR(128) NOT NULL,
    "email" VARCHAR(128),
    "benef" VARCHAR(255) NOT NULL,
    "bank" VARCHAR(128),
    "acct" VARCHAR(128) NOT NULL,
    "swift" VARCHAR(64),
    "cur" VARCHAR(16) DEFAULT 'USD',
    "pterm" VARCHAR(128) NOT NULL,
    "ship" VARCHAR(64) DEFAULT 'By Sea',
    "inco" VARCHAR(32) DEFAULT 'FOB',
    "tel" VARCHAR(64),
    "desig" VARCHAR(128),
    "phone" VARCHAR(64),
    "iban" VARCHAR(128),
    "baddr" TEXT,
    "rex" VARCHAR(128),
    "buyer" VARCHAR(255),
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 3. PURCHASE ORDERS & COST SHEETS
-- -----------------------------------------------------------------------------
CREATE TABLE "purchase_orders" (
    "no" VARCHAR(64) PRIMARY KEY,
    "model" VARCHAR(32) DEFAULT 'Trading',
    "buyerId" VARCHAR(64) NOT NULL REFERENCES "buyers"("id"),
    "factoryId" VARCHAR(64) NOT NULL REFERENCES "factories"("id"),
    "season" VARCHAR(64),
    "style" VARCHAR(128) NOT NULL,
    "desc" TEXT,
    "range" VARCHAR(128) DEFAULT 'XS TO XXL',
    "cells" TEXT DEFAULT '{}',
    "bp" DOUBLE PRECISION DEFAULT 0,
    "fp" DOUBLE PRECISION DEFAULT 0,
    "pct" DOUBLE PRECISION DEFAULT 0,
    "cb" VARCHAR(32) DEFAULT 'Buyer',
    "pct2" DOUBLE PRECISION DEFAULT 0,
    "fdel" VARCHAR(32) NOT NULL,
    "fterm" VARCHAR(128),
    "fship" VARCHAR(64),
    "cpt" VARCHAR(128),
    "csd" VARCHAR(32),
    "shipd" VARCHAR(32),
    "status" VARCHAR(32) DEFAULT 'Open',
    "cur" VARCHAR(16) DEFAULT 'USD',
    "rev" INT DEFAULT 0,
    "fc" VARCHAR(64),
    "fn" VARCHAR(255),
    "fk" VARCHAR(128),
    "fw" VARCHAR(128),
    "fg" VARCHAR(64),
    "csz" TEXT,
    "showRatio" BOOLEAN DEFAULT false,
    "date" VARCHAR(32) NOT NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "cost_sheets" (
    "id" VARCHAR(64) PRIMARY KEY,
    "ref" VARCHAR(64) UNIQUE NOT NULL,
    "date" VARCHAR(32) NOT NULL,
    "buyer" VARCHAR(255),
    "style" VARCHAR(128),
    "desc" TEXT,
    "season" VARCHAR(64),
    "po" VARCHAR(64),
    "qty" DOUBLE PRECISION DEFAULT 1000,
    "oh" DOUBLE PRECISION DEFAULT 8,
    "pf" DOUBLE PRECISION DEFAULT 10,
    "mg" DOUBLE PRECISION DEFAULT 10,
    "cm" DOUBLE PRECISION DEFAULT 10,
    "tp" DOUBLE PRECISION,
    "qc" VARCHAR(16) DEFAULT 'USD',
    "mdl" VARCHAR(32) DEFAULT 'Trading',
    "cb" VARCHAR(32) DEFAULT 'Buyer',
    "fac" VARCHAR(255),
    "img" TEXT,
    "sec" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 4. QA, INVOICES, PACKING, T&A
-- -----------------------------------------------------------------------------
CREATE TABLE "qa_inspections" (
    "id" VARCHAR(64) PRIMARY KEY,
    "no" VARCHAR(64) UNIQUE NOT NULL,
    "type" VARCHAR(64) DEFAULT 'Final',
    "poNo" VARCHAR(64) NOT NULL REFERENCES "purchase_orders"("no") ON DELETE CASCADE,
    "date" VARCHAR(32) NOT NULL,
    "by" VARCHAR(128) NOT NULL,
    "dg" VARCHAR(128),
    "season" VARCHAR(64),
    "supplier" VARCHAR(255),
    "factory" VARCHAR(255),
    "style" VARCHAR(128),
    "buyer" VARCHAR(255),
    "oq" DOUBLE PRECISION DEFAULT 0,
    "lot" DOUBLE PRECISION DEFAULT 0,
    "level" VARCHAR(16) DEFAULT 'II',
    "am" DOUBLE PRECISION DEFAULT 2.5,
    "an" DOUBLE PRECISION DEFAULT 4.0,
    "pc" DOUBLE PRECISION DEFAULT 0,
    "cof" DOUBLE PRECISION DEFAULT 0,
    "ccx" DOUBLE PRECISION DEFAULT 0,
    "cut" DOUBLE PRECISION,
    "pk" DOUBLE PRECISION,
    "sq" DOUBLE PRECISION,
    "mj" INT DEFAULT 0,
    "mn" INT DEFAULT 0,
    "result" VARCHAR(32) DEFAULT 'Accepted',
    "cols" TEXT DEFAULT '[]',
    "cg" TEXT DEFAULT '[]',
    "def" TEXT DEFAULT '[]',
    "ph" TEXT DEFAULT '[]',
    "ms" TEXT DEFAULT '[]',
    "remarks" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "proforma_invoices" (
    "id" VARCHAR(64) PRIMARY KEY,
    "poNo" VARCHAR(64) NOT NULL REFERENCES "purchase_orders"("no") ON DELETE CASCADE,
    "no" VARCHAR(64) UNIQUE NOT NULL,
    "dt" VARCHAR(32),
    "vd" VARCHAR(32),
    "sel" TEXT,
    "buy" TEXT,
    "pay" VARCHAR(128),
    "del" VARCHAR(128),
    "rem" TEXT,
    "bn" VARCHAR(128),
    "bs" VARCHAR(64),
    "ba" VARCHAR(128),
    "bb" VARCHAR(255),
    "bx" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "commercial_invoices" (
    "id" VARCHAR(64) PRIMARY KEY,
    "poNo" VARCHAR(64) NOT NULL REFERENCES "purchase_orders"("no") ON DELETE CASCADE,
    "no" VARCHAR(64) UNIQUE NOT NULL,
    "dt" VARCHAR(32),
    "lc" VARCHAR(128),
    "sm" VARCHAR(64),
    "dep" VARCHAR(32),
    "op" VARCHAR(128) DEFAULT 'Karachi',
    "dp" VARCHAR(128),
    "mi" VARCHAR(128),
    "mid" VARCHAR(128),
    "ct" INT DEFAULT 0,
    "pb" VARCHAR(64) DEFAULT 'Buyer price',
    "sel" TEXT,
    "shp" TEXT,
    "cons" TEXT,
    "pay" VARCHAR(128),
    "del" VARCHAR(128),
    "bb" VARCHAR(255),
    "bn" VARCHAR(128),
    "ba" VARCHAR(128),
    "bs" VARCHAR(64),
    "sq" TEXT DEFAULT '{}',
    "hs" VARCHAR(64),
    "disc" DOUBLE PRECISION DEFAULT 0,
    "asd" VARCHAR(32),
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "packing_lists" (
    "id" VARCHAR(64) PRIMARY KEY,
    "poNo" VARCHAR(64) NOT NULL REFERENCES "purchase_orders"("no") ON DELETE CASCADE,
    "no" VARCHAR(64),
    "dt" VARCHAR(32),
    "fac" TEXT,
    "ov" BOOLEAN DEFAULT false,
    "saved" BOOLEAN DEFAULT false,
    "g" TEXT DEFAULT '[]',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "time_action_plans" (
    "id" VARCHAR(64) PRIMARY KEY,
    "poNo" VARCHAR(64) NOT NULL REFERENCES "purchase_orders"("no") ON DELETE CASCADE,
    "milestoneIndex" INT NOT NULL,
    "milestoneName" VARCHAR(128) NOT NULL,
    "leadDays" INT NOT NULL,
    "plannedDate" VARCHAR(32) NOT NULL,
    "actualDate" VARCHAR(32),
    "owner" VARCHAR(64) NOT NULL,
    "status" VARCHAR(32) DEFAULT 'On time',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("poNo", "milestoneIndex")
);

-- -----------------------------------------------------------------------------
-- 5. HR & LEAVES
-- -----------------------------------------------------------------------------
CREATE TABLE "leave_requests" (
    "id" VARCHAR(64) PRIMARY KEY,
    "employeeId" VARCHAR(64) REFERENCES "employees"("id") ON DELETE SET NULL,
    "e" VARCHAR(128) NOT NULL,
    "d" VARCHAR(128),
    "t" VARCHAR(64) NOT NULL,
    "f" VARCHAR(32) NOT NULL,
    "to" VARCHAR(32) NOT NULL,
    "r" TEXT,
    "st" VARCHAR(32) DEFAULT 'Pending',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "salary_slips" (
    "id" VARCHAR(64) PRIMARY KEY,
    "employeeId" VARCHAR(64) REFERENCES "employees"("id") ON DELETE SET NULL,
    "m" VARCHAR(32) NOT NULL,
    "empName" VARCHAR(128) NOT NULL,
    "dept" VARCHAR(128),
    "gross" DOUBLE PRECISION NOT NULL,
    "al" DOUBLE PRECISION DEFAULT 0,
    "de" DOUBLE PRECISION DEFAULT 0,
    "net" DOUBLE PRECISION NOT NULL,
    "status" VARCHAR(32) DEFAULT 'Paid',
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("m", "empName")
);

-- -----------------------------------------------------------------------------
-- 6. ACCOUNTS & FINANCIAL MANAGEMENT
-- -----------------------------------------------------------------------------
CREATE TABLE "accounts" (
    "id" VARCHAR(64) PRIMARY KEY,
    "code" VARCHAR(32) UNIQUE NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" "AccountType" NOT NULL,
    "category" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "currency" VARCHAR(16) DEFAULT 'PKR',
    "isActive" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "journal_entries" (
    "id" VARCHAR(64) PRIMARY KEY,
    "entryNumber" VARCHAR(64) UNIQUE NOT NULL,
    "date" VARCHAR(32) NOT NULL,
    "reference" VARCHAR(128),
    "description" TEXT NOT NULL,
    "status" VARCHAR(32) DEFAULT 'Posted',
    "poNo" VARCHAR(64) REFERENCES "purchase_orders"("no") ON DELETE SET NULL,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "journal_lines" (
    "id" VARCHAR(64) PRIMARY KEY,
    "entryId" VARCHAR(64) NOT NULL REFERENCES "journal_entries"("id") ON DELETE CASCADE,
    "accountId" VARCHAR(64) NOT NULL REFERENCES "accounts"("id") ON DELETE RESTRICT,
    "description" TEXT,
    "debit" DOUBLE PRECISION DEFAULT 0,
    "credit" DOUBLE PRECISION DEFAULT 0
);

CREATE TABLE "payment_receipts" (
    "id" VARCHAR(64) PRIMARY KEY,
    "voucherNo" VARCHAR(64) UNIQUE NOT NULL,
    "type" VARCHAR(32) NOT NULL,
    "date" VARCHAR(32) NOT NULL,
    "partyName" VARCHAR(255) NOT NULL,
    "partyType" VARCHAR(64) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" VARCHAR(16) DEFAULT 'USD',
    "exchangeRate" DOUBLE PRECISION DEFAULT 280.0,
    "amountPkr" DOUBLE PRECISION NOT NULL,
    "paymentMethod" VARCHAR(64) DEFAULT 'Bank Transfer',
    "bankAccount" VARCHAR(128),
    "referencePoNo" VARCHAR(64),
    "referenceDocNo" VARCHAR(64),
    "memo" TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for optimal querying
CREATE INDEX "idx_po_buyer" ON "purchase_orders"("buyerId");
CREATE INDEX "idx_po_factory" ON "purchase_orders"("factoryId");
CREATE INDEX "idx_po_status" ON "purchase_orders"("status");
CREATE INDEX "idx_journal_date" ON "journal_entries"("date");
CREATE INDEX "idx_journal_lines_account" ON "journal_lines"("accountId");
CREATE INDEX "idx_accounts_type" ON "accounts"("type");
