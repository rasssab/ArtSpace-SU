const $=s=>document.querySelector(s);
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories=['Abstract','Landscape','Minimalism','Photography','Mixed media'],themes=['Ivory','Charcoal','Terracotta'];
const state={user:null,token:sessionStorage.getItem('artToken')||'',galleries:[],view:'explore',search:'',category:'',demo:false,current:null,tour:null};
function session(user,token){state.user=user;state.token=token;if(token)sessionStorage.setItem('artToken',token);else sessionStorage.removeItem('artToken')}
async function api(path,{method='GET',body}={}){
  const headers={};if(state.token)headers.Authorization='Bearer '+state.token;if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetch('/api'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
  if(r.status===204)return null;
  const data=await r.json();if(!r.ok){const e=new Error(data.error||'Request failed.');e.status=r.status;throw e}return data;
}
let timer;
function toast(message,bad=false){const el=$('#toast');el.textContent=message;el.className='toast show'+(bad?' bad':'');clearTimeout(timer);timer=setTimeout(()=>el.className='toast',3300)}
function safeImage(url){return /^\/assets\/[a-z0-9-]+\.jpg$/.test(url||'')||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url||'')?url:''}
function coverCard(g){
  const url=safeImage(g.cover);
  return `<article class="card"><button class="cover ${escape(g.theme)}" data-open="${g.id}" aria-label="Open ${escape(g.title)}">${url?`<img src="${escape(url)}" alt="Artwork from ${escape(g.title)}" loading="lazy">`:'<span class="cover-placeholder">Your exhibition</span>'}<span class="tag">${g.published?'3D GALLERY':'PRIVATE DRAFT'}</span></button><button class="favorite ${g.saved?'saved':''}" data-favorite="${g.id}" aria-label="${g.saved?'Remove from saved':'Save exhibition'}" aria-pressed="${g.saved}">${g.saved?'♥':'♡'}</button><div class="card-body"><div class="card-meta"><span class="category">${escape(g.category)}</span><span>${g.artwork_count} ${g.artwork_count===1?'artwork':'artworks'}</span></div><h3>${escape(g.title)}</h3><p>${escape(g.description)}</p><div class="card-bottom"><span>Curated by ${escape(g.owner_name)}</span><button data-open="${g.id}">${g.owned&&state.view==='studio'?'Manage exhibition':'View exhibition'} ↗</button></div></div></article>`;
}
function render(){
  const {view,user}=state;
  $('#account').textContent=user?user.name.split(' ')[0]+' ▾':'Sign in';
  document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  $('#hero').hidden=view!=='explore';$('#studio-banner').hidden=view==='studio';
  const info={explore:['CURATED COLLECTION','Discover exhibitions','Art, architecture and imagination — a different perspective in every room.'],saved:['YOUR COLLECTION','Saved exhibitions','Revisit the galleries that inspire you.'],studio:['CURATOR WORKSPACE','My studio','Create, publish and manage your virtual exhibitions.']}[view];
  $('#view-label').textContent=info[0];$('#heading').textContent=info[1];$('#subheading').textContent=info[2];
  const base=state.galleries.filter(g=>view==='explore'?g.published:view==='saved'?g.saved:g.owned);
  const list=base.filter(g=>(!state.category||g.category===state.category)&&[g.title,g.description,g.owner_name,g.category].join(' ').toLowerCase().includes(state.search));
  $('#count').textContent=list.length+' '+(list.length===1?'exhibition':'exhibitions');
  $('#reset').hidden=!state.search&&!state.category;
  document.querySelectorAll('[data-category]').forEach(b=>b.classList.toggle('active',b.dataset.category===state.category));
  $('#cards').innerHTML=list.length?list.map(coverCard).join(''):`<div class="empty"><strong>${!user&&view!=='explore'?'Sign in to continue':state.search||state.category?'No matching exhibitions':'Nothing here yet'}</strong><p>${state.search||state.category?'Try a different category or search.':view==='studio'?'Create your first virtual gallery.':'Discover a gallery and save it to your collection.'}</p><button class="primary" data-action="${!user&&view!=='explore'?'auth':state.search||state.category?'reset':view==='studio'?'create':'explore'}">${!user&&view!=='explore'?'Sign in':state.search||state.category?'Reset filters':view==='studio'?'Create exhibition':'Explore galleries'}</button></div>`;
}
async function load(){
  $('#feedback').innerHTML='';$('#count').textContent='Loading…';$('#cards').innerHTML='<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  try{state.galleries=await api('/galleries');render()}
  catch(e){if(e.status===401&&state.token){session(null,'');return load()}$('#cards').innerHTML='';$('#count').textContent='Unavailable';$('#feedback').innerHTML='<div class="error">'+escape(e.message)+' <button data-action="retry" class="text-link">Retry</button></div>'}
}
function reset(){state.search='';state.category='';$('#search').value='';render()}
function view(name){state.view=name;reset();location.hash=name}
function stopTour(){state.tour?.dispose();state.tour=null}
function modal(html,wide=false){stopTour();const d=$('#modal');d.classList.toggle('wide',wide);$('#modal-body').innerHTML=html;if(!d.open)d.showModal()}
function close(){stopTour();if($('#modal').open)$('#modal').close()}
$('#modal').addEventListener('close',stopTour);
function error(form,message){const el=form.querySelector('.form-error');el.textContent=message;el.hidden=false}
function auth(register=false){
  if(state.user){modal(`<h2>Your account</h2><p class="modal-desc">${escape(state.user.name)} · ${escape(state.user.email)}</p><button class="danger" data-action="logout">Sign out</button>`);return}
  modal(`<h2>${register?'Create your account':'Welcome to ArtSpace'}</h2><p class="modal-desc">${register?'Become a curator and share your own exhibitions.':'Sign in to save exhibitions or create your own gallery.'}</p><form class="form" id="auth-form" data-register="${register}">${register?'<label>Full name<input name="name" required minlength="2" maxlength="60" autocomplete="name"></label>':''}<label>Email<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label><label>Password<input type="password" name="password" ${register?'minlength="8"':''} required autocomplete="${register?'new-password':'current-password'}"></label><div class="form-error" role="alert" hidden></div><button class="primary" type="submit">${register?'Register':'Sign in'}</button></form><p class="auth-switch">${register?'Already have an account?':'New to ArtSpace?'} <button class="text-link" data-action="${register?'login':'register'}">${register?'Sign in':'Create an account'}</button></p>${!register&&state.demo?'<div class="demo"><p>Local demo account · curator access</p><button class="outline" data-action="demo">Try as Rasul ↗</button></div>':''}`);
}
async function authenticate(path,body){const r=await api('/auth/'+path,{method:'POST',body});session(r.user,r.token);close();await load();toast('Signed in as '+r.user.name)}
function galleryForm(g){
  if(!state.user)return auth();
  modal(`<h2>${g?'Edit exhibition':'Create an exhibition'}</h2><p class="modal-desc">Choose the concept and room style. Add artworks after creating your gallery.</p><form class="form" id="gallery-form" data-id="${g?.id||''}"><label>Exhibition title<input name="title" required minlength="2" maxlength="100" value="${escape(g?.title)}" placeholder="e.g. Colors of the city"></label><div class="form-row"><label>Category<select name="category">${categories.map(x=>`<option ${x===g?.category?'selected':''}>${x}</option>`).join('')}</select></label><label>Room theme<select name="theme">${themes.map(x=>`<option ${x===g?.theme?'selected':''}>${x}</option>`).join('')}</select></label></div><label>Description<textarea name="description" rows="4" required minlength="2" maxlength="800" placeholder="Tell visitors about your exhibition.">${escape(g?.description)}</textarea></label><label class="check"><input type="checkbox" name="published" ${g?.published?'checked':''}> Publish for public visitors</label><div class="form-error" role="alert" hidden></div><button class="primary" type="submit">${g?'Save exhibition':'Create exhibition'}</button></form>`);
}
async function openGallery(id){try{const g=await api('/galleries/'+id);details(g)}catch(e){toast(e.message,true)}}
function details(g){
  state.current=g;
  modal(`<div class="eyebrow">${escape(g.category)} · ${g.published?'PUBLISHED':'PRIVATE DRAFT'}</div><div class="detail-top"><div><h2>${escape(g.title)}</h2><p class="modal-desc">Curated by ${escape(g.owner_name)} · ${g.artwork_count} artworks · ${escape(g.theme)} room</p></div><button class="primary" data-tour="${g.id}" ${g.artworks.length?'':'disabled'}>Enter 3D gallery ↗</button></div><p class="detail-p">${escape(g.description)}</p>${g.owned?`<div class="modal-actions"><button class="primary" data-action="add-art" ${g.artworks.length>=6?'disabled':''}>＋ Add artwork</button><button class="outline" data-action="edit-gallery">Edit exhibition</button><button class="danger" data-action="delete-gallery">Delete exhibition</button></div>`:''}
  <div class="art-grid">${g.artworks.length?g.artworks.map(a=>`<article class="art-item"><img src="${escape(safeImage(a.image_url))}" alt="${escape(a.title)}"><strong>${escape(a.title)}</strong><small>${escape(a.artist)}</small><p>${escape(a.description)}</p>${g.owned?`<div class="art-item-actions"><button class="outline" data-edit-art="${a.id}">Edit</button><button class="danger" data-delete-art="${a.id}">Delete</button></div>`:''}</article>`).join(''):'<div class="empty"><strong>No artworks yet</strong><p>Add an image to bring this room to life.</p></div>'}</div>`,true);
}
function artworkForm(a){
  if(!state.current?.owned)return;
  modal(`<h2>${a?'Edit artwork':'Add artwork'}</h2><p class="modal-desc">Upload your own original artwork or an image you have permission to exhibit. PNG, JPEG or WebP; maximum 1.5 MB.</p><form id="art-form" class="form" data-id="${a?.id||''}"><label>Artwork title<input name="title" minlength="2" maxlength="100" required value="${escape(a?.title)}"></label><label>Artist<input name="artist" minlength="2" maxlength="100" required value="${escape(a?.artist||state.user?.name)}"></label><label>Description<textarea name="description" minlength="2" maxlength="500" rows="3" required>${escape(a?.description)}</textarea></label><label>Image ${a?'(optional replacement)':''}<input name="image" type="file" accept="image/png,image/jpeg,image/webp" ${a?'':'required'}></label>${a?`<img class="preview" src="${escape(safeImage(a.image_url))}" alt="Current artwork">`:''}<div class="form-error" role="alert" hidden></div><button class="primary" type="submit">${a?'Save artwork':'Upload artwork'}</button><button type="button" class="outline" data-action="back-detail">Back to exhibition</button></form>`);
}
function fileToData(file){return new Promise((resolve,reject)=>{if(file.size>1500000)return reject(new Error('Choose an image smaller than 1.5 MB.'));const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read image.'));reader.readAsDataURL(file)})}
async function tour(id){
  try{
    const g=await api('/galleries/'+id);state.current=g;if(!g.artworks.length)throw new Error('This room has no artwork yet.');
    modal(`<div class="eyebrow">VIRTUAL EXHIBITION · ${escape(g.theme)}</div><h2>${escape(g.title)}</h2><p class="modal-desc">Explore the room and choose an artwork to see it up close.</p><div class="tour-wrapper"><div id="tour-canvas" class="tour-canvas"></div><div class="tour-controls"><button data-action="prev-art">← Previous</button><button data-action="room">Room view</button><span id="tour-caption">Room overview</span><button data-action="next-art">Next →</button></div></div><p class="tour-hint" id="tour-hint">Drag to look around · click an artwork · use WASD / arrow keys to walk</p><div class="tour-list">${g.artworks.map((a,i)=>`<button data-focus="${i}"><img src="${escape(safeImage(a.image_url))}" alt=""><span>${escape(a.title)}</span></button>`).join('')}</div><div class="modal-actions"><button class="outline" data-action="back-detail">← Exhibition details</button></div>`,true);
    const container=$('#tour-canvas');
    const caption=i=>{if($('#tour-caption'))$('#tour-caption').textContent=i<0?'Room overview':g.artworks[i].title+' · '+(i+1)+' / '+g.artworks.length};
    try{
      const {mountTour}=await import('/tour.js');
      if(!$('#modal').open||$('#tour-canvas')!==container)return;
      state.tour=mountTour(container,g,caption);
      container.dataset.mode='3d';
    }catch(e){
      if(!$('#modal').open||$('#tour-canvas')!==container)return;
      let i=0;
      const focus=n=>{i=(n+g.artworks.length)%g.artworks.length;container.innerHTML='<div class="tour-fallback"><img src="'+escape(safeImage(g.artworks[i].image_url))+'" alt="'+escape(g.artworks[i].title)+'"></div>';caption(i)};
      state.tour={focus,next:()=>focus(i+1),prev:()=>focus(i-1),room:()=>focus(0),dispose:()=>{}};
      focus(0);$('#tour-hint').textContent='WebGL is unavailable on this device. Use the artwork viewer instead.';container.dataset.mode='2d';
    }
  }catch(e){toast(e.message,true)}
}
document.addEventListener('submit',async e=>{
  const f=e.target;if(!['auth-form','gallery-form','art-form'].includes(f.id))return;
  e.preventDefault();if(!f.reportValidity())return;
  const button=f.querySelector('button[type=submit]');button.disabled=true;
  const values=Object.fromEntries(new FormData(f));
  try{
    if(f.id==='auth-form')await authenticate(f.dataset.register==='true'?'register':'login',values);
    else if(f.id==='gallery-form'){
      values.published=values.published==='on';const id=f.dataset.id;
      const g=await api('/galleries'+(id?'/'+id:''),{method:id?'PUT':'POST',body:values});
      await load();view('studio');details(g);toast(id?'Exhibition updated.':'Exhibition created. Add your artworks!');
    }else{
      const file=values.image;delete values.image;if(file?.size)values.image_url=await fileToData(file);
      const id=f.dataset.id;const gid=state.current.id;
      await api('/galleries/'+gid+'/artworks'+(id?'/'+id:''),{method:id?'PUT':'POST',body:values});
      await load();await openGallery(gid);toast(id?'Artwork updated.':'Artwork uploaded.');
    }
  }catch(e){error(f,e.message)}finally{button.disabled=false}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,a=d.action;
  if(d.view)return view(d.view);
  if('category'in d){state.category=d.category;return render()}
  if(d.open)return openGallery(d.open);
  if(d.tour)return tour(d.tour);
  if('focus'in d)return state.tour?.focus(Number(d.focus));
  if(d.favorite){
    if(!state.user)return auth();const g=state.galleries.find(x=>x.id===Number(d.favorite));b.disabled=true;
    try{await api('/galleries/'+g.id+'/favorite',{method:g.saved?'DELETE':'POST'});await load();toast(g.saved?'Removed from saved.':'Exhibition saved.')}catch(e){toast(e.message,true)}finally{b.disabled=false}return
  }
  if(d.editArt)return artworkForm(state.current.artworks.find(x=>x.id===Number(d.editArt)));
  if(d.deleteArt){const art=state.current.artworks.find(x=>x.id===Number(d.deleteArt));modal(`<h2>Delete artwork?</h2><p class="modal-desc">“${escape(art?.title)}” will be permanently removed.</p><div class="modal-actions"><button class="outline" data-action="back-detail">Cancel</button><button class="danger" data-confirm-art="${d.deleteArt}">Delete artwork</button></div>`);return}
  if(d.confirmArt){b.disabled=true;try{const gid=state.current.id;await api('/galleries/'+gid+'/artworks/'+d.confirmArt,{method:'DELETE'});await load();await openGallery(gid);toast('Artwork deleted.')}catch(e){toast(e.message,true)}finally{b.disabled=false}return}
  if(a==='close')return close();
  if(a==='auth'||a==='login')return auth();
  if(a==='register')return auth(true);
  if(a==='logout'){session(null,'');close();await load();view('explore');toast('Signed out.');return}
  if(a==='demo'){b.disabled=true;try{await authenticate('login',{email:'rasul@demo.local',password:'ArtDemo2026!'})}catch(e){toast(e.message,true)}finally{b.disabled=false}return}
  if(a==='create')return galleryForm();
  if(a==='browse')return $('#collection').scrollIntoView({behavior:'smooth'});
  if(a==='explore')return view('explore');
  if(a==='featured'){const g=state.galleries.find(g=>g.published&&g.title==='The shape of silence')||state.galleries.find(g=>g.published&&g.artwork_count);if(g)return tour(g.id);return toast('No published exhibition yet.',true)}
  if(a==='reset')return reset();
  if(a==='retry')return load();
  if(a==='add-art')return artworkForm();
  if(a==='edit-gallery')return galleryForm(state.current);
  if(a==='back-detail')return openGallery(state.current.id);
  if(a==='next-art')return state.tour?.next();
  if(a==='prev-art')return state.tour?.prev();
  if(a==='room')return state.tour?.room();
  if(a==='delete-gallery'){modal(`<h2>Delete exhibition?</h2><p class="modal-desc">“${escape(state.current.title)}” and all its artworks will be permanently removed.</p><div class="modal-actions"><button class="outline" data-action="back-detail">Cancel</button><button class="danger" data-action="confirm-gallery">Delete exhibition</button></div>`);return}
  if(a==='confirm-gallery'){b.disabled=true;try{await api('/galleries/'+state.current.id,{method:'DELETE'});close();await load();view('studio');toast('Exhibition deleted.')}catch(e){toast(e.message,true)}finally{b.disabled=false}}
});
$('#search').addEventListener('input',e=>{state.search=e.target.value.trim().toLowerCase();render()});
$('#reset').addEventListener('click',reset);
window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(['explore','saved','studio'].includes(name)&&name!==state.view)view(name)});
if(['explore','saved','studio'].includes(location.hash.slice(1)))state.view=location.hash.slice(1);
try{state.demo=(await api('/health')).demo}catch{}
if(state.token){try{state.user=await api('/auth/me')}catch{session(null,'')}}
await load();
