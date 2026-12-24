#!/usr/bin/env node
// Stress test cho backend Photobooth. Chỉ gọi GET (không tạo/sửa/xoá dữ liệu).
// Cần Node >= 20, không cần cài thêm gói. Xem stress/README.md.
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { startMock } from './mock-server.mjs';
import { SCENARIOS } from './scenarios.mjs';

// Mỗi stage: [số user ảo, số giây]
const PROFILES = {
  smoke: [[1, 15]],
  load: [[10, 30], [30, 30], [30, 180], [0, 10]],
  stress: [[25, 60], [50, 60], [100, 60], [200, 60], [400, 60]],
  spike: [[10, 30], [300, 30], [10, 60]],
  soak: [[25, 1800]],
};

const { values: opt } = parseArgs({
  options: {
    url: { type: 'string', default: process.env.STRESS_URL ?? 'http://localhost:5092' },
    profile: { type: 'string', default: 'smoke' },
    scenario: { type: 'string', default: 'mixed' },
    stages: { type: 'string' }, // ví dụ: 10:30,50:60
    think: { type: 'string', default: '1000' }, // ms nghỉ trung bình giữa 2 request của 1 user
    timeout: { type: 'string', default: '10000' },
    'max-error': { type: 'string', default: '5' }, // %
    'max-p95': { type: 'string', default: '2000' }, // ms
    out: { type: 'string' },
    'allow-remote': { type: 'boolean', default: false },
    mock: { type: 'boolean', default: false }, // dùng BE giả, không cần backend hay tài khoản
    'mock-latency': { type: 'string', default: '30' }, // ms
    'mock-capacity': { type: 'string', default: '50' }, // số request xử lý cùng lúc
  },
});

const fail = (message) => {
  console.error(message);
  process.exit(2);
};

const mock = opt.mock
  ? await startMock({ latency: Number(opt['mock-latency']), capacity: Number(opt['mock-capacity']) })
  : null;
const base = mock?.url ?? opt.url.replace(/\/+$/, '');
const host = new URL(base).hostname;
if (!['localhost', '127.0.0.1', '[::1]'].includes(host) && !opt['allow-remote']) {
  fail(`Từ chối chạy vào ${host}. Stress test có thể làm sập server thật.\nNếu chắc chắn đây là môi trường được phép test, thêm --allow-remote.`);
}

const stages = opt.stages
  ? opt.stages.split(',').map((s) => s.split(':').map(Number))
  : PROFILES[opt.profile];
if (!stages || stages.some((s) => s.length !== 2 || !s.every(Number.isFinite))) {
  fail(`--profile phải là: ${Object.keys(PROFILES).join(', ')} (hoặc --stages user:giây,...)`);
}
const endpoints = SCENARIOS[opt.scenario];
if (!endpoints) fail(`--scenario phải là: ${Object.keys(SCENARIOS).join(', ')}`);

const THINK = Number(opt.think);
const TIMEOUT = Number(opt.timeout);
const MAX_ERROR = Number(opt['max-error']);
const MAX_P95 = Number(opt['max-p95']);

//#region Đăng nhập
let session = { accessToken: mock ? 'mock' : process.env.STRESS_TOKEN, refreshToken: null };
let refreshing = null;

