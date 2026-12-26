import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, chapterForPath } from '../src/core/state';
import { pageSeo } from '../src/core/seo';
import { snowSeason } from '../src/core/snow';
import { getWorkflow, estimateBill } from '../src/products';

test('each chapter has a matching English page and product metadata', () => {
  for (const id of chapters) {
    const page = pageSeo(id, 'https://xmzf.space', true);
    assert.equal(chapterForPath(new URL(page.canonical).pathname), id);
    assert.equal(page.canonical, pageSeo(id, 'https://xmzf.space').canonical.replace('.space/', '.space/en/'));
    assert.doesNotMatch(page.jsonLd, /\p{Script=Han}/u);
  }
  assert.match(pageSeo('search', 'https://xmzf.space').jsonLd, /s\.xmzf\.space/);
});
test('English demos localize changes to the workflow and bill', () => {
  assert.equal(getWorkflow('parallel', true).lanes, 3);
  for (const pace of ['even','week','burst'] as const) {
    const result = estimateBill('deepseek-v4-pro', 45, pace, 7, true);
    assert.doesNotMatch(result.reason + result.detail, /\p{Script=Han}/u);
  }
});
test('seasonal snow includes both endpoints and crosses New Year', () => {
  for (const [month, day, active] of [[12,19,false],[12,20,true],[12,25,true],[1,5,true],[1,6,false],[7,1,false]] as const)
    assert.equal(snowSeason(new Date(2026, month-1, day)), active);
});
