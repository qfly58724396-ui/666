import { useState, useRef, useEffect } from "react";

// ========== Firebase 初始化 + 你的真实配置 ==========
const loadFirebase = () => {
  if (window.firebase) return;
  const script = document.createElement("script");
  script.src = "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
  script.onload = () => {
    const scriptDB = document.createElement("script");
    scriptDB.src = "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
    scriptDB.onload = () => {
      const firebaseConfig = {
        apiKey: "AIzaSyDDv5BJshd1gJ3zx3GCNz5gAL3kZ3U1n7Y",
        authDomain: "travel-agency-team.firebaseapp.com",
        databaseURL: "https://travel-agency-team-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "travel-agency-team",
        storageBucket: "travel-agency-team.firebasestorage.app",
        messagingSenderId: "50430709794",
        appId: "1:50430709794:web:e1584aa4fd9cd7a0cdba7b"
      };
      window.firebase.initializeApp(firebaseConfig);
      window.dbRef = window.firebase.database().ref("/travel-agency-data");
    };
    document.head.appendChild(scriptDB);
  };
  document.head.appendChild(script);
};
loadFirebase();

// ========== 样式/常量 ==========
const fl = document.createElement("link");
fl.href = "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap";
fl.rel = "stylesheet";
document.head.appendChild(fl);

