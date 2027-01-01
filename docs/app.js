"use strict";
const $=id=>document.getElementById(id);
const defaults=[{"id":"watch","name":"Đồng hồ thông minh","icon":"⌚","available":true},{"id":"headphones","name":"Tai nghe sành điệu","icon":"🎧","available":true},{"id":"cash","name":"Tiền mặt 1.000.000đ","icon":"🧧","available":true},{"id":"cash1500","name":"Tiền mặt 1.500.000đ","icon":"🧧","available":true},{"id":"cash2000","name":"Tiền mặt 2.000.000đ","icon":"🧧","available":false}];
let prizes=defaults, cfg=null, rotation=0, requestId=null, pending=null, deviceId=null, remaining=0, busy=false;
const canvas=$("wheel"),ctx=canvas.getContext("2d");
function draw(){
 const C=350,R=350, N=prizes.length, unit=Math.PI*2/N;
 ctx.clearRect(0,0,700,700);
 for(let i=0;i<N;i++){
  const a=-Math.PI/2-unit/2+i*unit,p=prizes[i],mid=a+unit/2;
  ctx.beginPath();ctx.moveTo(C,C);ctx.arc(C,C,R,a,a+unit);ctx.closePath();ctx.fillStyle=p.available===false?"#66768a":["#c51c38","#103d78","#ae1535","#103d78","#b87b27"][i%5];ctx.fill();ctx.strokeStyle="#f3d187";ctx.lineWidth=4;ctx.stroke();
  ctx.save();ctx.translate(C+Math.cos(mid)*228,C+Math.sin(mid)*228);ctx.rotate(mid+Math.PI/2);ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="53px system-ui";ctx.fillText(p.icon,0,-12);
  ctx.font="bold 24px system-ui";const label=p.name.replace(/^Tiền mặt /,"");const words=label.split(" ");let lines=[],line="";
  for(const w of words){if(ctx.measureText(line+" "+w).width>155&&line){lines.push(line);line=w}else line=(line+" "+w).trim()}if(line)lines.push(line);
  lines.slice(0,3).forEach((s,j)=>ctx.fillText(s,0,25+j*29,170));if(p.available===false){ctx.font="bold 21px system-ui";ctx.fillText("Chưa mở",0,25+Math.min(lines.length,3)*29,170)}ctx.restore();
 }
}
function renderPrizes(){
 const list=document.querySelector(".prizes");list.replaceChildren();
 for(const p of prizes){const card=document.createElement("div"),icon=document.createElement("span"),name=document.createElement("strong");icon.textContent=p.icon;name.textContent=p.name;card.append(icon,name);if(p.available===false){card.classList.add("unavailable");const note=document.createElement("small");note.textContent="Chưa mở";card.append(note)}list.append(card)}
}
function status(id,msg,err=false){const e=$(id);e.textContent=msg;e.classList.toggle("error",err)}
function api(path,body){return window.hagRpc(path.split('/').pop(),body)}
const DEVICE_KEY="ha-global-wheel-2027-device";
function getDevice(){
 let id=localStorage.getItem(DEVICE_KEY);
 if(!id||!/^[-a-f0-9]{36}$/i.test(id)){id=crypto.randomUUID();localStorage.setItem(DEVICE_KEY,id)}
 return id;
}
function refreshButton(){
 const waiting=pending&&!pending.claimed, done=pending?.claimed&&remaining===0;
 $("spin").disabled=busy||!cfg||(!cfg.active&&!pending);
 $("spin").textContent=busy?"ĐANG XỬ LÝ…":waiting?"XÁC NHẬN QUÀ →":done||(!cfg.active&&pending)?"XEM GIẢI THƯỞNG →":"✦ QUAY NGAY →";
}
function align(data,animate=false){
 const index=prizes.findIndex(p=>p.id===data.prize_id);
 if(index<0)return Promise.resolve();
 const target=(360-index*360/prizes.length+360)%360,delta=(target-rotation%360+360)%360;
 rotation+=animate?360*5+delta:delta;
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 canvas.style.transition=animate&&!reduce?"transform 4.1s cubic-bezier(.12,.65,.12,1)":"none";
 canvas.style.transform="rotate("+rotation+"deg)";
 return animate&&!reduce?new Promise(r=>setTimeout(r,4200)):Promise.resolve();
}
async function load(){
 draw();
 try{
  deviceId=getDevice();
  cfg=await api("/api/config");
  prizes=cfg.prizes;renderPrizes();draw();
  const state=await api("/api/status",{device_id:deviceId});pending=state.result;remaining=state.remaining;
  $("spin-limit").textContent="Tối đa "+String(cfg.limit).padStart(2,"0")+" lượt / người";
  if(pending)await align(pending);
  status("status",pending&&!pending.claimed?"Bạn có giải chờ xác nhận.":pending?.claimed&&remaining===0?"Bạn đã xác nhận giải và hết lượt quay.":cfg.active?"Bấm quay ngay để nhận quà.":"Chương trình chưa mở.");
  refreshButton();
 }catch(e){cfg=null;$("spin").disabled=true;status("status","Chưa thể kết nối. Hãy bật lưu trữ trình duyệt và tải lại trang.",true)}
}
function showWin(data){
 pending=data;remaining=data.remaining;
 $("award-icon").textContent=data.icon;$("award-name").textContent=data.prize_name;$("award-code").textContent="Mã nhận thưởng: "+data.code;
 $("claim-form").hidden=data.claimed;$("success").hidden=!data.claimed;$("claim-status").textContent="";
 if(!$("winner").open)$("winner").showModal();
 status("status",data.claimed?"Giải thưởng đã được xác nhận.":"Bạn có giải chờ xác nhận.");
 refreshButton();
}
$("spin-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy||!cfg||!deviceId)return;
 if(pending&&(!pending.claimed||remaining===0||!cfg.active)){showWin(pending);return}
 if(!cfg.active)return;
 if(!requestId)requestId=crypto.randomUUID();
 busy=true;refreshButton();status("status","Đang kiểm tra lượt quay…");
 try{
  const latest=await api("/api/config");
  cfg=latest;prizes=cfg.prizes;renderPrizes();draw();
  const data=await api("/api/spin",{device_id:deviceId,request_id:requestId});
  if(!prizes.some(p=>p.id===data.prize_id)){try{cfg=await api("/api/config");prizes=cfg.prizes;renderPrizes();draw()}catch{}}
  if(!data.claimed&&(!pending||pending.code!==data.code)){status("status","Vòng quay đang chạy…");await align(data,true)}
  else await align(data);
  showWin(data);requestId=null;
 }catch(err){status("status",err.message||"Không kết nối được. Hãy thử lại.",true)}
 finally{busy=false;refreshButton()}
});
$("claim-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!pending||pending.claimed||!deviceId||$("claim").disabled)return;
 $("claim").disabled=true;
 try{
  pending=await api("/api/claim",{device_id:deviceId,code:pending.code,name:$("name").value.trim(),phone:$("claim-phone").value.trim(),consent:$("consent").checked});
  remaining=pending.remaining;
  $("claim-form").hidden=true;$("success").hidden=false;status("status","Đã lưu giải thưởng. Lượt còn lại: "+remaining);$("name").value="";$("claim-phone").value="";$("consent").checked=false;refreshButton();
 }catch(err){status("claim-status",err.message,true)}finally{$("claim").disabled=false}
});
$("close-dialog").addEventListener("click",()=>$("winner").close());
load();
