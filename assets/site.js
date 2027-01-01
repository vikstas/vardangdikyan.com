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

// Collect the brief locally. Vardan shares the plan in a conversation.
const prompts = [
  {title:'What do you sell?', options:['A service or appointments','Physical products','Courses or memberships']},
  {title:'Where do most customers find you?', options:['Social media or paid ads','Search or a local listing','Referrals or my email list','I’m not sure yet']},
  {title:'Where do you need the most help?', options:['Getting more qualified leads','Turning interest into sales','Keeping up with follow-ups','Bringing customers back']}
];
const modal = one('#plan');
const title = one('#plan-title');
const choices = one('#choices');
const back = one('.back');
let step = 0;
const answers = [];
// One inline Calendly instance serves both the page and the completed questionnaire.
const bookingSection = one('#contact');
const callTitle = one('#call-title');
const shell = one('#scheduler');
const slot = one('#calendar-slot');
const notice = one('#calendar-notice');
const retry = one('#retry');
const receiptToggle = one('#booking-details');
const hostImage = one('#host-image');
const initialTitle = callTitle.textContent;
let activeBooking = '';
let loadingTimer, layoutTimer;
let calendarReady = false;
let calendarRequested = location.hash === '#contact' || !('IntersectionObserver' in window);
let currentBrief;

function getBookingURL(brief) {
  const url = new URL('https://calendly.com/vardan-vardangdikyan/intro-call');
  url.searchParams.set('embed_domain', location.host);
  url.searchParams.set('embed_type','Inline');
  url.searchParams.set('hide_event_type_details','1');
  // December has no openings. Allow Calendly to choose the month from January onward.
  if (Date.now() < Date.parse('2027-01-01T08:00:00Z')) url.searchParams.set('month','2027-01');
  url.searchParams.set('utm_source','vardangdikyan.com');
  url.searchParams.set('utm_medium',brief ? 'growth-plan' : 'website');
  if (brief) {
    const [offer,channel,priority] = brief;
    url.searchParams.set('utm_campaign', 'Offer - ' + offer);
    url.searchParams.set('utm_content', 'Source - ' + channel);
    url.searchParams.set('utm_term', 'Goal - ' + priority);
  }
  return url.href.replaceAll('+', '%20');
}

// Calendly’s own receipt contains photos. Keep that frame intact and unfiltered
// for the invitation and meeting details, and show the site confirmation first.
hostImage.addEventListener('load', () => { hostImage.hidden = false; });
hostImage.addEventListener('error', () => { hostImage.hidden = true; });

function setReceiptOpen(open) {
  shell.hidden = !open;
  receiptToggle.setAttribute('aria-expanded', String(open));
  one('span',receiptToggle).textContent = open ? 'Hide booking details' : 'View booking details';
}

receiptToggle.addEventListener('click', () => {
  setReceiptOpen(shell.hidden);
  if (!shell.hidden) receiptToggle.scrollIntoView({block:'start'});
});

function showConfirmation(frame) {
  if (bookingSection.classList.contains('booked')) return;
  clearTimeout(loadingTimer);
  clearTimeout(layoutTimer);
  bookingSection.classList.add('booked');
  setReceiptOpen(false);
  shell.classList.add('ready');
  notice.hidden = true;
  slot.style.width = '';
  slot.inert = false;
  frame.title = 'Calendly booking details and invitation';
  one('#call-options').hidden = true;
  one('.host-photo').hidden = false;
  hostImage.src = hostImage.dataset.src;
  callTitle.textContent = 'You’re booked.';
  one('#confirmation').hidden = false;
  callTitle.focus({preventScroll:true});
  requestAnimationFrame(() => bookingSection.scrollIntoView({behavior:'instant',block:'start'}));
}

function displayError() {
  clearTimeout(loadingTimer);
  shell.classList.remove('ready');
  notice.hidden = false;
  one('p',notice).textContent = 'Calendar unavailable. Try again or email me above.';
  retry.hidden = false;
}

