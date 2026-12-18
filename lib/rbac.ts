import { Permission, Role, User } from './types';

export interface PermissionGroup {
  name: string;
  permissions: {
    code: Permission;
    label: string;
    description: string;
  }[];
}

export const ALL_PERMISSIONS: PermissionGroup[] = [
  {
    name: 'Dashboard',
    permissions: [
      { code: 'dashboard.view', label: 'View Dashboard', description: 'Can view executive KPIs and performance overview' }
    ]
  },
  {
    name: 'CRM & Sourcing',
    permissions: [
      { code: 'buyers.view', label: 'View Buyers', description: 'Can view customer directory and terms' },
      { code: 'buyers.edit', label: 'Manage Buyers', description: 'Can add and edit customer records' },
      { code: 'factories.view', label: 'View Factories', description: 'Can view supplier directory and terms' },
      { code: 'factories.edit', label: 'Manage Factories', description: 'Can add and edit supplier records' }
    ]
  },
  {
    name: 'Purchase Orders & Costing',
    permissions: [
      { code: 'po.view', label: 'View POs', description: 'Can view purchase order documents and list' },
      { code: 'po.create', label: 'Create POs', description: 'Can generate new purchase orders' },
      { code: 'po.edit', label: 'Amend POs', description: 'Can amend quantities, prices, and terms' },
      { code: 'po.delete', label: 'Delete POs', description: 'Can remove purchase orders' },
      { code: 'pi.view', label: 'View Proforma', description: 'Can view proforma invoices' },
      { code: 'pi.edit', label: 'Manage Proforma', description: 'Can edit and save proforma invoices' },
      { code: 'costsheet.view', label: 'View Cost Sheet', description: 'Can view garment costing calculations' },
      { code: 'costsheet.edit', label: 'Manage Cost Sheet', description: 'Can build, calculate and save cost sheets' }
    ]
  },
  {
    name: 'Production & Inspection',
    permissions: [
      { code: 'ta.view', label: 'View T&A', description: 'Can view Time & Action tracking schedule' },
      { code: 'ta.edit', label: 'Update T&A', description: 'Can update milestone actual completion dates' },
      { code: 'qa.view', label: 'View QA Reports', description: 'Can view quality inspection reports' },
      { code: 'qa.edit', label: 'Manage QA Reports', description: 'Can perform inspections and log defects' }
    ]
  },
  {
    name: 'Logistics & Invoicing',
    permissions: [
      { code: 'packing.view', label: 'View Packing Lists', description: 'Can view carton packing sheets' },
      { code: 'packing.edit', label: 'Manage Packing Lists', description: 'Can add carton groups and ratio packs' },
      { code: 'invoice.view', label: 'View Commercial Invoices', description: 'Can view commercial invoices' },
      { code: 'invoice.edit', label: 'Manage Commercial Invoices', description: 'Can generate and edit shipping invoices' }
    ]
  },
  {
    name: 'Human Resources',
    permissions: [
      { code: 'hr.view', label: 'View HR & Staff', description: 'Can view employee list and leave status' },
      { code: 'hr.edit', label: 'Manage Employees & Leaves', description: 'Can add staff and approve/reject leaves' },
      { code: 'hr.payroll', label: 'Payroll & Salary Slips', description: 'Can view gross salaries and generate slips' }
    ]
  },
  {
    name: 'Accounts & Financials',
    permissions: [
      { code: 'accounts.view', label: 'View Accounts', description: 'Can view Chart of Accounts and balances' },
      { code: 'accounts.entries', label: 'Journal & Payments', description: 'Can post journal entries and cash/bank vouchers' },
      { code: 'accounts.reports', label: 'Financial Reports', description: 'Can view General Ledger, Trial Balance, P&L, Balance Sheet' }
    ]
  },
  {
    name: 'Business Analytics & Reports',
    permissions: [
      { code: 'reports.view', label: 'View ERP Reports', description: 'Can view order summaries, factory delivery and profit reports' }
    ]
  },
  {
    name: 'Administration & Security',
    permissions: [
      { code: 'users.manage', label: 'Manage Users', description: 'Can create user accounts and assign roles' },
      { code: 'roles.manage', label: 'Manage Roles', description: 'Can customize role permissions matrix' }
    ]
  }
];

