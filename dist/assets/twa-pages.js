/* Support / Privacy / Terms pages: turns the simple formatting staff type into HTML,
   and loads the latest saved text from /api/pages/<slug>. */
(function(root){
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function inline(t){
    t=esc(t);
    t=t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(m,txt,url){var u=url.replace(/&amp;/g,'&');if(!/^(https?:|mailto:|tel:|\/|#)/i.test(u))return txt;var ext=/^https?:/i.test(u);return '<a href="'+esc(u)+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+txt+'</a>'});
    return t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  }
  function render(md){
    var out=[],para=[],list=null;
    function flush(){if(para.length){out.push('<p>'+inline(para.join(' '))+'</p>');para=[]}if(list){out.push('<ul>'+list.map(function(i){return '<li>'+inline(i)+'</li>'}).join('')+'</ul>');list=null}}
    String(md||'').replace(/\r\n/g,'\n').split('\n').forEach(function(line){
      var l=line.trim(),m;
      if(!l){flush();return}
      if((m=l.match(/^(#{2,3})\s+(.*)$/))){flush();out.push('<h'+m[1].length+'>'+inline(m[2])+'</h'+m[1].length+'>');return}
      if((m=l.match(/^[-*]\s+(.*)$/))){if(para.length){var keep=list;list=null;flush();list=keep}list=list||[];list.push(m[1]);return}
      if(list){flush()}para.push(l);
    });
    flush();return out.join('\n');
  }
  var api={render:render};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document==='undefined')return;
  root.TWAPages=api;
  var box=document.querySelector('[data-site-page]');if(!box)return;
  fetch('/api/pages/'+box.dataset.sitePage,{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(p){
    if(!p||!p.edited)return;
    var h=document.querySelector('.hero h1'),i=document.querySelector('.hero p');
    if(h)h.textContent=p.title;if(i){i.textContent=p.intro||'';i.hidden=!p.intro}
    box.innerHTML=render(p.body);document.title=p.title+' | Texas Wagyu Association';
  }).catch(function(){});
})(this);