// Keep Calendly offscreen while it initializes. Its own focus/scroll behavior
// must not move a visitor away from the section they are reading.
function revealCalendar() {
  if (!calendarReady || !calendarRequested || shell.classList.contains('ready')) return;
  slot.style.width = '';
  slot.inert = false;
  notice.hidden = true;
  retry.hidden = true;
  shell.classList.add('ready');
}

function displayCalendar() {
  if (calendarReady || layoutTimer || shell.classList.contains('ready')) return;
  clearTimeout(loadingTimer);
  // Let the embed finish centering the date grid once. Ignore further resizes.
  layoutTimer = setTimeout(() => {
    calendarReady = true;
    revealCalendar();
  }, 100);
}

function mountBooking(force = false) {
  const url = getBookingURL(currentBrief);
  if (!force && activeBooking === url && (notice.hidden || retry.hidden)) {
    revealCalendar();
    return;
  }
  activeBooking = url;
  clearTimeout(loadingTimer);
  clearTimeout(layoutTimer);
  layoutTimer = null;
  calendarReady = false;
  bookingSection.classList.remove('booked');
  one('#confirmation').hidden = true;
  one('.host-photo').hidden = true;
  one('#call-options').hidden = false;
  callTitle.textContent = currentBrief ? 'Let’s go over your plan.' : initialTitle;
  shell.hidden = false;
  slot.style.width = shell.clientWidth + 'px';
  slot.inert = true;
  shell.classList.remove('ready');
  notice.hidden = false;
  retry.hidden = true;
  one('p',notice).textContent = 'Loading available times…';
  const host = document.createElement('div');
  host.className = 'calendar-host';
  slot.replaceChildren(host);
  loadingTimer = setTimeout(displayError, 22000);
  const frame = document.createElement('iframe');
  frame.title = 'Book a 45-minute Zoom call with Vardan';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = url;
  host.append(frame);
}

window.addEventListener('message', event => {
  if (event.origin !== 'https://calendly.com') return;
  const frame = one('iframe',slot);
  if (!frame || event.source !== frame.contentWindow) return;
  const name = event.data?.event;
  if (name === 'calendly.event_scheduled') {
    showConfirmation(frame);
    return;
  }
  if (name === 'calendly.event_type_viewed') displayCalendar();
  if (name === 'calendly.date_and_time_selected') {
    displayCalendar();
    // A visitor may pick a slot far down the list on a phone.
    requestAnimationFrame(() => {
      if (shell.getBoundingClientRect().top < 0) shell.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  // Fit each Calendly step within the page without a nested scrollbar.
  if (name !== 'calendly.page_height') return;
  const height = Number.parseInt(event.data.payload?.height,10);
  if (height < 280 || height > 4000 || !Number.isFinite(height)) return;
  frame.parentElement.style.height = height + 'px';
  displayCalendar();
});

function requestCalendar() {
  calendarRequested = true;
  mountBooking();
}

retry.addEventListener('click', () => mountBooking(true));
all('a[href="#contact"]').forEach(link => {
  link.addEventListener('pointerenter', prepareCalendar);
  link.addEventListener('focus', prepareCalendar);
  link.addEventListener('click', requestCalendar);
});

// Give the page and hero image priority. Prepare one calendar during reading
// time, respecting data saver, very slow networks and hidden tabs.
function prepareCalendar() {
  if (activeBooking) return;
  const connection = window.navigator?.connection;
  if (connection?.saveData || ['slow-2g','2g'].includes(connection?.effectiveType)) return;
  if (document.hidden) {
    document.addEventListener('visibilitychange', prepareCalendar, {once:true});
    return;
  }
  mountBooking();
}

if (location.hash === '#contact') mountBooking();
else window.addEventListener('load', () => {
  if (window.requestIdleCallback) window.requestIdleCallback(prepareCalendar,{timeout:600});
  else setTimeout(prepareCalendar,0);
}, {once:true});

if ('IntersectionObserver' in window) {
  const nearby = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    nearby.disconnect();
    requestCalendar();
  }, {rootMargin:'200px 0px'});
  nearby.observe(shell);
} else mountBooking();

function finishQuestions() {
  currentBrief = answers.map((answer,i) => prompts[i].options[answer]);
  step = 0;
  modal.close();
  requestCalendar();
  if (location.hash !== '#contact') history.pushState(null,'','#contact');
  callTitle.focus({preventScroll:true});
  bookingSection.scrollIntoView({behavior:'instant',block:'start'});
}

function renderPlan() {
  all('.progress i').forEach((el,i) => el.classList.toggle('lit', i <= step));
  one('.step-count').textContent = 'Question ' + (step + 1) + ' of ' + prompts.length;
  one('#plan-note').textContent = step === prompts.length - 1
    ? 'Your answers go to Calendly' : 'Get your plan by call or email';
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
      if (step === prompts.length) finishQuestions();
      else renderPlan();
    });
    choices.append(option);
  });
  back.disabled = step === 0;
  modal.scrollTop = 0;
  title.focus({preventScroll:true});
}
all('[data-plan]').forEach(button => button.addEventListener('click', () => {
  modal.showModal();
  renderPlan();
}));
back.addEventListener('click', () => { if (step>0) { step--; renderPlan(); } });