const st = document.createElement("style");
st.textContent = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{background:#0A0E17;color:#DFE6F0;font-family:'DM Sans',sans-serif;}
::-webkit-scrollbar{width:5px;}
::-webkit-scrollbar-thumb{background:#2A3344;border-radius:3px;}
input,select,textarea{outline:none;font-family:inherit;}
button{cursor:pointer;border:none;background:none;font-family:inherit;}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
@keyframes spin{to{transform:rotate(360deg);}}
.au{animation:fadeUp .3s ease both;}
.ch{transition:border-color .2s,box-shadow:.2s;}
.ch:hover{border-color:#D4922A55!important;box-shadow:0 0 18px #D4922A15;}
`;
document.head.appendChild(st);

const T={bg:"#0A0E17",surf:"#131927",card:"#1A2235",border:"#243044",gold:"#D4922A",goldL:"#F0B84A",teal:"#2DB5A3",red:"#E05C5C",green:"#4CAF82",text:"#DFE6F0",muted:"#7A8FA8",faint:"#3A4A5E"};
const serif=`'Noto Serif SC',Georgia,serif`;
const sans=`'DM Sans',sans-serif`;

const uid=()=>Math.random().toString(36).slice(2,8);
const fmt=n=>new Intl.NumberFormat("zh-CN",{style:"currency",currency:"CNY",maximumFractionDigits:0}).format(+n||0);
const pct=(a,b)=>b===0?"0%":((a/b)*100).toFixed(1)+"%";

// ========== 公共组件 ==========
function Tag({children,color=T.gold}){
  return <span style={{background:color+"22",color,border:`1px solid ${color}44`,borderRadius:4,padding:"1px 8px",fontSize:11,fontWeight:600,whiteSpace:"nowrap"}}>{children}</span>;
}
function StatCard({label,value,sub,color=T.gold}){
  return(
    <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:"16px 20px",flex:1,minWidth:130}}>
      <div style={{fontSize:11,color:T.muted,marginBottom:5}}>{label}</div>
      <div style={{fontSize:20,fontWeight:700,color,fontFamily:serif}}>{value}</div>
      {sub&&<div style={{fontSize:11,color:T.faint,marginTop:3}}>{sub}</div>}
    </div>
  );
}
function Inp({label,style:s,...p}){
  const [focus,setFocus]=useState(false);
  return(
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      {label&&<label style={{fontSize:12,color:T.muted}}>{label}</label>}
      <input {...p} onFocus={e=>{setFocus(true);p.onFocus&&p.onFocus(e);}} onBlur={e=>{setFocus(false);p.onBlur&&p.onBlur(e);}}
        style={{background:T.surf,border:`1px solid ${focus?T.gold:T.border}`,borderRadius:8,color:T.text,padding:"8px 12px",fontSize:13,fontFamily:sans,...s}}/>
    </div>
  );
}
function Sel({label,children,...p}){
  return(
    <div style={{display:"flex",flexDirection:"column",gap:5}}>
      {label&&<label style={{fontSize:12,color:T.muted}}>{label}</label>}
      <select {...p} style={{background:T.surf,border:`1px solid ${T.border}`,borderRadius:8,color:T.text,padding:"8px 12px",fontSize:13,fontFamily:sans,...p.style}}>
        {children}
      </select>
    </div>
  );
}
function Btn({children,variant="primary",style:s,...p}){
  const ip=variant==="primary";
  return(
    <button {...p} style={{background:ip?T.gold:"transparent",color:ip?"#111":T.gold,border:`1px solid ${T.gold}`,borderRadius:8,padding:"8px 18px",fontWeight:600,fontSize:13,fontFamily:sans,opacity:p.disabled?.5:1,transition:"opacity .2s",...s}}>
      {children}
    </button>
  );
}
function SectionTitle({children}){
  return <div style={{fontFamily:serif,fontSize:16,color:T.gold,marginBottom:14,paddingBottom:8,borderBottom:`1px solid ${T.border}`}}>{children}</div>;
}

// ========== 云端数据管理组件 ==========
function HistoryDB({db,setDb}){
  const [tab,setTab]=useState("hotel");
  const [showForm,setShowForm]=useState(false);
  const [importMsg,setImportMsg]=useState("");
  const fileRef=useRef();

  // 监听云端数据
  useEffect(() => {
    if (!window.dbRef) return;
    window.dbRef.on("value", (snapshot) => {
      const cloudData = snapshot.val() || {
        hotels: [
          {id:uid(),name:"桂林山水大酒店",city:"桂林",address:"桂林市象山区滨江路1号",pricePerNight:680,stars:5,environment:"漓江江景，环境优美",suitable:"商务/休闲",tips:"提前3天预订"},
          {id:uid(),name:"阳朔碧莲峰宾馆",city:"阳朔",address:"阳朔县碧莲路8号",pricePerNight:380,stars:4,environment:"景区内，出行便利",suitable:"家庭/团队",tips:"含早餐"},
        ],
        restaurants: [
          {id:uid(),name:"漓江渔村",city:"桂林",address:"桂林市秀峰区漓江路22号",perPerson:88,cuisine:"桂林本地菜",environment:"江景餐厅",suitable:"团队聚餐",tips:"需提前预约包厢"},
          {id:uid(),name:"西安老孙家羊肉泡馍",city:"西安",address:"西安市碑林区东大街364号",perPerson:45,cuisine:"陕西菜",environment:"老字号本地特色",suitable:"各类团队",tips:"高峰期排队"},
        ],
        attractions: [
          {id:uid(),name:"漓江漂流",city:"桂林",address:"桂林市阳朔段漓江",ticketPrice:210,duration:"4小时",environment:"山水画廊",suitable:"所有人群",tips:"旺季须提前购票"},
          {id:uid(),name:"兵马俑博物馆",city:"西安",address:"西安市临潼区秦陵北路",ticketPrice:120,duration:"3小时",environment:"世界文化遗产",suitable:"文化爱好者",tips:"建议请讲解员"},
        ],
        quotes: [
          {id:uid(),name:"桂林4日精华线",route:"桂林→漓江→阳朔→象鼻山",days:4,perPersonPrice:1980,groupSize:"30-50人",includes:"含住宿/餐饮/门票/导游",notes:"旺季价格上浮10%"},
          {id:uid(),name:"西安文化深度游5日",route:"西安→兵马俑→华山→大唐不夜城",days:5,perPersonPrice:2580,groupSize:"20-40人",includes:"含住宿/餐饮/门票/导游",notes:"华山门票单独计"},
        ],
      };
      setDb(cloudData);
    });
    return () => {
      if (window.dbRef) window.dbRef.off("value");
    };
  }, [setDb]);

  const tabs=[
    {key:"hotel",label:"🏨 酒店",count:db.hotels.length},
    {key:"restaurant",label:"🍜 餐厅",count:db.restaurants.length},
    {key:"attraction",label:"🗺️ 景点",count:db.attractions.length},
    {key:"quote",label:"📋 报价单",count:db.quotes.length},
  ];
  const blanks={
    hotel:{id:"",name:"",city:"",address:"",pricePerNight:"",stars:"4",environment:"",suitable:"",tips:""},
    restaurant:{id:"",name:"",city:"",address:"",perPerson:"",cuisine:"",environment:"",suitable:"",tips:""},
    attraction:{id:"",name:"",city:"",address:"",ticketPrice:"",duration:"",environment:"",suitable:"",tips:""},
    quote:{id:"",name:"",route:"",days:"",perPersonPrice:"",groupSize:"",includes:"",notes:""},
  };
  const [form,setForm]=useState(blanks[tab]);
  const switchTab=t=>{setTab(t);setForm(blanks[t]);setShowForm(false);};
  const sf=k=>e=>setForm(f=>({...f,[k]:e.target.value}));
  const dbKey={hotel:"hotels",restaurant:"restaurants",attraction:"attractions",quote:"quotes"};

  // 云端保存
  const save=()=>{
    if(!form.name||!window.dbRef)return;
    const item={...form,id:form.id||uid()};
    const k=dbKey[tab];
    const newData = form.id ? db[k].map(x=>x.id===form.id?item:x) : [...db[k], item];
    const newDb = {...db, [k]: newData};
    window.dbRef.set(newDb).then(() => {
      setDb(newDb);
      setForm(blanks[tab]);
      setShowForm(false);
    }).catch(err => {
      alert("保存失败：" + err.message);
    });
  };

  // 云端删除
  const del=(k,id)=>{
    if(!window.dbRef)return;
    const newData = db[k].filter(x=>x.id!==id);
    const newDb = {...db, [k]: newData};
    window.dbRef.set(newDb).then(() => {
      setDb(newDb);
    }).catch(err => {
      alert("删除失败：" + err.message);
    });
  };

  const edit=item=>{setForm(item);setShowForm(true);};

  const handleCSV=e=>{
    const file=e.target.files[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{
      try{
        const lines=ev.target.result.split("\n").filter(Boolean);
        const headers=lines[0].split(",").map(h=>h.trim().replace(/"/g,""));
        const rows=lines.slice(1).map(l=>{
          const vals=l.split(",").map(v=>v.trim().replace(/"/g,""));
          const obj={id:uid()};
          headers.forEach((h,i)=>{obj[h]=vals[i]||"";});
          return obj;
        });
        const k=dbKey[tab];
        const newData = [...db[k], ...rows];
        const newDb = {...db, [k]: newData};
        window.dbRef.set(newDb).then(() => {
          setDb(newDb);
          setImportMsg(`成功导入 ${rows.length} 条数据`);
          setTimeout(()=>setImportMsg(""),3000);
        }).catch(err => {
          setImportMsg("导入失败：" + err.message);
        });
      }catch{setImportMsg("格式错误，请检查CSV文件");}
    };
    reader.readAsText(file,"UTF-8");e.target.value="";
  };

  const downloadTemplate=()=>{
    const hdr={
      hotel:"name,city,address,pricePerNight,stars,environment,suitable,tips",
      restaurant:"name,city,address,perPerson,cuisine,environment,suitable,tips",
      attraction:"name,city,address,ticketPrice,duration,environment,suitable,tips",
      quote:"name,route,days,perPersonPrice,groupSize,includes,notes",
    };
    const blob=new Blob([hdr[tab]],{type:"text/csv;charset=utf-8;"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download=`${tab}_模板.csv`;a.click();
  };

  // 导出数据备份
  const exportAllData = () => {
    if(!db) return;
    const blob = new Blob([JSON.stringify(db, null, 2)], {type: "application/json;charset=utf-8"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `旅行社数据_${new Date().toLocaleDateString()}.json`;
    a.click();
  };

  const list=db[dbKey[tab]];

  const renderForm=()=>{
    const fi=(lbl,k,type="text",ph="")=><Inp key={k} label={lbl} type={type} placeholder={ph} value={form[k]||""} onChange={sf(k)}/>;
    const fs=(lbl,k,opts)=>(
      <Sel key={k} label={lbl} value={form[k]||""} onChange={sf(k)}>
        {opts.map(o=><option key={o} value={o}>{o}星</option>)}
      </Sel>
    );
    const grid=children=><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12}}>{children}</div>;
    return(
      <div style={{background:T.surf,border:`1px solid ${T.gold}33`,borderRadius:12,padding:18,marginBottom:14}}>
        <div style={{fontFamily:serif,fontSize:15,color:T.gold,marginBottom:12,display:"flex",justifyContent:"space-between"}}>
          {form.id?"编辑":"新增"}
          <span style={{fontSize:11,color:T.muted}}>💡 编辑时请勿重复提交</span>
        </div>
        {tab==="hotel"&&grid([fi("名称 *","name"),fi("城市","city"),fi("地址","address"),fi("每晚价格(元)","pricePerNight","number"),fs("星级","stars",["3","4","5"]),fi("环境描述","environment"),fi("适合人群","suitable"),fi("预订提示","tips")])}
        {tab==="restaurant"&&grid([fi("名称 *","name"),fi("城市","city"),fi("地址","address"),fi("人均消费(元)","perPerson","number"),fi("菜系","cuisine"),fi("环境描述","environment"),fi("适合人群","suitable"),fi("注意事项","tips")])}
        {tab==="attraction"&&grid([fi("名称 *","name"),fi("城市","city"),fi("地址","address"),fi("门票价格(元)","ticketPrice","number"),fi("游览时长","duration","text","如：2小时"),fi("环境描述","environment"),fi("适合人群","suitable"),fi("注意事项","tips")])}
        {tab==="quote"&&grid([fi("线路名称 *","name"),fi("游览路线","route"),fi("天数","days","number"),fi("人均报价(元)","perPersonPrice","number"),fi("适合规模","groupSize","text","如：20-40人"),fi("包含项目","includes"),fi("备注","notes")])}
        <div style={{marginTop:12,display:"flex",gap:8}}>
          <Btn onClick={save}>保存</Btn>
          <Btn variant="ghost" onClick={()=>{setShowForm(false);setForm(blanks[tab]);}}>取消</Btn>
        </div>
      </div>
    );
  };

  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {tabs.map(t=>(
          <button key={t.key} onClick={()=>switchTab(t.key)} style={{padding:"7px 15px",borderRadius:8,fontSize:13,fontWeight:500,border:`1px solid ${tab===t.key?T.gold:T.border}`,background:tab===t.key?T.gold+"18":"transparent",color:tab===t.key?T.gold:T.muted,transition:"all .2s"}}>
            {t.label} <span style={{fontSize:11,opacity:.7}}>({t.count})</span>
          </button>
        ))}
      </div>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        <Btn onClick={()=>{setShowForm(s=>!s);setForm(blanks[tab]);}}>+ 手动新增</Btn>
        <Btn variant="ghost" onClick={()=>fileRef.current.click()}>📂 CSV导入</Btn>
        <Btn variant="ghost" onClick={downloadTemplate}>⬇ 下载CSV模板</Btn>
        <Btn variant="ghost" onClick={exportAllData}>📥 导出所有数据备份</Btn>
        <input ref={fileRef} type="file" accept=".csv" style={{display:"none"}} onChange={handleCSV}/>
        {importMsg&&<span style={{fontSize:12,color:importMsg.includes("成功")?T.green:T.red}}>
          {importMsg.includes("成功")?"✅ ":"❌ "}{importMsg}
        </span>}
      </div>
      {showForm&&renderForm()}
      {list.length===0
        ?<div style={{textAlign:"center",padding:40,color:T.muted,fontSize:14}}>暂无数据，请手动新增或导入CSV</div>
        :<div style={{display:"flex",flexDirection:"column",gap:8}}>
          {list.map((item,i)=>(
            <div key={item.id} className="au ch" style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:14,animationDelay:`${i*.04}s`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
                <div style={{flex:1}}>
                  <div style={{fontFamily:serif,fontSize:14,fontWeight:600}}>{item.name}</div>
                  {tab!=="quote"&&<div style={{fontSize:12,color:T.muted,marginTop:3}}>📍{item.city} · {item.address}</div>}
                  {tab==="hotel"&&<div style={{fontSize:12,color:T.muted,marginTop:2}}>💰{fmt(item.pricePerNight)}/晚 · {"⭐".repeat(+item.stars||0)} · {item.environment}</div>}
                  {tab==="restaurant"&&<div style={{fontSize:12,color:T.muted,marginTop:2}}>💰人均{fmt(item.perPerson)} · {item.cuisine} · {item.environment}</div>}
                  {tab==="attraction"&&<div style={{fontSize:12,color:T.muted,marginTop:2}}>🎫{fmt(item.ticketPrice)} · ⏱{item.duration} · {item.environment}</div>}
                  {tab==="quote"&&<div style={{fontSize:12,color:T.muted,marginTop:2}}>🧭{item.route} · {item.days}天 · 人均{fmt(item.perPersonPrice)} · {item.groupSize}</div>}
                </div>
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>edit(item)} style={{fontSize:12,color:T.teal,border:`1px solid ${T.teal}44`,borderRadius:6,padding:"3px 10px",background:"transparent"}}>编辑</button>
                  <button onClick={()=>del(dbKey[tab],item.id)} style={{fontSize:12,color:T.red,border:`1px solid ${T.red}44`,borderRadius:6,padding:"3px 10px",background:"transparent"}}>删除</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

// ========== ✅ 已替换：字节豆包 免费AI推荐（国内直连） ==========
// 👇 在这里粘贴你的豆包API Key
const DOUBAO_API_KEY = "ark-a6931824-5f65-4382-a797-72a06693f5cf-0e1c1";

async function callDoubao(prompt){
  const res = await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${DOUBAO_API_KEY}`
    },
    body: JSON.stringify({
      model: "doubao-pro",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1000
    })
  });
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content || "[]";
  return JSON.parse(raw.replace(/```json|```/g,"").trim());
}

