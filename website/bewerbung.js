'use strict';

// Bewerbung für eine Division. Die Seite hat kein Backend: Das Formular baut
// eine fertige E-Mail und öffnet damit das E-Mail-Programm. An unseren Server
// wird nichts geschickt.
const RECIPIENT = 'info@sunday-runday.com';

const form = document.querySelector('#apply-form');
const result = document.querySelector('#form-result');
const resultText = document.querySelector('#f-result');
const copyButton = document.querySelector('#copy-button');
const copyStatus = document.querySelector('#copy-status');

const value = id => document.querySelector(id).value.trim();

function buildMessage() {
  const town = value('#f-town');
  const divisionName = value('#f-division');
  const subject = `Bewerbung für eine Division: ${divisionName || town}`;
  const body = [
    'Hallo Sunday Runday,',
    '',
    'ich möchte eine eigene Division gründen.',
    '',
    `Name: ${value('#f-name')}`,
    `E-Mail: ${value('#f-email')}`,
    `Ort oder Region: ${town}`,
    `Laufrevier: ${value('#f-spot') || '–'}`,
    `Name der Division: ${divisionName || '–'}`,
    `Wer läuft schon mit: ${value('#f-group')}`,
    '',
    'Meine Idee:',
    value('#f-message'),
    ''
  ].join('\n');
  return { subject, body };
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const { subject, body } = buildMessage();
  resultText.value = `An: ${RECIPIENT}\nBetreff: ${subject}\n\n${body}`;
  result.hidden = false;
  copyStatus.textContent = '';
  // Line breaks in mailto links must be CRLF.
  const encode = text => encodeURIComponent(text.replace(/\n/g, '\r\n'));
  window.location.href = `mailto:${RECIPIENT}?subject=${encode(subject)}&body=${encode(body)}`;
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(resultText.value);
    copyStatus.textContent = 'Kopiert.';
  } catch {
    resultText.focus();
    resultText.select();
    copyStatus.textContent = 'Text markiert. Kopiere ihn mit Strg+C oder ⌘+C.';
  }
});
