
(function(){
  const $ = (s, r=document)=>r.querySelector(s);
  const $$ = (s, r=document)=>Array.from(r.querySelectorAll(s));
  let DATA = {};

  async function loadData(){
    try{
      const res = await fetch('data.json', {cache:'no-store'});
      if(!res.ok) throw new Error('load error');
      return await res.json();
    }catch(e){ console.error('data.json failed', e); return {}; }
  }

  function initYear(){ const el=$('#year'); if(el) el.textContent = new Date().getFullYear(); }

  function initNavActive(){
    const path = location.pathname.split('/').pop() || 'index.html';
    $$('.navbar .nav-link').forEach(a=>{
      const href = a.getAttribute('href');
      if(href && href.endsWith(path)) a.classList.add('active');
    });
  }

  function formatINR(n){ if(isNaN(n)) return '—'; return '₹ ' + Math.round(n).toLocaleString('en-IN'); }

  // Support cities or tariffs as source
  function populateCities(select){
    if(!select) return;
    const dict = DATA.cities || DATA.tariffs || {};
    select.innerHTML = '';
    Object.entries(dict).forEach(([name, tariff])=>{
      const opt = document.createElement('option');
      opt.value = name; opt.textContent = `${name} — ₹${tariff}/kWh`;
      select.appendChild(opt);
    });
    if(Object.keys(dict).length) select.value = Object.keys(dict)[0];
  }

  function calcSubsidy(kw){
    // PM Surya Ghar: 30k/kW upto 2kW + 18k for 3rd kW, cap 78k
    let s=0; const k = Math.max(0, Math.min(kw, 3));
    if(k>=1) s += 30000*Math.min(1,k);
    if(k>=2) s += 30000*(Math.min(2,k)-1);
    if(k===3) s += 18000;
    return Math.min(78000, s);
  }

  function initWhatsApp(){
    const num = (DATA.branding && DATA.branding.whatsappNumber) || '919999999999';
    const targets = ['#whatsappCTA','#waFloat'].map(sel=> $(sel)).filter(Boolean);
    targets.forEach(a=> a.href = `https://wa.me/${num}?text=${encodeURIComponent("Hi UTC Solar! I'd like a free consultation.")}`);
  }

  // === Calculator (home) ===
  function initCalculator(){
    const form = $('#calcForm');
    if(!form) return;
    const citySelect = $('#citySelect'), bill=$('#monthlyBill'), sys=$('#systemSize'), roof=$('#roofType');
    const tariffBadge = $('#tariffBadge');

    function getTariff(){
      const dict = DATA.cities || DATA.tariffs || {};
      return dict[citySelect.value] || 9.0;
    }
    function monthlyUnits(bill, tariff){ return bill/tariff; }
    function recommendKW(units, genPerKWPerDay, targetOffset=0.9){
      const monthlyGenPerKW = genPerKWPerDay*30;
      return Math.max(1, Math.ceil((units*targetOffset)/monthlyGenPerKW * 10)/10);
    }
    function compute(e){
      if(e) e.preventDefault();
      const t = getTariff(); tariffBadge.textContent = `Tariff: ₹ ${t} /kWh`;
      const billVal = Math.max(500, Number(bill.value||0));
      const units = monthlyUnits(billVal, t);
      const genPerKWPerDay = (DATA.pricing && DATA.pricing.generationPerKWDay) || 4.0;
      const targetOffset = (DATA.pricing && DATA.pricing.targetOffset) || 0.9;
      let kw = Number(sys.value||0); if(!kw) kw = recommendKW(units, genPerKWPerDay, targetOffset);
      const basePerKW = (DATA.pricing && (DATA.pricing.perKW || DATA.pricing.baselinePerKW)) || 70000;
      const factor = (roof.value==='sloped') ? 1.06 : 1.0;
      const pre = kw * basePerKW * factor;
      const subsidy = calcSubsidy(kw);
      const eff = Math.max(0, pre - subsidy);
      const monthlyGen = kw * genPerKWPerDay * 30;
      const savings = monthlyGen * t * 0.9;
      $('#recSize').textContent = `${kw.toFixed(1)} kW`;
      $('#prePrice').textContent = formatINR(pre);
      $('#subsidyAmt').textContent = formatINR(subsidy);
      $('#effPrice').textContent = formatINR(eff);
      $('#savings').textContent = formatINR(savings);
    }

    populateCities(citySelect);
    form.addEventListener('submit', compute);
    [citySelect,bill,sys,roof].forEach(i=> i && i.addEventListener('input', compute));
    compute();
  }

  // === Lead consultation form (chips + WA) ===
  function initLeadConsultationForm(){
    const form = document.getElementById('utcLeadForm');
    if(!form) return;
    const chips = Array.from(form.querySelectorAll('.chip'));
    const hidden = form.querySelector('#leadBillRange');
    const error = form.querySelector('#billRangeError');
    chips.forEach(ch => ch.addEventListener('click', ()=>{
      chips.forEach(c=> c.classList.remove('active'));
      ch.classList.add('active');
      hidden.value = ch.dataset.value || '';
      if(hidden.value) error.style.display='none';
    }));
    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      if(!hidden.value){ error.style.display='block'; error.textContent='Please choose your bill range.'; return; }
      if(!form.checkValidity()){ form.classList.add('was-validated'); return; }
      const num = (DATA.branding && DATA.branding.whatsappNumber) || '919999999999';
      const msg = [
        'New UTC Solar Lead',
        'Name: '+ (document.getElementById('leadName').value||''),
        'Phone: '+ (document.getElementById('leadPhone').value||''),
        'Bill Range: '+ hidden.value,
        'Pincode: '+ (document.getElementById('leadPincode').value||''),
        'City: '+ (document.getElementById('leadCity').value||''),
        (document.getElementById('leadEmail').value? ('Email: '+document.getElementById('leadEmail').value): '')
      ].filter(Boolean).join('\\n');
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`,'_blank');
      alert('Thanks! We opened WhatsApp with your lead details.');
      form.reset(); chips.forEach(c=> c.classList.remove('active')); hidden.value='';
    });
  }

  // === Forms on sub-pages (res/soc/com) ===
  function initConsultationForms(){
    $$('.needs-validation').forEach(form=>{
      const id = form.id || '';
      const waBtn = $('#' + id.replace('Form','WA'));
      const citySel = form.querySelector('.city-dd');
      if(citySel) populateCities(citySel);

      form.addEventListener('submit', function(e){
        e.preventDefault();
        if(!form.checkValidity()){ form.classList.add('was-validated'); return; }
        alert('Thanks! Our team will contact you shortly.');
      });

      if(waBtn){
        waBtn.addEventListener('click', function(e){
          e.preventDefault();
          const num = (DATA.branding && DATA.branding.whatsappNumber) || '919999999999';
          const name = form.querySelector('input[id$=\"Name\"]')?.value || '';
          const city = form.querySelector('.city-dd')?.value || '';
          const bill = form.querySelector('input[id$=\"Bill\"]')?.value || '';
          const txt = `Hi UTC Solar! I'd like a consultation.\\nName: ${name}\\nCity: ${city}\\nBill: ₹${bill}`;
          window.open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank');
        });
      }
    });
  }

  // Simple slider
  function initSimpleSlider(id){
    const wrap = $(id); if(!wrap) return;
    const track = wrap.querySelector('.slider-track'); const slides = $$('.slide', track);
    const dotsC = wrap.querySelector('.slider-dots'); let i = 0;
    function go(n){ i=(n+slides.length)%slides.length; track.style.transform=`translateX(-${i*100}%)`;
      if(dotsC){ $$('.slider-dot', dotsC).forEach((d,idx)=> d.classList.toggle('active', idx===i)); } }
    if(dotsC){ dotsC.innerHTML=''; slides.forEach((_,idx)=>{ const d=document.createElement('span');
      d.className='slider-dot'+(idx===0?' active':''); d.onclick=()=>go(idx); dotsC.appendChild(d); }); }
    setInterval(()=>go(i+1), 3500);
  }

  // CAPEX/OPEX calc
  function initCapexOpexCalc(){
    const form = document.getElementById('capexOpexForm'); if(!form) return;
    const outCapexPayback=document.getElementById('capexPayback'), outOpexSavings=document.getElementById('opexSavings'), outCompare=document.getElementById('compareLine');
    const perKW=document.getElementById('capexPerKW'), ppa=document.getElementById('ppaRate'), tariff=document.getElementById('gridTariff'), kw=document.getElementById('systemKW'), gen=document.getElementById('genPerKW');
    function fmt(n){ return '₹ ' + Math.round(n).toLocaleString('en-IN'); }
    function compute(e){
      if(e) e.preventDefault();
      const _kw=Math.max(1,Number(kw.value||0)), _gen=Math.max(3,Number(gen.value||0));
      const annualUnits=_kw*_gen*365;
      const _perKW=Math.max(20000,Number(perKW.value||0)); const capexCost=_kw*_perKW;
      const _tariff=Math.max(4,Number(tariff.value||0)); const grossSaving=annualUnits*_tariff;
      const _ppa=Math.max(2,Number(ppa.value||0)); const opexSaving=Math.max(0,grossSaving-annualUnits*_ppa);
      const payback=(capexCost/Math.max(1,grossSaving));
      outCapexPayback.textContent = payback.toFixed(1)+' yrs';
      outOpexSavings.textContent = fmt(opexSaving)+' /yr';
      outCompare.textContent = `CAPEX one-time ${fmt(capexCost)} (~${payback.toFixed(1)} yrs). OPEX saves ~${fmt(opexSaving)}/yr at ₹${_ppa}/kWh.`;
    }
    form.addEventListener('submit', compute);
    [perKW, ppa, tariff, kw, gen].forEach(el=> el && el.addEventListener('input', compute));
    compute();
  }

  document.addEventListener('DOMContentLoaded', async ()=>{
    DATA = await loadData();
    initYear();
    initNavActive();
    initWhatsApp();
    populateCities(document.getElementById('citySelect'));
    initCalculator();
    initLeadConsultationForm();
    initConsultationForms();
    initSimpleSlider('#testiSlider');
    initCapexOpexCalc();
  });
})();


