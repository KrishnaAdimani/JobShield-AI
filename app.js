const el=id=>document.getElementById(id);
const pct=x=>(100*x).toFixed(1)+'%';
const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu)||[];
function predict(words,extra=[]){
  const counts=new Map();
  for(let i=0;i<words.length;i++){
    const names=[words[i]];
    if(i) names.push(words[i-1]+' '+words[i]);
    for(const name of names) if(terms.has(name)) counts.set(name,(counts.get(name)||0)+1);
  }
  const index=extra.length?1:0, model=report.models[index];
  let square=0,dot=0;
  for(const [term,count] of counts){
    const row=terms.get(term), w=count*row[0];
    square+=w*w;
    dot+=w*row[index+1];
  }
  if(!square) return null;
  const z=model.bias+dot/Math.sqrt(square)+extra.reduce((s,x,i)=>s+x*model.extra[i],0);
  return 1/(1+Math.exp(-z));
}
function warnings(s){
  const flags=[];
  const text=s.toLowerCase().replace(/\s+/g,' ');
  const checks=[
    [/\b(?:registration|training|processing|application|interview|joining|refundable|upfront|security) (?:fees?|deposit|payment)\b|\bpay (?:us |a |an )?(?:₹|rs\.?|inr|\$|fee|deposit|in advance)/,'Payment or deposit language. Check whether the applicant is being asked to pay.'],
    [/\b(?:otp|one.time (?:password|code)|upi pin|cvv|bank password)\b/,'Sensitive credentials mentioned. Never send a code or PIN.'],
    [/\b(?:no interview|without (?:an )?interview|guaranteed (?:job|selection)|selected without)\b/,'Selection without an interview or a guaranteed job.'],
    [/\b(?:whatsapp|telegram) only\b|only (?:via|on|through) (?:whatsapp|telegram)/,'Contact appears limited to a messaging app.'],
    [/\b(?:pay now|today only|within \d+ (?:minutes|hours)|last chance)\b/,'Time pressure. Verify the offer before acting.']
  ];
  for(const [regex,reason] of checks) if(regex.test(text)) flags.push(reason);
  return flags;
}
function list(items){
  el('flags').replaceChildren(...items.map(s=>{const li=document.createElement('li');li.textContent=s;return li}));
}
function metadata(){
  const values=['logo','profile'].map(id=>el(id).selectedIndex);
  return values.includes(0)?[]:values.map(v=>Number(v===1));
}
function reset(){
  el('mode').textContent=metadata().length?'Both details supplied. The second model will also run.':'Text-only model. Set both company details to compare models.';
  el('state').textContent='Ready to check';
  el('box').className='hero';
  el('note').textContent='Add a job description or try a sample.';
  el('score').textContent=el('error').textContent='';
  list(['Payment requests, sensitive codes and hiring pressure will appear here.']);
}
el('form').oninput=reset;
el('form').onreset=()=>setTimeout(reset,0);
el('form').onsubmit=e=>{
  e.preventDefault();
  reset();
  const ad=el('ad').value.trim(), text=el('title').value+' '+ad;
  if(!ad){el('error').textContent='Please enter a job description.';return}
  const words=tokens(text), flags=warnings(text), extra=metadata();
  const score=words.length>=15?predict(words):null;
  const alert=score!==null && score>=report.models[0].threshold;
  el('state').textContent=alert?'Model flagged this ad':flags.length?'Review warning signs':score===null?'More text needed':'Below alert threshold';
  if(alert||flags.length) el('box').classList.add('alert');
  if(score!==null){
    el('score').textContent='Text score '+score.toFixed(3)+' · Alert at '+report.models[0].threshold.toFixed(3);
    if(extra.length){
      const second=predict(words,extra);
      el('score').append(document.createElement('br'),'With company details '+second.toFixed(3)+' · '+(second>=report.models[1].threshold?'Flagged':'Below threshold'));
    }
  }
  el('note').textContent=score===null?'Include at least 15 words with relevant English job terms for a model score.':'Scores measure model signals, not verified fraud probabilities. The text model sets the main alert.';
  list(flags.length?flags:['No phrase matched the warning rules. This does not confirm authenticity.']);
  if(matchMedia('(max-width:760px)').matches) el('result').scrollIntoView({behavior:'smooth'});
};
function sample(title,ad,v){
  el('title').value=title;el('ad').value=ad;
  el('logo').selectedIndex=el('profile').selectedIndex=v;
  el('form').requestSubmit();
}
el('risk').onclick=()=>sample('Remote Data Entry Assistant','Work from home and earn weekly. No experience required. Guaranteed selection with no interview. Pay a registration fee of ₹999 today to reserve your position. Contact us on WhatsApp only.',2);
el('normal').onclick=()=>sample('Junior Data Analyst','Join our analytics team to build weekly reports and maintain SQL queries. Work with product managers to document data definitions and validate dashboard metrics. Applicants should have experience with Python, SQL and spreadsheets. Apply through our careers portal. Shortlisted candidates will complete a technical interview.',1);
const rows=report.models.map((m,i)=>'<tr><td>'+(i?'Text + company':'Text only')+'</td><td>'+m.threshold.toFixed(3)+'</td><td>'+[m.precision,m.recall,m.f1].map(pct).join('</td><td>')+'</td><td>'+m.matrix[1][1]+'</td><td>'+m.matrix[1][0]+'</td></tr>').join('');
el('stats').innerHTML='<p>EMSCAD · 17,880 ads · 866 labelled fake. Training / validation / test counts are '+report.sizes.join(' / ')+'. Identical normalized ads stay together.</p><div style="overflow:auto"><table><tr><th>Model</th><th>Cutoff</th><th>Precision</th><th>Recall</th><th>F1</th><th>Caught</th><th>Missed</th></tr>'+rows+'</table></div><p>Both models met the 80% precision target on validation and fell below it on the test set. Precision measures how many flagged ads were fake. Recall measures how many fake ads were caught.</p><small>TF-IDF and balanced logistic regression. Test metrics exclude the separate phrase rules and interface length checks. Training data dates from 2012–2014. Results may differ for current Indian recruitment messages.</small>';
reset();
