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
  window.TWAConfetti=function(colors){
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    var c=document.createElement('canvas'),x=c.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2);
    c.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';
    document.body.appendChild(c);
    var W=innerWidth,H=innerHeight;c.width=W*dpr;c.height=H*dpr;
    var P=[],shapes=['rect','rect','circle','strip'],total=W<600?220:420,made=0,start=performance.now(),SPAWN=2600;
    function add(n){for(var i=0;i<n&&made<total;i++,made++){
      P.push({x:Math.random()*W,y:-20-Math.random()*60,vx:(Math.random()-.5)*2.2,vy:2+Math.random()*3,
        r:Math.random()*Math.PI,vr:(Math.random()-.5)*.25,w:6+Math.random()*8,h:4+Math.random()*7,
        c:colors[made%colors.length],s:shapes[made%shapes.length],t:0,wob:Math.random()*10,sway:.6+Math.random()*1.2,term:3.2+Math.random()*2.6})}}
    add(Math.round(total*.25));
    function tick(now){
      if(made<total){var want=Math.round(total*.25+(total*.75)*Math.min(1,(now-start)/SPAWN));add(want-made)}
      x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);var alive=0;
      P.forEach(function(p){if(p.y>H+30)return;alive++;p.t++;
        p.vy=Math.min(p.vy+.06,p.term);p.vx*=.99;p.x+=p.vx+Math.sin((p.t+p.wob)/14)*p.sway;p.y+=p.vy;p.r+=p.vr;
        x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;
        if(p.s==='circle'){x.beginPath();x.arc(0,0,p.h/2+1,0,7);x.fill()}
        else if(p.s==='strip'){x.scale(1,Math.cos(p.t/8));x.fillRect(-p.w,-1.5,p.w*2,3)}
        else{x.scale(1,Math.cos(p.t/9));x.fillRect(-p.w/2,-p.h/2,p.w,p.h)}x.restore()});
      if(alive||made<total)requestAnimationFrame(tick);else c.remove()}
    requestAnimationFrame(tick);
  };
  window.TWA_CONX_COLORS=['#b0167a','#e23fa6','#f6c2e3','#2a1426','#e0c27f','#ffffff'];
  window.TWA_TWA_COLORS=['#09225a','#af102c','#c4a66d','#e0c27f','#ffffff','#5a7bbf'];
})();
