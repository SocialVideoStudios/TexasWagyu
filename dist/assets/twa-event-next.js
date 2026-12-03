/* Shared event guidance and celebration for the events page and the member dashboard. */
(function(){
  function has(reg,re){return reg.items.some(function(x){return re.test(x.name)})}

  /* Returns [[title, detail], ...] — what the buyer needs to know, most important first. */
  window.TWAEventNext=function(reg){
    var out=[],partner=has(reg,/partner|sponsor/i),annual=has(reg,/annual partner/i),conx=reg.key==='connection';
    if(reg.tba){
      out.push(['Watch your inbox','We\'ll email '+reg.email+' the moment pricing and dates are announced, before registration opens to the public.']);
      out.push(['Nothing to pay yet','Your request holds your place in line. You\'ll confirm and pay when registration opens.']);
    }else{
      out.push(['Check your email','Your receipt and order number '+reg.id+' are on the way to '+reg.email+'.']);
    }
    if(partner){
      out.push(['Send your logo','Our partnerships team will contact you within 2 business days. Have a high-resolution logo (PNG or SVG) and a short company description ready.']);
      if(annual)out.push(['Banner timing','Your website banner starts running once we receive your artwork.']);
      out.push(['Name your delegates','Partnerships that include registrations need attendee names. We\'ll send a form closer to the event.']);
    }
    var tbaItems=reg.items.filter(function(x){return !x.price}).map(function(x){return x.name});
    if(!reg.tba&&tbaItems.length)out.push(['Still to be announced',tbaItems.join(' and ')+(tbaItems.length>1?' are':' is')+' on hold for you. We\'ll email you when pricing opens, and nothing is charged until then.']);
    if(reg.items.some(function(x){return x.price&&/admission|entry|ticket|delegate/i.test(x.name)})){
      out.push(['Check-in','Show your confirmation email or this page at the welcome desk. Name badges are ready on arrival.']);
    }
    if(has(reg,/youth/i))out.push(['Youth tickets','Youth attendees should arrive with a registered adult.']);
    if(has(reg,/reception/i))out.push(['Evening reception','Your wristband for the reception is handed out at check-in.']);
    if(conx){
      out.push(['The Big Texas Sale','WagyuConX includes The Big Texas Sale, presented by Stud Wagyu Auction. Catalog details will be shared before the event.']);
      out.push(['Travel and stay','Fort Worth venue, hotel block and travel details will be posted in My Events once dates are confirmed.']);
    }else if(reg.where){
      out.push(['Getting there',reg.where+(reg.when?' · '+reg.when:'')+'. Parking and directions will be emailed the week before.']);
    }
    out.push(['Questions?','Email info@texaswagyuassociation.org or call (817) 200-8555.']);
    return out;
  };

  /* Confetti burst. colors: array of hex strings. */
  window.TWAConfetti=function(colors,host,o){o=o||{};
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var c=document.createElement('canvas'),x=c.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2);
    c.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';
    (host||document.body).appendChild(c);
    function size(){c.width=innerWidth*dpr;c.height=innerHeight*dpr}size();
    var W=innerWidth,H=innerHeight,P=[],shapes=['rect','rect','circle','strip'];
    function burst(ox,oy,dir,n){for(var i=0;i<n;i++){var a=(dir+(Math.random()-.5)*1.1),v=9+Math.random()*11;
      P.push({x:ox,y:oy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.35,w:6+Math.random()*7,h:4+Math.random()*6,
        c:colors[i%colors.length],s:shapes[i%shapes.length],t:0,life:150+Math.random()*90,wob:Math.random()*10})}}
    var cx=o.x||W/2,cy=o.y||H*.4;
    function ring(n,sp){for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,v=sp*(.45+Math.random()*.75);
      P.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-4,r:Math.random()*Math.PI,vr:(Math.random()-.5)*.35,w:6+Math.random()*8,h:4+Math.random()*7,
        c:colors[i%colors.length],s:shapes[i%shapes.length],t:0,life:170+Math.random()*100,wob:Math.random()*10})}}
    ring(260,17);
    setTimeout(function(){ring(160,13)},220);
    setTimeout(function(){burst(0,H*.8,-Math.PI/3.2,90);burst(W,H*.8,-Math.PI+Math.PI/3.2,90)},420);
    setTimeout(function(){ring(120,10)},700);
    var raf;function tick(){x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);var alive=0;
      P.forEach(function(p){if(p.t>p.life)return;alive++;p.t++;p.vx*=.985;p.vy=p.vy*.985+.32;p.x+=p.vx+Math.sin((p.t+p.wob)/9)*.6;p.y+=p.vy;p.r+=p.vr;
        x.save();x.globalAlpha=Math.max(0,Math.min(1,(p.life-p.t)/40));x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;
        if(p.s==='circle'){x.beginPath();x.arc(0,0,p.h/2+1,0,7);x.fill()}
        else if(p.s==='strip'){x.scale(1,Math.cos(p.t/6));x.fillRect(-p.w,-1.5,p.w*2,3)}
        else{x.scale(1,Math.cos(p.t/7));x.fillRect(-p.w/2,-p.h/2,p.w,p.h)}x.restore()});
      if(alive)raf=requestAnimationFrame(tick);else c.remove()}
    tick();
  };
  window.TWA_CONX_COLORS=['#b0167a','#e23fa6','#f6c2e3','#2a1426','#e0c27f','#ffffff'];
  window.TWA_TWA_COLORS=['#09225a','#af102c','#c4a66d','#e0c27f','#ffffff','#5a7bbf'];
})();
