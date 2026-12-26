/* ============================================================
   Habitly — Week 2 application logic
   Vanilla JavaScript (ES6+) • localStorage • Fetch API
   ============================================================ */
(() => {
  'use strict';

  /* ---------- Constants ---------- */
  const STORAGE_KEY = 'habitly_habits';
  const QUOTE_CACHE_KEY = 'habitly_daily_quote';
  const QUOTE_API_URL = 'https://dummyjson.com/quotes/random';
  const QUOTE_TIMEOUT_MS = 8000;
  const MAX_NAME_LENGTH = 48;
  const MAX_STAT_EMOJIS = 5;

  const EMOJI_OPTIONS = [
    { emoji: '🎯', label: 'Target' },
    { emoji: '📚', label: 'Books' },
    { emoji: '💧', label: 'Water drop' },
    { emoji: '🏋️', label: 'Workout' },
    { emoji: '🧘', label: 'Meditation' },
    { emoji: '💻', label: 'Laptop' },
    { emoji: '🥗', label: 'Healthy food' },
    { emoji: '🛌', label: 'Sleep' },
    { emoji: '✍️', label: 'Writing' },
    { emoji: '🎸', label: 'Guitar' },
    { emoji: '🌱', label: 'Seedling' },
    { emoji: '🧹', label: 'Cleaning' },
  ];

  /* Starting habits used only when no saved data exists yet */
  const DEFAULT_HABITS = [
    { id: 'habit-water', name: 'Drink Water', emoji: '💧', completedDates: [] },
    { id: 'habit-read', name: 'Read Books', emoji: '📚', completedDates: [] },
    { id: 'habit-workout', name: 'Workout', emoji: '🏋️', completedDates: [] },
    { id: 'habit-meditation', name: 'Meditation', emoji: '🧘', completedDates: [] },
    { id: 'habit-coding', name: 'Learn Coding', emoji: '💻', completedDates: [] },
  ];

  /* Shown when the quote API is unreachable or returns invalid data */
  const FALLBACK_QUOTES = [
    {
      quote: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
      author: 'Aristotle',
    },
    {
      quote: 'Small daily improvements over time lead to stunning results.',
      author: 'Robin Sharma',
    },
    {
      quote: 'Motivation is what gets you started. Habit is what keeps you going.',
      author: 'Jim Ryun',
    },
    {
      quote: 'You do not rise to the level of your goals. You fall to the level of your systems.',
      author: 'James Clear',
    },
    {
      quote: 'The secret of getting ahead is getting started.',
      author: 'Mark Twain',
    },
  ];

  /* Static trash icon used by dynamically created delete buttons */
  const DELETE_ICON_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0-1 12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7m4 4v6m4-6v6" />
    </svg>`;

  /* ---------- Application state ---------- */
  let habits = [];
  let selectedEmoji = EMOJI_OPTIONS[0].emoji;
  const elements = {};

  /* ---------- Small utilities ---------- */
  const createElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  /* Local calendar date as YYYY-MM-DD (never use toISOString: it is UTC-based) */
  const getTodayDate = () => new Date().toLocaleDateString('en-CA');

  const getOffsetDate = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString('en-CA');
  };

  const generateId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  };

  const isValidDateString = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  };

  const isValidHabit = (habit) =>
    Boolean(habit) &&
    typeof habit === 'object' &&
    typeof habit.id === 'string' &&
    habit.id.trim() !== '' &&
    typeof habit.name === 'string' &&
    habit.name.trim() !== '' &&
    typeof habit.emoji === 'string' &&
    habit.emoji.trim() !== '' &&
    Array.isArray(habit.completedDates);

  const createDefaultHabits = () =>
    DEFAULT_HABITS.map((habit) => ({ ...habit, completedDates: [] }));

  /* ---------- localStorage persistence ---------- */

  /* Returns an array of habits, or null when nothing valid is saved */
  function loadHabits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return null;

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return null;

      const seenIds = new Set();
      const cleaned = [];

      parsed.forEach((item) => {
        if (!isValidHabit(item)) return;
        const id = item.id.trim();
        if (seenIds.has(id)) return;
        seenIds.add(id);
        cleaned.push({
          id,
          name: item.name.trim(),
          emoji: item.emoji.trim(),
          completedDates: [...new Set(item.completedDates.filter(isValidDateString))],
        });
      });

      /* A saved list with entries but no valid habits is treated as corrupt data */
      if (parsed.length > 0 && cleaned.length === 0) return null;
      return cleaned;
    } catch (error) {
      console.warn('Habitly: could not read saved habits.', error);
      return null;
    }
  }

  function saveHabits() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
      return true;
    } catch (error) {
      console.warn('Habitly: could not save habits to localStorage.', error);
      return false;
    }
  }

  /* ---------- Rendering ---------- */

  /* Rebuilds the full habit list, empty state and statistics from `habits` */
  function renderHabits() {
    elements.habitGrid.querySelectorAll('.habit-card').forEach((card) => card.remove());

    habits.forEach((habit) => {
      elements.habitGrid.insertBefore(createHabitCard(habit), elements.tipCard);
    });

    const hasHabits = habits.length > 0;
    elements.habitGrid.hidden = !hasHabits;
    elements.emptyState.hidden = hasHabits;

    updateStats();
  }

  /* Builds one habit card safely with DOM APIs (user text never touches innerHTML) */
  function createHabitCard(habit) {
    const today = getTodayDate();
    const isDoneToday = habit.completedDates.includes(today);
    const checkinCount = habit.completedDates.length;

    const card = createElement(
      'article',
      `habit-card${isDoneToday ? ' habit-card--complete' : ''}`
    );
    card.dataset.habitId = habit.id;

    /* Header: emoji + check-in count */
    const head = createElement('div', 'habit-head');
    const icon = createElement('span', 'habit-icon', habit.emoji);
    icon.setAttribute('aria-hidden', 'true');

    const checkinPill = createElement(
      'span',
      `checkin-pill${checkinCount === 0 ? ' checkin-pill--empty' : ''}`
    );
    const pillCheck = createElement('span', '', '✓');
    pillCheck.setAttribute('aria-hidden', 'true');
    checkinPill.append(
      pillCheck,
      document.createTextNode(` ${checkinCount} ${checkinCount === 1 ? 'check-in' : 'check-ins'}`)
    );
    head.append(icon, checkinPill);

    /* Title + daily badge */
    const titleRow = createElement('div', 'habit-title-row');
    const name = createElement('h3', 'habit-name', habit.name);
    const badge = createElement('span', 'badge badge--daily', 'DAILY');
    titleRow.append(name, badge);

    /* Live details calculated from completedDates */
    const meta = createElement('dl', 'habit-meta');
    meta.append(
      createMetaItem('Status', isDoneToday ? 'Completed' : 'Not yet'),
      createMetaItem('Check-ins', `${checkinCount} total`)
    );

    /* Today's progress bar (100% when done, 0% otherwise) */
    const progressWrap = createElement('div', 'habit-progress');
    const progress = createElement('div', 'progress');
    const percent = isDoneToday ? '100%' : '0%';
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', `${habit.name} progress today`);
    progress.setAttribute('aria-valuemin', '0');
    progress.setAttribute('aria-valuemax', '100');
    progress.setAttribute('aria-valuenow', isDoneToday ? '100' : '0');

    const fill = createElement('span', 'progress-fill');
    fill.style.setProperty('--progress', percent);
    progress.append(fill);
    progressWrap.append(progress, createElement('span', 'progress-label', percent));

    /* Footer: status hint + complete/delete actions */
    const foot = createElement('div', 'habit-foot');
    const hint = createElement(
      'span',
      `habit-hint${isDoneToday ? ' habit-hint--done' : ''}`
    );

    if (isDoneToday) {
      const check = createElement('span', 'check-dot', '✓');
      check.setAttribute('aria-hidden', 'true');
      hint.append(check, document.createTextNode(' Completed today'));
    } else {
      hint.textContent = 'Not done yet';
    }

    const actions = createElement('div', 'habit-actions');
    const completeButton = createElement(
      'button',
      `btn-complete${isDoneToday ? ' btn-complete--done' : ''}`,
      isDoneToday ? 'Completed ✓' : 'Complete'
    );
    completeButton.type = 'button';
    completeButton.dataset.action = 'toggle';
    completeButton.setAttribute('aria-pressed', String(isDoneToday));
    completeButton.setAttribute(
      'aria-label',
      isDoneToday
        ? `Undo today's completion for ${habit.name}`
        : `Mark ${habit.name} complete for today`
    );
    if (isDoneToday) {
      completeButton.title = "Click to undo today's completion";
    }

    const deleteButton = createElement('button', 'btn-delete');
    deleteButton.type = 'button';
    deleteButton.dataset.action = 'delete';
    deleteButton.setAttribute('aria-label', `Delete ${habit.name}`);
    deleteButton.title = 'Delete habit';
    deleteButton.innerHTML = DELETE_ICON_SVG; /* static icon markup, no user data */

    actions.append(completeButton, deleteButton);
    foot.append(hint, actions);

    card.append(head, titleRow, meta, progressWrap, foot);
    return card;
  }

  function createMetaItem(label, value) {
    const wrapper = createElement('div');
    wrapper.append(createElement('dt', '', label), createElement('dd', '', value));
    return wrapper;
  }

  /* Toggles today's completion for one habit, then saves and re-renders */
  function completeHabit(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const today = getTodayDate();
    const existingIndex = habit.completedDates.indexOf(today);

    if (existingIndex === -1) {
      habit.completedDates.push(today);
    } else {
      habit.completedDates.splice(existingIndex, 1);
    }

    saveHabits();
    renderHabits();
    focusHabitButton(habitId, 'toggle');
  }

  /* Asks for confirmation, then removes only the selected habit */
  function deleteHabit(habitId) {
    const habit = habits.find((item) => item.id === habitId);
    if (!habit) return;

    const confirmed = window.confirm(
      `Delete "${habit.name}"?\n\nAll of its check-ins will also be removed.`
    );
    if (!confirmed) return;

    habits = habits.filter((item) => item.id !== habitId);
    saveHabits();
    renderHabits();
  }

  /* Restores keyboard focus to the rebuilt button after a re-render */
  function focusHabitButton(habitId, action) {
    const card = Array.from(elements.habitGrid.querySelectorAll('.habit-card')).find(
      (item) => item.dataset.habitId === habitId
    );
    const button = card?.querySelector(`button[data-action="${action}"]`);
    button?.focus();
  }

  /* ---------- Live statistics ---------- */

  function updateStats() {
    const today = getTodayDate();
    const totalHabits = habits.length;
    const doneToday = habits.filter((habit) =>
      habit.completedDates.includes(today)
    ).length;
    const totalCheckins = habits.reduce(
      (sum, habit) => sum + habit.completedDates.length,
      0
    );
    const percent = totalHabits === 0 ? 0 : Math.round((doneToday / totalHabits) * 100);

    /* Card 1: Done Today */
    elements.statDone.textContent = String(doneToday);
    elements.statTotal.textContent = String(totalHabits);
    elements.statDoneNote.textContent =
      totalHabits === 0 ? 'No habits yet' : `${percent}% completed`;
    elements.todayProgress.setAttribute('aria-valuenow', String(percent));
    elements.todayProgressFill.style.setProperty('--progress', `${percent}%`);

    /* Card 2: Total Habits */
    elements.statHabits.textContent = String(totalHabits);
    elements.statHabitsNote.textContent =
      totalHabits === 0
        ? 'Add your first habit'
        : totalHabits === 1
          ? '1 habit in your routine'
          : 'Habits in your routine';
    renderStatEmojis();

    /* Card 3: Total Check-ins */
    elements.statCheckins.textContent = String(totalCheckins);
    elements.statCheckinsNote.textContent =
      totalCheckins === 0 ? 'Complete a habit to begin' : 'Every check-in counts';
    renderLatestCheckin();

    /* Welcome chip + section counter */
    elements.welcomeProgress.textContent =
      totalHabits === 0 ? 'No habits yet' : `${doneToday} of ${totalHabits}`;
    elements.welcomeProgressLabel.textContent =
      totalHabits === 0 ? ' — add your first one' : ' habits done today';
    elements.habitCountText.textContent =
      totalHabits === 1 ? '1 habit to track' : `${totalHabits} habits to track`;
  }

  function renderStatEmojis() {
    elements.statEmojis.replaceChildren();

    if (habits.length === 0) {
      elements.statEmojis.append(
        createElement('span', 'stat-emojis-empty', 'No habits yet')
      );
      return;
    }

    habits.slice(0, MAX_STAT_EMOJIS).forEach((habit) => {
      const chip = createElement('span', 'stat-emoji', habit.emoji);
      chip.title = habit.name;
      elements.statEmojis.append(chip);
    });

    if (habits.length > MAX_STAT_EMOJIS) {
      elements.statEmojis.append(
        createElement(
          'span',
          'stat-emoji stat-emoji--more',
          `+${habits.length - MAX_STAT_EMOJIS}`
        )
      );
    }
  }

  function renderLatestCheckin() {
    let latest = '';
    habits.forEach((habit) => {
      habit.completedDates.forEach((date) => {
        if (date > latest) latest = date;
      });
    });

    const dot = createElement('span', 'latest-dot');
    dot.setAttribute('aria-hidden', 'true');
    elements.statLatest.replaceChildren(
      dot,
      document.createTextNode(formatLatestLabel(latest))
    );
    elements.statLatest.classList.toggle('stat-latest--empty', latest === '');
  }

  function formatLatestLabel(latest) {
    if (!latest) return 'No check-ins yet';
    if (latest === getTodayDate()) return 'Latest check-in: Today';
    if (latest === getOffsetDate(-1)) return 'Latest check-in: Yesterday';

    const [year, month, day] = latest.split('-').map(Number);
    const label = new Date(year, month - 1, day).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    return `Latest check-in: ${label}`;
  }

  /* ---------- Add habit form ---------- */

  function renderEmojiPicker() {
    elements.emojiPicker.replaceChildren();

    EMOJI_OPTIONS.forEach(({ emoji, label }) => {
      const button = createElement('button', 'emoji-option', emoji);
      button.type = 'button';
      button.dataset.emoji = emoji;
      button.setAttribute('aria-label', `${label} emoji`);
      button.setAttribute('aria-pressed', String(emoji === selectedEmoji));
      elements.emojiPicker.append(button);
    });
  }

  function selectEmoji(emoji) {
    if (!EMOJI_OPTIONS.some((option) => option.emoji === emoji)) return;
    selectedEmoji = emoji;

    elements.emojiPicker.querySelectorAll('.emoji-option').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.emoji === emoji));
    });
  }

  function showMessage(text, type = 'error') {
    elements.formMessage.textContent = text;
    elements.formMessage.className = `form-message form-message--${type}`;
    elements.formMessage.hidden = false;
  }

  function clearMessage() {
    elements.formMessage.textContent = '';
    elements.formMessage.hidden = true;
    elements.formMessage.className = 'form-message';
    elements.nameInput.removeAttribute('aria-invalid');
  }

  function showFormError(message, selectInput = false) {
    showMessage(message, 'error');
    elements.nameInput.setAttribute('aria-invalid', 'true');
    elements.nameInput.focus();
    if (selectInput) elements.nameInput.select();
  }

  /* Handles both the Add Habit button and pressing Enter inside the input */
  function addHabit(event) {
    event.preventDefault();
    const name = elements.nameInput.value.trim();

    if (!name) {
      showFormError('Please enter a habit name before adding.');
      return;
    }

    if (name.length > MAX_NAME_LENGTH) {
      showFormError(`Keep the habit name to ${MAX_NAME_LENGTH} characters or fewer.`);
      return;
    }

    const isDuplicate = habits.some(
      (habit) => habit.name.toLowerCase() === name.toLowerCase()
    );
    if (isDuplicate) {
      showFormError(`"${name}" is already on your list. Try a different name.`, true);
      return;
    }

    habits.push({
      id: generateId(),
      name,
      emoji: selectedEmoji,
      completedDates: [],
    });

    saveHabits();
    renderHabits();

    elements.nameInput.value = '';
    elements.nameInput.removeAttribute('aria-invalid');
    showMessage(`Added "${name}" to your habits.`, 'success');
    elements.nameInput.focus();
  }

  /* ---------- Header ---------- */

  function updateHeader() {
    const now = new Date();
    elements.currentDate.textContent = now.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const hour = now.getHours();
    const greeting =
      hour < 12 ? 'Good morning!' : hour < 17 ? 'Good afternoon!' : 'Good evening!';
    elements.welcomeTitle.textContent = `${greeting} 👋`;
  }

  /* ---------- Event bindings ---------- */

  function bindEvents() {
    /* One delegated listener handles buttons on every dynamically created card */
    elements.habitGrid.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      const card = button?.closest('.habit-card');
      if (!button || !card) return;

      const habitId = card.dataset.habitId;
      if (button.dataset.action === 'toggle') {
        completeHabit(habitId);
      } else if (button.dataset.action === 'delete') {
        deleteHabit(habitId);
      }
    });

    elements.emojiPicker.addEventListener('click', (event) => {
      const button = event.target.closest('.emoji-option');
      if (button) selectEmoji(button.dataset.emoji);
    });

    elements.habitForm.addEventListener('submit', addHabit);

    /* Clear the previous message as soon as the user starts typing again */
    elements.nameInput.addEventListener('input', () => {
      if (!elements.formMessage.hidden) clearMessage();
    });
  }

  function cacheElements() {
    const byId = (id) => document.getElementById(id);

    elements.currentDate = byId('current-date');
    elements.welcomeTitle = byId('welcome-title');
    elements.welcomeProgress = byId('welcome-progress');
    elements.welcomeProgressLabel = byId('welcome-progress-label');

    elements.quoteCard = byId('quote-card');
    elements.quoteText = byId('quote-text');
    elements.quoteAuthor = byId('quote-author');

    elements.statDone = byId('stat-done');
    elements.statTotal = byId('stat-total');
    elements.statDoneNote = byId('stat-done-note');
    elements.todayProgress = byId('today-progress');
    elements.todayProgressFill = byId('today-progress-fill');
    elements.statHabits = byId('stat-habits');
    elements.statHabitsNote = byId('stat-habits-note');
    elements.statEmojis = byId('stat-emojis');
    elements.statCheckins = byId('stat-checkins');
    elements.statCheckinsNote = byId('stat-checkins-note');
    elements.statLatest = byId('stat-latest');

    elements.habitCountText = byId('habit-count-text');
    elements.habitForm = byId('habit-form');
    elements.nameInput = byId('habit-name');
    elements.emojiPicker = byId('emoji-picker');
    elements.formMessage = byId('habit-message');
    elements.habitGrid = byId('habit-grid');
    elements.tipCard = byId('tip-card');
    elements.emptyState = byId('empty-state');
  }

  /* ---------- Daily quote (DummyJSON + local daily cache + fallback) ---------- */

  function renderQuote(quote, author, source) {
    elements.quoteText.textContent = quote;
    elements.quoteAuthor.textContent = `— ${author}`;
    elements.quoteCard.classList.remove('quote-card--loading');
    elements.quoteCard.dataset.source = source;
  }

  function getCachedQuote(today) {
    try {
      const raw = localStorage.getItem(QUOTE_CACHE_KEY);
      if (!raw) return null;

      const cached = JSON.parse(raw);
      if (!cached || typeof cached !== 'object' || cached.date !== today) return null;
      if (typeof cached.quote !== 'string' || !cached.quote.trim()) return null;
      if (typeof cached.author !== 'string' || !cached.author.trim()) return null;

      return { quote: cached.quote.trim(), author: cached.author.trim() };
    } catch (error) {
      console.warn('Habitly: could not read the cached quote.', error);
      return null;
    }
  }

  function cacheQuote(today, quote, author) {
    try {
      localStorage.setItem(
        QUOTE_CACHE_KEY,
        JSON.stringify({ date: today, quote, author })
      );
    } catch (error) {
      console.warn('Habitly: could not cache the daily quote.', error);
    }
  }

  /* Picks the same fallback quote for the whole local calendar day */
  function pickFallbackQuote(today) {
    const seed = [...today].reduce((sum, character) => sum + character.charCodeAt(0), 0);
    return FALLBACK_QUOTES[seed % FALLBACK_QUOTES.length];
  }

  async function fetchDailyQuote() {
    const today = getTodayDate();
    const cached = getCachedQuote(today);
    if (cached) {
      renderQuote(cached.quote, cached.author, 'cache');
      return;
    }

    elements.quoteCard.classList.add('quote-card--loading');
    elements.quoteCard.removeAttribute('data-source');
    elements.quoteText.textContent = 'Loading...';
    elements.quoteAuthor.textContent = "Fetching today's inspiration";

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), QUOTE_TIMEOUT_MS);

    try {
      const response = await fetch(QUOTE_API_URL, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(`Quote request failed with status ${response.status}`);
      }

      const data = await response.json();
      const quote = typeof data?.quote === 'string' ? data.quote.trim() : '';
      const author = typeof data?.author === 'string' ? data.author.trim() : '';
      if (!quote || !author) {
        throw new Error('Quote response is missing a quote or author.');
      }

      cacheQuote(today, quote, author);
      renderQuote(quote, author, 'api');
    } catch (error) {
      /* API problems never affect habits: simply show a curated fallback */
      console.warn('Habitly: quote API unavailable, showing a fallback quote.', error);
      const fallback = pickFallbackQuote(today);
      renderQuote(fallback.quote, fallback.author, 'fallback');
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /* ---------- Start the app ---------- */

  function init() {
    cacheElements();
    updateHeader();
    renderEmojiPicker();
    bindEvents();

    const savedHabits = loadHabits();
    habits = savedHabits === null ? createDefaultHabits() : savedHabits;
    /* Store defaults on first run and persist the cleaned-up list after loading */
    saveHabits();

    renderHabits();
    fetchDailyQuote();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