export const ALL_PERMISSION_CODES: Permission[] = ALL_PERMISSIONS.flatMap(g => g.permissions.map(p => p.code));

export const DEFAULT_ROLES: Role[] = [
  {
    id: 'role-admin',
    name: 'Admin',
    description: 'Full unrestricted system access, role assignment, and administrative control',
    isSystem: true,
    permissions: ALL_PERMISSION_CODES
  },
  {
    id: 'role-merchandiser',
    name: 'Merchandiser',
    description: 'Handles Buyers, Factories, Purchase Orders, Proforma Invoices, Cost Sheets, and T&A schedules',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'buyers.view',
      'buyers.edit',
      'factories.view',
      'factories.edit',
      'po.view',
      'po.create',
      'po.edit',
      'pi.view',
      'pi.edit',
      'costsheet.view',
      'costsheet.edit',
      'ta.view',
      'ta.edit',
      'qa.view',
      'packing.view',
      'reports.view'
    ]
  },
  {
    id: 'role-accounts',
    name: 'Accounts & Finance',
    description: 'Full accounting, chart of accounts, vouchers, customer receipts, supplier payments, financial statements',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'accounts.view',
      'accounts.entries',
      'accounts.reports',
      'invoice.view',
      'pi.view',
      'po.view',
      'costsheet.view',
      'hr.view',
      'hr.payroll',
      'reports.view'
    ]
  },
  {
    id: 'role-qa',
    name: 'QA / QC Manager',
    description: 'Quality assurance, AQL sampling, inspection reports, workmanship checklists, defect tracking',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'qa.view',
      'qa.edit',
      'po.view',
      'ta.view',
      'reports.view'
    ]
  },
  {
    id: 'role-shipping',
    name: 'Shipping & Logistics',
    description: 'Handles packing lists, carton markings, commercial invoices, shipping marks and export logistics',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'packing.view',
      'packing.edit',
      'invoice.view',
      'invoice.edit',
      'po.view',
      'ta.view',
      'ta.edit',
      'reports.view'
    ]
  },
  {
    id: 'role-hr',
    name: 'HR Manager',
    description: 'Employee records, department management, leave approvals, payroll and monthly salary slips',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'hr.view',
      'hr.edit',
      'hr.payroll'
    ]
  }
];

export function hasPermission(user: User | null | undefined, permission: Permission): boolean {
  if (!user || !user.isActive) return false;
  if (user.role?.name === 'Admin' || user.roleId === 'role-admin') return true;
  return user.role?.permissions?.includes(permission) ?? false;
}

export function canAccessTab(user: User | null | undefined, tabKey: string): boolean {
  if (!user || !user.isActive) return false;
  if (user.role?.name === 'Admin' || user.roleId === 'role-admin') return true;

  const permissions = user.role?.permissions || [];

  switch (tabKey) {
    case 'd':
      return permissions.includes('dashboard.view');
    case 'b':
      return permissions.includes('buyers.view');
    case 'f':
      return permissions.includes('factories.view');
    case 'po':
    case 'pv':
      return permissions.includes('po.view');
    case 'pi':
      return permissions.includes('pi.view');
    case 'cs':
      return permissions.includes('costsheet.view');
    case 'ta':
      return permissions.includes('ta.view');
    case 'qa':
      return permissions.includes('qa.view');
    case 'pl':
      return permissions.includes('packing.view');
    case 'ci':
      return permissions.includes('invoice.view');
    case 'hr':
      return permissions.includes('hr.view');
    case 'acc':
      return permissions.includes('accounts.view') || permissions.includes('accounts.reports');
    case 'rp':
      return permissions.includes('reports.view');
    case 'usr':
      return permissions.includes('users.manage') || permissions.includes('roles.manage');
    default:
      return false;
  }
}