async function auth(path, body) {
  const res = await fetch(`${base}/api/Auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) throw new Error(`${path} trả về HTTP ${res.status}`);
  const result = await res.json();
  if (!result.accessToken) throw new Error(`${path} không trả accessToken (tài khoản bật 2FA?)`);
  return result;
}

async function login() {
  if (session.accessToken) return;
  const { STRESS_USER: userName, STRESS_PASS: password } = process.env;
  if (!userName || !password) fail('Đặt STRESS_USER + STRESS_PASS (hoặc STRESS_TOKEN). Dùng tài khoản test, tắt 2FA.');
  session = await auth('Login', { userName, password });
}

// Refresh token chỉ dùng được một lần: nhiều user ảo gặp 401 cùng lúc chỉ refresh một lần.
function refresh() {
  refreshing ??= auth('Refresh', { refreshToken: session.refreshToken })
    .then((result) => (session = result))
    .finally(() => (refreshing = null));
  return refreshing;
}
//#endregion

const stats = new Map(); // tên endpoint -> { times: [], errors: 0, codes: {} }
let windowTimes = [];
let windowErrors = 0;

const totalWeight = endpoints.reduce((sum, e) => sum + e.weight, 0);
function pick() {
  let r = Math.random() * totalWeight;
  return endpoints.find((e) => (r -= e.weight) < 0) ?? endpoints[0];
}

async function request(endpoint, retried = false) {
  const started = performance.now();
  const usedToken = session.accessToken;
  let code;
  try {
    const res = await fetch(base + endpoint.path, {
      headers: { Authorization: `Bearer ${usedToken}` },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    await res.arrayBuffer(); // đọc hết body để đo đúng và trả kết nối về pool
    code = res.status;
  } catch (error) {
    code = error.name === 'TimeoutError' ? 'timeout' : (error.cause?.code ?? error.name);
  }

  if (code === 401 && !retried && session.refreshToken) {
    try {
      if (usedToken === session.accessToken) await refresh();
      return request(endpoint, true);
    } catch {
      // rơi xuống ghi nhận lỗi 401
    }
  }

  const ms = performance.now() - started;
  const ok = typeof code === 'number' && code < 400;
  const s = stats.get(endpoint.name) ?? { times: [], errors: 0, codes: {} };
  s.times.push(ms);
  s.codes[code] = (s.codes[code] ?? 0) + 1;
  if (!ok) {
    s.errors++;
    windowErrors++;
  }
  stats.set(endpoint.name, s);
  windowTimes.push(ms);
}

const percentile = (sorted, p) =>
  sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]) : 0;

function summarize(times, errors, seconds) {
  const sorted = [...times].sort((a, b) => a - b);
  return {
    requests: sorted.length,
    rps: Number((sorted.length / seconds).toFixed(1)),
    errorPct: Number(((errors / (sorted.length || 1)) * 100).toFixed(2)),
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    max: percentile(sorted, 100),
  };
}

async function main() {
  await login();

  // Kiểm tra mỗi endpoint một lần để phát hiện sai đường dẫn / thiếu quyền trước khi bắn tải.
  for (const endpoint of endpoints) await request(endpoint);
  const broken = [...stats].filter(([, s]) => s.errors);
  if (broken.length) {
    fail('Kiểm tra trước thất bại:\n' + broken.map(([n, s]) => `  ${n}: ${JSON.stringify(s.codes)}`).join('\n'));
  }
  stats.clear();
  windowTimes = [];

  console.log(`Target ${base}${mock ? ' (BE giả)' : ''} | profile ${opt.stages ? 'custom' : opt.profile} | scenario ${opt.scenario}`);

  let target = 0;
  let running = 0;
  let stopped = false;
  const workers = new Set();
  const abort = new AbortController();
  process.once('SIGINT', () => {
    stopped = true;
    abort.abort();
  });

  async function user(id) {
    running++;
    // Trải đều thời điểm bắt đầu để không dồn một cục.
    await sleep(Math.random() * THINK, null, { signal: abort.signal }).catch(() => {});
    while (!stopped && id < target) {
      await request(pick());
      await sleep(THINK * (0.5 + Math.random()), null, { signal: abort.signal }).catch(() => {});
    }
    running--;
  }

  const slots = [];
  const stageResults = [];
  const started = performance.now();

  for (const [vus, seconds] of stages) {
    if (stopped) break;
    target = vus;
    for (let id = 0; id < vus; id++) {
      if (slots[id]) continue;
      const p = user(id).finally(() => {
        slots[id] = null;
        workers.delete(p);
      });
      slots[id] = p;
      workers.add(p);
    }

    const stageTimes = [];
    let stageErrors = 0;
    const stageStart = performance.now();
    while (!stopped && performance.now() - stageStart < seconds * 1000) {
      const tick = performance.now();
      await sleep(Math.min(5000, seconds * 1000 - (tick - stageStart)), null, { signal: abort.signal }).catch(() => {});
      const w = summarize(windowTimes, windowErrors, (performance.now() - tick) / 1000);
      console.log(
        `[${String(Math.round((performance.now() - started) / 1000)).padStart(4)}s] users=${running} rps=${w.rps} p95=${w.p95}ms errors=${w.errorPct}%`
      );
      for (const t of windowTimes) stageTimes.push(t);
      stageErrors += windowErrors;
      // Server đã gãy (>50% lỗi): dừng, bắn tiếp không thu thêm được gì.
      if (w.requests >= 20 && w.errorPct > 50) {
        console.log('Hơn 50% request lỗi, dừng sớm.');
        stopped = true;
        abort.abort();
      }
      windowTimes = [];
      windowErrors = 0;
    }
    stageResults.push({ users: vus, ...summarize(stageTimes, stageErrors, (performance.now() - stageStart) / 1000) });
  }

  const elapsed = (performance.now() - started) / 1000;
  target = 0;
  await Promise.all(workers);
  mock?.close();

  const byEndpoint = Object.fromEntries(
    [...stats].map(([name, s]) => [name, { ...summarize(s.times, s.errors, elapsed), codes: s.codes }])
  );
  const all = [...stats.values()];
  const total = summarize(
    all.flatMap((s) => s.times),
    all.reduce((sum, s) => sum + s.errors, 0),
    elapsed
  );

  console.log('\nTheo từng stage:');
  console.table(stageResults);
  console.log('Theo từng endpoint:');
  console.table(byEndpoint, ['requests', 'rps', 'errorPct', 'p50', 'p95', 'p99', 'max']);
  console.log('Tổng:', total);
  const codes = Object.entries(byEndpoint).filter(([, e]) => e.errorPct > 0);
  for (const [name, e] of codes) console.log(`Mã lỗi ${name}:`, e.codes);

  const passed = total.errorPct <= MAX_ERROR && total.p95 <= MAX_P95;
  console.log(`\n${passed ? 'ĐẠT' : 'KHÔNG ĐẠT'} (ngưỡng: lỗi <= ${MAX_ERROR}%, p95 <= ${MAX_P95}ms)`);

  if (opt.out) {
    writeFileSync(opt.out, JSON.stringify({ base, stages, total, stageResults, byEndpoint, passed }, null, 2));
    console.log(`Đã ghi ${opt.out}`);
  }
  process.exitCode = passed ? 0 : 1;
}

main().catch((error) => fail(`Lỗi: ${error.message}${error.cause ? ` (${error.cause.code ?? error.cause.message})` : ''}`));
