import React, { useEffect, useState } from "react";
import { supabase } from "../../supabase";
import { RefreshCw, Gift } from "lucide-react";
type Lead={id:string,name:string,email:string,phone:string|null,marketing_consent:boolean,created_at:string};
export default function OfferLeadsPanel() {
 const [rows,setRows]=useState<Lead[]>([]),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 async function refresh(){setLoading(true);setError("");const {data,error}=await supabase.from("offer_signups").select("id,name,email,phone,marketing_consent,created_at").order("created_at",{ascending:false}).limit(500);if(error){setError("Cannot load offer signups with this account.");setRows([]);}else setRows((data||[]) as Lead[]);setLoading(false);}
 useEffect(()=>{void refresh()},[]);
 return <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
 <div className="flex flex-wrap justify-between items-center gap-3"><div><div className="flex items-center gap-2"><Gift size={18} className="text-[#6d2639]"/><h2 className="font-bold text-lg">10% offer signups</h2></div><p className="text-stone-500 text-xs mt-1">Customer details submitted with consent by the combo collection form. Marketing is optional.</p></div><button onClick={refresh} className="flex items-center gap-2 border rounded-lg px-3 py-2"><RefreshCw size={14}/>Refresh</button></div>
 {loading?<p>Loading…</p>:error?<p role="alert" className="text-red-700">{error}</p>:rows.length===0?<p className="rounded-lg p-4 bg-stone-50 text-stone-600">No signups yet.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-y text-stone-500"><th className="p-2">Name</th><th>Email</th><th>Mobile</th><th>Marketing opt-in</th><th>Received</th></tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-b"><td className="p-2">{r.name}</td><td>{r.email}</td><td>{r.phone||"—"}</td><td>{r.marketing_consent?"Yes":"No"}</td><td>{new Date(r.created_at).toLocaleString("en-IN")}</td></tr>)}</tbody></table></div>}
 </section>;
}
