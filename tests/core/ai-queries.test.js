import { describe, it, expect } from 'vitest';
import { $, $$, click, answer, startAi, key, typeIn } from './ai-helpers.js';
import { tick } from './toy.js';

const toggle = () => $('[aria-label="Sample questions"]');
const options = () => $$('#ai-questions [role="option"]');
const open = async () => {
  const s = await startAi({ '/chat/completions': answer('ok') });
  $('.ai-toggle').click();
  toggle().click();
  return s;
};

describe('the question drop-down', () => {
  it('shows only the box, the drop-down and Send until opened', async () => {
    await startAi();
    $('.ai-toggle').click();
    expect(toggle().getAttribute('aria-haspopup')).toBe('listbox');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect($('#ai-questions').hidden).toBe(true);
  });
  it('lists the ten sample questions, then your saved ones, and fills the box with a pick', async () => {
    await open();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(options().map((o) => o.textContent)).toEqual(Array.from({ length: 10 }, (_, i) => `Question ${i + 1}?`));
    expect($('#ai-questions').textContent).toContain('Your saved questionsNone yet.');
    expect(document.activeElement).toBe(options()[0]);
    options()[2].click();
    expect($('#ai-question').value).toBe('Question 3?');
    expect($('#ai-questions').hidden).toBe(true);
    expect(document.activeElement).toBe($('#ai-question'));
  });
  it('works from the keyboard', async () => {
    await open();
    const menu = $('#ai-questions');
    key(options()[0], 'ArrowUp');
    expect(document.activeElement).toBe(options()[9]);
    key(document.activeElement, 'ArrowDown');
    expect(document.activeElement).toBe(options()[0]);
    key(document.activeElement, 'ArrowDown');
    key(document.activeElement, 'Enter');
    expect($('#ai-question').value).toBe('Question 2?');
    toggle().click();
    options()[3].focus();
    key(options()[3], ' ');
    expect($('#ai-question').value).toBe('Question 4?');
    toggle().click();
    menu.querySelector('.ai-save').focus();
    key(menu.querySelector('.ai-save'), 'Enter');
    key(menu, 'x');
    expect(menu.hidden).toBe(false);
    key(document.activeElement, 'Escape');
    expect(menu.hidden).toBe(true);
    expect($('#ai-panel').hidden).toBe(false);
    expect(document.activeElement).toBe(toggle());
  });
  it('saves, removes and remembers your own questions', async () => {
    await open();
    click('Save this question');
    expect(localStorage.getItem('toy-app:ai-queries')).toBeNull();
    toggle().click();
    typeIn($('#ai-question'), '  How long is my best story?  ');
    toggle().click();
    click('Save this question');
    click('Save this question');
    expect(JSON.parse(localStorage.getItem('toy-app:ai-queries'))).toEqual(['How long is my best story?']);
    expect(options()).toHaveLength(11);
    expect(document.activeElement).toBe($('.ai-save'));
    // Reopen the whole panel: still there.
    $('.ai-toggle').click();
    $('.ai-toggle').click();
    toggle().click();
    expect(options()[10].textContent).toContain('How long is my best story?');
    $('[aria-label="Remove saved question: How long is my best story?"]').click();
    expect(localStorage.getItem('toy-app:ai-queries')).toBe('[]');
    expect($('#ai-questions').hidden).toBe(false);
  });
  it('closes on a click outside, and sends with Enter but not Shift+Enter', async () => {
    await open();
    $('#ai-questions').click();
    expect($('#ai-questions').hidden).toBe(false);
    toggle().click();
    toggle().click();
    document.body.click();
    expect($('#ai-questions').hidden).toBe(true);
    const box = $('#ai-question');
    typeIn(box, '');
    key(box, 'Enter');
    typeIn(box, 'Hi');
    key(box, 'Enter', { shiftKey: true });
    expect(box.value).toBe('Hi');
    key(box, 'Enter');
    await tick();
    expect(box.value).toBe('');
    expect($('#ai-panel').textContent).toContain('Add your OpenRouter key first');
  });
});
