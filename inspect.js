// A self-contained lightbox, so case studies with colour controls work the same way.
(() => {
 const links=[...document.querySelectorAll('.inspect')]
 if (!links.length || !window.HTMLDialogElement) return
 const modal=document.createElement('dialog')
 modal.className='loupe'
 modal.innerHTML='<button aria-label="关闭" class="dismiss">×</button><img alt=""><div><button aria-label="上一张">←</button><span aria-live="polite"></span><button aria-label="下一张">→</button></div>'
 document.body.append(modal)
 const image=modal.querySelector('img'),caption=modal.querySelector('span')
 const [close,prev,next]=modal.querySelectorAll('button')
 let at=0
 function select(i){
  at=(i+links.length)%links.length
  const a=links[at]
  image.src=a.href
  image.alt=a.querySelector('img').alt
  caption.textContent=a.closest('figure').querySelector('figcaption').lastChild.textContent+'　 ·　'+(at+1)+' / '+links.length
 }
 links.forEach((a,i)=>a.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
  e.preventDefault()
  select(i)
  modal.showModal()
 })
 close.onclick=()=>modal.close()
 modal.onclick=e=>{if(e.target===modal)modal.close()}
 prev.onclick=()=>select(at-1)
 next.onclick=()=>select(at+1)
 modal.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   e.stopPropagation()
   select(at+(e.key==='ArrowLeft'?-1:1))
  }
 }
})()