/* On-Grid helpers */
(function(){
  document.addEventListener('click', function(e){
    const a = e.target.closest('a[href^="#"]');
    if(!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if(el){ e.preventDefault(); el.scrollIntoView({behavior:'smooth'}); }
  });
})();


// BAD (remove if present):
// form.addEventListener('click', openWhatsapp);

// GOOD (bind only to WhatsApp button):
document.querySelectorAll('button[data-action="wa-chat"]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    // read fields near this button and build the wa.me URL
  });
});

// === Housing Society hero + form ===
(function () {
  const form = document.getElementById('societyForm');
  if (!form) return; // not on this page; exit safely

  const WA_NUMBER = "918668353906"; // +91-8668353906 (keep only one definition globally)
  const nameI = document.getElementById('hsName');
  const socI  = document.getElementById('hsSociety');
  const pinI  = document.getElementById('hsPin');
  const phI   = document.getElementById('hsPhone');
  const billS = document.getElementById('hsBill');
  const agmS  = document.getElementById('hsAGM');
  const consent = document.getElementById('hsConsent');
  const waBtn = document.getElementById('hsWA');

  function selectedRole(){ const r = document.querySelector('input[name="hsRole"]:checked'); return r ? r.value : ""; }
  function isValid(){
    return (nameI.value.trim() && socI.value.trim() && /^\d{6}$/.test(pinI.value) &&
            /^\d{10}$/.test(phI.value) && billS.value && selectedRole() && agmS.value && consent.checked);
  }
  function waUrl(){
    const msg = [
      "Housing Society Enquiry",
      `Name: ${nameI.value.trim()}`,
      `Society: ${socI.value.trim()}`,
      `Pin: ${pinI.value.trim()}`,
      `WhatsApp: ${phI.value.trim()}`,
      `Bill: ${billS.value}`,
      `Role: ${selectedRole()}`,
      `AGM: ${agmS.value}`
    ].join("\n");
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    if(!isValid()){ alert("Please complete all required fields correctly."); return; }
    alert("Thanks! We received your details. Our team will contact you shortly.");
    window.open(waUrl(), '_blank'); // optional
  });

  waBtn.addEventListener('click', (e)=>{
    e.preventDefault();
    if(!isValid()){ alert("Please complete all required fields correctly."); return; }
    window.open(waUrl(), '_blank');
  });
})();


