import { Buyer, Factory, PurchaseOrder, Employee, LeaveRequest, CostSheet, Account, JournalEntry, User, Role } from './types';
import { DEFAULT_ROLES } from './rbac';

export const INITIAL_BUYERS: Buyer[] = [
  {
    id: 'b1',
    name: 'Chubbies, Inc.',
    brand: 'Chubbies',
    addr: '1306 W Oltorf St, Suite A',
    city: 'Austin',
    country: 'United States of America',
    cur: 'USD',
    bmodel: 'Retailer',
    btype: 'Trading',
    margin: 10,
    inco: 'FOB',
    ship: 'Sea',
    pterm: 'TT 60 DAYS',
    cons: 'Chubbies, Inc.',
    consAddr: '1306 W Oltorf St, Suite A, Austin, TX 78704',
    dport: 'Grapevine TX 76051',
    bank: 'Wells Fargo Bank',
    swift: 'WFBUS6S',
    acct: '4482-9901-22',
    tol: 5,
    season: 'SS27',
    size: 'S-XXL'
  },
  {
    id: 'b2',
    name: 'Northwind Apparel GmbH',
    brand: 'Northwind',
    addr: 'Hafenstrasse 12',
    city: 'Hamburg',
    country: 'Germany',
    cur: 'EUR',
    bmodel: 'Agent',
    btype: 'Commission',
    margin: 6,
    inco: 'FCA',
    ship: 'Air',
    pterm: 'LC 90 DAYS AFTER SIGHT',
    cons: 'Northwind Logistics',
    consAddr: 'Hafenstrasse 12, 20457 Hamburg',
    dport: 'Hamburg',
    bank: 'Commerzbank',
    swift: 'COBADEFF',
    acct: 'DE89370400440532013000',
    tol: 3,
    season: 'AW26',
    size: '28-40'
  },
  {
    id: 'b3',
    name: 'Coastline Outfitters Ltd',
    brand: 'Coastline',
    addr: '22 Quay Road',
    city: 'Southampton',
    country: 'United Kingdom',
    cur: 'USD',
    bmodel: 'Wholesaler',
    btype: 'Trading',
    margin: 12,
    inco: 'CIF',
    ship: 'Sea',
    pterm: 'TT 30 DAYS',
    cons: 'Coastline Outfitters Ltd',
    consAddr: '22 Quay Road, Southampton',
    dport: 'Southampton',
    bank: 'Barclays Bank UK',
    swift: 'BARCGB22',
    acct: 'GB29BARC20000088997766',
    tol: 5,
    season: 'AW26',
    size: 'S-XXL'
  }
];

export const INITIAL_FACTORIES: Factory[] = [
  {
    id: 'f1',
    name: 'Noor Leather Garments (PVT) Ltd.',
    addr: 'Plot 14, Korangi Industrial Area',
    city: 'Karachi',
    country: 'Pakistan',
    cname: 'Ahmed Raza',
    email: 'ahmed@noor.example',
    benef: 'Noor Leather Garments (PVT) Ltd.',
    bank: 'Habib Bank Ltd',
    acct: '0042-7788-1100',
    swift: 'HABBPKKA',
    cur: 'USD',
    pterm: 'L/C 90 Days',
    ship: 'By Sea',
    inco: 'FOB',
    tel: '+92 21 35061122',
    desig: 'Director'
  },
  {
    id: 'f2',
    name: 'Indus Denim Mills Pvt Ltd',
    addr: '12-KM Sheikhupura Road',
    city: 'Lahore',
    country: 'Pakistan',
    cname: 'Sana Iqbal',
    email: 'sana@indus.example',
    benef: 'Indus Denim Mills Pvt Ltd',
    bank: 'MCB Bank',
    acct: '1120-5543-7',
    swift: 'MUCBPKKA',
    cur: 'USD',
    pterm: 'TT / Open Invoice 30 Days',
    ship: 'By Sea',
    inco: 'FOB',
    tel: '+92 42 37910055',
    desig: 'Merchandiser'
  },
  {
    id: 'f3',
    name: 'Crescent Knitwear Pvt Ltd',
    addr: 'Small Industrial Estate',
    city: 'Sialkot',
    country: 'Pakistan',
    cname: 'Bilal Khan',
    email: 'bilal@crescent.example',
    benef: 'Crescent Knitwear Pvt Ltd',
    bank: 'Meezan Bank',
    acct: '0300-9921-45',
    swift: 'MEZNPKKA',
    cur: 'USD',
    pterm: 'L/C at Sight',
    ship: 'By Air',
    inco: 'FCA',
    tel: '+92 52 4268800',
    desig: 'General Manager'
  }
];

