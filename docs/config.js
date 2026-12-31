window.HAG={"url":"https://elofcdshhvxlxtiodlja.supabase.co","key":"sb_publishable_gfbq3j8yu1mkVn78es9haA_z8j6Hfmq"};
window.hagCall=async function(path,data,token){
 const {url,key}=window.HAG;
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key.startsWith("sb_publishable_")) throw Error("Chưa cấu hình Supabase.");
 const headers={"Content-Type":"application/json",apikey:key};
 if(token) headers.Authorization="Bearer "+token;
 const response=await fetch(url+path,{method:"POST",headers,body:JSON.stringify(data)});
 const result=await response.json();
 if(!response.ok)throw Error(result.msg||result.message||"Không thể kết nối Supabase");
 return result;
};
window.hagRpc=(op,payload={},token)=>window.hagCall("/rest/v1/rpc/hag27_wheel",{op,payload},token);