const emailDialog = one('#email-dialog');
const workAddress = one('#work-address');
const dialogFeedback = one('.copy-status',emailDialog);
for (const dialog of [modal,emailDialog]) {
  one('.dismiss',dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
}

function emailDraft(brief) {
  if (!brief) return {
    subject: 'Marketing system for my business',
    body: 'Hi Vardan,\r\n\r\nMy business is \r\n\r\nI’d like help with '
  };
  const [offer,channel,priority] = brief;
  return {
    subject: 'Personalized growth plan',
    body: [
      'Hi Vardan,', '',
      'I’d like a personalized growth plan for my business.', '',
      'What I sell: ' + offer,
      'How customers find me: ' + channel,
      'My priority: ' + priority, '',
      'Business name or website: '
    ].join('\r\n')
  };
}

function openEmailOptions() {
  const {subject,body} = emailDraft(currentBrief);
  const to = workAddress.textContent.trim();
  const gmail = new URLSearchParams({view:'cm',fs:'1',to,su:subject,body});
  const outlook = new URLSearchParams({to,subject,body});
  one('#gmail').href = 'https://mail.google.com/mail/?' + gmail.toString().replaceAll('+','%20');
  one('#outlook').href = 'https://outlook.office.com/mail/deeplink/compose?' + outlook.toString().replaceAll('+','%20');
  one('#draft-note').hidden = !currentBrief;
  dialogFeedback.textContent = '';
  emailDialog.showModal();
}

one('#email-option').addEventListener('click', openEmailOptions);
one('#email').addEventListener('click', openEmailOptions);

async function copyAddress(source,feedback) {
  let copied = false;
  try {
    await navigator.clipboard.writeText(workAddress.textContent.trim());
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(source);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  feedback.textContent = copied ? 'Email copied' : 'Address selected. Choose Copy.';
  clearTimeout(feedback.timer);
  feedback.timer = setTimeout(() => { feedback.textContent=''; }, 3500);
}
one('#copy-address').addEventListener('click', () => copyAddress(workAddress,dialogFeedback));
one('#copy').addEventListener('click', () => copyAddress(one('#email'),one('.copy-status',one('.footer'))));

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
    if (!w || !h) {
      cancelAnimationFrame(frame);
      return;
    }
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    unit = w / (innerWidth <= 770 ? 1.5 : 1.7);
    ctx.setTransform(dpr,0,0,dpr,w/2,h/2);
    paint();
    schedule();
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
    if (!w || !h) return;
    if (reduceMotion.matches) {
      dx = dy = pointerX = pointerY = 0;
      paint();
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  hero.addEventListener('pointermove',e => {
    if (!w || !fine.matches || reduceMotion.matches) return;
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
})();
