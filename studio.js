(() => {
  const one = (selector, root = document) => root.querySelector(selector)
  const all = (selector, root = document) => [...root.querySelectorAll(selector)]
  const dialog = one('dialog')
  const preview = one('img', dialog)
  one('.close', dialog).onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  const animate = img => {
    img.classList.remove('play')
    void img.offsetWidth
    img.classList.add('play')
  }
  function controls(section, change, swipe) {
    one('.prev', section).onclick = () => change(-1)
    one('.next', section).onclick = () => change(1)
    section.onkeydown = e => {
      if (e.altKey || e.metaKey || e.ctrlKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      e.preventDefault()
      change(e.key === 'ArrowLeft' ? -1 : 1)
    }
    if (!swipe) return
    let start, muteUntil = 0
    swipe.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null
    }, {passive:true})
    swipe.addEventListener('touchend', e => {
      if (!start) return
      const dx=e.changedTouches[0].clientX-start.clientX
      const dy=e.changedTouches[0].clientY-start.clientY
      start=null
      if (Math.abs(dx)>46 && Math.abs(dx)>1.5*Math.abs(dy)) {
        muteUntil=Date.now()+400
        change(dx<0?1:-1)
      }
    }, {passive:true})
    swipe.addEventListener('click',e=>{
      if (Date.now()<muteUntil) { e.preventDefault(); e.stopPropagation() }
    },true)
  }
  const reader=one('.reader')
  if(reader){
    const views=all('.strip button')
    if(reader.classList.contains('comparison')){
      const plates=all('.plates .inspect',reader)
      const note=one('[aria-live]',reader)
      let at=0
      function compare(i){
        at=(i+views.length)%views.length
        const current=views[at]
        views.forEach(btn=>btn.setAttribute('aria-pressed',btn===current))
        plates.forEach((link,n)=>{
          const img=one('img',link)
          const label=one('figcaption',link.closest('figure')).lastChild.textContent
          link.href=img.src=n===0?current.dataset.src:current.dataset.trio
          img.alt=label+' · '+current.textContent
          link.setAttribute('aria-label','放大查看'+img.alt)
          animate(img)
        })
        note.textContent=current.dataset.note
        reader.classList.toggle('scenes',at===views.length-1)
      }
      views.forEach((btn,i)=>btn.onclick=()=>compare(i))
      if(window.location.hash==='#plan')compare(1)
      controls(reader,d=>compare(at+d),one('.viewport',reader))
      return
    }
    const photo=one('.expand img')
    let at=0
    function select(i) {
      at=(i+views.length)%views.length
      const b=views[at]
      views.forEach(t=>t.setAttribute('aria-pressed',t===b))
      photo.alt=one('img',b).alt
      photo.src=b.dataset.src
      animate(photo)
      if(dialog.open){preview.src=photo.src;preview.alt=photo.alt}
    }
    views.forEach((b,i)=>b.onclick=()=>select(i))
    one('.expand').onclick=()=>{
      preview.src=photo.src
      preview.alt=photo.alt
      dialog.showModal()
    }
    controls(reader,d=>select(at+d),one('.viewport'))
    controls(dialog,d=>select(at+d),preview)
    return
  }
  const stage=one('.show'), focus=one('.focus'), cards=all('.card')
  const panels=all('.slide',stage), samples=all('.sample',stage)
  const rail=one('.rail'), menu=one('#deck-menu'), trigger=one('.menu-trigger')
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const loop=i=>(i+panels.length)%panels.length
  let at=0, outgoing=null, cleanup
  function menuOpen(open) {
    menu.hidden=!open
    trigger.setAttribute('aria-expanded',String(open))
  }
  trigger.onclick=()=>menuOpen(menu.hidden)
  document.addEventListener('click',e=>{
    if (!menu.hidden && !trigger.contains(e.target)) menuOpen(false)
  })
  stage.addEventListener('focusout',e=>{
    if(!stage.contains(e.relatedTarget)) menuOpen(false)
  })
  function warm(i) {
    const img=one('img',panels[loop(i)])
    if(!img.hasAttribute('src')) img.src=img.dataset.src
  }
  function reveal(i) {
    const button=samples[i]
    if(rail.scrollWidth<=rail.clientWidth) return
    const left=button.offsetLeft-(rail.clientWidth-button.offsetWidth)/2
    rail.scrollTo({left,behavior:reduced.matches?'instant':'smooth'})
  }
  function finish() {
    if(outgoing) outgoing.classList.remove('depart')
    outgoing=null
  }
  function select(i, direction) {
    const to=loop(i)
    if(to===at){reveal(at);return}
    const old=panels[at], panel=panels[to]
    const title=samples[to].dataset.label
    clearTimeout(cleanup)
    finish()
    stage.style.setProperty('--direction',direction||Math.sign(to-at))
    stage.style.setProperty('--tone',panel.dataset.tone)
    const art=one('img',panel)
    if(!art.naturalWidth) {
      // A cached thumbnail keeps even non-adjacent jumps responsive on slow links.
      const full=art.dataset.src||art.src
      art.src=one('img',samples[to]).src
      const high=new Image()
      high.onload=()=>{art.src=full}
      high.src=full
    }
    old.classList.remove('current')
    old.setAttribute('aria-hidden','true')
    if(!reduced.matches){
      outgoing=old
      old.classList.add('depart')
      cleanup=setTimeout(finish,850)
    }
    panel.classList.add('current')
    panel.setAttribute('aria-hidden','false')
    samples[at].setAttribute('aria-pressed','false')
    at=to
    samples[at].setAttribute('aria-pressed','true')
    const heading=one('.caption h2')
    heading.textContent=title
    animate(heading)
    focus.href=one('.open-project').href=panel.dataset.href
    focus.setAttribute('aria-label','打开'+title)
    one('.counter').textContent=String(at+1).padStart(2,'0')+'　/　'+panels.length
    reveal(at)
    warm(at+1);warm(at-1)
  }
  const step=d=>select(at+d,d)
  controls(stage,step,one('.stage'))
  samples.forEach((b,i)=>{
    b.style.animationDelay=(90+i*24)+'ms'
    b.onclick=()=>select(i)
    b.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return
      e.preventDefault();e.stopPropagation()
      if(e.key==='Home')select(0)
      else if(e.key==='End')select(panels.length-1)
      else step(e.key==='ArrowLeft'?-1:1)
      samples[at].focus({preventScroll:true})
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!menu.hidden){menuOpen(false);trigger.focus();return}
    if(e.defaultPrevented||dialog.open||e.ctrlKey||e.altKey||e.metaKey||!menu.hidden) return
    if(stage.getBoundingClientRect().bottom<window.innerHeight*.55) return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
    }
  })
  // Horizontal trackpad anywhere in the hero, vertical wheel on the selector only.
  let lastWheel=0,delta=0,locked=false
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||!menu.hidden) return
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)
    if(!horizontal&&!one('.selector').contains(e.target))return
    if(!horizontal && (e.deltaY>0 && at===panels.length-1 || e.deltaY<0 && at===0))return
    if(e.cancelable)e.preventDefault()
    const now=performance.now()
    if(now-lastWheel>160){locked=false;delta=0}
    lastWheel=now
    delta+=(horizontal?e.deltaX:e.deltaY)*(e.deltaMode?40:1)
    if(!locked&&Math.abs(delta)>32){step(Math.sign(delta));locked=true}
  },{passive:false})
  warm(1);warm(-1)
  const filters=all('.filters button')
  filters.forEach((btn,i)=>btn.onclick=()=>{
    filters.forEach(b=>b.setAttribute('aria-pressed',btn===b))
    cards.forEach(card=>card.hidden=i!==0 && card.dataset.cat!==btn.textContent)
    one('#graphics').hidden=i!==0 && btn.textContent!=='视觉改款'
    one('.grid').classList.toggle('filtered',i!==0)
    one('#count').textContent=cards.filter(c=>!c.hidden).length
  })
  // A direct link from the menu should also work after filtering the index.
  one('#deck-menu a[href="#graphics"]').onclick=()=>filters[0].click()
  all('.scan').forEach(btn=>btn.onclick=()=>{
    preview.src=btn.dataset.src
    preview.alt=one('img',btn).alt
    dialog.showModal()
  })
  all('.copy').forEach(btn=>btn.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(btn.dataset.value)
      btn.textContent='已复制'
    } catch {
      const range=document.createRange()
      range.selectNodeContents(btn.previousElementSibling)
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      btn.textContent='已选中，请复制'
    }
    setTimeout(()=>btn.textContent='复制账号',2500)
  })
})()