/* === Housing Society: hero carousel + enquiry form (guarded) === */
(() => {
  // Wait until DOM is ready (safe even if this file loads at the end)
  document.addEventListener('DOMContentLoaded', () => {
    // ---- (A) Optional: init hero carousel if present ----
    // Use the ID you gave your housing-society hero carousel (change if needed)
    const heroCarouselEl = document.getElementById('societyHeroCarousel');
    if (heroCarouselEl && window.bootstrap && bootstrap.Carousel) {
      try {
        new bootstrap.Carousel(heroCarouselEl, {
          interval: 5000,   // auto-slide every 5s
          pause: 'hover',
          ride: false,
          touch: true,
          wrap: true
        });
      } catch (_) { /* no-op */ }
    }

    // ---- (B) Enquiry form logic (runs only if the form exists) ----
    const form = document.getElementById('societyForm');
    if (!form) return; // Not on this page; exit safely.

    const WA_NUMBER = "918668353906"; // +91-8668353906 (edit if needed)
    const $ = (id) => document.getElementById(id);

    // Field refs (ensure IDs match your markup)
    const fields = {
      name: $('hsName'),
      society: $('hsSociety'),
      pin: $('hsPin'),
      phone: $('hsPhone'),
      bill: $('hsBill'),     // can be input/select
      agm: $('hsAGM'),       // select for AGM approval status
      consent: $('hsConsent'),
      waBtn: $('hsWA')       // WhatsApp CTA button
    };

    // Get selected role from radio group name="hsRole"
    const selectedRole = () => {
      const r = document.querySelector('input[name="hsRole"]:checked');
      return r ? r.value : '';
    };

    // Basic validation
    const isValid = () => {
      return Boolean(
        fields.name?.value.trim() &&
        fields.society?.value.trim() &&
        /^\d{6}$/.test(fields.pin?.value.trim() || '') &&
        /^\d{10}$/.test(fields.phone?.value.trim() || '') &&
        String(fields.bill?.value || '').trim() &&
        fields.agm?.value &&
        fields.consent?.checked &&
        selectedRole()
      );
    };

    // Build WhatsApp URL with prefilled message
    const buildWAUrl = () => {
      const lines = [
        "Housing Society Enquiry",
        `Name: ${fields.name.value.trim()}`,
        `Society: ${fields.society.value.trim()}`,
        `Pin: ${fields.pin.value.trim()}`,
        `WhatsApp: ${fields.phone.value.trim()}`,
        `Monthly Bill: ${fields.bill.value}`,
        `Role: ${selectedRole()}`,
        `AGM approval: ${fields.agm.value}`
      ];
      return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
    };

    // Bind ONLY to explicit elements (not to container)
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!isValid()) {
        alert("Please complete all required fields correctly.");
        return;
      }
      // TODO: Hook to your CRM / backend here.
      alert("Thanks! We received your details. Our team will contact you shortly.");
    });

    fields.waBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (!isValid()) {
        alert("Please complete all required fields correctly.");
        return;
      }
      window.open(buildWAUrl(), '_blank');
    });
  });
})();
// ---------- UNIVERSAL THANK-YOU REDIRECT HOOK ----------
(function () {
  // Form IDs you already use on the site (add more here if needed)
  const FORM_IDS = [
    'utcLeadForm',     // residential hero form
    'resForm',         // secondary residential form
    'ogcForm',         // on-grid consult form
    'offGridLead',     // off-grid sidebar form
    'comForm',         // commercial enquiry form
    'societyForm'      // housing society hero form (if present)
  ];

  // Try to extract basics used for WA + thank-you page
  function saveLeadBasics(form) {
    const name  = form.querySelector('[id*="Name" i], [name*="name" i]')?.value || '';
    const phone = form.querySelector('[id*="Phone" i], [name*="phone" i]')?.value || '';
    const city  = form.querySelector('select[id*="City" i], [name*="city" i], input[id*="City" i]')?.value || '';
    sessionStorage.setItem('utc_lead_basic', JSON.stringify({name, phone, city}));
  }

  FORM_IDS.forEach(id=>{
    const f = document.getElementById(id);
    if (!f) return;

    // Do NOT break your current send/WA flows:
    // We only intercept after "valid" submit and then redirect.
    f.addEventListener('submit', (e)=>{
      // If you already POST to a backend, you can redirect in your success callback instead.
      if (!f.checkValidity()) { return; }
      e.preventDefault();      // remove this line if a real backend returns success then call redirect.

      saveLeadBasics(f);
      window.location.href = 'thank-you.html';
    });
  });

  // If a page has a dedicated WhatsApp button near a form, still save basics before opening WA
  ['resWA','ogcWhatsApp','offGridLeadWA','comWA'].forEach(btnId=>{
    const b = document.getElementById(btnId);
    b?.addEventListener('click', ()=>{
      const form = b.closest('form') || document.querySelector('form');
      if (form) saveLeadBasics(form);
      // WhatsApp opens via your existing click handler; no redirect here.
    });
  });
})();


