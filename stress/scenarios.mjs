// Các endpoint GET mà web quản trị đang gọi (apps/NEXT.Retail/src/app/services).
// weight = tần suất tương đối. range/granularity theo DashBoardQuery, DashBoardGranularity.
const get = (name, path, weight) => ({ name, path, weight });
const page = 'index=0&pageSize=10';

const dashboard = [
  get('dashboard.today', '/api/Dashboard/today', 4),
  get('dashboard.line.7d', '/api/Dashboard/line-chart?range=1&granularity=2', 3),
  get('dashboard.line.year', '/api/Dashboard/line-chart?range=6&granularity=0', 1),
  get('dashboard.bar.30d', '/api/Dashboard/bar-chart?range=4', 2),
  get('dashboard.pie.30d', '/api/Dashboard/pie-chart?range=4', 2),
];

const lists = [
  get('booths', `/api/Booths?${page}`, 3),
  get('booths.options', '/api/Booths/options', 2),
  get('branches', `/api/Branches?${page}`, 1),
  get('branches.options', '/api/Branches/options', 1),
  get('frames', `/api/Frames?${page}`, 2),
  get('topics', `/api/Topics?${page}`, 2),
  get('vouchers', `/api/Vouchers?${page}`, 1),
  get('invoices', `/api/Invoices?${page}`, 3),
  get('payments', `/api/Payment?${page}`, 3),
];

export const SCENARIOS = {
  mixed: [...dashboard, ...lists, get('auth.me', '/api/Auth/Me', 1)],
  dashboard,
  lists,
};