export const INITIAL_POS: PurchaseOrder[] = [
  {
    no: 'PO-2026-001',
    model: 'Trading',
    b: 'b1',
    f: 'f1',
    season: 'SS27',
    style: 'CH-1021',
    desc: 'Ladies Bottoms - Short',
    range: 'S TO XXL',
    cells: {
      'Navy': { 'S': 60, 'M': 72, 'L': 84, 'XL': 60, 'XXL': 72 },
      'Sand': { 'S': 72, 'M': 84, 'L': 60, 'XL': 72, 'XXL': 84 }
    },
    bp: 8.5,
    fp: 7.2,
    pct: 0,
    fdel: '2026-10-20',
    fterm: 'L/C 90 Days',
    fship: 'By Sea',
    date: '2026-03-12',
    status: 'Open',
    cur: 'USD',
    rev: 0,
    fc: 'FAB-1001',
    fn: '100% Cotton',
    fk: 'Single Jersey',
    fg: '180',
    cpt: 'TT 60 DAYS',
    csd: '2026-10-30',
    shipd: '2026-10-22'
  },
  {
    no: 'PO-2026-002',
    model: 'Trading',
    b: 'b1',
    f: 'f3',
    season: 'SS27',
    style: 'CH-2044',
    desc: 'Knit Polo',
    range: 'XS TO XXL',
    cells: {
      'White': { 'XS': 60, 'S': 72, 'M': 84, 'L': 60, 'XL': 72, 'XXL': 84 },
      'Black': { 'XS': 72, 'S': 84, 'M': 60, 'L': 72, 'XL': 84, 'XXL': 60 },
      'Olive': { 'XS': 84, 'S': 60, 'M': 72, 'L': 84, 'XL': 60, 'XXL': 72 }
    },
    bp: 6.4,
    fp: 5.5,
    pct: 0,
    fdel: '2026-11-05',
    fterm: 'L/C at Sight',
    fship: 'By Air',
    date: '2026-05-20',
    status: 'Open',
    cur: 'USD',
    rev: 0,
    fc: 'FAB-2002',
    fn: '98% Cotton 2% Elastane',
    fk: '3/1 Twill',
    fw: 'Twill',
    fg: '320',
    cpt: 'TT 60 DAYS',
    csd: '2026-11-15'
  },
  {
    no: 'PO-2026-003',
    model: 'Commission',
    b: 'b2',
    f: 'f2',
    season: 'AW26',
    style: 'NW-310',
    desc: 'Denim Pants',
    range: '28 TO 40',
    cells: {
      'Indigo': { '28': 60, '30': 72, '32': 84, '34': 60, '36': 72, '38': 84, '40': 60 },
      'Black': { '28': 72, '30': 84, '32': 60, '34': 72, '36': 84, '38': 60, '40': 72 }
    },
    bp: 14.5,
    fp: 12.9,
    pct: 6,
    cb: 'Buyer',
    fdel: '2026-12-01',
    fterm: 'TT / Open Invoice 30 Days',
    fship: 'By Sea',
    date: '2026-07-02',
    status: 'Open',
    cur: 'USD',
    rev: 0,
    fc: 'FAB-2002',
    fn: '98% Cotton 2% Elastane',
    fk: '3/1 Twill',
    fg: '320',
    cpt: 'LC 90 DAYS AFTER SIGHT',
    csd: '2026-12-10'
  },
  {
    no: 'PO-2026-004',
    model: 'Trading',
    b: 'b3',
    f: 'f3',
    season: 'AW26',
    style: 'CO-778',
    desc: 'Sweatshirt',
    range: 'S TO XXL',
    cells: {
      'Grey': { 'S': 60, 'M': 72, 'L': 84, 'XL': 60, 'XXL': 72 },
      'Navy': { 'S': 72, 'M': 84, 'L': 60, 'XL': 72, 'XXL': 84 }
    },
    bp: 11,
    fp: 9.4,
    pct: 0,
    fdel: '2026-09-25',
    fterm: 'L/C at Sight',
    fship: 'By Air',
    date: '2026-02-15',
    status: 'Shipped',
    cur: 'USD',
    rev: 0,
    cpt: 'TT 30 DAYS',
    csd: '2026-10-02',
    shipd: '2026-09-28'
  },
  {
    no: 'PO-2026-005',
    model: 'Commission',
    b: 'b1',
    f: 'f2',
    season: 'SS27',
    style: 'CH-3090',
    desc: 'Ladies Jeans',
    range: '6 TO 30',
    cells: {
      'Mid Wash': { '6': 60, '8': 72, '10': 84, '12': 60, '14': 72, '16': 84 },
      'Dark Wash': { '6': 72, '8': 84, '10': 60, '12': 72, '14': 84, '16': 60 }
    },
    bp: 13.2,
    fp: 11.6,
    pct: 5,
    cb: 'Buyer',
    fdel: '2026-12-15',
    fterm: 'TT / Open Invoice 30 Days',
    fship: 'By Sea',
    date: '2026-08-10',
    status: 'Open',
    cur: 'USD',
    rev: 0,
    cpt: 'TT 60 DAYS',
    csd: '2026-12-24'
  }
];

