document.querySelector('.video-grid').addEventListener('click', (event) => {
  const poster = event.target.closest('.video-poster');
  if (!poster || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();

  const player = document.createElement('iframe');
  player.className = 'video-player';
  player.title = poster.parentElement.querySelector('h2').textContent;
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.src = 'https://www.youtube-nocookie.com/embed/' + poster.dataset.video + '?autoplay=1';
  poster.replaceWith(player);
  player.focus();
});
