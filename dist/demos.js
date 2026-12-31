'use strict';

// Browser-side checks for the fixed sample with all values in integer paise.
function cleanSales(sample, requireCustomer){
  const seen=new Set(), orders=new Set(), excluded=[];
  const salesByStore=Object.fromEntries(Object.values(sample.stores).map(name=>[name,0]));
  let rows=0,revenue=0,units=0;
  sample.rows.forEach((row,index)=>{
    const [receipt,shop,product,buyer,qty,unit,discount,amount]=row;
    const signature=JSON.stringify(row);
    let issue='';
    if(seen.has(signature)) issue='Duplicate sales line';
    else if(!sample.stores[shop]) issue='Unknown store '+shop;
    else if(!sample.products.includes(product)) issue='Unknown product '+product;
    else if(!buyer && requireCustomer) issue='Missing customer ID';
    else if(buyer && !sample.customers.includes(buyer)) issue='Invalid customer ID';
    else if(qty<1) issue='Quantity must be positive';
    else if(qty*unit-discount!==amount) issue='Incorrect amount. Expected ₹'+((qty*unit-discount)/100).toFixed(2)+'.';
    seen.add(signature);
    if(issue){excluded.push([index+2,issue]);return}
    rows++;revenue+=amount;units+=qty;
    orders.add(receipt);
    salesByStore[sample.stores[shop]]+=amount;
  });
  return {revenue,units,orders:orders.size,rows,salesByStore,excluded};
}
function vectorize(headline) {
  const stop=new Set('a an the this that these those he she it of at to for from by as and or in on is was are with be were has have'.split(' '));
  const counts=new Map();
  for (const token of headline.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)||[]) {
    if (!stop.has(token)) counts.set(token,(counts.get(token)||0)+1);
  }
  return [...counts].sort(([a],[b])=>a.localeCompare(b));
}
const peers=[
  ['Riya Desai','Design','Python'],['Om Rao','SQL','Python'],['Aditya Shah','Python','Design'],
  ['Kavya Sen','Video editing','SQL'],['Meera Patil','SQL','Design'],['Kabir Naik','Python','SQL'],
  ['Tara Shah','Design','Video editing'],['Arya Kamat','Design','Python'],['Nikhil Kale','Video editing','Python'],
  ['Diya Kapoor','Video editing','Design'],['Aisha Roy','SQL','Video editing'],['Ved Singh','Design','SQL']
];
function pair(teach,learn){
  return peers.filter(([,offer,need])=>offer===learn && need===teach);
}

(() => {
  const $=s=>document.querySelector(s);
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const rupee=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0,minimumFractionDigits:0});
  const cash=paise=>rupee.format(paise/100);
  function renderSales(){
    const data=cleanSales(retailSample,$('input[value="strict"]').checked);
    const strip=el('div',null,'facts');
    for(const [label,value] of [['Revenue',cash(data.revenue)],['Orders',data.orders],['Units',data.units],['Valid lines',data.rows]]){
      const stat=el('span',label);stat.append(el('b',value));strip.append(stat);
    }
    $('#rollup').replaceChildren(strip);
    const stores=Object.entries(data.salesByStore).sort((a,b)=>b[1]-a[1]);
    const bars=stores.map(([store,sales])=>{
      const line=el('div',store),bar=el('i');
      bar.style.width=(100*sales/stores[0][1])+'%';
      line.append(bar,el('span',cash(sales)));return line;
    });
    $('#by-store').replaceChildren(...bars);
    $('#bad-label').textContent='Inspect '+data.excluded.length+' excluded lines';
    $('#bad').replaceChildren(...data.excluded.map(([idx,reason])=>{
      const line=el('p');line.append(el('b','Line '+idx),el('span',reason));return line;
    }));
  }
  $('.rules').addEventListener('change',renderSales);
  renderSales();
  function renderText(){
    const tokens=vectorize($('#article').value);
    const target=$('#analysis');
    if(!tokens.length){target.replaceChildren(el('p','Enter a few words that describe the story.'));return}
    const terms=el('div',null,'terms');
    for(const [term,count] of tokens){
      const word=el('span',term);word.append(el('b',count));terms.append(word);
    }
    const vector=el('code','['+tokens.map(([,count])=>count).join(', ')+']');
    vector.style.overflowWrap='anywhere';
    target.replaceChildren(el('h3','Word counts'),terms,el('h3','Feature vector'),vector);
  }
  $('#article').addEventListener('input',renderText);
  renderText();
  const teach=$('#teach'),learn=$('#learn');
  for(const skill of ['Python','Design','SQL','Video editing']){
    teach.add(new Option(skill,skill));learn.add(new Option(skill,skill));
  }
  learn.value='Design';
  function renderMatches(){
    const list=$('#matches'),a=teach.value,b=learn.value;
    const matches=pair(a,b);
    if(a===b){list.replaceChildren(el('p','Pick a different skill to learn so you can exchange lessons.'));return}
    if(!matches.length){
      list.replaceChildren(el('h3','No reciprocal match yet'),el('p','No one in the sample group teaches '+b+' and wants to learn '+a+'.'));
      const option=peers.find(([,offer,need])=>need===a);
      if(option){
        const alt=el('button','Try learning '+option[1]);
        alt.addEventListener('click',()=>{learn.value=option[1];renderMatches();learn.focus()});
        list.append(alt);
      }
      return;
    }
    list.replaceChildren(el('h3',matches.length===1?'1 match':matches.length+' matches'));
    for(const [name,offer,need] of matches){
      const card=el('div'),person=el('p');
      person.append(el('b',name),'Teaches '+offer+' and wants to learn '+need+'.');
      const avatar=el('span',name.split(' ').map(w=>w[0]).join(''),'initials');
      avatar.setAttribute('aria-hidden','true');card.append(avatar,person);list.append(card);
    }
  }
  teach.addEventListener('change',renderMatches);learn.addEventListener('change',renderMatches);
  renderMatches();
  for(const button of document.querySelectorAll('[data-demo]')){
    const popup=document.getElementById(button.dataset.demo);
    button.addEventListener('click',()=>{popup.showModal();popup.scrollTop=0});
    popup.addEventListener('click',e=>{
      if(e.target!==popup)return;
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close();
    });
    popup.addEventListener('close',()=>button.focus({preventScroll:true}));
  }
})();
