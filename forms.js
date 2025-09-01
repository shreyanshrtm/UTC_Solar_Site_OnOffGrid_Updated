(function () {
  // Works locally and on Netlify
  const ENDPOINT =
    (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
      ? 'http://localhost:8888/.netlify/functions/submit-form'
      : '/.netlify/functions/submit-form';

  async function postLead(payload) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || 'Submit failed');
    return data;
  }

  // -------- Residential (residential.html) --------
  const resForm = document.getElementById('utcLeadForm');
  if (resForm) {
    resForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        form_type: 'residential',
        name:  document.getElementById('leadName')?.value?.trim() || '',
        phone: (document.getElementById('leadPhone')?.value || '').replace(/\D/g,''),
        email: document.getElementById('leadEmail')?.value?.trim() || '',
        city:  document.getElementById('leadCity')?.value?.trim() || '',
        pincode: document.getElementById('leadPincode')?.value?.trim() || '',
        bill_range: document.getElementById('leadBillRange')?.value || '',
        consent: document.getElementById('leadConsent')?.checked ? '1' : '0'
      };
      try {
        await postLead(payload);
        alert('✅ Thanks! We received your details.');
        resForm.reset();
        // optional redirect: location.href = 'congratulations.html';
      } catch (err) { alert('❌ ' + err.message); }
    });
  }

  // -------- Society (society.html) --------
  const socForm = document.getElementById('societyForm');
  if (socForm) {
    socForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const role = document.querySelector('input[name="hsRole"]:checked')?.value || '';
      const payload = {
        form_type: 'society',
        name:  document.getElementById('hsName')?.value?.trim() || '',
        phone: (document.getElementById('hsPhone')?.value || '').replace(/\D/g,''),
        city:  '', // (optional)
        pincode: document.getElementById('hsPin')?.value?.trim() || '',
        society_name: document.getElementById('hsSociety')?.value?.trim() || '',
        bill_range: document.getElementById('hsBill')?.value || '',
        notes: `Role: ${role}; AGM: ${document.getElementById('hsAGM')?.value || ''}`,
        consent: document.getElementById('hsConsent')?.checked ? '1' : '0'
      };
      try {
        await postLead(payload);
        alert('✅ Thanks! We received your details.');
        // keep WhatsApp flow if you want:
        // window.open(document.getElementById('hsWA').href, '_blank');
        socForm.reset();
      } catch (err) { alert('❌ ' + err.message); }
    });
  }

  // -------- Commercial (commercial.html) --------
  const comForm = document.getElementById('comForm');
  if (comForm) {
    comForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        form_type: 'commercial',
        name:  document.getElementById('comName')?.value?.trim() || '',
        phone: (document.getElementById('comPhone')?.value || '').replace(/\D/g,''),
        email: '',
        city:  document.getElementById('comCity')?.value || '',
        pincode: document.getElementById('comPin')?.value?.trim() || '',
        company_name: document.getElementById('comCompany')?.value?.trim() || '',
        avg_bill: document.getElementById('comBill')?.value || '',
        consent: document.getElementById('comConsent')?.checked ? '1' : '0'
      };
      try {
        await postLead(payload);
        alert('✅ Thanks! Your enquiry is saved.');
        comForm.reset();
      } catch (err) { alert('❌ ' + err.message); }
    });
  }

  // -------- Cleaning & Maintenance (cleaning-maintenance.html) --------
  const cmForm = document.getElementById('cmForm');
  if (cmForm) {
    const getCapacity = () => {
      const dd = document.getElementById('cmCapacityKw')?.value || '';
      const custom = document.getElementById('cmCapacityCustom')?.value || '';
      return custom || dd || '';
    };
    cmForm.addEventListener('submit', async (e) => {
      e.preventDefault(); // if you use "Request Quote" as submit; otherwise bind to that button specifically
      const type = document.querySelector('input[name="cmType"]:checked')?.value || '';
      const payload = {
        form_type: 'service',
        name:  document.getElementById('cmName')?.value?.trim() || '',
        phone: (document.getElementById('cmPhone')?.value || '').replace(/\D/g,''),
        city:  document.getElementById('cmCity')?.value || '',
        pincode: document.getElementById('cmPincode')?.value?.trim() || '',
        service_type: type,
        capacity_kw: getCapacity(),
        consent: document.getElementById('cmConsent')?.checked ? '1' : '0'
      };
      try {
        await postLead(payload);
        alert('✅ Thanks! We’ll send a quote shortly.');
        cmForm.reset();
      } catch (err) { alert('❌ ' + err.message); }
    });
  }
})();

