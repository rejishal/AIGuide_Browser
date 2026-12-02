import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS, t, detectInputLanguage } from '../shared/i18n.js';

test('i18n dictionaries have matching keys for English and Malayalam', () => {
  const enKeys = Object.keys(STRINGS.en).sort();
  const mlKeys = Object.keys(STRINGS.ml).sort();
  assert.deepEqual(mlKeys, enKeys);
});

test('t() interpolates variables cleanly in both languages', () => {
  assert.equal(t('en', 'msgClicked', { target: 'Login' }), 'Clicked "Login".');
  assert.equal(t('ml', 'msgClicked', { target: 'ലോഗിൻ' }), '"ലോഗിൻ" ക്ലിക്ക് ചെയ്തു.');
});

test('detectInputLanguage identifies Malayalam script, Manglish, and English', () => {
  assert.equal(detectInputLanguage('താഴോട്ട് സ്ക്രോൾ ചെയ്യുക', 'en'), 'ml');
  assert.equal(detectInputLanguage('Login click cheyyuka', 'en'), 'ml');
  assert.equal(detectInputLanguage('scroll down please', 'en'), 'en');
  assert.equal(detectInputLanguage('click 5', 'ml'), 'ml');
});

