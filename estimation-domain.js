'use strict';
const { randomUUID: id } = require('crypto');
const defaults = ['Duct Work','Air Outlets','Volume Control Dampers','Fire Dampers','Non-Return Dampers','Motorised Smoke Fire Dampers','Louvers','Sound Attenuators','Refrigerant Pipes & Insulation','Fans','AC Units','FAHU'];
const statuses = ['Draft','Under Review','Submitted','Won','Lost'];
const fail = (message,status=400) => { throw Object.assign(new Error(message),{status}); };
const text = v => String(v??'').trim().slice(0,500);
const round = n => Math.round((n+Number.EPSILON)*100)/100;
function number(v,nullable=false){if(nullable&&(v===''||v==null))return null;const n=Number(v);if(!Number.isFinite(n)||n<0||n>1e10)fail('Enter a valid non-negative number.');return n;}
const key = v => text(v).toLowerCase().replace(/\s+/g,' ');
const admin = u => key(u?.role)==='admin';
const allowed = u => admin(u)||['mts','poonly'].includes(key(u?.role));
const visible = (u,e) => admin(u)||e.engineerIds.includes(u.id);
function categories(values){if(!Array.isArray(values)||values.length>200)fail('Invalid categories.');const seen=new Set(),itemIds=new Set();return values.map(c=>{const cid=text(c.id)||id();if(seen.has(cid))fail('Duplicate category ID.');seen.add(cid);if(!text(c.name))fail('Category name is required.');if(!Array.isArray(c.items)||c.items.length>5000)fail('Invalid items.');return {id:cid,name:text(c.name),items:c.items.map(r=>{const rid=text(r.id)||id();if(itemIds.has(rid))fail('Duplicate item ID.');itemIds.add(rid);return {id:rid,description:text(r.description),unit:text(r.unit),qty:number(r.qty),supplyRate:number(r.supplyRate,true),installRate:number(r.installRate,true),priceId:text(r.priceId)};})};});}
function totals(cs){let supply=0,installation=0,missing=0;for(const c of cs)for(const r of c.items){if(r.supplyRate==null||r.installRate==null)missing++;supply+=round(r.qty*(r.supplyRate??0));installation+=round(r.qty*(r.installRate??0));}return {supply:round(supply),installation:round(installation),total:round(supply+installation),missing};}
function metadata(b,users,u,creating=false){const engineers=[...new Set((b.engineerIds||[]).map(String))];if(creating&&!admin(u)&&!engineers.includes(u.id))engineers.push(u.id);if(!engineers.length)fail('Tag at least one engineer.');if(engineers.some(x=>!users.some(v=>v.id===x&&v.active!==false&&allowed(v))))fail('Select active MTS or Admin engineers.');if(!text(b.customer)||!text(b.project)||!text(b.location))fail('Customer, project and location are required.');if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date).toISOString().slice(0,10)!==b.date)fail('A valid date is required.');return {customer:text(b.customer),project:text(b.project),location:text(b.location),consultant:text(b.consultant),engineerIds:engineers,date:b.date};}
function price(b){if(!text(b.description)||!text(b.category)||!text(b.unit))fail('Category, description and unit are required.');return {id:text(b.id)||id(),description:text(b.description),category:text(b.category),unit:text(b.unit),supplier:text(b.supplier),supplyRate:number(b.supplyRate,true),installRate:number(b.installRate,true),updatedAt:new Date().toISOString()};}
function duplicateKey(p){return [p.category,p.description,p.unit,p.supplier].map(key).join('|');}
module.exports={id,defaults,statuses,fail,text,round,number,key,admin,allowed,visible,categories,totals,metadata,price,duplicateKey};
