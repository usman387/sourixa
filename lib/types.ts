export type BusinessModel = 'Trading' | 'Commission';
export type POStatus = 'Open' | 'Shipped' | 'Closed';

export interface Buyer {
  id: string;
  name: string;
  brand?: string;
  addr: string;
  city: string;
  country: string;
  cur: string;
  bmodel: string;
  btype: string;
  margin?: number;
  inco: string;
  ship: string;
  pterm: string;
  cons?: string;
  consAddr?: string;
  dport?: string;
  bank?: string;
  swift?: string;
  acct?: string;
  tol?: number;
  season?: string;
  size?: string;
}

export interface Factory {
  id: string;
  name: string;
  addr: string;
  city: string;
  country: string;
  cname: string;
  email?: string;
  benef: string;
  bank?: string;
  acct: string;
  swift?: string;
  cur: string;
  pterm: string;
  ship: string;
  inco: string;
  tel?: string;
  desig?: string;
  phone?: string;
  iban?: string;
  baddr?: string;
  rex?: string;
  buyer?: string;
}

export interface PurchaseOrder {
  no: string;
  model: BusinessModel;
  b: string; // buyer id
  f: string; // factory id
  season?: string;
  style: string;
  desc?: string;
  range: string;
  cells: Record<string, Record<string, number>>; // colour -> size -> qty
  bp: number; // buyer price
  fp: number; // factory price
  pct: number; // buyer commission %
  cb?: 'Buyer' | 'Supplier' | 'Both';
  pct2?: number; // supplier commission %
  fdel: string; // YYYY-MM-DD
  fterm?: string;
  fship?: string;
  cpt?: string; // customer payment term (not printed)
  csd?: string; // customer ship date (not printed)
  shipd?: string; // actual ship date
  status: POStatus;
  cur: string;
  rev: number;
  fc?: string; // fabric code
  fn?: string; // fabric content
  fk?: string; // fabric construction
  fw?: string; // fabric weave
  fg?: string; // fabric gsm
  csz?: { cl: number; cw: number; ch: number };
  showRatio?: boolean;
  date: string;
}

export interface CostItem {
  n: string;
  u: string;
  q: number;
  w: number;
  r: number;
}

export interface CostSection {
  n: string;
  it: CostItem[];
}

export interface CostSheet {
  id: string;
  ref: string;
  dt: string;
  buyer?: string;
  style?: string;
  desc?: string;
  season?: string;
  po?: string;
  qty: number;
  oh: number; // overhead %
  pf: number; // profit %
  mg?: number; // margin %
  cm?: number; // commission %
  tp?: number; // target price
  qc: string; // quote currency
  mdl: BusinessModel;
  cb?: 'Buyer' | 'Supplier';
  fac?: string;
  img?: string;
  sec: CostSection[];
}

export interface QAChecklistItem {
  n: string;
  v: 'Good' | 'Need Impr.' | 'Bad' | 'N/A';
}

export interface QAChecklistGroup {
  n: string;
  it: QAChecklistItem[];
}

export interface QADefect {
  n: string;
  mj: number;
  mn: number;
  d: string;
}

export interface QAImage {
  src: string;
  cap?: string;
}

export interface QAInspection {
  no: string;
  t: 'Final' | 'Inline' | 'Finishing Inline';
  po: string;
  d: string;
  by: string;
  dg?: string;
  se?: string;
  su?: string;
  fa?: string;
  st?: string;
  bu?: string;
  oq: number;
  lot?: number;
  lv?: string;
  am?: number;
  an?: number;
  pc?: number;
  cof?: number;
  ccx?: number;
  cut?: number;
  pk?: number;
  sq?: number;
  mj: number;
  mn: number;
  res: 'Accepted' | 'Rejected' | 'Recheck';
  cols: string[];
  cg?: QAChecklistGroup[];
  def?: QADefect[];
  ph?: QAImage[];
  ms?: QAImage[];
  rem?: string;
  bw?: string;
  aw?: string;
  ps?: boolean;
  cz?: boolean;
  cu?: string;
  cl?: number;
  cw?: number;
  ch?: number;
  qc?: number;
  qs?: number;
  qw?: number;
  qk?: number;
}

