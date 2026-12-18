const $=q=>document.querySelector(q),drawer=$('#drawer'),pane=$('#pane')
const data=await fetch('catalog.json').then(r=>r.json()),items=data.items,colors=Object.values(data.colors)
const money=v=>v.toLocaleString('ru-RU')+' ₽',get=k=>JSON.parse(localStorage.getItem('hd-'+k)||'null'),put=(k,v)=>localStorage.setItem('hd-'+k,JSON.stringify(v))
const options=data.sets.options
const params=new URLSearchParams(location.search)
let sel=options.find(o=>o.top===params.get('top')&&o.bottom===params.get('bottom'))||options.find(o=>o.top===get('set')?.top&&o.bottom===get('set')?.bottom)||options[0]
const find=sku=>items.find(p=>p.variants.some(v=>v.sku===sku))
let shopColor=0
let collection=find(sel.top).collection,color=+sel.top.endsWith('melange'),top=find(sel.top).kind,leg=sel.bottom.startsWith('heavy-pants-b')?'b':'a',cart=get('cart')||[],sizes={},solo,mode=''
const item=id=>items.find(p=>p.id===id)
const parts=()=>[item(collection.toLowerCase()+'-'+top),item(collection==='Heavy'?'heavy-pants-'+leg:'essential-pants')]
const short=p=>p.kind==='zip'?'Зип-худи':p.kind==='pants'?'Штаны'+(p.collection==='Heavy'?' '+p.name.slice(-1):''):'Худи'
const pic=(p,i=color)=>'<canvas role="img" aria-label="'+p.name+' '+colors[i]+'" data-sku="'+p.variants[i].sku+'"></canvas>'
const cache=new Map()
async function draw(c){
 const sku=c.dataset.sku,variant=find(sku).variants.find(v=>v.sku===sku)
 if(!cache.has(variant.image)){
 const img=new Image();img.src=variant.image;cache.set(variant.image,img.decode().then(()=>img))
 }
 const img=await cache.get(variant.image)
 // Split the stacked studio photographs along the gap between the two silhouettes.
 const [x,y,w,h]=variant.crop,side=Math.round(Math.max(w,h)*1.17)
 const dx=Math.floor((side-w)/2),dy=Math.floor((side-h)/2)
 c.width=c.height=side
 const ctx=c.getContext('2d')
 const paper=sku.startsWith('essential')?'#bfb6b2':sku.startsWith('heavy-zip')?'#c9bfbd':sku.includes('pants')?'#c6bbbb':'#c6bdbb'
 ctx.fillStyle=paper
 ctx.fillRect(0,0,side,side)
 ctx.save()
 ctx.translate(dx-x,dy-y)
 const grey=variant.color==='grey-melange'
 let boundary
 if(sku.startsWith('heavy-hoodie')){
   boundary=grey?'M 0 885 H 381 L 465 844 Q 485 835 505 844 L 585 885 H 915 V 1721 H 0 Z'
     :'M 0 853 H 376 L 450 838 H 520 L 608 853 H 915 V 0 H 0 Z'
 }else if(grey&&sku.startsWith('heavy-pants')){
   boundary=sku.includes('pants-a')
     ? 'M 0 890 H 240 L 265 858 Q 419 887 561 858 L 592 890 H 899 V 1750 H 0 Z'
     : 'M 0 890 H 240 L 265 860 Q 419 887 561 860 L 592 890 H 899 V 1750 H 0 Z'
 }else if(grey&&sku.startsWith('essential')){
   const middle=find(sku).kind==='pants'?1236:x+w/2
   const half=find(sku).kind==='pants'?94:52
   boundary='M '+x+' '+(y+32)+' L '+(middle-half)+' '+y+' H '+(middle+half)+' L '+(x+w)+' '+(y+32)+' V '+(y+h)+' H '+x+' Z'
 }
 if(boundary)ctx.clip(new Path2D(boundary))
 ctx.drawImage(img,x,y,w,h,x,y,w,h)
 ctx.restore()
}
function paint(el){el.querySelectorAll('canvas').forEach(draw)}
function count(){$('#cart').textContent='Корзина ('+cart.reduce((a,b)=>a+b.qty,0)+')';put('cart',cart)}
const btn=(a,t,cl='',attrs='')=>'<button class="'+cl+'" data-do="'+a+'" '+attrs+'>'+t+'</button>'
const pressed=b=>'aria-pressed="'+b+'"'
function swatches(selected=color){
 return '<div class="swatches">'+colors.map((n,i)=>btn('color:'+i,'','','aria-label="'+n+'" '+pressed(i===selected))).join('')+'<span>'+colors[selected]+'</span></div>'
}
function update(){
 const [a,b]=parts()
 sel={top:a.variants[color].sku,bottom:b.variants[color].sku}
 put('set',sel)
 $('#stage').innerHTML=[a,b].map(p=>'<figure><div class="frame">'+pic(p)+'</div><figcaption>'+short(p)+'</figcaption></figure>').join('')
 paint($('#stage'))
 const group=(title,opts)=>'<div class="choices"><span>'+title+'</span><div>'+opts.map(([key,label,yes])=>btn(key,label,'',pressed(yes))).join('')+'</div></div>'
 $('#options').innerHTML='<div class="tabs">'+['Heavy','Essential'].map(n=>btn('collection:'+n,n,'',pressed(n===collection))).join('')+'</div><p class="minor">'+(collection==='Heavy'?'Утеплённый комплект с начёсом':'Лёгкий комплект без начёса')+'</p>'+swatches()+group('Верх',[['select:'+collection.toLowerCase()+'-hoodie','Худи',top==='hoodie'],['select:'+collection.toLowerCase()+'-zip','Зип-худи',top==='zip']])+(collection==='Heavy'?group('Штаны',['a','b'].map(l=>['select:heavy-pants-'+l,'Вариант '+l.toUpperCase(),leg===l])):'<div class="choices"><span>Штаны</span>Essential</div>')
}
function show(title,html,m=''){
 mode=m;pane.className='';$('#title').textContent=title;pane.innerHTML=html;pane.scrollTop=0;paint(pane)
 if(!drawer.open)drawer.showModal()
 drawer.setAttribute('aria-labelledby','title')
}
drawer.onclose=()=>{mode='';solo=null}
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()}
function catalog(kind=''){
 const list=items.filter(p=>!kind||(kind==='pants')===(p.kind==='pants'))
 show(!kind?'Каталог':kind==='pants'?'Штаны':'Худи и зип-худи',swatches(shopColor)+list.map(p=>btn('detail:'+p.id,pic(p,shopColor)+'<div>'+p.name+'<span>'+money(p.price)+'</span></div>↗','line')).join(''),'catalog:'+kind)
}
function detail(p){
 solo=p
 show(p.name,pic(p,shopColor)+'<p>'+p.description+'</p>'+swatches(shopColor)+btn('single','В корзину · '+money(p.price),'primary')+btn('use','В конструктор ↗','row')+btn('catalog','Все вещи','row'),'detail')
}
function buy(){
 const goods=solo?[solo]:parts()
 show(solo?'Размер':'Размеры комплекта',goods.map(p=>'<h3>'+p.name+'</h3><div class="sizes">'+['XS','S','M','L','XL','XXL'].map(s=>btn('setsize:'+p.id+':'+s,s,'',pressed(sizes[p.id]===s))).join('')+'</div>').join('')+'<p class="minor">'+colors[solo?shopColor:color]+'</p><p class="error" role="alert"></p>'+btn('add','В корзину · '+money(solo?.price||9499),'primary'),'size')
}
function info(goods,i=color){return goods.map(p=>p.name+(sizes[p.id]?' ('+sizes[p.id]+')':'')).join(' + ')+' · '+colors[i]}
function basket(){
 const total=cart.reduce((s,l)=>s+l.qty*l.price,0)
 show('Корзина',!cart.length?'<p>Пока здесь пусто.</p>'+btn('close','Вернуться к комплекту','primary'):cart.map((l,i)=>'<div class="line">'+pic(item(l.ids[0]),l.color)+'<div>'+l.title+'<span>'+money(l.price*l.qty)+'</span><div class="qty">'+btn('minus:'+i,'−','','aria-label="Уменьшить количество"')+l.qty+btn('plus:'+i,'+','','aria-label="Увеличить количество"')+'</div></div>'+btn('delete:'+i,'×','','aria-label="Удалить" style="width:44px"')+'</div>').join('')+'<p>Итого <b>'+money(total)+'</b></p>'+btn('order','Заказать','primary')+'<p id="status" role="status"></p>'+btn('close','Продолжить выбор','row'),'cart')
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let slide=0,paused=motion.matches,timer
function flip(){
 slide=1-slide
 document.querySelectorAll('.photos img').forEach((el,i)=>el.classList.toggle('active',i===slide))
}
function schedule(){
 clearInterval(timer)
 const control=$('#autoplay')
 control.classList.toggle('paused',paused)
 control.setAttribute('aria-label',paused?'Включить смену кадров':'Приостановить смену кадров')
 if(!paused&&!document.hidden)timer=setInterval(flip,3000)
}
motion.addEventListener('change',()=>{paused=motion.matches;schedule()})
document.addEventListener('visibilitychange',schedule)
schedule()
let startX
$('.hero').addEventListener('touchstart',e=>startX=e.touches[0].clientX,{passive:true})
$('.hero').addEventListener('touchend',e=>{if(Math.abs(e.changedTouches[0].clientX-startX)>60){flip();schedule()}})
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-do]');if(!button)return
 const [a,b,c]=button.dataset.do.split(':')
 switch(a){
 case 'close':drawer.close();break
 case 'catalog':if(!drawer.open)shopColor=color;catalog();break
 case 'category':shopColor=b==='pants'?1:0;catalog(b);break
 case 'detail':detail(item(b));break
 case 'use':case 'select':{
 const p=a==='use'?solo:item(b);collection=p.collection;if(a==='use')color=shopColor
 if(p.kind==='pants'){if(p.collection==='Heavy')leg=p.id.slice(-1)}else top=p.kind
 update();if(drawer.open){drawer.close();$('#builder').scrollIntoView()}else document.querySelector('[data-do="select:'+b+'"]').focus({preventScroll:true});break}
 case 'collection':case 'pick':collection=b;update();if(a==='pick')$('#builder').scrollIntoView();else document.querySelector('[data-do="collection:'+b+'"]').focus({preventScroll:true});break
 case 'color':if(drawer.open)shopColor=+b;else{color=+b;update()}
 if(mode==='detail')detail(solo);else if(mode.startsWith('catalog:'))catalog(mode.split(':')[1])
 ;(drawer.open?pane:document).querySelector('[data-do="color:'+b+'"]').focus({preventScroll:true});break
 case 'pause':paused=!paused;schedule();break
 case 'size':solo=null;buy();break
 case 'single':buy();break
 case 'setsize':sizes[b]=c;button.parentElement.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t===button)));break
 case 'add':{
 const goods=solo?[solo]:parts()
 if(goods.some(p=>!sizes[p.id])){pane.querySelector('.error').textContent='Выберите размер каждой вещи.';return}
 const chosen=solo?shopColor:color,title=info(goods,chosen),existing=cart.find(x=>x.title===title)
 if(existing)existing.qty++;else cart.push({title,qty:1,price:solo?.price||9499,ids:goods.map(p=>p.id),color:chosen})
 count();basket();break}
 case 'plus':case 'minus':case 'delete':cart[b].qty+=a==='plus'?1:-1;if(!cart[b].qty||a==='delete')cart.splice(+b,1);count();basket();break
 case 'cart':basket();break
 case 'order':$('#status').textContent='Оформление заказов временно недоступно. Корзина сохранена.';break
 }
})
count();update();document.documentElement.dataset.ready="true"

if(params.has('top')&&!location.hash)$('#builder').scrollIntoView({behavior:'instant'})
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const hero=$('.hero'),photos=$('.photos')
 addEventListener('scroll',()=>{if(scrollY<hero.offsetHeight)photos.style.transform='translateY('+scrollY*.14+'px)'},{passive:true})
 const reveal=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){
 entry.target.animate([{transform:'translateY(25px)',opacity:.15},{transform:'none',opacity:1}],{duration:570,easing:'ease-out'})
 reveal.unobserve(entry.target)
 }})
 reveal.observe($('.build'));reveal.observe($('#pieces'))
}