// AI推荐主模块（完全适配）
function PlanningModule({db}){
  const [searchType,setSearchType]=useState("hotel");
  const [city,setCity]=useState("");
  const [budget,setBudget]=useState("");
  const [notes,setNotes]=useState("");
  const [loading,setLoading]=useState(false);
  const [results,setResults]=useState([]);
  const [source,setSource]=useState("");
  const [err,setErr]=useState("");
  const typeMap={hotel:{key:"hotels",label:"酒店"},restaurant:{key:"restaurants",label:"餐厅"},attraction:{key:"attractions",label:"景点"},quote:{key:"quotes",label:"报价单"}};

  const search=async()=>{
    if(!city.trim()&&searchType!=="quote"){setErr("请输入城市/目的地");return;}
    setErr("");setLoading(true);setResults([]);setSource("");
    const dk=typeMap[searchType].key;
    const hist=db[dk].filter(item=>
      searchType==="quote"||!city||JSON.stringify(item).toLowerCase().includes(city.toLowerCase())
    );
    if(hist.length>0){setResults(hist.map(h=>({...h,_src:"history"})));setSource("history");setLoading(false);return;}
    const label=typeMap[searchType].label;
    const tmpl={
      hotel:`[{"name":"","city":"","address":"","pricePerNight":0,"stars":5,"environment":"","suitable":"","tips":""}]`,
      restaurant:`[{"name":"","city":"","address":"","perPerson":0,"cuisine":"","environment":"","suitable":"","tips":""}]`,
      attraction:`[{"name":"","city":"","address":"","ticketPrice":0,"duration":"","environment":"","suitable":"","tips":""}]`,
      quote:`[{"name":"","route":"","days":0,"perPersonPrice":0,"groupSize":"","includes":"","notes":""}]`,
    };
    const prompt=`你是专业旅游顾问，推荐5个${label}。目的地：${city||"不限"}，预算：${budget||"不限"}，需求：${notes||"无"}。严格返回JSON数组，无其他文字：${tmpl[searchType]}`;
    try{
      // 调用豆包AI（替换Claude）
      const ai=await callDoubao(prompt);
      setResults(ai.map(r=>({...r,_src:"ai"})));setSource("ai");
    }catch(e){setErr("AI推荐失败："+e.message);}
    finally{setLoading(false);}
  };

  const stars=r=>"★".repeat(Math.round(r))+"☆".repeat(5-Math.round(r));
  return(
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:14,padding:20}}>
        <SectionTitle>查询条件</SectionTitle>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12}}>
          <Sel label="类型" value={searchType} onChange={e=>setSearchType(e.target.value)}>
            <option value="hotel">🏨 酒店</option>
            <option value="restaurant">🍜 餐厅</option>
            <option value="attraction">🗺️ 景点</option>
            <option value="quote">📋 历史报价单</option>
          </Sel>
          {searchType!=="quote"&&<Inp label="城市/目的地 *" placeholder="如：桂林" value={city} onChange={e=>setCity(e.target.value)}/>}
          <Inp label="预算范围" placeholder="如：300-600元/晚" value={budget} onChange={e=>setBudget(e.target.value)}/>
          <Inp label="附加需求" placeholder="如：适合老年团" value={notes} onChange={e=>setNotes(e.target.value)}/>
        </div>
        <div style={{marginTop:12,display:"flex",gap:10,alignItems:"center"}}>
          <Btn onClick={search} disabled={loading}>{loading?"⏳ 查询中…":"🔍 查询推荐"}</Btn>
          {err&&<span style={{fontSize:12,color:T.red}}>{err}</span>}
        </div>
        <div style={{marginTop:8,fontSize:12,color:T.muted}}>💡 优先匹配历史数据库，无结果时自动AI推荐</div>
      </div>

      {loading&&<div style={{textAlign:"center",padding:48,color:T.muted}}>
        <div style={{width:30,height:30,border:`3px solid ${T.border}`,borderTopColor:T.gold,borderRadius:"50%",animation:"spin .8s linear infinite",margin:"0 auto 10px"}}/>
        查询中…
      </div>}

      {results.length>0&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <span style={{fontSize:13,color:T.muted}}>共 <span style={{color:T.gold}}>{results.length}</span> 条结果</span>
            <Tag color={source==="history"?T.teal:T.gold}>{source==="history"?"📂 历史数据库":"✨ AI智能推荐"}</Tag>
          </div>
          {results.map((r,i)=>(
            <div key={i} className="au ch" style={{background:T.card,border:`1px solid ${T.border}`,borderRadius:12,padding:16,animationDelay:`${i*.05}s`}}>
              <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
                <div>
                  <div style={{fontFamily:serif,fontSize:15,fontWeight:600,display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                    {r.name}
                    <Tag color={r._src==="history"?T.teal:T.gold}>{r._src==="history"?"历史数据":"AI推荐"}</Tag>
                  </div>
                  {r.city&&<div style={{fontSize:12,color:T.muted,marginTop:3}}>📍{r.city} · {r.address}</div>}
                </div>
                {searchType==="hotel"&&<div style={{textAlign:"right"}}><div style={{color:"#F4C542",fontSize:13}}>{stars(+r.stars||5)}</div></div>}
              </div>
              <div style={{marginTop:10,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:6,fontSize:12}}>
                {searchType==="hotel"&&<>
                  <div>💰 每晚价格：{fmt(r.pricePerNight)}</div>
                  <div>🌿 环境：{r.environment}</div>
                  <div>👥 适合：{r.suitable}</div>
                  <div>💡 提示：{r.tips}</div>
                </>}
                {searchType==="restaurant"&&<>
                  <div>💰 人均消费：{fmt(r.perPerson)}</div>
                  <div>🍽️ 菜系：{r.cuisine}</div>
                  <div>🌿 环境：{r.environment}</div>
                  <div>👥 适合：{r.suitable}</div>
                  <div>💡 提示：{r.tips}</div>
                </>}
                {searchType==="attraction"&&<>
                  <div>🎫 门票：{fmt(r.ticketPrice)}</div>
                  <div>⏱️ 时长：{r.duration}</div>
                  <div>🌿 环境：{r.environment}</div>
                  <div>👥 适合：{r.suitable}</div>
                  <div>💡 提示：{r.tips}</div>
                </>}
                {searchType==="quote"&&<>
                  <div>🗺️ 路线：{r.route}</div>
                  <div>📅 天数：{r.days}天</div>
                  <div>💰 人均：{fmt(r.perPersonPrice)}</div>
                  <div>👥 规模：{r.groupSize}</div>
                  <div>✅ 包含：{r.includes}</div>
                  <div>📝 备注：{r.notes}</div>
                </>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ========== 根组件 ==========
function TravelAgencyTool() {
  const [db, setDb] = useState({
    hotels: [],
    restaurants: [],
    attractions: [],
    quotes: []
  });

  return (
    <div style={{maxWidth:1200,margin:"0 auto",padding:20}}>
      <div style={{fontFamily:serif,fontSize:24,color:T.gold,textAlign:"center",margin:"20px 0"}}>旅行社数据管理系统</div>
      <div style={{marginBottom:30}}>
        <SectionTitle>数据管理</SectionTitle>
        <HistoryDB db={db} setDb={setDb} />
      </div>
      {/* 豆包AI推荐已启用 */}
      <div>
        <SectionTitle>智能推荐</SectionTitle>
        <PlanningModule db={db} />
      </div>
    </div>
  );
}

// 挂载到页面
if (document.getElementById('root')) {
  import ReactDOM from 'react-dom/client';
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(<TravelAgencyTool />);
}

export default TravelAgencyTool;