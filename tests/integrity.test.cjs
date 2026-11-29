const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const vm = require('node:vm');
const path = require('node:path');

const read = name => readFileSync(path.join(__dirname, '..', name), 'utf8');
test('M1 giữ nguyên toàn bộ bản ghi, thứ tự lựa chọn và khóa', () => {
  const source = read('data/bank.json');
  const audit = JSON.parse(read('data/audit.json'));
  assert.equal(createHash('sha256').update(source).digest('hex'), audit.bank_sha256);
  const bank = JSON.parse(source);
  assert.equal(bank.length, 980);
  assert.equal(new Set(bank.map(q => q.system_id)).size, 980);
  assert.equal(new Set(bank.map(q => q.source + ':' + q.source_id)).size, 980);
  const context = vm.createContext({});
  vm.runInContext(read('bank.js') + read('domain.js'), context);
  assert.equal(vm.runInContext('JSON.stringify(M1_BANK)', context), JSON.stringify(bank));
  const actual = JSON.parse(vm.runInContext(
    'JSON.stringify(QUESTIONS.map(q => [q, getKey(q), topicFor(q)]))', context
  ));
  const lessons = {};
  for (const [index, [q, key, group]] of actual.entries()) {
    const entry = bank[index];
    const { original } = entry;
    assert.equal(q.id, index + 1);
    assert.equal(q.system_id, entry.system_id);
    assert.equal(q.source, entry.source);
    assert.equal(q.source_id, entry.source_id);
    assert.equal(q.question, original.question);
    assert.deepEqual(q.options.map(option => option.text), original.options);
    assert.equal(q.options.length, 4);
    assert.equal(q.multi, false);
    assert.equal(key, 'ABCD'[original.answer]);
    assert.ok(['A', 'B', 'C', 'D'].includes(key));
    assert.ok(group.startsWith(original.lesson + ' › '));
    lessons[original.lesson] = (lessons[original.lesson] || 0) + 1;
  }
  assert.deepEqual(lessons, audit.lessons);
});
