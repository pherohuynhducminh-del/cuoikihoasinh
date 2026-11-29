import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = file => readFileSync(new URL('../' + file, import.meta.url));
const source = read('data/bank.json');
const audit = JSON.parse(read('data/audit.json'));
if (createHash('sha256').update(source).digest('hex') !== audit.bank_sha256) {
  throw new Error('Ngân hàng không khớp với báo cáo M1.');
}
writeFileSync(new URL('../bank.js', import.meta.url),
  '/* Generated from data/bank.json. */\nconst M1_BANK = ' + JSON.stringify(JSON.parse(source)) + ';\n');
