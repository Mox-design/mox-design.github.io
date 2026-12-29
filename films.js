(() => {
  const films = [...document.querySelectorAll('a[data-film]')]
  if (!films.length) return
  const list = document.querySelector('.film-list')
  const shortcut = document.querySelector('.deck-watch')
  const project = document.querySelector('.open-project')
  let featured
  if (list) {
    const [left, right] = document.querySelectorAll('.film-arrows button')
    function updateArrows() {
      left.disabled = list.scrollLeft < 2
      right.disabled = list.scrollWidth - list.clientWidth - list.scrollLeft < 2
    }
    function turn(direction) {
      const stride = films[1].offsetLeft - films[0].offsetLeft
      const count = Math.max(1, Math.floor(list.clientWidth / stride))
      list.scrollBy({left: direction * count * stride})
    }
    left.onclick = () => turn(-1)
    right.onclick = () => turn(1)
    list.addEventListener('scroll', updateArrows, {passive:true})
    window.addEventListener('resize', updateArrows)
    updateArrows()
    function setFeatured() {
      featured = films.find(f => f.dataset.page === project.getAttribute('href'))
      if (!featured) return
      shortcut.href = featured.href
      shortcut.setAttribute('aria-label','播放'+featured.dataset.name+'视频')
    }
    new MutationObserver(setFeatured).observe(project,{attributes:true,attributeFilter:['href']})
    setFeatured()
  }
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return
  const player = document.createElement('dialog')
  player.className = 'film-player'
  player.setAttribute('aria-labelledby','film-now')
  player.innerHTML = `<div class="film-frame">
    <div class="film-top"><strong id="film-now" aria-live="polite"></strong><button class="film-exit" aria-label="关闭视频" autofocus>×</button></div>
    <div class="film-screen"><video controls playsinline preload="none"></video>
    <a class="film-retry" hidden>直接打开视频 ↗</a></div>
    <div class="film-bottom"><button class="film-prev" aria-label="上一条视频">←</button><a class="film-case"></a><button class="film-next" aria-label="下一条视频">→</button></div>
  </div>`
  document.body.appendChild(player)
  const find = q => player.querySelector(q)
  const video = find('video')
  const retry = find('.film-retry')
  const work = find('.film-case')
  const back = find('.film-prev'), next = find('.film-next')
  let at = 0
  function play(i) {
    at = (i + films.length) % films.length
    const film = films[at]
    const {name,poster,page} = film.dataset
    find('#film-now').textContent = name
    video.setAttribute('aria-label', name+'产品短片')
    video.poster = poster
    retry.hidden = true
    retry.href = film.href
    if (list) {
      work.href = page
      work.textContent = '查看作品 ↗'
    } else {
      work.href = '../index.html#films'
      work.textContent = '全部视频 ↗'
    }
    back.hidden = next.hidden = films.length===1
    if (films.length===2) {
      back.hidden = true
      next.textContent = at===0 ? '三人款 →' : '双人款 →'
      next.setAttribute('aria-label', '播放'+films[1-at].dataset.name)
    }
    if (!player.open) {
      player.showModal()
      document.documentElement.classList.add('film-active')
    }
    video.src = film.href
    video.play().catch(() => {
      // In low power mode the native play button remains available.
      if (video.error && video.src === film.href) retry.hidden = false
    })
  }
  function bind(link, target) {
    link.addEventListener('click', e=>{
      if(e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.button!==0) return
      const i = films.indexOf(target())
      if(i === -1) return
      e.preventDefault()
      play(i)
    })
  }
  films.forEach(f => bind(f, () => f))
  if (shortcut) bind(shortcut, () => featured)
  video.onerror = () => { if (video.hasAttribute('src')) retry.hidden=false }
  next.onclick = () => play(at+1)
  back.onclick = () => play(at-1)
  player.addEventListener('keydown', e=>e.stopPropagation())
  player.onclick = e=>{ if (e.target === player) player.close() }
  find('.film-exit').onclick = () => player.close()
  function release() {
    if (player.open) return
    video.pause()
    video.removeAttribute('src')
    video.removeAttribute('poster')
    video.load()
    document.documentElement.classList.remove('film-active')
  }
  player.onclose = release
  window.addEventListener('pagehide', () => {
    if (player.open) { player.close(); release() }
  })
})()
