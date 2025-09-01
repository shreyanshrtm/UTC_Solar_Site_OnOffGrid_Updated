(function(){
  var WA_NUMBER = "918668353906"; // fallback number

  // Try to fetch branding info (if you keep WhatsApp number in data.json)
  try {
    fetch('data.json',{cache:'no-store'})
      .then(r=>r.json())
      .then(d=>{
        if(d?.branding?.whatsappNumber){
          WA_NUMBER = String(d.branding.whatsappNumber).replace(/[^0-9]/g,'') || WA_NUMBER;
        }
        setLinks();
      })
      .catch(setLinks);
  } catch(e){
    setLinks();
  }

  // Apply WA number to navbar & floating buttons
  function setLinks(){
    var cta = document.getElementById('whatsappCTA');
    if (cta && (!cta.href || cta.getAttribute('href')==='#')) {
      cta.href = 'https://wa.me/'+WA_NUMBER;
    }
    var flo = document.getElementById('waFloat');
    if (flo && (!flo.href || flo.getAttribute('href')==='#')) {
      flo.href = 'https://wa.me/'+WA_NUMBER;
    }
  }
})();