export const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'emp1', n: 'Hina Malik', d: 'Merchandising', g: 'Sr. Merchandiser', j: '2022-04-01', s: 185000 },
  { id: 'emp2', n: 'Omar Farooq', d: 'QA/QC', g: 'QA Manager', j: '2021-01-10', s: 210000 },
  { id: 'emp3', n: 'Ayesha Noor', d: 'Shipping', g: 'Documentation Officer', j: '2023-06-15', s: 120000 },
  { id: 'emp4', n: 'Zain Ali', d: 'Accounts', g: 'Accountant', j: '2024-02-01', s: 135000 },
  { id: 'emp5', n: 'Kamran Siddiqui', d: 'Administration', g: 'Admin Manager', j: '2020-08-01', s: 250000 }
];

export const INITIAL_LEAVES: LeaveRequest[] = [
  { id: 'lv1', e: 'Hina Malik', d: 'Merchandising', t: 'Annual', f: '2026-06-10', to: '2026-06-15', r: 'Family vacation', st: 'Approved' },
  { id: 'lv2', e: 'Omar Farooq', d: 'QA/QC', t: 'Sick', f: '2026-08-02', to: '2026-08-04', r: 'Fever and rest', st: 'Approved' },
  { id: 'lv3', e: 'Ayesha Noor', d: 'Shipping', t: 'Casual', f: '2026-10-18', to: '2026-10-19', r: 'Personal work', st: 'Pending' }
];

