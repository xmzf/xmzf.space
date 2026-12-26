import { analyzeWorkflowScript } from './clerkbox/workflow-graph';

export type WorkflowMode = 'serial' | 'parallel';
export const demoDefaults = { modelId: 'deepseek-v4-pro', millions: 40, pace: 'even', fx: 7 } as const;

const chineseTasks = [
  ['查规格', '核对接口规格'],
  ['查用例', '查找使用示例'],
  ['查限制', '检查边界条件'],
  ['汇总', '汇总核对结果'],
] as const;

export function getWorkflow(mode: WorkflowMode, en = false) {
  const tasks = en ? [
    ['Specs', 'Check API specifications'], ['Examples', 'Find usage examples'],
    ['Limits', 'Check edge cases'], ['Report', 'Summarize findings'],
  ] : chineseTasks;
  const calls = tasks.map(([name, instruction]) => `agent('${name}', '${instruction}')`);
  const workflowCalls = calls.slice(0,-1);
  const preparation = mode === 'parallel'
    ? ['await parallel([', ...workflowCalls.map(call => '  () => ' + call + ','), '])']
    : workflowCalls.map(call => 'await ' + call);
  const script = [en ? "phase('Review')" : "phase('核对资料')", ...preparation, en ? "phase('Report')" : "phase('汇总结果')", 'await ' + calls.at(-1)].join('\n');
  const result = analyzeWorkflowScript(script);
  return {
    steps: result.phases.flatMap(phase => phase.nodes.map(node => node.name)),
    lanes: result.maxParallel,
    instructions: tasks.map(task => task[1]),
    script,
  };
}

export { estimateBill, models, plans, snapshotDate } from './joule';
export type { Pace } from './joule';