document.addEventListener('DOMContentLoaded', () => {
  const OFFSET = 80; // tweak if your navbar is taller/shorter
  document.querySelectorAll('a.js-scroll[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.pageYOffset - OFFSET;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
});


document.addEventListener('DOMContentLoaded', () => {
  // Height of sticky navbar (adjust if yours differs)
  const OFFSET = document.querySelector('.main-nav')?.offsetHeight || 80;

  // 1) Block any global click hijackers inside the hero area
  const hero = document.querySelector('.hero-slider');
  if (hero) {
    hero.addEventListener('click', (e) => {
      // If the click is on a control element, don't let it bubble to any body/window listeners
      if (e.target.closest('a, button, input, select, textarea, label')) {
        e.stopPropagation();
      }
    }, true); // capture phase
  }

  // 2) Smooth scroll handler for our calc CTAs
  const goToCalc = (e) => {
    const href = e.currentTarget.getAttribute('href') || '';
    if (!href.startsWith('#')) return;          // external link? ignore
    e.preventDefault();
    e.stopPropagation();

    const id = href.slice(1);
    const target = document.getElementById(id);

    if (target) {
      const y = target.getBoundingClientRect().top + window.pageYOffset - OFFSET;
      window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      // Fallback if #calculator is on the home page but you're on another page
      window.location.href = `index.html#${id}`;
    }
  };

  document.querySelectorAll('.hero-slider a.js-goto-calc').forEach(a => {
    a.addEventListener('click', goToCalc);
  });
});