export const INITIAL_COST_SHEETS: CostSheet[] = [
  {
    id: 'cs1',
    ref: 'CS-001',
    dt: '2026-03-01',
    buyer: 'Chubbies, Inc.',
    style: 'CH-1021',
    desc: 'Ladies Bottoms - Short',
    season: 'SS27',
    po: 'PO-2026-001',
    qty: 716,
    oh: 8,
    pf: 10,
    mg: 10,
    cm: 0,
    tp: 8.5,
    qc: 'USD',
    mdl: 'Trading',
    cb: 'Buyer',
    fac: 'Noor Leather Garments (PVT) Ltd.',
    sec: [
      {
        n: 'Fabric',
        it: [{ n: 'Main fabric (100% Cotton)', u: 'mtr', q: 1.1, w: 5, r: 3.2 }]
      },
      {
        n: 'Trims & accessories',
        it: [
          { n: 'Zipper YKK', u: 'pc', q: 1, w: 0, r: 0.35 },
          { n: 'Button & rivet', u: 'set', q: 1, w: 0, r: 0.20 },
          { n: 'Labels & hangtag', u: 'set', q: 1, w: 0, r: 0.15 }
        ]
      },
      {
        n: 'CMT (cut, make, trim)',
        it: [{ n: 'Stitching / making charge', u: 'pc', q: 1, w: 0, r: 1.25 }]
      },
      {
        n: 'Wash / print / embroidery',
        it: [{ n: 'Garment enzyme wash', u: 'pc', q: 1, w: 0, r: 0.35 }]
      },
      {
        n: 'Packing',
        it: [{ n: 'Polybag & carton share', u: 'pc', q: 1, w: 0, r: 0.25 }]
      },
      {
        n: 'Testing, inspection & freight',
        it: [
          { n: 'Inspection & lab test', u: 'pc', q: 1, w: 0, r: 0.10 },
          { n: 'Inland transport', u: 'pc', q: 1, w: 0, r: 0.15 }
        ]
      }
    ]
  }
];

