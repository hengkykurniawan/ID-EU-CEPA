import { useEffect, useRef } from 'react';
import type { EChartsOption } from 'echarts';
export default function Chart({option,label,dark}:{option:EChartsOption;label:string;dark:boolean}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let disposed=false; let chart:import('echarts').ECharts|undefined;
    const observer=new ResizeObserver(()=>chart?.resize());
    import('echarts').then(e=>{if(disposed||!ref.current)return;chart=e.init(ref.current,dark?'dark':undefined);chart.setOption({...option,backgroundColor:'transparent',animation:!matchMedia('(prefers-reduced-motion: reduce)').matches});observer.observe(ref.current);});
    return ()=>{disposed=true;observer.disconnect();chart?.dispose();};
  },[option,dark]);
  return <div ref={ref} className="chart" role="img" aria-label={label}/>;
}
