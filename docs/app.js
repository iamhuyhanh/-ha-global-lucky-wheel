"use strict";
const $=id=>document.getElementById(id);
const defaults=[{id:"watch",name:"Đồng hồ thông minh",icon:"⌚"},{id:"headphones",name:"Tai nghe",icon:"🎧"},{id:"cash",name:"Tiền mặt",icon:"🧧"}];
let prizes=defaults, cfg=null, rotation=0, requestId=null, pending=null, credentials=null, busy=false;
const canvas=$("wheel"),ctx=canvas.getContext("2d");
function draw(){
 const C=350,R=350, N=6, unit=Math.PI*2/N;
 ctx.clearRect(0,0,700,700);
 for(let i=0;i<N;i++){
  const a=-Math.PI/2-unit/2+i*unit,p=prizes[i%3],mid=a+unit/2;
  ctx.beginPath();ctx.moveTo(C,C);ctx.arc(C,C,R,a,a+unit);ctx.closePath();ctx.fillStyle=i%2?"#103d78":"#c51c38";ctx.fill();ctx.strokeStyle="#f3d187";ctx.lineWidth=4;ctx.stroke();
  ctx.save();ctx.translate(C+Math.cos(mid)*228,C+Math.sin(mid)*228);ctx.rotate(mid+Math.PI/2);ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="53px system-ui";ctx.fillText(p.icon,0,-12);
  ctx.font="bold 24px system-ui";const words=p.name.split(" ");let lines=[],line="";
  for(const w of words){if(ctx.measureText(line+" "+w).width>155&&line){lines.push(line);line=w}else line=(line+" "+w).trim()}if(line)lines.push(line);
  lines.slice(0,3).forEach((s,j)=>ctx.fillText(s,0,25+j*29,155));ctx.restore();
 }
}
function status(id,msg,err=false){const e=$(id);e.textContent=msg;e.classList.toggle("error",err)}
function api(path,body){return window.hagRpc(path.split('/').pop(),body)}
async function load(){
 draw();
 try{cfg=await api("/api/config");prizes=cfg.prizes;document.querySelectorAll(".prizes strong").forEach((el,i)=>el.textContent=prizes[i].name);draw();$("spin-limit").textContent=(cfg.demo?"BẢN DEMO · ":"")+"Tối đa "+String(cfg.limit).padStart(2,"0")+" lượt / số điện thoại";$("spin").disabled=false;status("status",cfg.active?"Nhập mã được cấp để bắt đầu.": "Chương trình chưa mở. Bạn vẫn có thể kiểm tra giải đã quay.");if(cfg.demo)status("status","BẢN DEMO — dùng 0901234567 và mã DEMO2027.");}catch(e){status("status","Chưa kết nối API. Không thể quay hoặc lưu kết quả.",true)}
}
function showWin(data){
 pending=data;$("award-icon").textContent=data.icon;$("award-name").textContent=data.prize_name;$("award-code").textContent="Mã nhận thưởng: "+data.code;$("claim-phone").value=credentials.phone;$("claim-form").hidden=data.claimed;$("success").hidden=!data.claimed;$("claim-status").textContent="";$("name").value="";
 if(!$("winner").open)$("winner").showModal();
 status("status",data.claimed?"Giải thưởng đã được xác nhận.": "Bạn có giải chờ xác nhận. Có thể nhập lại mã để xem.");
}
$("spin-form").addEventListener("submit",async e=>{
 e.preventDefault();if(busy||!cfg)return;
 const next={phone:$("phone").value.trim(),invite:$("invite").value.trim(),consent:$("consent").checked};
 if(!credentials||next.phone!==credentials.phone||next.invite!==credentials.invite){requestId=null;pending=null}
 credentials=next;if(!requestId)requestId=crypto.randomUUID();
 busy=true;$("spin").disabled=true;status("status","Đang kiểm tra lượt quay…");
 try{
  let data=await api("/api/spin",{...credentials,request_id:requestId});
  if(!data.claimed&&(!pending||pending.code!==data.code)){
   const index=prizes.findIndex(p=>p.id===data.prize_id);
   if(index>=0){const seg=index+(Math.random()<.5?0:3);const target=(360-seg*60+360)%360;const delta=(target-rotation%360+360)%360;rotation+=360*5+delta;
    const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;canvas.style.transition=reduce?"none":"transform 4.1s cubic-bezier(.12,.65,.12,1)";canvas.style.transform="rotate("+rotation+"deg)";status("status","Vòng quay đang chạy…");if(!reduce)await new Promise(r=>setTimeout(r,4200));
   }
  }
  if(data.claimed){const index=prizes.findIndex(p=>p.id===data.prize_id);if(index>=0){canvas.style.transition="none";rotation=(360-index*60)%360;canvas.style.transform="rotate("+rotation+"deg)"}}
  showWin(data);
 }catch(err){status("status",err.message||"Không kết nối được. Hãy thử lại.",true)}
 finally{busy=false;$("spin").disabled=false}
});
$("claim-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!pending||!credentials)return;$("claim").disabled=true;
 try{pending=await api("/api/claim",{...credentials,code:pending.code,name:$("name").value});$("claim-form").hidden=true;$("success").hidden=false;status("status","Đã lưu giải thưởng. Lượt còn lại: "+pending.remaining);if(pending.remaining>0)requestId=null}
 catch(err){status("claim-status",err.message,true)}finally{$("claim").disabled=false}
});
$("close-dialog").addEventListener("click",()=>$("winner").close());
load();
