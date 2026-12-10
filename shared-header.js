(function () {
  var loader = document.currentScript;
  var variant = loader.dataset.variant || 'standard';
  var isStory = variant === 'story';
  var isMinimal = variant === 'minimal';

  if (!isStory && !isMinimal && variant !== 'standard') {
    throw new Error('Unsupported shared header variant: ' + variant);
  }

  var header = document.createElement('header');
  header.className = isStory ? 'p47-topbar' : 'topbar';

  var logo = document.createElement('a');
  logo.className = isStory ? 'p47-logo' : 'logo';
  logo.href = new URL('index.html', loader.src).href;
  logo.title = 'Back to homepage';
  logo.textContent = 'AME2047';
  header.appendChild(logo);

  var icons = document.createElement('div');
  icons.className = isStory ? 'p47-topbar-icons' : 'topbar-icons';

  if (!isMinimal) {
    var support = document.createElement('span');
    support.id = isStory ? 'p47-support' : 'support';
    support.className = isStory ? 'p47-icon' : 'icon';
    support.title = 'Support';
    support.textContent = '💙';
    icons.appendChild(support);

    var firstSeparator = document.createElement('span');
    firstSeparator.style.color = '#1c3d5a';
    firstSeparator.textContent = '|';
    icons.appendChild(firstSeparator);

    var notify = document.createElement('span');
    notify.id = isStory ? 'p47-notify' : 'notify';
    notify.className = isStory ? 'p47-icon' : 'icon';
    notify.title = 'Notifications';
    notify.textContent = '🔔';
    icons.appendChild(notify);

    var secondSeparator = document.createElement('span');
    secondSeparator.style.color = '#1c3d5a';
    secondSeparator.textContent = '|';
    icons.appendChild(secondSeparator);
  }

  var countdown = document.createElement('span');
  countdown.id = isStory ? 'p47-tcount' : 'tcount';
  countdown.className = isStory ? 'p47-icon' : 'icon';
  countdown.title = 'Days to 2047';
  countdown.textContent = '🔥 T-0000';
  icons.appendChild(countdown);
  // The support, notification and countdown icons are no longer shown. They stay in the
  // page (hidden) because many pages attach click handlers to them by id.
  icons.hidden = true;
  icons.style.display = 'none';
  header.appendChild(icons);

  loader.replaceWith(header);
  var daysLeft = Math.ceil((new Date('2047-08-15') - new Date()) / 864e5);
  countdown.textContent = '🔥 T-' + daysLeft;
})();
