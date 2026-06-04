import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#8b5cf6";
const ABI = [
  { name:"createLock", type:"function", stateMutability:"payable", inputs:[{name:"beneficiary",type:"address"},{name:"releaseAt",type:"uint256"},{name:"note",type:"string"}], outputs:[{type:"uint256"}] },
  { name:"claim", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"getLock", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"tuple",components:[{name:"beneficiary",type:"address"},{name:"amount",type:"uint256"},{name:"releaseAt",type:"uint256"},{name:"claimed",type:"bool"},{name:"note",type:"string"},{name:"creator",type:"address"}]}] },
  { name:"getMyLocks", type:"function", stateMutability:"view", inputs:[{name:"user",type:"address"}], outputs:[{type:"uint256[]"}] },
  { name:"getMySent", type:"function", stateMutability:"view", inputs:[{name:"user",type:"address"}], outputs:[{type:"uint256[]"}] },
  { name:"totalLocks", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string,React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14,marginRight:8},
};
type VestLock={beneficiary:string;amount:bigint;releaseAt:bigint;claimed:boolean;note:string;creator:string};
function LockCard({id}:{id:bigint}){
  const {address}=useAccount();
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getLock",args:[id]});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const l=data as VestLock;
  const unlocked=Date.now()/1000>=Number(l.releaseAt);
  const canClaim=address?.toLowerCase()===l.beneficiary.toLowerCase()&&unlocked&&!l.claimed;
  return(
    <div style={s.card}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontWeight:700}}>🔐 {l.note||"Lock #"+id.toString()}</span>
        <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:l.claimed?"#1e2533":unlocked?ACCENT+"22":"#15803d22",color:l.claimed?"#64748b":unlocked?ACCENT:"#4ade80"}}>{l.claimed?"Claimed":unlocked?"Unlocked!":"Locked"}</span>
      </div>
      <div style={{display:"flex",gap:20,marginBottom:10}}>
        <div><div style={{fontSize:12,color:"#64748b"}}>Amount</div><div style={{fontWeight:700,color:ACCENT}}>{formatEther(l.amount)} ETH</div></div>
        <div><div style={{fontSize:12,color:"#64748b"}}>Unlocks</div><div style={{fontWeight:700}}>{new Date(Number(l.releaseAt)*1000).toLocaleDateString()}</div></div>
      </div>
      {canClaim&&<button style={{...s.btn,opacity:isPending||isLoading?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claim",args:[id]})} disabled={isPending||isLoading}>{isPending||isLoading?"Claiming...":"Claim ETH 🔐"}</button>}
    </div>
  );
}
export default function App(){
  const {isConnected,address}=useAccount();
  const [tab,setTab]=useState<"received"|"sent"|"create">("received");
  const [form,setForm]=useState({beneficiary:"",amount:"0.01",note:"",releaseDate:""});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading:confirming}=useWaitForTransactionReceipt({hash});
  const {data:myLocks}=useReadContract({address:ADDR,abi:ABI,functionName:"getMyLocks",args:[address!],query:{enabled:!!address}});
  const {data:mySent}=useReadContract({address:ADDR,abi:ABI,functionName:"getMySent",args:[address!],query:{enabled:!!address}});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalLocks"});
  return(
    <div style={s.page}>
      <div style={s.header}><div><div style={s.title}>🔐 HelixLock</div><div style={{fontSize:13,color:"#64748b"}}>ETH vesting lock • {total?.toString()??0} locks</div></div><ConnectButton/></div>
      {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to lock or claim ETH</div>:(
        <><div style={s.tabs}><button style={s.tab(tab==="received")} onClick={()=>setTab("received")}>Received</button><button style={s.tab(tab==="sent")} onClick={()=>setTab("sent")}>Sent</button><button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Lock</button></div>
        {tab==="received"&&<div>{(myLocks as bigint[])?.length?(myLocks as bigint[]).map(id=><LockCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No locks received</div>}</div>}
        {tab==="sent"&&<div>{(mySent as bigint[])?.length?(mySent as bigint[]).map(id=><LockCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No locks sent</div>}</div>}
        {tab==="create"&&<div style={s.card}>
          <div style={{fontWeight:700,marginBottom:16}}>Lock ETH for Someone</div>
          <label style={s.label}>Recipient Address</label><input style={s.input} value={form.beneficiary} onChange={e=>setForm({...form,beneficiary:e.target.value})} placeholder="0x..."/>
          <label style={s.label}>Amount (ETH)</label><input type="number" style={s.input} value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} step="0.001"/>
          <label style={s.label}>Note</label><input style={s.input} value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Gift, bonus, vesting..."/>
          <label style={s.label}>Release Date</label><input type="datetime-local" style={s.input} value={form.releaseDate} onChange={e=>setForm({...form,releaseDate:e.target.value})}/>
          <button style={{...s.btn,opacity:(isPending||confirming)?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createLock",args:[form.beneficiary as `0x${string}`,BigInt(Math.floor(new Date(form.releaseDate).getTime()/1000)),form.note],value:parseEther(form.amount||"0")})} disabled={isPending||confirming}>{isPending||confirming?"Locking...":"Lock ETH 🔐"}</button>
        </div>}</>
      )}
    </div>
  );
}