export const INITIAL_ACCOUNTS: Account[] = [
  // 1. ASSETS
  { id: 'acc-1010', code: '1010', name: 'Cash in Hand (PKR)', type: 'ASSET', category: 'Current Assets', currency: 'PKR', balance: 450000, isActive: true },
  { id: 'acc-1020', code: '1020', name: 'Meezan Bank Current A/c (PKR)', type: 'ASSET', category: 'Current Assets', currency: 'PKR', balance: 3850000, isActive: true },
  { id: 'acc-1030', code: '1030', name: 'HBL Foreign Currency A/c (USD)', type: 'ASSET', category: 'Current Assets', currency: 'USD', balance: 42500, isActive: true },
  { id: 'acc-1100', code: '1100', name: 'Accounts Receivable - Buyers (Trade Debtors)', type: 'ASSET', category: 'Current Assets', currency: 'USD', balance: 18450, isActive: true },
  { id: 'acc-1150', code: '1150', name: 'Advances to Factories / Suppliers', type: 'ASSET', category: 'Current Assets', currency: 'PKR', balance: 650000, isActive: true },
  { id: 'acc-1200', code: '1200', name: 'Security Deposits & Prepayments', type: 'ASSET', category: 'Current Assets', currency: 'PKR', balance: 300000, isActive: true },
  { id: 'acc-1500', code: '1500', name: 'Office Equipment & Computers', type: 'ASSET', category: 'Fixed Assets', currency: 'PKR', balance: 1200000, isActive: true },
  { id: 'acc-1510', code: '1510', name: 'Office Furniture & Fixtures', type: 'ASSET', category: 'Fixed Assets', currency: 'PKR', balance: 850000, isActive: true },

  // 2. LIABILITIES
  { id: 'acc-2010', code: '2010', name: 'Accounts Payable - Factories (Trade Creditors)', type: 'LIABILITY', category: 'Current Liabilities', currency: 'USD', balance: 12800, isActive: true },
  { id: 'acc-2020', code: '2020', name: 'Accounts Payable - Local Vendors (PKR)', type: 'LIABILITY', category: 'Current Liabilities', currency: 'PKR', balance: 220000, isActive: true },
  { id: 'acc-2100', code: '2100', name: 'Accrued Salaries & Benefits', type: 'LIABILITY', category: 'Current Liabilities', currency: 'PKR', balance: 650000, isActive: true },
  { id: 'acc-2110', code: '2110', name: 'Withholding Tax Payable', type: 'LIABILITY', category: 'Current Liabilities', currency: 'PKR', balance: 85000, isActive: true },

  // 3. EQUITY
  { id: 'acc-3010', code: '3010', name: 'Paid-Up Share Capital', type: 'EQUITY', category: 'Equity', currency: 'PKR', balance: 5000000, isActive: true },
  { id: 'acc-3020', code: '3020', name: 'Retained Earnings', type: 'EQUITY', category: 'Equity', currency: 'PKR', balance: 2450000, isActive: true },

  // 4. REVENUE
  { id: 'acc-4010', code: '4010', name: 'Sales Revenue - Trading POs (Export)', type: 'REVENUE', category: 'Operating Revenue', currency: 'USD', balance: 0, isActive: true },
  { id: 'acc-4020', code: '4020', name: 'Commission Income - Sourcing', type: 'REVENUE', category: 'Operating Revenue', currency: 'USD', balance: 0, isActive: true },
  { id: 'acc-4030', code: '4030', name: 'Consulting & Inspection Fee Income', type: 'REVENUE', category: 'Operating Revenue', currency: 'PKR', balance: 0, isActive: true },
  { id: 'acc-4090', code: '4090', name: 'Foreign Exchange Gain / Loss', type: 'REVENUE', category: 'Other Income', currency: 'PKR', balance: 0, isActive: true },

  // 5. EXPENSES
  { id: 'acc-5010', code: '5010', name: 'Cost of Goods Sold - Factory Charges', type: 'EXPENSE', category: 'Cost of Sales', currency: 'USD', balance: 0, isActive: true },
  { id: 'acc-5020', code: '5020', name: 'Fabric & Trims Procurement Expense', type: 'EXPENSE', category: 'Cost of Sales', currency: 'USD', balance: 0, isActive: true },
  { id: 'acc-5030', code: '5030', name: 'Freight, Logistics & Port Charges', type: 'EXPENSE', category: 'Cost of Sales', currency: 'USD', balance: 0, isActive: true },
  { id: 'acc-5100', code: '5100', name: 'Salaries & Staff Benefits', type: 'EXPENSE', category: 'Operating Expenses', currency: 'PKR', balance: 0, isActive: true },
  { id: 'acc-5110', code: '5110', name: 'Office Rent & Utilities', type: 'EXPENSE', category: 'Operating Expenses', currency: 'PKR', balance: 0, isActive: true },
  { id: 'acc-5120', code: '5120', name: 'Quality Inspection & Travel Expense', type: 'EXPENSE', category: 'Operating Expenses', currency: 'PKR', balance: 0, isActive: true },
  { id: 'acc-5130', code: '5130', name: 'Bank Charges & L/C Commission', type: 'EXPENSE', category: 'Operating Expenses', currency: 'PKR', balance: 0, isActive: true },
  { id: 'acc-5140', code: '5140', name: 'Printing, Stationery & Postage', type: 'EXPENSE', category: 'Operating Expenses', currency: 'PKR', balance: 0, isActive: true }
];

