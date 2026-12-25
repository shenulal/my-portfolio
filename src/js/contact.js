// Contact form: validates, then opens the visitor's email app with the message filled in.
import { translate } from './i18n.js';

const RECIPIENT = 'shenulal@gmail.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIMITS = { name: 120, email: 200, message: 4000 };

export const validateEnquiry = ({ name, email, message }) => {
  const clean = { name: name.trim(), email: email.trim(), message: message.trim() };
  const invalid = [];
  if (!clean.name || clean.name.length > LIMITS.name) invalid.push('name');
  if (!EMAIL_PATTERN.test(clean.email) || clean.email.length > LIMITS.email) invalid.push('email');
  if (!clean.message || clean.message.length > LIMITS.message) invalid.push('message');
  return { clean, invalid };
};

export const buildMailto = ({ name, email, message }) => {
  // header fields must stay on one line
  const subject = `Portfolio enquiry from ${name.replace(/[\r\n]+/g, ' ')}`;
  const body = `${message}\n\n${name}\n${email}`;
  return `mailto:${RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export const discussMessage = (topic) => `Hi Shenulal, I would like to discuss: ${topic}.`;

const DISCUSS_LINE = /^Hi Shenulal, I would like to discuss: .*\.$/;

/** Adds a topic line to the message without discarding what the visitor already wrote. */
export const withTopic = (current, topicLine) => {
  const written = current.trim();
  if (written === '' || DISCUSS_LINE.test(written)) return topicLine;
  const kept = written.split('\n').filter((line) => !DISCUSS_LINE.test(line.trim())).join('\n').trim();
  return `${topicLine}\n\n${kept}`;
};

const initDiscussButtons = (form) => {
  for (const button of document.querySelectorAll('[data-discuss]')) {
    button.addEventListener('click', () => {
      const field = form.elements.message;
      field.value = withTopic(field.value, discussMessage(button.dataset.discuss));
      document.getElementById('contact')?.scrollIntoView();
      form.elements.name.focus({ preventScroll: true });
    });
  }
};

export const initContact = (getLang) => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const error = form.querySelector('[data-form-error]');
  initDiscussButtons(form);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = ['name', 'email', 'message'];
    const values = Object.fromEntries(fields.map((field) => [field, form.elements[field].value]));
    const { clean, invalid } = validateEnquiry(values);
    for (const field of fields) {
      if (invalid.includes(field)) form.elements[field].setAttribute('aria-invalid', 'true');
      else form.elements[field].removeAttribute('aria-invalid');
    }
    if (invalid.length > 0) {
      error.textContent = translate(getLang(), 'formError');
      error.hidden = false;
      form.elements[invalid[0]].focus();
      return;
    }
    error.hidden = true;
    window.location.href = buildMailto(clean);
  });
};
