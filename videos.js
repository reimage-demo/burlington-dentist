const library = document.querySelector('.video-library');
let playing;
function closePlayer() {
  if (!playing) return;
  playing.frame.replaceWith(playing.poster);
  playing = null;
}

function revealLinkedVideo() {
  const video = document.getElementById(location.hash.slice(1));
  if (!video?.matches('.video-grid article[hidden]')) return;
  const section = video.closest('.video-collection');
  section.querySelector('.collection-more')?.click();
  video.scrollIntoView({block:'start'});
}
for (const section of library.querySelectorAll('.video-collection')) {
  const grid = section.querySelector('.video-grid');
  const extra = Array.from(grid.children).slice(3);
  if (!extra.length) continue;
  for (const video of extra) video.hidden = true;
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'collection-more';
  more.setAttribute('aria-controls', grid.id);
  more.setAttribute('aria-expanded', 'false');
  more.textContent = 'More videos';
  more.setAttribute('aria-label', 'More videos in ' + section.querySelector('h2').textContent);
  more.addEventListener('click', () => {
    const expand = more.getAttribute('aria-expanded') === 'false';
    if (!expand && playing && extra.some(card => card.contains(playing.frame))) closePlayer();
    for (const video of extra) video.hidden = !expand;
    more.setAttribute('aria-expanded', String(expand));
    more.textContent = expand ? 'Show fewer videos' : 'More videos';
    more.setAttribute('aria-label', more.textContent + ' in ' + section.querySelector('h2').textContent);
    if (expand) extra[0].querySelector('.video-poster').focus();
  });
  section.append(more);
}
window.addEventListener('hashchange', revealLinkedVideo);
revealLinkedVideo();
library.addEventListener('click', event => {
  const poster = event.target.closest('.video-poster');
  if (!poster || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  closePlayer();
  const frame = document.createElement('iframe');
  frame.className = 'video-player';
  frame.title = poster.parentElement.querySelector('h3').textContent;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = 'https://www.youtube-nocookie.com/embed/' + poster.dataset.video + '?autoplay=1';
  poster.replaceWith(frame);
  playing = {frame, poster};
  frame.focus();
});