export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'jv-2026-001',
    entryNumber: 'JV-2026-0001',
    date: '2026-03-15',
    reference: 'PO-2026-004 / CI-2026-004',
    description: 'Booking shipment revenue & factory cost for PO-2026-004 (Coastline Outfitters)',
    status: 'Posted',
    poNo: 'PO-2026-004',
    lines: [
      {
        accountId: 'acc-1100',
        accountCode: '1100',
        accountName: 'Accounts Receivable - Buyers (Trade Debtors)',
        description: 'Invoice amount receivable from Coastline Outfitters Ltd',
        debit: 7876,
        credit: 0
      },
      {
        accountId: 'acc-5010',
        accountCode: '5010',
        accountName: 'Cost of Goods Sold - Factory Charges',
        description: 'Factory cost payable to Crescent Knitwear Pvt Ltd',
        debit: 6730,
        credit: 0
      },
      {
        accountId: 'acc-4010',
        accountCode: '4010',
        accountName: 'Sales Revenue - Trading POs (Export)',
        description: 'Export sales revenue for 716 pcs sweatshirt',
        debit: 0,
        credit: 7876
      },
      {
        accountId: 'acc-2010',
        accountCode: '2010',
        accountName: 'Accounts Payable - Factories (Trade Creditors)',
        description: 'Factory invoice payable to Crescent Knitwear Pvt Ltd',
        debit: 0,
        credit: 6730
      }
    ]
  },
  {
    id: 'jv-2026-002',
    entryNumber: 'JV-2026-0002',
    date: '2026-04-01',
    reference: 'PAYROLL-2026-03',
    description: 'March 2026 Staff Salaries & Payroll disbursement',
    status: 'Posted',
    lines: [
      {
        accountId: 'acc-5100',
        accountCode: '5100',
        accountName: 'Salaries & Staff Benefits',
        description: 'Gross payroll expense for 5 employees (March 2026)',
        debit: 900000,
        credit: 0
      },
      {
        accountId: 'acc-1020',
        accountCode: '1020',
        accountName: 'Meezan Bank Current A/c (PKR)',
        description: 'Direct bank transfer to employee accounts',
        debit: 0,
        credit: 875000
      },
      {
        accountId: 'acc-2110',
        accountCode: '2110',
        accountName: 'Withholding Tax Payable',
        description: 'Tax deducted at source from salaries',
        debit: 0,
        credit: 25000
      }
    ]
  }
];

export const INITIAL_USERS: User[] = [
  {
    id: 'u-admin',
    email: 'admin@sourix.com',
    name: 'Administrator',
    roleId: 'role-admin',
    isActive: true,
    createdAt: '2026-01-01'
  },
  {
    id: 'u-merchandiser',
    email: 'hina@sourix.com',
    name: 'Hina Malik',
    roleId: 'role-merchandiser',
    employeeId: 'emp1',
    employeeName: 'Hina Malik',
    isActive: true,
    createdAt: '2026-04-01'
  },
  {
    id: 'u-qa',
    email: 'omar@sourix.com',
    name: 'Omar Farooq',
    roleId: 'role-qa',
    employeeId: 'emp2',
    employeeName: 'Omar Farooq',
    isActive: true,
    createdAt: '2026-01-10'
  },
  {
    id: 'u-accounts',
    email: 'zain@sourix.com',
    name: 'Zain Ali',
    roleId: 'role-accounts',
    employeeId: 'emp4',
    employeeName: 'Zain Ali',
    isActive: true,
    createdAt: '2026-02-01'
  },
  {
    id: 'u-shipping',
    email: 'ayesha@sourix.com',
    name: 'Ayesha Noor',
    roleId: 'role-shipping',
    employeeId: 'emp3',
    employeeName: 'Ayesha Noor',
    isActive: true,
    createdAt: '2026-06-15'
  }
];

export const DEFAULT_TC = [
  "1. All articles with zippers must use YKK zippers or the zipper supplier/brand nominated by the customer.",
  "2. All colour matching to be done under D65 and TL84 to ensure metamerism-free colours.",
  "3. All deliveries are fixed and any delays will be liable for penalties as per the buyer's general instructions.",
  "4. All garments and packing material shipped must be free of SVHC substances listed in the latest ECHA Candidate List.",
  "5. All parts of the garment, including prints and accessories, must be free of PVC.",
  "6. All parts must be free of AZO amines and other restricted substances banned by European textile import law and Oeko-Tex Standard 100 (latest version).",
  "7. Any metal trim used in the garment must be nickel free as per European textile import regulation.",
  "8. Ship the goods within the allowed short/over shipment limits. No part shipment allowed.",
  "9. The purchase order and production worksheet with all production and packing details will be provided separately.",
  "10. Use of child labour in any production process is strictly prohibited."
].join('\n');
