const toggle=document.querySelector('.toggle'),nav=document.querySelector('#links')
function menu(open){
  toggle.setAttribute('aria-expanded',open)
  nav.classList.toggle('open',open)
}
toggle.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){menu(false);toggle.focus()}
})
const filters=document.querySelector('#work .filters')
if(filters){
  const legacy=()=>{const key=location.hash.slice(1); if(['wing','nozzle','solver','heatsink','ai'].includes(key))location.replace((key==='ai'?'turbofan':key)+'.html')}
  legacy()
  window.addEventListener('hashchange',legacy)
  filters.hidden=false
  const cards=[...document.querySelectorAll('.project')]
  for(const button of filters.children)button.onclick=()=>{
    for(const item of filters.children)item.setAttribute('aria-pressed',button===item)
    const group=button.textContent
    for(const card of cards)card.hidden=group!=='All'&&card.dataset.group!==group
    const count=cards.filter(c=>!c.hidden).length
    document.querySelector('[role=status]').textContent=count+(count===1?' project':' projects')+' shown'
  }
}
for(const stage of document.querySelectorAll('.stage')){
  const button=stage.querySelector('[data-expand]')
  const dialog=document.createElement('dialog')
  dialog.setAttribute('aria-label',stage.querySelector('.v3').dataset.label)
  const anchor=document.createElement('div')
  anchor.style.display='none'
  stage.before(anchor)
  let scrollBefore=0
  document.body.append(dialog)
  button.onclick=()=>{
    if(dialog.open)return dialog.close()
    scrollBefore=window.scrollY
    anchor.style.cssText='height:'+stage.offsetHeight+'px;margin:'+getComputedStyle(stage).margin
    button.setAttribute('aria-label','Close enlarged view')
    dialog.append(stage)
    dialog.showModal()
    button.focus()
  }
  dialog.onclose=()=>{
    anchor.after(stage)
    anchor.style.display='none'
    window.scrollTo({top:scrollBefore,behavior:'instant'})
    button.setAttribute('aria-label','Enlarge view')
    button.focus({preventScroll:true})
  }
}
