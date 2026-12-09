export const CATEGORIES = ['Streaming', 'Software', 'Casa', 'Saúde', 'Educação', 'Outros'];
export const STORAGE_KEY = 'pulso:v1';
const pad = n => String(n).padStart(2, '0');
export const monthKey = (y, m) => `${y}-${pad(m + 1)}`;
export const parseMonth = key => { const [y, m] = key.split('-').map(Number); return { y, m: m - 1 }; };
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const isoDate = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const asDate = str => { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); };
export const addMonths = (key, delta) => { const {y,m} = parseMonth(key); const d = new Date(y, m + delta, 1); return monthKey(d.getFullYear(), d.getMonth()); };
export const currency = cents => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(cents / 100);
export function parseMoney(value) {
  let text = String(value).trim().replace(/\s|R\$/g, '');
  if (!text) throw new Error('Informe um valor válido.');
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  if (!/^(?:\d{1,9})(?:\.\d{1,2})?$/.test(text)) throw new Error('Use um valor positivo com até duas casas decimais.');
  const [whole, decimal=''] = text.split('.');
  const cents = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('O valor deve ser maior que zero.');
  return cents;
}
export function validate(item) {
  const name = String(item.name ?? '').trim();
  const priceCents = Number(item.priceCents);
  const start = String(item.start ?? '');
  const day = Number(item.day);
  const cycle = item.cycle;
  if (!name || name.length > 80) throw new Error('O nome deve ter entre 1 e 80 caracteres.');
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0 || priceCents > 99999999999) throw new Error('Valor inválido.');
  if (!['monthly','yearly'].includes(cycle)) throw new Error('Recorrência inválida.');
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('Dia deve estar entre 1 e 31.');
  const dt = asDate(start);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || Number.isNaN(dt.getTime()) || isoDate(dt.getFullYear(),dt.getMonth(),dt.getDate()) !== start) throw new Error('Data inicial inválida.');
  return {...item, name, priceCents, start, day, cycle, category:CATEGORIES.includes(item.category) ? item.category : 'Outros', active:item.active !== false, note:String(item.note ?? '').slice(0,300), paid:typeof item.paid === 'object' && item.paid && !Array.isArray(item.paid) ? item.paid : {}};
}
export function dueInMonth(item, key) {
  if (!item.active || key < item.start.slice(0,7)) return null;
  const {y,m} = parseMonth(key);
  const {y:sy,m:sm} = parseMonth(item.start.slice(0,7));
  const offset = (y-sy)*12 + m-sm;
  if (offset < 0 || (item.cycle === 'yearly' && offset % 12 !== 0)) return null;
  const due = isoDate(y, m, Math.min(item.day, daysInMonth(y,m)));
  if (due < item.start) return null;
  return {item, due, key, paid: Boolean(item.paid?.[key])};
}
export function monthEntries(items,key) { return items.map(i => dueInMonth(i,key)).filter(Boolean).sort((a,b) => a.due.localeCompare(b.due) || a.item.name.localeCompare(b.item.name)); }
export function monthTotal(items,key) { return monthEntries(items,key).reduce((sum,x)=>sum+x.item.priceCents,0); }
export function monthlyAverage(items) { return items.filter(x=>x.active).reduce((sum,x)=>sum+x.item.priceCents/(x.cycle==='yearly'?12:1),0); }
export function upcoming(items, today, limit=30) {
  const current=asDate(today); const max=new Date(current.getFullYear(), current.getMonth(),current.getDate()+limit);
  const keys=[0,1,2].map(n=>addMonths(monthKey(current.getFullYear(), current.getMonth()),n));
  return keys.flatMap(k=>monthEntries(items,k)).filter(x=>{const d=asDate(x.due);return !x.paid && d>=current && d<=max;}).sort((a,b)=>a.due.localeCompare(b.due));
}
export function csvParse(text) {
  const rows=[]; let row=[], field='', quoted=false;
  const input=text.replace(/^\uFEFF/,'');
  for (let i=0;i<input.length;i++) { const c=input[i];
    if (quoted) { if(c==='"' && input[i+1]==='"') {field+='"';i++;} else if(c==='"') quoted=false; else field+=c; }
    else if(c==='"') {if(field) throw new Error('CSV inválido.'); quoted=true;}
    else if(c===',') {row.push(field);field='';}
    else if(c==='\n') {row.push(field); if(row.some(Boolean)) rows.push(row); row=[];field='';}
    else if(c!=='\r') field+=c;
  }
  if(quoted) throw new Error('CSV incompleto.');
  row.push(field);if(row.some(Boolean))rows.push(row);
  return rows;
}
const HEAD=['nome','valor','categoria','recorrencia','inicio','dia','nota','ativo','pagamentos'];
const quote = value => { const raw=String(value ?? ''); const s=/^[\s]*[=+@-]/.test(raw) ? "'"+raw : raw; return /[",\n\r]/.test(s) ? '"'+s.replaceAll('"','""')+'"' : s; };
export function exportCsv(items) {
  const rows=[HEAD,...items.map(i=>[i.name,(i.priceCents/100).toFixed(2).replace('.',','),i.category,i.cycle==='monthly'?'mensal':'anual',i.start,i.day,i.note,i.active?'sim':'não',Object.keys(i.paid||{}).filter(key=>i.paid[key]).sort().join(';')])];
  return '\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
}
export function importCsv(text, id = () => crypto.randomUUID()) {
  const rows=csvParse(text); if(!rows.length || rows[0].map(x=>x.trim().toLowerCase()).join('|')!==HEAD.join('|')) throw new Error('Cabeçalho CSV incompatível. Use um arquivo exportado pelo Pulso.');
  if(rows.length>501) throw new Error('Importe até 500 registros por vez.');
  return rows.slice(1).map((row,index)=>{
    if(row.length!==9) throw new Error(`Linha ${index+2}: colunas inválidas.`);
    try {const months=row[8]?row[8].split(';'):[];if(months.some(key=>!/^\d{4}-(0[1-9]|1[0-2])$/.test(key)))throw new Error('Histórico de pagamentos inválido.');return validate({id:id(),name:row[0],priceCents:parseMoney(row[1]),category:row[2],cycle:row[3].trim().toLowerCase()==='mensal'?'monthly':row[3].trim().toLowerCase()==='anual'?'yearly':row[3],start:row[4],day:Number(row[5]),note:row[6],active:row[7].trim().toLowerCase()!=='não',paid:Object.fromEntries(months.map(key=>[key,true]))});}
    catch(e){throw new Error(`Linha ${index+2}: ${e.message}`);}
  });
}
export function load(storage) {
  try { const data=JSON.parse(storage.getItem(STORAGE_KEY) || '[]'); if(!Array.isArray(data)) return []; return data.map(validate).filter(x=>typeof x.id==='string'); }
  catch { return []; }
}
export function save(storage,items) {storage.setItem(STORAGE_KEY, JSON.stringify(items));}
