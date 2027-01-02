const $ = selector => document.querySelector(selector)
const menu = $('#menu')
function toggleMenu(open) {
  menu.classList.toggle('open', open)
  $('#hamburger').setAttribute('aria-expanded', open)
}
$('#hamburger').onclick = () => toggleMenu(!menu.classList.contains('open'))
menu.onclick = () => toggleMenu(false)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false)
})
const dialog = $('dialog')
const form = $('form')
const review = $('#review')
let plan = ''
function edit() {
  form.hidden = false
  review.hidden = true
  form.elements.person.focus()
}
document.querySelectorAll('.demo').forEach(button => button.onclick = () => {
  toggleMenu(false)
  plan = button.closest('#pricing') ? button.parentElement.querySelector('h3').textContent : ''
  form.elements.topic.selectedIndex = plan ? 3 : 0
  dialog.showModal()
  edit()
})
$('#close').onclick = () => dialog.close()
$('#edit').onclick = edit
form.onsubmit = e => {
  e.preventDefault()
  const {person,email,company,topic} = Object.fromEntries(new FormData(form))
  const message = 'Please arrange a Bexafunnel demo for '+company.trim()+'.\nTopic: '+topic+(plan?' ('+plan+')':'')+'\nContact: '+person.trim()+' · '+email
  $('#review p').textContent = message
  $('#review a').href = 'mailto:hello@bexafunnelai.com?subject=Demo%20request&body='+encodeURIComponent(message)
  form.hidden = true
  review.hidden = false
  $('#review a').focus()
}
function choices(selector, change) {
  const buttons = document.querySelectorAll(selector+' button')
  buttons.forEach((button,i) => {
    button.setAttribute('aria-pressed',i===0)
    button.onclick = () => {
      buttons.forEach(b => b.setAttribute('aria-pressed',b===button))
      change(i)
    }
  })
}
if ($('#explorer')) {
  const channels = [
    [5.2,38,298,[4,8,7,10,9,14,12,16,15,20,19,24],[212,260,314],[49,53,56]],
    [3.6,55,215,[5,4,6,5,8,6,9,7,11,8,12,11],[162,185,203],[32,35,39]],
    [7.4,22,384,[1,2,2,3,2,4,3,4,4,6,4,7],[66,83,101],[61,64,69]]
  ]
  channels.unshift([4.8,41,284,...[3,4,5].map(k=>channels[0][k].map((_,i)=>{
    const total = channels.reduce((sum,c)=>sum+c[k][i]*(k===5?c[4][i]:1),0)
    return k===5 ? Math.round(total/channels.reduce((s,c)=>s+c[4][i],0)) : total
  }))])
  let selected=0, bars=0
  function draw() {
    const [returnRate,cost,value,series,counts,retention] = channels[selected]
    $('#metrics').innerHTML = [returnRate.toFixed(1)+'×','$'+cost,'$'+value].map((v,i)=>
      '<div title="Change vs. previous 12 weeks"><small>'+['ROAS','CAC','LTV'][i]+'</small><strong>'+v+'</strong><span>'+[['↗ 18%','↘ 12%','↗ 24%'],['↗ 21%','↘ 9%','↗ 18%'],['↗ 8%','↘ 4%','↗ 11%'],['↗ 32%','↘ 17%','↗ 28%']][selected][i]+'</span></div>').join('')
    $('tbody').innerHTML = counts.map((n,i)=>'<tr><th>'+['Apr','May','Jun'][i]+' 2026</th><td>'+n+'</td><td><i style="--pct:'+retention[i]+'%"></i>'+retention[i]+'%</td></tr>').join('')
    const max=[45,27,15,9][selected]
    const points=series.map((v,i)=>[44+39*i,160-144*v/max])
    const line=points.map(([x,y],i)=>i?'C'+(x-22)+' '+points[i-1][1]+' '+(x-17)+' '+y+' '+x+' '+y:'M'+x+' '+y).join(' ')
    const grid=[0,1,2,3].map(i=>`<text x="0" y="${165-48*i}">$${max*i/3}k</text><path d="M40 ${160-48*i}h448" stroke="#e9e3df" stroke-dasharray="4 4"/>`).join('')
    const labels=['Oct 5','Oct 19','Nov 2','Nov 16','Nov 30','Dec 14'].map((s,i)=>`<text x="${40+78*i}" y="185">${s}</text>`).join('')
    const graphic=bars?points.map(([x,y])=>`<rect x="${x-10}" y="${y}" width="20" height="${160-y}" rx="3" fill="#cd1719"/>`).join(''):
      `<path d="${line}V160H44Z" fill="url(#wash)"/><path d="${line}" stroke="#d51920" stroke-width="3.5" fill="none"/><circle cx="473" cy="${points[11][1]}" r="9" fill="#cd1719" opacity=".16"/><circle cx="473" cy="${points[11][1]}" r="5" stroke="white" stroke-width="2" fill="#cd1719"/>`
    $('#chart').innerHTML=`<svg role="img" aria-label="Weekly attributed revenue in thousands of dollars starting October 5, 2026: ${series.join(', ')}" viewBox="0 0 490 196"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#f42b21" stop-opacity=".36"/><stop offset="1" stop-color="#f42b21" stop-opacity=".015"/></linearGradient></defs>${grid+labels+graphic}</svg>`
  }
  const currency = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
  function calculate() {
    const spend=+$('#budget').value, rate=+$('#roas').value, margin=+$('#margin').value/100
    $('#money').textContent=currency(spend)
    const valid=['#roas','#margin'].every(s=>$(s).value!=='' && $(s).validity.valid)
    const roi=rate*margin-1
    const values=[currency(roi*spend),currency(rate*spend), (roi*100).toFixed(1)+'%',margin?(1/margin).toFixed(2)+'×':'Unreachable']
    ;['profit','sales','roi','even'].forEach((id,i)=>$('#'+id).textContent=valid?values[i]:'—')
  }
  $('#calculator').oninput=calculate
  choices('.tabs',i=>{selected=i; draw(); $('#roas').value=channels[i][0]; calculate()})
  choices('.chartTitle .switch',i=>{bars=i;draw()})
  choices('#pricing .switch',annual=>document.querySelectorAll('.price').forEach(el=>{
    const amount=el.dataset.price*(annual ? 0.8 : 1)
    el.textContent=currency(amount)
    el.nextElementSibling.textContent=annual?'per month · '+currency(amount*12)+' billed annually':'per month · billed monthly'
  }))
  draw()
  calculate()
}
