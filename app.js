
(() => {
  const API_URL = 'https://tidy-tulip-orchid.noconfig.online/api';

  const tg = window.Telegram?.WebApp;
   // Регистрируем открытие Mini App
  try {
    const userId = tg?.initDataUnsafe?.user?.id;

    fetch(`${API_URL}/miniapp/open`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId ? String(userId) : null
      }),
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
  
  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor('#061326');
      tg.setBackgroundColor('#061326');
    } catch (_) {}
  }

  const countries = [
    { code: 'RU', flag: '🇷🇺', name: 'Россия' },
    { code: 'KZ', flag: '🇰🇿', name: 'Казахстан' },
    { code: 'BY', flag: '🇧🇾', name: 'Беларусь' },
    { code: 'UZ', flag: '🇺🇿', name: 'Узбекистан' },
    { code: 'AM', flag: '🇦🇲', name: 'Армения' },
    { code: 'KG', flag: '🇰🇬', name: 'Кыргызстан' },
    { code: 'TJ', flag: '🇹🇯', name: 'Таджикистан' },
    { code: 'MD', flag: '🇲🇩', name: 'Молдова' },
    { code: 'TM', flag: '🇹🇲', name: 'Туркменистан' }
  ];

  let offers = [];
  let selectedCountry = 'RU';
  let selectedType = 'Все';
  let selectedPage = 'home';
  let favorites = new Set();
  let loading = true;
  let loadError = '';

  const $ = id => document.getElementById(id);

  const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));

  function toast(message) {
    const element = $('toast');
    if (!element) {
      alert(message);
      return;
    }

    element.textContent = message;
    element.classList.remove('hidden');

    clearTimeout(toast.timer);
    toast.timer = setTimeout(
      () => element.classList.add('hidden'),
      2600
    );
  }

  function countryInfo(code) {
    return countries.find(c => c.code === code) || countries[0];
  }

  function getOfferType(offer) {
    const text = `${offer.title} ${offer.details}`.toLowerCase();

    if (text.includes('фрибет') || text.includes('freebet')) {
      return 'Фрибет';
    }

    if (
      text.includes('бонус') ||
      text.includes('bonus') ||
      text.includes('приветствен')
    ) {
      return 'Бонус';
    }

    if (
      text.includes('акция') ||
      text.includes('кэшбек') ||
      text.includes('cashback') ||
      text.includes('cash back')
    ) {
      return 'Акция';
    }

    return 'Предложение';
  }

  function getLogo(brand) {
    const name = String(brand || '?').trim();
    const words = name.split(/\s+/);

    if (words.length > 1) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }

    return name.slice(0, 2).toUpperCase();
  }

  function getLogoClass(brand) {
    const name = String(brand || '').toLowerCase();

    if (name.includes('fonbet') || name.includes('фонбет')) return 'logo-fonbet';
    if (name.includes('betboom')) return 'logo-red';
    if (name.includes('winline')) return 'logo-green';
    if (name.includes('melbet')) return 'logo-yellow';
    if (name.includes('1xbet')) return 'logo-blue';

    return 'logo-dark';
  }

  async function loadOffers() {
    loading = true;
    loadError = '';
    renderOffers();

    try {
      const response = await fetch(`${API_URL}/offers`);

      if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Сервер вернул данные в неожиданном формате');
      }

      offers = data.map(item => ({
        id: Number(item.id),
        brand: item.bookmaker || 'Букмекер',
        title: item.title || 'Предложение',
        desc: item.details || '',
        url: item.url || '',
        expires: item.expires || '',
        country: item.country || '',
        type: getOfferType(item),
        logo: getLogo(item.bookmaker),
        logoClass: getLogoClass(item.bookmaker)
      }));

      loading = false;
      renderOffers();
    } catch (error) {
      loading = false;
      loadError = 'Не удалось загрузить предложения из базы данных.';
      renderOffers();
      console.error('Ошибка загрузки предложений:', error);
      toast('Не удалось подключиться к базе. Проверь, запущен ли сервер.');
    }
  }

  function renderCountries() {
    const list = $('countryList');
    if (!list) return;

    list.innerHTML = countries.map(c => `
      <button
        class="country-option ${c.code === selectedCountry ? 'selected' : ''}"
        data-country="${c.code}"
      >
        <span>${c.flag}</span>
        <span>${esc(c.name)}</span>
        <small>${c.code === selectedCountry ? 'Выбрана' : 'Выбрать'}</small>
      </button>
    `).join('');

    list.querySelectorAll('[data-country]').forEach(button => {
      button.addEventListener('click', () => {
        selectedCountry = button.dataset.country;
        renderCountries();
      });
    });
  }

  function renderOffers() {
    const listElement = $('offerList');
    if (!listElement) return;

    if (selectedPage === 'profile') {
      $('offersTitle').textContent = 'Твой профиль';

      listElement.innerHTML = `
        <div class="offer-card">
          <div class="logo logo-blue">FB</div>
          <div class="offer-main">
            <div class="offer-name">
              ${esc(tg?.initDataUnsafe?.user?.first_name || 'Пользователь')}
            </div>
            <div class="offer-desc">FreeBetBaza · Mini App</div>
            <span class="offer-type">
              Страна: ${esc(countryInfo(selectedCountry).name)}
            </span>
          </div>
          <div class="amount">${favorites.size} ♥</div>
        </div>
        <div class="notice">
          <span>ℹ️</span>
          <p>Избранное сохраняется до перезагрузки приложения.</p>
        </div>
      `;

      $('offerCount').textContent = '—';
      $('emptyState').classList.add('hidden');
      return;
    }

    if (loading) {
      $('offersTitle').textContent = 'Загрузка предложений';
      $('offerCount').textContent = '…';
      listElement.innerHTML = `
        <div class="notice">
          <span>⏳</span>
          <p>Загружаем реальные записи из базы FreeBetBaza…</p>
        </div>
      `;
      $('emptyState').classList.add('hidden');
      return;
    }

    if (loadError) {
      $('offersTitle').textContent = 'Предложения';
      $('offerCount').textContent = '0';
      listElement.innerHTML = `
        <div class="notice">
          <span>⚠️</span>
          <p>${esc(loadError)} Убедись, что сервер запущен на порту 8001.</p>
          <button class="go-button" id="retryOffers">Повторить</button>
        </div>
      `;
      $('emptyState').classList.add('hidden');

      $('retryOffers')?.addEventListener('click', loadOffers);
      return;
    }

    const query = $('searchInput')?.value.trim().toLowerCase() || '';
    const countryName = countryInfo(selectedCountry).name;

    let filtered = offers.filter(offer => {
      const matchesCountry = offer.country === countryName;
      const matchesType =
        selectedType === 'Все' || offer.type === selectedType;

      const searchText =
        `${offer.brand} ${offer.title} ${offer.desc} ${offer.type}`.toLowerCase();

      const matchesSearch = searchText.includes(query);

      return matchesCountry && matchesType && matchesSearch;
    });

    if (selectedPage === 'favorites') {
      filtered = filtered.filter(offer => favorites.has(offer.id));
    }

    if (selectedPage === 'bookmakers') {
      filtered = filtered.filter(
        (offer, index, array) =>
          array.findIndex(item => item.brand === offer.brand) === index
      );
    }

    $('offersTitle').textContent =
      selectedPage === 'favorites' ? 'Избранное' :
      selectedPage === 'bookmakers' ? 'Каталог букмекеров' :
      'Популярные предложения';

    $('offerCount').textContent = filtered.length;

    listElement.innerHTML = filtered.map(offer => `
      <article class="offer-card ${offer.brand.toLowerCase().includes('fonbet') || offer.brand.toLowerCase().includes('фонбет') ? 'offer-fonbet' : ''}">
        <button
          class="heart-button ${favorites.has(offer.id) ? 'saved' : ''}"
          data-fav="${offer.id}"
          aria-label="В избранное"
        >${favorites.has(offer.id) ? '♥' : '♡'}</button>

        <div class="logo ${offer.logoClass}">${esc(offer.logo)}</div>

        <div class="offer-main">
          <div class="offer-name">${esc(offer.brand)}</div>
          <div class="offer-desc">
            ${esc(offer.title)}
            ${offer.desc ? `<br>${esc(offer.desc)}` : ''}
          </div>
          <span class="offer-type">${esc(offer.type)}</span>
          ${offer.expires ? `
            <div class="offer-desc">Срок действия: ${esc(offer.expires)}</div>
          ` : ''}
        </div>

        <div class="offer-actions">
          <span class="amount">Условия</span>
          <button class="go-button" data-offer="${offer.id}">
            Подробнее
          </button>
        </div>
      </article>
    `).join('');

    $('emptyState').classList.toggle('hidden', filtered.length !== 0);

    if (filtered.length === 0) {
      $('emptyState').textContent =
        offers.length === 0
          ? 'В базе пока нет активных предложений.'
          : 'Для выбранной страны и фильтров предложений не найдено.';
    }

    listElement.querySelectorAll('[data-fav]').forEach(button => {
      button.addEventListener('click', () => {
        const id = Number(button.dataset.fav);

        if (favorites.has(id)) {
          favorites.delete(id);
        } else {
          favorites.add(id);
        }

        renderOffers();
      });
    });

    listElement.querySelectorAll('[data-offer]').forEach(button => {
      button.addEventListener('click', () => {
        const offer = offers.find(
          item => item.id === Number(button.dataset.offer)
        );

        if (!offer) return;

        if (offer.url) {
          const url = offer.url.trim();

          if (/^https?:\/\/\S+$/i.test(url)) {
            if (tg) {
              tg.openLink(url);
            } else {
              window.open(url, '_blank', 'noopener,noreferrer');
            }
          } else {
            toast('Ссылка в записи выглядит некорректно.');
          }
        } else {
          toast('Для этого предложения ещё не добавлена ссылка.');
        }
      });
    });
  }

  function setType(type) {
    selectedType = type;

    document.querySelectorAll('[data-filter]').forEach(button => {
      button.classList.toggle('selected', button.dataset.filter === type);
    });

    document.querySelectorAll('.quick-card').forEach(button => {
      button.classList.toggle('active', button.dataset.filter === type);
    });

    renderOffers();
  }

  document.querySelectorAll('[data-filter]').forEach(button => {
    button.addEventListener('click', () => {
      setType(button.dataset.filter);
      $('offersSection')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    });
  });

  $('searchInput')?.addEventListener('input', renderOffers);

  $('countryOpen')?.addEventListener('click', () => {
    renderCountries();
    $('countryModal')?.classList.remove('hidden');
  });

  document.querySelectorAll('.close-modal').forEach(button => {
    button.addEventListener('click', () => {
      $('countryModal')?.classList.add('hidden');
    });
  });

  $('saveCountry')?.addEventListener('click', () => {
    const country = countryInfo(selectedCountry);

    $('countryLabel').textContent = `${country.flag} ${country.name}`;
    $('countryModal')?.classList.add('hidden');
    renderOffers();
    toast(`Выбрана страна: ${country.name}`);
  });

  $('heroBrowse')?.addEventListener('click', () => {
    $('offersSection')?.scrollIntoView({ behavior: 'smooth' });
  });

  $('profileShortcut')?.addEventListener('click', () => {
    setPage('profile');
  });

  $('seeAllBookmakers')?.addEventListener('click', () => {
    setPage('bookmakers');
  });

  function setPage(page) {
    selectedPage = page;

    document.querySelectorAll('.nav-item').forEach(button => {
      button.classList.toggle('active', button.dataset.page === page);
    });

    if (page === 'favorites' || page === 'bookmakers') {
      selectedType = 'Все';
    }

    document.querySelectorAll('.filter-chip').forEach(button => {
      button.classList.toggle(
        'selected',
        button.dataset.filter === selectedType
      );
    });

    document.querySelectorAll('.quick-card').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.filter === selectedType
      );
    });

    renderOffers();

    if (page !== 'home') {
      $('offersSection')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }

  document.querySelectorAll('.nav-item').forEach(button => {
    button.addEventListener('click', () => setPage(button.dataset.page));
  });

  renderCountries();

  const initialCountry = countryInfo(selectedCountry);
  if ($('countryLabel')) {
    $('countryLabel').textContent =
      `${initialCountry.flag} ${initialCountry.name}`;
  }

  loadOffers();
})();