export interface ProformaInvoice {
  no: string;
  dt?: string;
  vd?: string;
  sel?: string;
  buy?: string;
  pay?: string;
  del?: string;
  rem?: string;
  bn?: string;
  bs?: string;
  ba?: string;
  bb?: string;
  bx?: Array<{ k: string; v: string }>;
}

export interface CommercialInvoice {
  no: string;
  dt?: string;
  lc?: string;
  sm?: string;
  dep?: string;
  op?: string;
  dp?: string;
  mi?: string;
  mid?: string;
  ct?: number;
  pb?: 'Buyer price' | 'Factory price';
  sel?: string;
  shp?: string;
  cons?: string;
  pay?: string;
  del?: string;
  bb?: string;
  bn?: string;
  ba?: string;
  bs?: string;
  sq?: Record<string, number>;
  hs?: string;
  disc?: number;
  asd?: string;
}

export interface CartonLine {
  c: string;
  s: string;
  q: number;
}

export interface CartonGroup {
  ct: number;
  u?: 'cm' | 'in';
  l: number;
  w: number;
  h: number;
  nw: number;
  gw: number;
  lines: CartonLine[];
  ratio?: {
    c: string;
    sets: number;
    rr: Record<string, number>;
  };
}

export interface PackingListStore {
  no?: string;
  dt?: string;
  fac?: string;
  ov?: boolean;
  saved?: boolean;
  g: CartonGroup[];
}

export interface Employee {
  id?: string;
  n: string; // name
  d: string; // department
  g: string; // designation
  j: string; // joining date
  s: number; // gross salary
  p?: string; // photo data url
}

export interface LeaveRequest {
  id?: string;
  e: string; // employee name
  d?: string; // department
  t: 'Annual' | 'Sick' | 'Casual' | 'Unpaid';
  f: string; // from
  to: string; // to
  r?: string; // reason
  st: 'Pending' | 'Approved' | 'Rejected';
}

export interface SalarySlipData {
  al: number; // allowance
  de: number; // deduction
}

// -----------------------------------------------------------------------------
// ACCOUNTS & FINANCIALS
// -----------------------------------------------------------------------------

export type AccountCategoryType =
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'EXPENSE';

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountCategoryType;
  category: string;
  description?: string;
  currency: string;
  balance?: number;
  isActive: boolean;
}

export interface JournalLine {
  id?: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  description?: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  reference?: string;
  description: string;
  status: 'Draft' | 'Posted' | 'Void';
  poNo?: string;
  lines: JournalLine[];
}

export interface PaymentReceipt {
  id: string;
  voucherNo: string;
  type: 'RECEIPT' | 'PAYMENT' | 'EXPENSE';
  date: string;
  partyName: string;
  partyType: 'BUYER' | 'FACTORY' | 'EMPLOYEE' | 'VENDOR' | 'OTHER';
  amount: number;
  currency: string;
  exchangeRate: number;
  amountPkr: number;
  paymentMethod: string;
  bankAccount: string;
  referencePoNo?: string;
  referenceDocNo?: string;
  memo?: string;
}

// -----------------------------------------------------------------------------
// USER ROLES & ACCESS CONTROL (RBAC)
// -----------------------------------------------------------------------------

export type Permission =
  | 'dashboard.view'
  | 'buyers.view'
  | 'buyers.edit'
  | 'factories.view'
  | 'factories.edit'
  | 'po.view'
  | 'po.create'
  | 'po.edit'
  | 'po.delete'
  | 'pi.view'
  | 'pi.edit'
  | 'costsheet.view'
  | 'costsheet.edit'
  | 'ta.view'
  | 'ta.edit'
  | 'qa.view'
  | 'qa.edit'
  | 'packing.view'
  | 'packing.edit'
  | 'invoice.view'
  | 'invoice.edit'
  | 'hr.view'
  | 'hr.edit'
  | 'hr.payroll'
  | 'accounts.view'
  | 'accounts.entries'
  | 'accounts.reports'
  | 'reports.view'
  | 'users.manage'
  | 'roles.manage';

export interface Role {
  id: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  permissions: Permission[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  roleId: string;
  role?: Role;
  employeeId?: string;
  employeeName?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface AuthSession {
  user: User;
  token: string;
}
