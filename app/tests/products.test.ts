import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateBill, getWorkflow, models } from '../src/products/index';
import { computeActual } from '../src/products/joule';
import { analyzeWorkflowScript } from '../src/products/clerkbox/workflow-graph';

test('ClerkBox parses both scripts with a common set of four real steps', () => {
  const serial = getWorkflow('serial');
  const parallel = getWorkflow('parallel');
  assert.deepEqual(parallel.steps, ['查规格', '查用例', '查限制', '汇总']);
  assert.deepEqual(serial.steps, parallel.steps);
  assert.equal(serial.lanes, 1);
  assert.equal(parallel.lanes, 3);
  const graph = analyzeWorkflowScript(parallel.script);
  assert.equal(graph.totalSteps, 4);
  assert.deepEqual(graph.phases.map(phase => phase.name), ['核对资料', '汇总结果']);
  const groups = graph.phases[0]!.nodes.map(node => node.parallelGroup);
  assert.notEqual(groups[0], null);
  assert.deepEqual(groups, [groups[0], groups[0], groups[0]]);
  assert.equal(graph.phases[1]!.nodes[0]!.parallelGroup, null);
});

test('masked strings and comments do not manufacture workflow calls', () => {
  const graph = analyzeWorkflowScript("// agent('伪', 'p')\nphase('真实')\nagent('唯一', 'agent(x)')");
  assert.equal(graph.totalSteps, 1);
  assert.equal(graph.phases[0]?.nodes[0]?.name, '唯一');
});

test('paid routes produce the published Plus five-hour benchmark', () => {
  const expected = [880, 307, 1225];
  models.forEach((model, index) => {
    const result = computeActual(model, {
      prompt_tokens: 20_000, prompt_tokens_details: { cached_tokens: 18_000 }, completion_tokens: 2_000,
    });
    assert.equal(result.totalTok, 22_000);
    assert.equal(Math.floor(10 / result.usd), expected[index]);
  });
});

test('same forty million tokens yield different tiers when concentrated', () => {
  const even = estimateBill('deepseek-v4-pro', 40, 'even', 7);
  assert.equal(even.plan?.label, 'Plus');
  assert.equal(even.listUSD, 20.64);
  assert.equal(even.listCNY, 144.48);
  assert.equal(even.savingCNY, 105.48);
  const burst = estimateBill('deepseek-v4-pro', 40, 'burst', 7);
  assert.equal(burst.plan?.label, 'Pro');
  assert.equal(burst.savingCNY, 11.48);
});

test('the per-model cap can rule out Plus despite sufficient monthly allowance', () => {
  const result = estimateBill('deepseek-v4-pro', 50, 'even', 7);
  assert.equal(result.listUSD, 25.8);
  assert.equal(result.plan?.label, 'Pro');
});

test('week and rolling five-hour limits independently change qualification', () => {
  assert.equal(estimateBill('minimax-m3', 80, 'even', 7).plan?.label, 'Plus');
  assert.equal(estimateBill('minimax-m3', 80, 'week', 7).plan?.label, 'Pro');
  const tooLarge = estimateBill('minimax-m3', 100, 'burst', 7);
  assert.equal(tooLarge.plan, null);
  assert.match(tooLarge.detail, /五小时/);
});

test('currency conversion never changes the USD list price or invents a saving', () => {
  const cheapList = estimateBill('deepseek-v4-pro', 40, 'even', 1);
  assert.equal(cheapList.listUSD, 20.64);
  assert.equal(cheapList.plan, null);
  assert.equal(cheapList.savingCNY, null);
  assert.match(cheapList.reason, /按量/);
  assert.equal(estimateBill('deepseek-v4-pro', 0, 'even', 7).listCNY, 0);
});

test('unsupported routes and invalid volume or conversion return no recommendation', () => {
  for (const value of [
    estimateBill('unknown', 40, 'even', 7),
    estimateBill('minimax-m3-free', 40, 'even', 7),
    estimateBill('deepseek-v4-pro', NaN, 'even', 7),
    estimateBill('deepseek-v4-pro', -1, 'even', 7),
    estimateBill('deepseek-v4-pro', 40, 'even', 0),
  ]) {
    assert.equal(value.plan, null);
    assert.equal(value.reason, '输入无效');
  }
});
