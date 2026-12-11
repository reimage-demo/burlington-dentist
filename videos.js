const library = document.querySelector('.video-grid');
const cards = Array.from(library.children);
const picker = document.querySelector('#video-topic');
const count = document.querySelector('#video-count');
let playing;
let previousPick;
function closePlayer() {
  if (!playing) return;
  playing.frame.replaceWith(playing.poster);
  playing = null;
}

for (const topic of new Set(cards.map(card => card.dataset.topic))) picker.add(new Option(topic));
function filterCards() {
  closePlayer();
  const topic = picker.value;
  for (const card of cards) card.hidden = topic !== 'All videos' && card.dataset.topic !== topic;
  count.textContent = cards.filter(card => !card.hidden).length + ' videos';
}
picker.addEventListener('change', filterCards);
filterCards();
document.querySelector('.library-controls').hidden = false;
document.querySelector('#pick-video').addEventListener('click', () => {
  closePlayer();
  const pool = cards.filter(card => !card.hidden && card !== previousPick);
  const card = pool[Math.floor(Math.random() * pool.length)] || previousPick;
  previousPick = card;
  card.scrollIntoView({block:'center'});
  card.querySelector('.video-poster').focus({preventScroll:true});
});
library.addEventListener('click', event => {
  const poster = event.target.closest('.video-poster');
  if (!poster || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  closePlayer();
  const frame = document.createElement('iframe');
  frame.className = 'video-player';
  frame.title = poster.parentElement.querySelector('h2').textContent;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = 'https://www.youtube-nocookie.com/embed/' + poster.dataset.video + '?autoplay=1';
  poster.replaceWith(frame);
  playing = {frame, poster};
  frame.focus();
});
