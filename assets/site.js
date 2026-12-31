'use strict';

const one = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const menu = one('.menu');
const links = one('#navlinks');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  links.classList.toggle('open', open);
}
menu.addEventListener('click', () => {
  const open = !links.classList.contains('open');
  toggleMenu(open);
  if (open) one('a',links).focus({preventScroll:true});
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!one('.nav').contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:770px)').addEventListener('change', () => toggleMenu(false));
if ('IntersectionObserver' in window) {
  const current = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const link = one('#navlinks a[href="#' + entry.target.id + '"]');
      if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, {rootMargin:'-30% 0px -55% 0px'});
  for (const link of all('#navlinks a')) current.observe(one(link.hash));
}
one('#year').textContent = String(new Date().getFullYear());

// Each service has a concrete example. No external tools or visitor data are used.
const examples = {
  funnels:[
    ["target", "A visitor clicks your ad", "The offer is a free sample lesson"],
    ["pages", "They try the lesson", "An email answers common questions"],
    ["check", "They enroll in your course", "Welcome emails start automatically"]
  ],
  email:[
    ["envelope", "A subscriber joins your list", "They choose a goal in your first email"],
    ["pages", "They get a useful guide", "The topic matches their goal"],
    ["check", "They book a consultation", "Sales emails switch to appointment tips"]
  ],
  upsells:[
    ["pages", "A shopper chooses a product", "Checkout offers a matching accessory"],
    ["envelope", "They receive care tips", "A useful email after delivery"],
    ["check", "It’s time for a refill", "A reminder links to their last order"]
  ],
  automation:[
    ["envelope", "A lead asks for a quote", "The inquiry enters your sales system"],
    ["spark", "AI drafts a personal reply", "Using your offer and pricing details"],
    ["check", "The lead books a call", "Follow-ups pause automatically"]
  ],
  leads:[
    ["target", "Define the right customer", "Industry, location, and services"],
    ["spark", "AI reviews each website", "Rank prospects by fit"],
    ["envelope", "Review a tailored introduction", "You choose who to contact"]
  ]
};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const serviceButtons = all('[data-service]');
serviceButtons.forEach(button => {
  button.addEventListener('click', () => {
    const expand = button.getAttribute('aria-expanded') !== 'true';
    for (const other of serviceButtons) {
      const active = other === button && expand;
      other.setAttribute('aria-expanded', String(active));
      other.closest('.service').classList.toggle('active',active);
      document.getElementById(other.getAttribute('aria-controls')).hidden = !active;
    }
    if (!expand) return;
    const workflow = examples[button.dataset.service];
    all('.step').forEach((node,i) => {
      const [icon,title,note] = workflow[i];
      one('use',node).setAttribute('href','#'+icon);
      one('b',node).textContent = title;
      one('span',node).textContent = note;
      if (!reduceMotion.matches) node.animate([{opacity:.3,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:300,delay:i*60,fill:'backwards'});
    });
  });
});

// Fast, local recommendations. The contact link opens an editable draft.
const prompts = [
  {title:'What do you sell?', options:['A service or appointments','Physical products','Courses or memberships']},
  {title:'Where do most customers find you?', options:['Social media or paid ads','Search or a local listing','Referrals or my email list','I’m not sure yet']},
  {title:'Where do you need the most help?', options:['Getting more qualified leads','Turning interest into sales','Keeping up with follow-ups','Bringing customers back']}
];
const channels = [
  ['Test two ad angles','Show the same offer to the same audience. Compare a customer story with a short demonstration, using a separate tracking link for each.'],
  ['Match the search','Find the query that brings in your best customers. Send those visitors to a page that answers that specific question and offers one next step.'],
  ['Learn why buyers say yes','Ask three recent buyers what convinced them. Use their words in an email to subscribers and give them one clear invitation to share.'],
  ['Find your best source','Add a short “How did you find us?” field to your form or checkout. Record the answer with each sale and compare revenue by source.']
];
const journeys = [
  [
    ['Filter for fit','Add service area, timing, and price range to your quote form. Give good-fit prospects a direct way to book.'],
    ['Remove a booking obstacle','Put a price range, one relevant customer story, and available times next to your booking button. Test it against the current page.'],
    ['Build a quote sequence','After each quote, schedule an email answering a common question, with a link to pick a time. Stop reminders when they reply or book.'],
    ['Offer the next appointment','After a completed appointment, send care tips first. Then invite the customer to rebook at the right interval for that service. Stop the reminder once they book.']
  ],
  [
    ['Attract the right shopper','Use a short product finder to learn the shopper’s use case. Recommend one product and offer to email the comparison.'],
    ['Improve the product page','Show the item in use and answer the biggest shipping or returns question beside the buy button. Compare completed orders per visit.'],
    ['Recover abandoned carts','For opted-in shoppers, send a cart reminder with a direct link and one helpful product answer. Cancel it as soon as an order comes in.'],
    ['Plan the second purchase','Offer a useful add-on at checkout. Follow up with product tips, then send opted-in buyers a reorder link when they’re likely to need a refill.']
  ],
  [
    ['Qualify with a sample lesson','Offer one useful lesson. Ask new subscribers what they want to achieve and offer the next step that matches their answer.'],
    ['Show what changes after enrollment','Test a short lesson preview and a student example on the sales page. Put the price and enrollment link beside them.'],
    ['Follow up after the lesson','Send opted-in viewers different emails based on whether they finished the lesson. Stop the pitch when a student enrolls.'],
    ['Build a path to the next course','Help inactive learners resume with a recap and a direct lesson link. Invite graduates to the next course once they finish the first one.']
  ]
];
const automate = [
  ['Sort new leads with AI','Use AI to group inquiries by need and flag missing information. Review the first batch before routing good matches to sales.'],
  ['Turn objections into tests','Have AI group the questions in your sales conversations. Answer the most common one on the page, then compare conversion rates.'],
  ['Personalize the first reply','Let AI draft replies from approved product and service details. Keep pricing exceptions and unusual questions in your review queue.'],
  ['Automate the follow-up','Group buyers by their last purchase. Use AI to tailor follow-up emails, then automate the timing and stop each sequence when the customer buys again.']
];
const metrics = [
  ['Cost per qualified inquiry','Bookings per inquiry','Time to first reply','Repeat booking rate'],
  ['Product matches that lead to orders','Orders per product page visit','Recovered orders','Repeat purchase rate'],
  ['Qualified sign-ups per visit','Enrollments per sales page visit','Enrollments after a follow-up','Returning learners']
];

const modal = one('#plan');
const title = one('#plan-title');
const choices = one('#choices');
const back = one('.back');
let step = 0;
let answers = [];
let planText = '';

function renderPlan() {
  const finished = step === prompts.length;
  one('#questions').hidden = finished;
  one('#outcome').hidden = !finished;
  all('.progress i').forEach((el,i) => el.classList.toggle('lit', i <= step));
  one('.step-count').textContent = finished ? 'Your growth plan' : 'Question ' + (step + 1) + ' of ' + prompts.length;
  if (finished) {
    const [business,source,goal] = answers;
    const plan = [channels[source],journeys[business][goal],automate[goal]];
    if (goal !== 0) [plan[0],plan[1]] = [plan[1],plan[0]];
    const metric = metrics[business][goal];
    title.textContent = 'Track ' + metric.toLowerCase() + '.';
    const list = one('#recommendations');
    list.replaceChildren();
    for (const [headline,description] of plan) {
      const item = document.createElement('li');
      const head = document.createElement('b');
      const body = document.createElement('p');
      head.textContent = headline;
      body.textContent = description;
      item.append(head,body);
      list.append(item);
    }
    const summary = answers.map((answer,i) => prompts[i].options[answer]);
    planText = ['My growth plan', ...summary, '', title.textContent, '', ...plan.map(pair => pair.join('\n') + '\n'), 'Vardan Gdikyan · vardan@vardangdikyan.com'].join('\n');
    const email = [
      'Hi Vardan,', '', 'I’d like your help building a marketing system for ' + summary[2].toLowerCase() + '.',
      'I used the growth planner on your site and chose these answers.', '',
      ...summary.map(answer => '• ' + answer), '',
      'I’d like to track ' + metric.toLowerCase() + ' and try the following steps.', '',
      ...plan.map(pair => '• ' + pair[0]), '', 'My business is '
    ].join('\r\n');
    one('#discuss').href = 'mailto:vardan@vardangdikyan.com?subject=My%20marketing%20system&body=' + encodeURIComponent(email);
    one('#plan-status').textContent = '';
  } else {
    title.textContent = prompts[step].title;
    choices.replaceChildren();
    prompts[step].options.forEach((text,index) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = text;
      if (answers[step] === index) option.className = 'chosen';
      option.addEventListener('click',() => {
        if (answers[step] !== index) answers.length = step;
        answers[step++] = index;
        renderPlan();
      });
      choices.append(option);
    });
    back.disabled = step === 0;
  }
  modal.scrollTop = 0;
  title.focus({preventScroll:true});
}
all('[data-plan]').forEach(button => button.addEventListener('click', () => {
  modal.showModal();
  renderPlan();
}));
one('.dismiss').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
back.addEventListener('click', () => { if (step>0) { step--; renderPlan(); } });
one('.restart').addEventListener('click',() => { answers = []; step = 0; renderPlan(); });

