
function removeLegacyServiceBlocks(){
  document.querySelectorAll("section").forEach(function(section){
    var text=(section.innerText||"").toLowerCase();
    if(
      text.includes("more services at ag auto tech tadley") ||
      text.includes("other services") ||
      text.includes("all services available") ||
      text.includes("our services")
    ){
      section.remove();
    }
  });
}
removeLegacyServiceBlocks();
document.addEventListener("DOMContentLoaded", removeLegacyServiceBlocks);
setTimeout(removeLegacyServiceBlocks,300);
setTimeout(removeLegacyServiceBlocks,1000);


function sendBooking(serviceName,isTyres){
  const name=document.getElementById("name").value.trim();
  const phone=document.getElementById("phone").value.trim();
  const reg=document.getElementById("reg").value.trim();
  const message=document.getElementById("message").value.trim();
  if(!name||!phone||!reg){alert("Please complete your name, phone number and vehicle registration.");return;}
  let text="BOOKING REQUEST\n"+"Service: "+serviceName+"\n"+"Name: "+name+"\n"+"Phone: "+phone+"\n"+"Reg: "+reg+"\n";
  if(isTyres){
    const tyreQuantity=document.getElementById("tyreQuantity").value;
    const tyreSize=document.getElementById("tyreSize").value.trim();
    const tyreType=document.getElementById("tyreType").value;
    const tyreRange=document.getElementById("tyreRange").value;
    if(!tyreQuantity||!tyreSize||!tyreType||!tyreRange){alert("Please complete all tyre details.");return;}
    text+="Number of tyres: "+tyreQuantity+"\n"+"Tyre size: "+tyreSize+"\n"+"Tyre type: "+tyreType+"\n"+"Tyre range: "+tyreRange+"\n";
  }
  text+="Message: "+message;
  window.open("https://wa.me/447920778706?text="+encodeURIComponent(text),"_blank");
}
document.addEventListener("DOMContentLoaded",function(){
  document.querySelectorAll("section").forEach(function(section){
    const text=(section.innerText||"").toLowerCase();
    if(text.includes("more services at ag auto tech tadley") || text.includes("other services") || text.includes("all services available")){
      section.remove();
    }
  });
});


function openBmgFromHero(event){
  if(event){ event.preventDefault(); }
  var reg = document.getElementById('heroReg') ? document.getElementById('heroReg').value.trim().replace(/\s+/g,'') : '';
  var url = 'https://bookmygarage.com/garage-detail/ag-autotech-tadley-ltdrg265fl/book/?ref=bookmygarage.com&uv=1&referrer=widget';
  if(reg){ url += '?vrm=' + encodeURIComponent(reg); }
  window.open(url, '_blank', 'noopener');
  return false;
}

function addServiceSharing() {
  const hero = document.querySelector('.service-hero');
  const actions = hero?.querySelector('.cta-row');
  const heading = hero?.querySelector('h1');
  if (!actions || !heading) return;

  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  const shareData = { title: heading.textContent.trim(), url: url.href };
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-dark share-service';
  button.textContent = 'Share this service';

  const feedback = document.createElement('p');
  feedback.className = 'share-service-feedback';
  feedback.setAttribute('role', 'status');
  feedback.hidden = true;

  const manualLink = document.createElement('input');
  manualLink.type = 'url';
  manualLink.readOnly = true;
  manualLink.value = shareData.url;
  manualLink.setAttribute('aria-label', 'Service link to copy');
  manualLink.hidden = true;

  button.addEventListener('click', async () => {
    feedback.hidden = true;
    manualLink.hidden = true;
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareData.url);
      feedback.textContent = 'Link copied ✓';
    } catch {
      feedback.textContent = 'Select and copy the service link below.';
      manualLink.hidden = false;
      manualLink.focus();
      manualLink.select();
    }
    feedback.hidden = false;
  });

  actions.append(button);
  actions.after(feedback, manualLink);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', addServiceSharing, { once: true });
} else {
  addServiceSharing();
}
