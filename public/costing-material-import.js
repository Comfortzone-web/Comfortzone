(function(root){
  function buildRows(items, margin, nextId, findPrice) {
    const rate=Math.min(.95,Math.max(0,Number(margin||0)/100));
    return items.map(item=>{
      const model=String(item.material||'').trim(),qty=Number(item.qty),cost=item.unitPrice==null||item.unitPrice===''?0:Number(item.unitPrice);
      if(!model||model.length>500||!Number.isFinite(qty)||qty<1||!Number.isFinite(cost)||cost<0)throw Error('Enter a material name, valid quantity and non-negative unit price for every row.');
      const listed=findPrice(model),fromList=listed&&Number(listed.finalPrice)===cost;
      return {id:nextId(),model,qty,listPrice:fromList?Number(listed.listPrice)||0:cost,multiplier:fromList?Number(listed.multiplier)||1:1,
        costPrice:fromList?Number(listed.costPrice)||Number(listed.listPrice)*(Number(listed.multiplier)||1)||0:cost,
        finalPrice:cost,increasedFinalPrice:cost,sellingPrice:cost/(1-rate),priceSource:fromList?'Price List':'Imported'};
    });
  }

  function findPrice(material, prices=[]) {
    const key=value=>String(value||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
    const wanted=key(material);
    if(!wanted)return null;
    const exact=prices.filter(price=>key(price.model)===wanted);
    if(exact.length===1)return exact[0];
    if(exact.length>1)return null;
    const pairs=prices.filter(price=>{const parts=String(price.model||'').split(/\s+-\s+|\s*\/\s*|\s*\+\s*/);return parts.length===2&&parts.some(part=>key(part)===wanted);});
    if(pairs.length===1){
      const price=pairs[0],half=value=>Math.round((Number(value)||0)*100/2)/100;
      return {...price,model:material,listPrice:half(price.listPrice),costPrice:half(price.costPrice),finalPrice:half(price.finalPrice)};
    }
    const family=/^FWW\d+(?:VF|VA|TF|TA)/.exec(wanted)?.[0];
    const familyPrices=family?prices.filter(price=>key(price.model)===family):[];
    return familyPrices.length===1?familyPrices[0]:null;
  }

  const jobs=new Map(),pickers=new Map();
  function isBusy(userId,sheetId){return [...jobs.values()].some(job=>job.userId===userId&&(!sheetId||job.sheetId===sheetId));}
  function open(options) {
    const key=options.userId+':'+options.sheetId;
    if(jobs.has(key)||pickers.has(key))return;
    const input=document.createElement('input');
    input.type='file';input.id='costingMaterialFile';input.accept='.pdf,.png,.jpg,.jpeg,.xlsx,.csv';input.hidden=true;
    document.body.appendChild(input);pickers.set(key,input);
    const cleanup=()=>{input.remove();if(pickers.get(key)===input)pickers.delete(key);};
    input.addEventListener('cancel',cleanup,{once:true});
    input.addEventListener('change',async()=>{
      const file=input.files?.[0];cleanup();if(!file)return;
      if(file.size>15*1024*1024){options.onError('Choose a file under 15 MB.');return;}
      const job={userId:options.userId,sheetId:options.sheetId,controller:new AbortController()};
      jobs.set(key,job);options.onBusyChange();
      const timeout=setTimeout(()=>job.controller.abort(),120000);
      try{
        const form=new FormData();form.append('file',file);
        const result=await options.api('/api/costing/import',{method:'POST',body:form,signal:job.controller.signal});
        if(!options.isCurrentUser())return;
        const items=(result.items||[]).map(item=>{const price=options.findPrice(item.material);return {...item,unitPrice:price?price.finalPrice:item.unitPrice};});
        if(!items.length)throw Error('No material rows were recognized. Try a clearer file.');
        options.apply(items);
        const missing=items.filter(item=>item.unitPrice==null||item.unitPrice==='').length;
        options.onSuccess(items.length,missing,result.notes||'');
      }catch(error){
        if(options.isCurrentUser())options.onError(error.name==='AbortError'?'The import took too long. Please try again.':error.message||'The material list could not be read. Please try again.');
      }finally{
        clearTimeout(timeout);if(jobs.get(key)===job)jobs.delete(key);
        if(options.isCurrentUser())options.onBusyChange();
      }
    },{once:true});
    input.click();
  }
  const api={open,buildRows,findPrice,isBusy};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CostingMaterialImport=api;
})(typeof window==='undefined'?globalThis:window);
