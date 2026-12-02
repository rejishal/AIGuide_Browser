import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, expandTargetTerms, parseOrdinalChoice } from '../shared/nlu.js';

test('English click, double click, right click, and index click', () => {
  assert.deepEqual(parseCommand('click Sign In').actions, [
    { type: 'click', target: 'Sign In', index: null, button: 'left' }
  ]);
  assert.deepEqual(parseCommand('click 12').actions, [
    { type: 'click', target: '12', index: 12, button: 'left' }
  ]);
  assert.deepEqual(parseCommand('double click product image').actions, [
    { type: 'click', target: 'product image', index: null, button: 'double' }
  ]);
  assert.deepEqual(parseCommand('right click menu').actions, [
    { type: 'click', target: 'menu', index: null, button: 'right' }
  ]);
});

test('English typing, searching, clearing, selecting, and checking', () => {
  assert.deepEqual(parseCommand('search for wireless mouse').actions, [
    { type: 'type', text: 'wireless mouse', target: 'search', submit: true }
  ]);
  assert.deepEqual(parseCommand('type "cats and dogs" in search box').actions, [
    { type: 'type', text: 'cats and dogs', target: 'search', index: null, submit: false }
  ]);
  assert.deepEqual(parseCommand('clear email field').actions, [
    { type: 'clear', target: 'email', index: null }
  ]);
  assert.deepEqual(parseCommand('select India from country').actions, [
    { type: 'select', option: 'India', target: 'country', index: null }
  ]);
  assert.deepEqual(parseCommand('check Remember me').actions, [
    { type: 'check', checked: true, target: 'Remember me', index: null }
  ]);
  assert.deepEqual(parseCommand('uncheck notifications').actions, [
    { type: 'check', checked: false, target: 'notifications', index: null }
  ]);
});

test('English scrolling, keys, navigation, and labels', () => {
  assert.deepEqual(parseCommand('scroll down').actions, [
    { type: 'scroll', direction: 'down', amount: 'page' }
  ]);
  assert.deepEqual(parseCommand('scroll to bottom').actions, [
    { type: 'scroll', direction: 'bottom' }
  ]);
  assert.deepEqual(parseCommand('press enter').actions, [
    { type: 'press_key', key: 'Enter' }
  ]);
  assert.deepEqual(parseCommand('go back').actions, [
    { type: 'navigate', action: 'back' }
  ]);
  assert.deepEqual(parseCommand('open wikipedia.org').actions, [
    { type: 'navigate', action: 'open_url', url: 'wikipedia.org' }
  ]);
  assert.deepEqual(parseCommand('show numbers on page').actions, [
    { type: 'show_labels' }
  ]);
});

test('Malayalam Unicode commands parse accurately', () => {
  assert.equal(parseCommand('താഴോട്ട് സ്ക്രോൾ ചെയ്യുക').language, 'ml');
  assert.deepEqual(parseCommand('താഴോട്ട് സ്ക്രോൾ ചെയ്യുക').actions, [
    { type: 'scroll', direction: 'down', amount: 'page' }
  ]);
  assert.deepEqual(parseCommand('മുകളിലേക്ക് സ്ക്രോൾ ചെയ്യുക').actions, [
    { type: 'scroll', direction: 'up', amount: 'page' }
  ]);
  assert.deepEqual(parseCommand('ലോഗിൻ ക്ലിക്ക് ചെയ്യുക').actions, [
    { type: 'click', target: 'ലോഗിൻ', index: null, button: 'left' }
  ]);
  assert.deepEqual(parseCommand('5 ക്ലിക്ക് ചെയ്യുക').actions, [
    { type: 'click', target: '5', index: 5, button: 'left' }
  ]);
  assert.deepEqual(parseCommand('ലാപ്ടോപ്പ് തിരയുക').actions, [
    { type: 'type', text: 'ലാപ്ടോപ്പ്', target: 'search', submit: true }
  ]);
  assert.deepEqual(parseCommand('സെർച്ചിൽ ഫോൺ എന്ന് ടൈപ്പ് ചെയ്യുക').actions, [
    { type: 'type', text: 'ഫോൺ', target: 'സെർച്ച്', index: null, submit: false }
  ]);
  assert.deepEqual(parseCommand('search-ൽ hello ടൈപ്പ് ചെയ്യുക').actions, [
    { type: 'type', text: 'hello', target: 'search', index: null, submit: false }
  ]);
  assert.deepEqual(parseCommand('മെനുവിൽ ഹോവർ ചെയ്യുക').actions, [
    { type: 'hover', target: 'മെനു', index: null }
  ]);
  const emailCmd = parseCommand('ഇമെയിലിൽ user@example.com എഴുതുക');
  assert.equal(emailCmd.actions[0].type, 'type');
  assert.equal(emailCmd.actions[0].text, 'user@example.com');
  assert.ok(expandTargetTerms(emailCmd.actions[0].target).includes('email'));
  assert.deepEqual(parseCommand('നമ്പറുകൾ കാണിക്കുക').actions, [
    { type: 'show_labels' }
  ]);
  assert.deepEqual(parseCommand('തിരികെ പോകുക').actions, [
    { type: 'navigate', action: 'back' }
  ]);
  assert.deepEqual(parseCommand('എന്റർ അമർത്തുക').actions, [
    { type: 'press_key', key: 'Enter' }
  ]);
});

