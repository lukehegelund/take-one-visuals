/* The public form can submit a request only. Never put contact data in analytics or URLs. */
(() => {
  const form = document.querySelector('#date-request');
  if (!form) return;
  const send = form.querySelector('button');
  const message = document.getElementById('request-status');
  const fields = form.elements;
  const date = fields.namedItem('day_of');
  const flexible = fields.namedItem('flexible');
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(new Date());
  date.min = today;
  function setDateMode(){
    date.disabled = flexible.checked;
    date.required = !flexible.checked;
  }
  flexible.addEventListener('change',setDateMode);
  setDateMode();
  form.addEventListener('input',e=>e.target.setCustomValidity?.(''));
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(send.disabled)return;
    const value = name=>fields.namedItem(name).value.trim();
    if (!value('person')) {
      fields.namedItem('person').setCustomValidity('Please add your name.');
      return form.reportValidity();
    }
    const data = {person:value('person'),reply:value('reply'),day_of:flexible.checked?'':date.value,
      place:value('place'),entry:form.dataset.page,company:value('company')};
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),14000);
    send.disabled = true;
    send.textContent = 'Sending…';
    message.textContent = '';
    form.querySelector('fieldset').disabled = true;
    try {
      const response = await fetch('https://kxsuzgpnvtepsyhkezin.supabase.co/functions/v1/tov-inquiry',{
        method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,
        headers:{'Content-Type':'application/json',apikey:'sb_publishable_zaGdbtHtVWyqYKcqACaRBQ_5oevEq_y'},
        body:JSON.stringify(data)
      });
      if (!response.ok || (await response.json()).ok!==true) throw Error();
      form.reset();
      form.hidden = true;
      document.querySelector('#inquire h2').textContent='Thanks for reaching out!';
      document.querySelector('#inquire .request-intro').hidden=true;
      message.textContent = "I received your inquiry. I’ll email you within two days about availability. Your date isn’t reserved yet.";
      message.focus();
    } catch {
      form.querySelector('fieldset').disabled = false;
      send.disabled = false;
      send.textContent = 'Ask Luke about availability';
      message.textContent = 'I couldn’t confirm receipt. Please check the details and try again, or email me below.';
      message.focus();
    } finally {clearTimeout(timeout);}
  });
  form.hidden = false;
})();
