import test from 'node:test';
import assert from 'node:assert/strict';
import {addMonths, monthTotal, dueInMonth, upcoming, importCsv, exportCsv, parseMoney, monthEntries, validate} from '../src/core.js';
const item=(extra={})=>validate({id:'a',name:'Conta',priceCents:1290,category:'Casa',cycle:'monthly',start:'2026-01-01',day:31,active:true,paid:{},...extra});
test('calendário ajusta o dia 31 e respeita a primeira data',()=>{
 assert.equal(dueInMonth(item(), '2026-02').due,'2026-02-28');
 assert.equal(dueInMonth(item({start:'2026-02-28',day:1}), '2026-02'),null);
 assert.equal(dueInMonth(item({start:'2026-02-28',day:1}), '2026-03').due,'2026-03-01');
 assert.equal(dueInMonth(item({cycle:'yearly'}),'2026-02'),null);
 assert.equal(dueInMonth(item({cycle:'yearly'}),'2027-01').due,'2027-01-31');
 assert.equal(addMonths('2026-12',2),'2027-02');
});
test('total mensal considera apenas ocorrências e mantém pagamentos',()=>{
 const items=[item(),item({id:'b',cycle:'yearly',priceCents:9900,start:'2026-03-01',day:5,paid:{'2026-03':true}})];
 assert.equal(monthTotal(items,'2026-02'),1290);
 assert.equal(monthTotal(items,'2026-03'),11190);
 assert.equal(monthEntries(items,'2026-03')[0].paid,true);
});
test('próximos vencimentos respeitam 30 dias e pagamentos, inclusive virada do ano',()=>{
 const x=item({day:10,paid:{'2026-12':true}});
 assert.deepEqual(upcoming([x],'2026-12-01').map(v=>v.due),[]);
 assert.deepEqual(upcoming([x],'2026-12-20').map(v=>v.due),['2027-01-10']);
});
test('CSV aceita aspas, vírgula decimal e rejeita campos ruins sem importar parcialmente',()=>{
 const data=[item({name:'Streaming, família',note:'Plano "premium"',paid:{'2026-03':true}})];
 const restored=importCsv(exportCsv(data),()=> 'novo');
 assert.equal(restored[0].name,'Streaming, família');
 assert.equal(restored[0].note,'Plano "premium"');
 assert.equal(restored[0].priceCents,1290);
 assert.equal(restored[0].paid['2026-03'],true);
 assert.equal(parseMoney('R$ 1.234,56'),123456);
 assert.match(exportCsv([item({name:'=SOMA(1;1)'})]), /'=SOMA\(1;1\)/);
 assert.throws(()=>importCsv('nome,valor,categoria,recorrencia,inicio,dia,nota,ativo,pagamentos\nRuim,12,Outros,mensal,2026-02-30,1,,sim,'),/Linha 2/);
});