async function copyText(text, source, feedback, done) {
  try {
    await navigator.clipboard.writeText(text);
    feedback.textContent = done;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(source);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Selected. Choose Copy to save.';
  }
  clearTimeout(feedback.timer);
  feedback.timer = setTimeout(() => { feedback.textContent=''; }, 3500);
}
one('#copy').addEventListener('click',() => copyText(one('#email').textContent,one('#email'),one('.copy-status'),'Email copied'));
one('#copy-plan').addEventListener('click',() => copyText(planText,one('#recommendations'),one('#plan-status'),'Plan copied'));


// A quiet field of orbiting light. Pause it whenever the hero is out of view.
(function orbitField(){
  const canvas = one('#sky');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const object = one('.object');
  const hero = one('.hero');
  const fine = matchMedia('(pointer: fine)');
  let seed = 1048;
  function rand() { seed = (1664525 * seed + 1013904223) >>> 0;return seed / 4294967296; }
  const dust = Array.from({length:265},()=>[rand()-.5,rand()-.5,.3+rand()**3*1.05,rand(),rand()*6.28]);
  let w,h,unit;
  let pointerX=0,pointerY=0,dx=0,dy=0,visible=true,frame=0,last=0,elapsed=0;
  function resize() {
    w = canvas.offsetWidth;
    h = canvas.offsetHeight;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    unit = w / (innerWidth <= 770 ? 1.5 : 1.7);
    ctx.setTransform(dpr,0,0,dpr,w/2,h/2);
    paint();
  }
  function jewel(x,y,r) {
    const glow = ctx.createRadialGradient(x,y,0,x,y,9*r);
    glow.addColorStop(0,'rgba(215,235,255,.85)');
    glow.addColorStop(.1,'rgba(155,195,255,.58)');
    glow.addColorStop(.38,'rgba(92,146,255,.21)');
    glow.addColorStop(1,'rgba(70,125,250,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x-r*9,y-r*9,r*18,r*18);
    ctx.beginPath();
    ctx.arc(x,y,r*.83,0,2*Math.PI);
    ctx.fillStyle = '#eff5ff';
    ctx.fill();
  }
  function orbit(a,b,tilt,alpha,lights) {
    ctx.save();
    ctx.translate(-dx*.75,-dy*.75);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.ellipse(0,0,a*unit,b*unit,0,0,Math.PI*2);
    ctx.strokeStyle = 'rgba(162,193,255,' + alpha + ')';
    ctx.lineWidth = .85;
    ctx.stroke();
    for (let [phase,speed,r] of lights) {
      const ang = phase + elapsed*speed;
      jewel(a*unit*Math.cos(ang),b*unit*Math.sin(ang),r);
    }
    ctx.restore();
  }
  function paint() {
    ctx.clearRect(-w/2-1,-h/2-1,w+2,h+2);
    ctx.fillStyle='#b2cbff';
    for (let [ox,oy,r,b,phase] of dust) {
      let fade = Math.max(0,1-(oy*2.05)**6);
      let x = ox*w - dx*r, y = oy*h - dy*r;
      ctx.globalAlpha = Math.max(0,(.19+.5*b+.17*Math.sin(phase+elapsed*.78))*fade);
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha=1;
    orbit(.652,.281,-.49,.26,[[2.92,.027,2.85],[5.68,.025,2.1]]);
    orbit(.557,.334,.48,.20,[[.2,-.031,3.1],[3.68,-.034,1.85]]);
    orbit(.62,.44,-.89,.115,[[4.97,.014,1.75]]);
    object.style.setProperty('--dx',dx.toFixed(1)+'px');
    object.style.setProperty('--dy',dy.toFixed(1)+'px');
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now-last<32) return;
    elapsed += Math.min((now-last)/1000,.06);
    last = now;
    dx += (pointerX-dx)*.1;
    dy += (pointerY-dy)*.1;
    paint();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (reduceMotion.matches) {
      dx = dy = pointerX = pointerY = 0;
      paint();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  hero.addEventListener('pointermove',e => {
    if (!fine.matches || reduceMotion.matches) return;
    const bounds = hero.getBoundingClientRect();
    pointerX = ((e.clientX-bounds.left)/bounds.width - .5)*19;
    pointerY = ((e.clientY-bounds.top)/bounds.height - .5)*18;
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{ pointerX=pointerY=0; });
  resize();
  window.addEventListener('resize',resize,{passive:true});
  reduceMotion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();}).observe(hero);
  }
  schedule();
})();
