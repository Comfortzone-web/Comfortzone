(() => {
  function iso(value){
    const text=String(value||'').trim();if(!text)return '';
    let year,month,day,match;
    if((match=text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)))[,year,month,day]=match;
    else if((match=text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/)))[,day,month,year]=match;
    else if((match=text.match(/^(\d{2})(\d{2})(\d{4})$/)))[,day,month,year]=match;
    else return null;
    const date=new Date(Date.UTC(Number(year),Number(month)-1,Number(day)));
    if(date.getUTCFullYear()!==Number(year)||date.getUTCMonth()!==Number(month)-1||date.getUTCDate()!==Number(day))return null;
    return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }
  const display=value=>{const parsed=iso(value);return parsed?parsed.split('-').reverse().join('/'):String(value||'');};
  window.paymentDateIso=iso;window.paymentDateDisplay=display;
  window.paymentDateInput=(value,attributes,locked=false)=>`<div class="payment-date-picker"><input type="date" class="payment-date-field" data-payment-date-text ${attributes} value="${iso(value)||''}" title="Enter day, month and year or choose a date" ${locked?'disabled':''}><button type="button" data-payment-calendar aria-label="Open date picker" ${locked?'disabled hidden':''}><img src="/assets/maintenance-icons/calendar.svg" alt=""></button></div>`;
  window.setPaymentDateLocked=(row,locked)=>{for(const input of row.querySelectorAll('.payment-date-field')){input.disabled=locked;const button=input.closest('.payment-date-picker').querySelector('button');button.disabled=locked;button.hidden=locked;}};
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-payment-calendar]');if(!button||button.disabled)return;
    const input=button.closest('.payment-date-picker').querySelector('input');
    input.focus();
    if(typeof input.showPicker==='function')input.showPicker();else input.click();
  });
})();
