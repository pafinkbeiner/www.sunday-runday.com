'use strict';

// admin.html: Läufe absagen oder wieder freigeben. Das Passwort bleibt nur im
// Speicher dieser Seite und wird nirgends abgelegt.
(() => {
  const DIVISIONS = (window.SUNDAY_RUNDAY_DIVISIONS || []).filter(item => item.status === 'aktiv');
  const WEEKS = 8;
  let token = '';

  const loginForm = document.querySelector('#admin-login');
  const tokenInput = document.querySelector('#admin-token');
  const loginStatus = document.querySelector('#admin-login-status');
  const runsSection = document.querySelector('#admin-runs');
  const divisionField = document.querySelector('#admin-division-field');
  const divisionSelect = document.querySelector('#admin-division');
  const list = document.querySelector('#admin-list');

  const dateFormatter = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const formatDate = iso => dateFormatter.format(new Date(`${iso}T00:00:00Z`));
  const authHeaders = () => ({ Authorization: `Bearer ${token}` });

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function logout(message) {
    token = '';
    runsSection.hidden = true;
    loginForm.hidden = false;
    list.replaceChildren();
    loginStatus.textContent = message || 'Abgemeldet.';
    tokenInput.focus();
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    token = tokenInput.value.trim();
    loginStatus.textContent = 'Prüfe …';
    try {
      const response = await fetch('/api/admin/check', { headers: authHeaders() });
      if (response.status === 204) {
        tokenInput.value = '';
        loginForm.hidden = true;
        runsSection.hidden = false;
        loadRuns();
        return;
      }
      token = '';
      loginStatus.textContent = response.status === 503
        ? 'Auf dem Server ist noch kein ADMIN_TOKEN eingerichtet (mindestens 24 Zeichen).'
        : 'Das Passwort stimmt nicht.';
    } catch {
      token = '';
      loginStatus.textContent = 'Der Server ist gerade nicht erreichbar.';
    }
  });

  document.querySelector('#admin-logout').addEventListener('click', () => logout());

  function runRow(division, run) {
    const form = el('form', 'admin-run');
    form.classList.toggle('is-cancelled', run.status === 'faellt-aus');

    const head = el('div', 'admin-run-date');
    head.append(el('strong', '', formatDate(run.date)), el('span', '', division.startTime ? `${division.startTime} Uhr · ${division.name}` : division.name));

    const choice = el('fieldset', 'admin-choice');
    choice.append(el('legend', 'visually-hidden', `Status am ${formatDate(run.date)}`));
    [['findet-statt', 'Findet statt'], ['faellt-aus', 'Fällt aus']].forEach(([value, label]) => {
      const option = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = 'status';
      input.value = value;
      input.checked = run.status === value;
      input.addEventListener('change', () => form.classList.toggle('is-cancelled', value === 'faellt-aus'));
      option.append(input, ` ${label}`);
      choice.append(option);
    });

    const noteField = el('div', 'field');
    const noteId = `note-${division.id}-${run.date}`;
    const noteLabel = el('label', '', 'Hinweis ');
    noteLabel.htmlFor = noteId;
    noteLabel.append(el('small', '', '(optional, erscheint auf der Startseite)'));
    const note = el('input');
    note.id = noteId;
    note.name = 'note';
    note.maxLength = 200;
    note.value = run.note || '';
    note.placeholder = 'z. B. Weihnachtspause';
    noteField.append(noteLabel, note);

    const save = el('button', 'button button-small', 'Speichern');
    save.type = 'submit';
    const status = el('span', 'admin-run-status');
    status.setAttribute('role', 'status');
    const actions = el('div', 'admin-run-actions');
    actions.append(save, status);

    form.append(head, choice, noteField, actions);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      save.disabled = true;
      status.textContent = 'Speichere …';
      try {
        const response = await fetch(`/api/admin/runs/${encodeURIComponent(division.id)}/${run.date}`, {
          method: 'PUT',
          headers: { ...authHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: form.elements.status.value, note: note.value })
        });
        if (response.status === 401) return logout('Das Passwort gilt nicht mehr. Bitte neu anmelden.');
        const data = await response.json();
        status.textContent = response.ok ? 'Gespeichert ✓' : (data.message || 'Speichern hat nicht geklappt.');
      } catch {
        status.textContent = 'Der Server ist gerade nicht erreichbar.';
      } finally {
        save.disabled = false;
      }
    });
    return form;
  }

  async function loadRuns() {
    const division = DIVISIONS.find(item => item.id === divisionSelect.value) || DIVISIONS[0];
    if (!division) {
      list.replaceChildren(el('p', '', 'Es gibt noch keine aktive Division.'));
      return;
    }
    list.replaceChildren(el('p', '', 'Lade …'));
    try {
      const response = await fetch(`/api/runs?weeks=${WEEKS}`, { cache: 'no-store' });
      const data = await response.json();
      const runs = data.divisions.find(item => item.id === division.id)?.runs || [];
      list.replaceChildren(...runs.map(run => runRow(division, run)));
    } catch {
      list.replaceChildren(el('p', '', 'Die Läufe konnten nicht geladen werden.'));
    }
  }

  DIVISIONS.forEach(item => divisionSelect.append(new Option(item.name, item.id)));
  divisionField.hidden = DIVISIONS.length < 2;
  divisionSelect.addEventListener('change', loadRuns);
})();
