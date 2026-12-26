export const snapshotDate = '2026-12-03';
export type Pace = 'even' | 'week' | 'burst';

export const plans = [
  { label: 'Lite', feeCNY: 9, monthly: 8, week: 4, fiveHours: 1.5 },
  { label: 'Plus', feeCNY: 39, monthly: 50, week: 25, fiveHours: 10 },
  { label: 'Pro', feeCNY: 133, monthly: 150, week: 75, fiveHours: 30 },
] as const;

// Charged in USD per million tokens. Only paid routes are included in this estimator.
export const models = [
  { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro', in_price: 1.32, cache_read_price: 0.044, out_price: 3.96, capShare: 0.5 },
  { id: 'glm-5.3', label: 'GLM 5.3', in_price: 2.8, cache_read_price: 0.52, out_price: 8.8, capShare: 0.75 },
  { id: 'minimax-m3', label: 'MiniMax M3', in_price: 0.6, cache_read_price: 0.12, out_price: 2.4, capShare: 1 },
] as const;

type Model = typeof models[number];
type Plan = typeof plans[number];

interface Usage {
  prompt_tokens?: number;
  completion_tokens?: number;
  prompt_tokens_details?: { cached_tokens?: number };
  cache_read_input_tokens?: number;
}

// From Joule src/pricing.ts, computeActual. The narrow public types omit gateway-only fields.
export function computeActual(m: Model, usage: Usage) {
  const inTok = Number(usage?.prompt_tokens ?? 0);
  const cached = Number(usage?.prompt_tokens_details?.cached_tokens ?? usage?.cache_read_input_tokens ?? 0);
  const outTok = Number(usage?.completion_tokens ?? 0);
  const usd =
    (Math.max(0, inTok - cached) / 1e6) * m.in_price +
    (cached / 1e6) * m.cache_read_price +
    (outTok / 1e6) * m.out_price;
  return { usd, inTok, cached, outTok, totalTok: inTok + outTok };
}

// Four complete Shanghai calendar weeks, aligned to Monday, all within one month.
// Each active day has one session within five hours. All requests are sequential.
const calendars: Record<Pace, { sessions: number; weeks: number; description: string }> = {
  even: { sessions: 28, weeks: 4, description: '连续四周，每天均匀用一次' },
  week: { sessions: 7, weeks: 1, description: '一周用完，七天均分' },
  burst: { sessions: 1, weeks: 1, description: '当月用量集中在五小时内' },
};

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function firstExceeded(plan: Plan, model: Model, usd: number, calendar: typeof calendars[Pace], en = false) {
  const eps = 1e-9; // Match Limiter.spend at exact capacity.
  if (usd / calendar.sessions > plan.fiveHours + eps) return (en ? 'five-hour limit of $' : '五小时额度 $') + plan.fiveHours;
  if (usd / calendar.weeks > plan.week + eps) return (en ? 'weekly limit of $' : '周额度 $') + plan.week;
  if (usd > plan.monthly + eps) return (en ? 'monthly limit of $' : '月额度 $') + plan.monthly;
  if (usd > plan.monthly * model.capShare + eps) return (en ? 'per-model monthly limit of $' : '单模型月额度 $') + plan.monthly * model.capShare;
  return null;
}

interface Estimate {
  listUSD: number;
  listCNY: number;
  plan: Plan | null;
  savingCNY: number | null;
  reason: string;
  detail: string;
}

export function estimateBill(modelId: string, millions: number, pace: Pace, fx: number, en = false): Estimate {
  const model = models.find(item => item.id === modelId);
  const calendar = calendars[pace];
  const usage = en ? {even: 'Daily over four weeks', week: 'Evenly over seven days', burst: 'Within five hours'}[pace] : calendar?.description;
  if (!model || !calendar || !Number.isFinite(millions) || millions < 0 ||
      !Number.isFinite(fx) || fx <= 0 || !Number.isSafeInteger(Math.round(millions * 1e6))) {
    return { listUSD: 0, listCNY: 0, plan: null, savingCNY: null, reason: (en ? 'Invalid input' : '输入无效'), detail: (en ? 'Check the model, usage and exchange rate.' : '请选择已收录模型并检查用量和换算汇率。') };
  }

  const tokens = Math.round(millions * 1e6);
  const input = Math.round(tokens * 20 / 22);
  const usd = computeActual(model, {
    prompt_tokens: input,
    prompt_tokens_details: { cached_tokens: Math.round(input * 0.9) },
    completion_tokens: tokens - input,
  }).usd;
  const listUSD = money(usd);
  const listCNY = money(usd * fx);
  if (!Number.isFinite(listCNY)) {
    return { listUSD, listCNY: 0, plan: null, savingCNY: null, reason: (en ? 'Invalid input' : '输入无效'), detail: (en ? 'Conversion out of range.' : '换算结果超出有效范围。') };
  }
  const qualifying = plans.find(plan => !firstExceeded(plan, model, usd, calendar));
  if (!qualifying) {
    const limit = firstExceeded(plans[2], model, usd, calendar, en);
    return { listUSD, listCNY, plan: null, savingCNY: null, reason: (en ? 'No plan covers this usage' : '超出单档额度'),
      detail: en ? usage + ' exceeds the Pro ' + limit + '.' : calendar.description + '，超过 Pro 的' + limit + '。' };
  }
  if (listCNY <= qualifying.feeCNY) {
    return { listUSD, listCNY, plan: null, savingCNY: null, reason: (en ? 'Pay as you go' : '按量付费更合适'),
      detail: en ? `The lowest suitable plan is ${qualifying.label} (¥${qualifying.feeCNY}). Paying per use costs no more.` : '能覆盖这份用量的最低档是 ' + qualifying.label + '（¥' + qualifying.feeCNY + '）。订阅没有价格优势。' };
  }
  return { listUSD, listCNY, plan: qualifying, savingCNY: money(listCNY - qualifying.feeCNY),
    reason: (en ? 'Monthly savings' : '预计每月节省'), detail: en ? `${usage}. Monthly limit for ${model.label} on this plan: $${qualifying.monthly * model.capShare}.` : calendar.description + '；' + model.label + ' 在此档的单模型月额度为 $' + (qualifying.monthly * model.capShare) + '。' };
}