test('Manglish commands parse accurately', () => {
  assert.deepEqual(parseCommand('Login click cheyyuka').actions, [
    { type: 'click', target: 'Login', index: null, button: 'left' }
  ]);
  assert.deepEqual(parseCommand('thazhottu scroll').actions, [
    { type: 'scroll', direction: 'down', amount: 'page' }
  ]);
  assert.deepEqual(parseCommand('laptop thirayuka').actions, [
    { type: 'type', text: 'laptop', target: 'search', submit: true }
  ]);
});

test('Chained multi-step commands in English and Malayalam', () => {
  const enChain = parseCommand('scroll down and click Next');
  assert.deepEqual(enChain.actions, [
    { type: 'scroll', direction: 'down', amount: 'page' },
    { type: 'click', target: 'Next', index: null, button: 'left' }
  ]);

  const mlChain = parseCommand('താഴോട്ട് സ്ക്രോൾ ചെയ്യുക എന്നിട്ട് അടുത്തത് ക്ലിക്ക് ചെയ്യുക');
  assert.deepEqual(mlChain.actions, [
    { type: 'scroll', direction: 'down', amount: 'page' },
    { type: 'click', target: 'അടുത്തത്', index: null, button: 'left' }
  ]);
});

test('expandTargetTerms maps Malayalam UI nouns to English equivalents', () => {
  const loginTerms = expandTargetTerms('ലോഗിൻ');
  assert.ok(loginTerms.includes('login'));
  assert.ok(loginTerms.includes('sign in'));
  const searchTerms = expandTargetTerms('സെർച്ച്');
  assert.ok(searchTerms.includes('search'));
});

test('Interactive voice control and conversational intents in English and Malayalam', () => {
  assert.deepEqual(parseCommand('stop listening').actions, [
    { type: 'voice_control', command: 'stop_listening' }
  ]);
  assert.deepEqual(parseCommand('കേൾക്കുന്നത് നിർത്തുക').actions, [
    { type: 'voice_control', command: 'stop_listening' }
  ]);
  assert.deepEqual(parseCommand('switch to Malayalam').actions, [
    { type: 'voice_control', command: 'switch_lang', lang: 'ml' }
  ]);
  assert.deepEqual(parseCommand('ഇംഗ്ലീഷിലേക്ക് മാറുക').actions, [
    { type: 'voice_control', command: 'switch_lang', lang: 'en' }
  ]);
  assert.deepEqual(parseCommand('switch to chat').actions, [
    { type: 'voice_control', command: 'exit_voice_mode' }
  ]);
  assert.deepEqual(parseCommand('open voice mode').actions, [
    { type: 'voice_control', command: 'enter_voice_mode' }
  ]);
  assert.deepEqual(parseCommand('who are you').actions, [
    { type: 'conversational', intent: 'identity' }
  ]);
  assert.deepEqual(parseCommand('നീ ആരാണ്').actions, [
    { type: 'conversational', intent: 'identity' }
  ]);
  assert.deepEqual(parseCommand('thank you').actions, [
    { type: 'conversational', intent: 'thanks' }
  ]);
  assert.deepEqual(parseCommand('what is this page about?').actions, [
    { type: 'read_page', scope: 'summary' }
  ]);
  assert.deepEqual(parseCommand('ഈ പേജ് എന്തിനെക്കുറിച്ചാണ്').actions, [
    { type: 'read_page', scope: 'summary' }
  ]);
});

test('parseOrdinalChoice parses English and Malayalam ordinals', () => {
  assert.equal(parseOrdinalChoice('1'), 1);
  assert.equal(parseOrdinalChoice('option 2'), 2);
  assert.equal(parseOrdinalChoice('first one'), 1);
  assert.equal(parseOrdinalChoice('second'), 2);
  assert.equal(parseOrdinalChoice('ആദ്യത്തേത്'), 1);
  assert.equal(parseOrdinalChoice('രണ്ടാമത്തേത്'), 2);
  assert.equal(parseOrdinalChoice('scroll down'), null);
});
