export const DAY='2026-12-24';
export const PRODUCTS=[
 {id:'MS-0101',name:'Caixa kraft P',category:'Embalagens',base:80,min:25,cost:4.8,location:'A-01'},
 {id:'MS-0102',name:'Rolo de etiquetas',category:'Suprimentos',base:27,min:15,cost:18,location:'A-02'},
 {id:'MS-0103',name:'Fita gomada',category:'Embalagens',base:14,min:20,cost:12.9,location:'A-03'},
 {id:'MS-0201',name:'Luva de manuseio',category:'Proteção',base:36,min:12,cost:9.5,location:'B-01'},
 {id:'MS-0202',name:'Protetor de canto',category:'Proteção',base:60,min:30,cost:2.2,location:'B-02'},
 {id:'MS-0301',name:'Organizador modular',category:'Organização',base:18,min:8,cost:39,location:'C-01'},
 {id:'MS-0302',name:'Divisória plástica',category:'Organização',base:9,min:10,cost:15.5,location:'C-02'},
 {id:'MS-0401',name:'Envelope acolchoado',category:'Embalagens',base:48,min:20,cost:3.6,location:'A-04'}
];
export const EXTRA=[
 {id:'MS-0402',name:'Bolsa reutilizável',category:'Embalagens',base:0,min:10,cost:8.9,location:'A-05'},
 {id:'MS-0501',name:'Selo de segurança',category:'Suprimentos',base:0,min:15,cost:1.8,location:'D-01'},
 {id:'MS-0502',name:'Bandeja de peças',category:'Organização',base:0,min:5,cost:26,location:'D-02'}
];
export const CATALOG=[...PRODUCTS,...EXTRA];
const M=(id,product,type,qty,date,reason)=>({id,product,type,qty,date,reason});
const INITIAL=[
 M('MOV-001','MS-0101','entrada',24,'2026-11-09','Reposição'),
 M('MOV-002','MS-0201','saida',7,'2026-11-12','Consumo'),
 M('MOV-003','MS-0401','saida',14,'2026-11-18','Expedição'),
 M('MOV-004','MS-0102','entrada',15,'2026-11-26','Reposição'),
 M('MOV-005','MS-0101','saida',36,'2026-12-02','Expedição'),
 M('MOV-006','MS-0202','entrada',20,'2026-12-06','Reposição'),
 M('MOV-007','MS-0103','saida',8,'2026-12-08','Consumo'),
 M('MOV-008','MS-0302','saida',3,'2026-12-10','Consumo'),
 M('MOV-009','MS-0301','entrada',4,'2026-12-14','Reposição'),
 M('MOV-010','MS-0102','saida',22,'2026-12-17','Expedição'),
 M('MOV-011','MS-0401','entrada',12,'2026-12-19','Devolução'),
 M('MOV-012','MS-0202','saida',19,'2026-12-21','Expedição')
];
export const REASONS={entrada:['Reposição','Devolução','Ajuste positivo'],saida:['Expedição','Consumo','Ajuste negativo']};
export const fresh=()=>({products:PRODUCTS.map(p=>p.id),movements:INITIAL.map(m=>({...m}))});
export const productInfo=id=>CATALOG.find(p=>p.id===id);
export const balance=(state,id)=> (productInfo(id)?.base||0)+state.movements.filter(m=>m.product===id).reduce((sum,m)=>sum+(m.type==='entrada'?m.qty:-m.qty),0);
export const rows=state=>state.products.map(id=>{const p=productInfo(id);const qty=balance(state,id);return {...p,qty,value:qty*p.cost,status:qty===0?'Sem saldo':qty<p.min?'Baixo':'Regular'}});
export const stats=state=>{const r=rows(state);return {items:r.length,units:r.reduce((s,p)=>s+p.qty,0),value:r.reduce((s,p)=>s+p.value,0),low:r.filter(p=>p.qty<p.min).length}};
export const addProduct=(state,id)=>{
 if(!EXTRA.some(p=>p.id===id)||state.products.includes(id)) return {error:'Escolha um item de catálogo ainda não cadastrado.'};
 return {state:{...state,products:[...state.products,id]}};
};
export function move(state,product,type,qty,reason,date=DAY){
 if(state.movements.length>=5000)return {error:'Limite local do cenário atingido. Restaure o cenário para continuar.'};
 if(!state.products.includes(product))return {error:'Selecione um produto válido.'};
 if(!Object.hasOwn(REASONS,type)||!REASONS[type].includes(reason))return {error:'Selecione um motivo válido.'};
 if(!Number.isSafeInteger(qty)||qty<1||qty>10000)return {error:'Informe quantidade inteira entre 1 e 10.000.'};
 if(date!==DAY)return {error:'A operação deve usar a data do cenário demonstrativo.'};
 if(type==='saida'&&qty>balance(state,product))return {error:'Saldo insuficiente para esta saída.'};
 const id='MOV-'+String(state.movements.length+1).padStart(3,'0');
 return {state:{...state,movements:[...state.movements,M(id,product,type,qty,date,reason)]},id};
}
export function report(state,month){
 const list=state.movements.filter(m=>m.date.startsWith(month+'-'));
 const entry=list.filter(m=>m.type==='entrada').reduce((s,m)=>s+m.qty,0);
 const exit=list.filter(m=>m.type==='saida').reduce((s,m)=>s+m.qty,0);
 const categories=[...new Set(CATALOG.map(p=>p.category))].map(name=>({name,in:list.filter(m=>m.type==='entrada'&&productInfo(m.product).category===name).reduce((s,m)=>s+m.qty,0),out:list.filter(m=>m.type==='saida'&&productInfo(m.product).category===name).reduce((s,m)=>s+m.qty,0)}));
 return {list,entry,exit,net:entry-exit,categories};
}
export function csv(state,month){
 const header='Movimento;Data;SKU;Produto;Tipo;Quantidade;Motivo';
 const lines=report(state,month).list.map(m=>[m.id,m.date,m.product,productInfo(m.product).name,m.type,m.qty,m.reason].join(';'));
 return [header,...lines].join('\n')+'\n';
}
export function loadState(raw){
 try {
   const p=JSON.parse(raw);
   if(!p||!Array.isArray(p.products)||!Array.isArray(p.movements))return fresh();
   let s=fresh();
   if(p.products.length>CATALOG.length||p.movements.length<INITIAL.length||p.movements.length>5000)return s;
   if(!PRODUCTS.every(x=>p.products.includes(x.id))||new Set(p.products).size!==p.products.length)return s;
   for(const id of p.products){if(!s.products.includes(id)){const a=addProduct(s,id);if(a.error)return fresh();s=a.state;}}
   if(INITIAL.some((m,i)=>Object.keys(m).some(key=>p.movements[i]?.[key]!==m[key])))return fresh();
   for(const m of p.movements.slice(INITIAL.length)){
      if(!m||m.date!==DAY)return fresh();
      const a=move(s,m.product,m.type,m.qty,m.reason,m.date);if(a.error||a.id!==m.id)return fresh();s=a.state;
   }
   return s;
 }catch{return fresh();}
}
