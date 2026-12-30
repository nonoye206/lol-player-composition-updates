const $ = id => document.getElementById(id)
const icons = [
'M6 12l6-6 6 6M6 18l6-6 6 6','M6 6l6 6 6-6M6 12l6 6 6-6','M5 9h14M5 15h14',
'M3 3v17h18M6 13l5-5 4 4 6-7','M12 2l9 5v7l-9 8-9-8V7zM8 11l3 3 5-6',
'M4 12h16m-6-6 6 6-6 6']
const icon = i => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'
const labels=['加强','削弱','保持不变']
const pct=x=>x.toFixed(2)+'%'
const sign=x=>(x>0?'+':'')+x.toFixed(2)
const diff=x=>'<span class="'+(x<0?'down':'up')+'">'+sign(x)+'</span>'
const patch=$('patch'),champ=$('champ')
const patches=[...new Set(events.map(e=>e.patch))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
for(const p of patches)patch.add(new Option(p,p))
let current,first,second,choice,phase
const featured=[['Yone','26.3','Q 技能加强'],['Smolder','26.1','暴击收益调整'],['Vayne','26.17','攻速调整']].map(([name,p,title])=>{
 const e=events.find(x=>x.name===name&&x.patch===p)
 const card=document.createElement('button')
 card.className='case '+name
 card.innerHTML=`<img alt="" src="${window.gallery?.[name]||'art/'+name+'.jpg'}"><span class="tag">PATCH ${p}</span><b>${e.zh}</b><span>${title}</span><span class="rates">${pct(e.pre.raw)} → ${diffRate(e)}</span>`
 card.onclick=()=>{if(current!==e)load(e)}
 $('featured').append(card)
 return {e,card}
})
function diffRate(e){
 return `<span class="${e.post.raw<e.pre.raw?'down':'up'}">${pct(e.post.raw)}</span>`
}
function load(e){
 const selected=featured.some(item=>item.e===e)
 for(const item of featured)item.card.setAttribute('aria-pressed',item.e===e)
 $('hero').classList.toggle('compact',selected)
 current=e
 patch.value=e.patch
 champ.replaceChildren(...events.filter(x=>x.patch===e.patch).map(x=>new Option(x.zh,x.name)))
 champ.value=e.name
 $('hero').innerHTML=`<img class="${e.name.toLowerCase()}" src="${window.gallery?.[e.name] || `art/${e.name}.jpg`}" alt=""><div class="tag">PATCH ${e.patch}</div><h1>${e.zh}<span>${e.name.toUpperCase()}</span></h1><div class="note">${e.note}</div><a href="${e.url}" target="_blank" rel="noopener">官方更新说明 ↗</a>`
 first=second=undefined
 render(0)
}
patch.onchange=()=>load(events.find(x=>x.patch===patch.value&&x.name===champ.value)||events.find(x=>x.patch===patch.value))
champ.onchange=()=>load(events.find(x=>x.patch===patch.value&&x.name===champ.value))
$('random').onclick=()=>next()
function next(e){
 const others=events.filter(x=>x!==current)
 load(e||others[Math.floor(Math.random()*others.length)])
 window.scrollTo(0,0)
}
function chart({pre:a,post:b,patch,prev}){
 const d=b.raw-a.raw,color=d<0?'#ff8284':'#59dfc2'
 const unit=Math.max(5,Math.ceil(Math.abs(d)/12)*5)
 const low=Math.max(0,Math.min(100-unit*4,Math.floor((a.raw+b.raw)/2/unit+.5)*unit-unit*2))
 const y=v=>203-(v-low)*36/unit
 const l=y(a.raw),r=y(b.raw)
 return `<article><div class="row"><h2>${icon(3)}原始胜率</h2><div class="delta">${diff(d)} <span class="sub">个百分点</span></div></div>
 <p>北美服 · 单双排 · 相邻版本对比</p>
 <svg class="chart" viewBox="0 0 560 275" role="img" aria-label="更新前 ${pct(a.raw)}，${a.n} 场，更新后 ${pct(b.raw)}，${b.n} 场">
 <defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity=".015"/></linearGradient></defs>
 ${Array.from({length:5},(_,i)=>`<path d="M55 ${203-i*36}H550" stroke="#344557" stroke-dasharray="4 5"/><text x="0" y="${208-i*36}" fill="#95aabc" font-size="15">${low+i*unit}%</text>`).join('')}
 <path d="M136 203V${l}L458 ${r}V203Z" fill="url(#fade)"/>
 <path d="M136 ${l}L458 ${r}" stroke="${color}" stroke-width="3"/>
 ${[a,b].map((v,i)=>`<g transform="translate(${i?458:136},0)" text-anchor="middle" fill="${i?color:'#f0f7ff'}"><circle cy="${y(v.raw)}" r="13" opacity=".14"/><circle cy="${y(v.raw)}" r="6" stroke="#101a28" stroke-width="2"/><text y="${y(v.raw)-19}" font-weight="700" font-size="29">${pct(v.raw)}</text><text y="235" fill="#d4e1ec" font-size="17">${i?'更新后':'更新前'} · ${i?patch:prev}</text><text y="260" fill="#98acbd" font-size="15">${v.n} 场 / ${v.wins} 胜</text></g>`).join('')}</svg></article>`
}
function vote(){
 return `<article><h2>${icon(4)}${phase?'你会改变判断吗？':'下一版本，你会怎么调？'}</h2>
 <p>${phase?'初次判断为「'+labels[first]+'」。结合新证据再次选择。':current.name==='Yone'&&current.patch==='26.3'?'加强后胜率反而下降，这次调整失败了吗？':'仅根据原始胜率，做出你的初次判断。'}</p>
 ${labels.map((v,i)=>`<button class="option" aria-pressed="false" onclick="pick(${i})">${icon(i)}${v}</button>`).join('')}
 <button id="submit" class="submit" disabled onclick="submitVote()">${phase?'查看决策复盘':'确认判断，揭示数据'}${icon(5)}</button></article>`
}
function pick(i){
 choice=i
 document.querySelectorAll('.option').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
 $('submit').disabled=false
}
function submitVote(){
 if(choice===undefined)return
 if(!phase)first=choice
 else second=choice
 render(phase+1)
 $('steps').scrollIntoView({block:'start'})
}
function composition({pre,post}){
 const colors=['#55cec1','#708ff2','#dcb879','#bc8fe0','#ee8893']
 function block(title,offset,names){
 return '<h3>'+title+'</h3>'+[pre,post].map((v,j)=>{
 const arr=v.counts.slice(offset,offset+names.length)
 return `<div class="row sub">${j?'更新后':'更新前'}<div class="bar">${arr.map((c,i)=>`<i style="background:${colors[i]};width:${100*c/v.users}%"></i>`).join('')}</div>${v.users} 人</div>
 <div class="legend">${arr.map((c,i)=>`<span><b style="background:${colors[i]}"></b>${names[i]} ${(c*100/v.users).toFixed(1)}%</span>`).join('')}</div>`
 }).join('')
 }
 return `<article class="section"><h2>谁在使用${current.zh}？</h2>
 ${block('英雄熟练度',0,['新使用者','有过尝试','熟练玩家'])}
 <p>按近 100 场中的使用次数分组，分别为 0 场、1–4 场和至少 5 场。新使用者可能在更早的比赛中用过该英雄。</p>
 ${block('段位',3,['黄金','铂金','翡翠','钻石','大师及以上'])}
 ${block('主位置',8,['上路','打野','中路','下路','辅助'])}
 </article>`
}
function evidence({pre:a,post:b}){
 const d=b.raw-a.raw,s=b.std-a.std,c=d-s
 const delta=100*(b.counts[0]/b.users-a.counts[0]/a.users)
 return `<article><h2>${icon(3)}固定玩家构成后</h2>
 <div class="stats sub"><span>胜率口径</span><span>更新前</span><span>更新后</span><span>变化¹</span></div>
 ${['raw','std'].map((k,i)=>`<div class="stats"><span>${i?'标准化':'原始'}</span><span>${pct(a[k])}</span><span>${pct(b[k])}</span>${diff(b[k]-a[k])}</div>`).join('')}
 <p>¹ 单位为百分点，按未四舍五入的数据计算。</p>
 <h3>玩家构成让原始变化${c>=0?'偏高':'偏低'}了约 ${Math.abs(c).toFixed(2)} 个百分点</h3>
 <p>新使用者占比变化为 ${sign(delta)} 个百分点。把熟练度、段位和主位置的联合分布固定在更新前，胜率变化从 ${sign(d)} 变为 ${sign(s)} 个百分点。<strong>${d*s<0?'变化方向发生反转。':d*s>0?'变化方向一致。':'其中一个口径未见变化。'}</strong>差异来自模型联合调整，无法单独归因于新玩家。</p></article>`
}
function review({pre:a,post:b}){
 const s=b.std-a.std,all=b.all-a.all
 const other=featured[(featured.findIndex(item=>item.e===current)+1)%featured.length].e
 return `<article><h2>你的决定　<strong>${labels[first]} → ${labels[second]}</strong></h2>
 <p>${['继续加强前，先检查熟练玩家是否也持续偏弱，避免给高熟练度群体过多收益。','削弱前，先检查高段位胜率和禁用率，判断强势是否集中在少数玩家。','保持不变时，可以预先约定观察周期，下一版复核同一批玩家的表现。'][second]}</p>
 <h3>调整成功了吗？</h3><p>标准化后胜率变化为 ${sign(s)} 个百分点。前后仅有 ${a.users} 和 ${b.users} 名合格玩家，同一人可能贡献多场。放宽近百场历史要求，全部样本的胜率从 ${pct(a.all)} 变为 ${pct(b.all)}，${all*s<0?'方向与标准化结果相反。':'变化为 '+sign(all)+' 个百分点。'}仅凭这组数据还无法判定改动成败。</p>
 <p>97 个案例中仅有 2 个方向反转，构成项绝对值的中位数为 0.72 个百分点。</p>
 <button class="submit" onclick="next(events[${events.indexOf(other)}])">下一个精选案例 · ${other.zh} ${other.patch} ${icon(5)}</button><button class="plain" onclick="next(current)">重新判断本案例 ↺</button></article>`
}
function render(n){
 phase=n
 choice=undefined
 $('steps').innerHTML=['初次判断','数据揭示','决策复盘'].map((v,i)=>`<span class="${i<=n?'active':''}" ${i===n?'aria-current="step"':''}><b>${i<n?'✓':i+1}</b>${v}</span>`).join('<i></i>')
 $('view').innerHTML=n===0?'<div class="grid">'+chart(current)+vote()+'</div>':n===1?evidence(current)+composition(current)+vote():'<div class="grid">'+evidence(current)+review(current)+'</div>'+composition(current)
}
load(featured[0].e)

