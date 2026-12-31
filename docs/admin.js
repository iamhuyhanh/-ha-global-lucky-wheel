"use strict";
const $=id=>document.getElementById(id);
let token="",cfg=null;
function message(s,error=false){$("msg").textContent=s;$("msg").classList.toggle("error",error)}
async function api(path,body,raw=false){
 const j=await window.hagRpc("admin/"+(path==="config"&&body?"save":path),body,token);
 if(!raw)return j;
 const quote=v=>{let s=String(v??"");if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const rows=[["Mã","Điện thoại","Giải","Ngày quay","Họ tên","Xác nhận"],...j.records.map(r=>[r.code,r.phone,r.prize_name,r.created,r.name,r.claimed])];
 return new Blob(["\ufeff"+rows.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});
}
function render(){ $("prizes").replaceChildren();for(const p of cfg.prizes){const row=document.createElement("div");const label=document.createElement("label");label.textContent="Tên giải "+p.id;const n=document.createElement("input");n.value=p.name;n.required=true;n.maxLength=60;n.id="name-"+p.id;label.append(n);const l=document.createElement("label");l.textContent="Tỷ lệ (%)";const w=document.createElement("input");w.type="number";w.min="0";w.max="100";w.step="1";w.required=true;w.id="weight-"+p.id;w.value=p.weight;l.append(w);row.append(label,l);$("prizes").append(row)}$("limit").value=cfg.limit;$("active").checked=cfg.active}
async function records(){const {records}=await api("records");$("rows").replaceChildren();$("count").textContent=records.length+" lượt gần nhất (tối đa 500 trên bảng, CSV gồm toàn bộ).";for(const r of records){const tr=document.createElement("tr");for(const v of [r.name||"Chưa xác nhận",r.phone,r.prize_name,r.code,new Date(r.created).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}),r.claimed?"Đã xác nhận":"Chờ xác nhận"]){const td=document.createElement("td");td.textContent=v;tr.append(td)}$("rows").append(tr)}}
$("login").onsubmit=async e=>{e.preventDefault();try{const session=await window.hagCall("/auth/v1/token?grant_type=password",{email:$("email").value.trim(),password:$("token").value});token=session.access_token;$("token").value="";cfg=await api("config");render();await records();$("panel").hidden=false;$("login").hidden=true;$("token").value="";message("Đã kết nối quản trị.")}catch(err){token="";message(err.message,true)}};
$("settings").onsubmit=async e=>{e.preventDefault();try{cfg=await api("config",{active:$("active").checked,limit:Number($("limit").value),prizes:cfg.prizes.map(p=>({id:p.id,name:$("name-"+p.id).value,weight:Number($("weight-"+p.id).value)}))});render();message("Đã lưu cấu hình.")}catch(err){message(err.message,true)}};
$("invite-form").onsubmit=async e=>{e.preventDefault();try{const r=await api("invite",{phone:$("phone").value});$("invite-result").textContent=r.phone+" · "+r.invite;message("Đã lấy mã. Gửi riêng cho đúng học viên.")}catch(err){message(err.message,true)}};
$("reload").onclick=()=>records().catch(e=>message(e.message,true));$("export").onclick=async()=>{try{const b=await api("export",undefined,true);const url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download="HA-Global-giai-thuong.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){message(e.message,true)}};
$("logout").onclick=async()=>{try{await fetch(window.HAG.url+"/auth/v1/logout?scope=local",{method:"POST",headers:{apikey:window.HAG.key,Authorization:"Bearer "+token}})}finally{token="";location.reload()}};
