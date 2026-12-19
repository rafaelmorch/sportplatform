type Metric = { label: string; value: string | number };

function MetricValue({value}:{value:string|number}){
 const text=String(value);
 const match=text.match(/^(.+?)\s+(km|\/km|kcal)$/);
 return <strong className="rc-metric-value">{match?<>{match[1]}<span className="rc-metric-unit"> {match[2]}</span></>:text}</strong>;
}

export default function RunClubMetrics({metrics,total=false}:{metrics:Metric[];total?:boolean}){
 return <div className={"rc-stats rc-performance-stats"+(total?" rc-totals":"")} aria-label={total?"Resumo das atividades":"Dados do treino"}>
  {metrics.map(({label,value})=><div className="rc-metric" key={label}><small className="rc-metric-label">{label}</small><MetricValue value={value}/></div>)}
 </div>;
}
