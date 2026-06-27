import React from 'react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

interface AiConfidenceChartProps {
  data: { time: string; value: number }[];
}

export const AiConfidenceChart: React.FC<AiConfidenceChartProps> = ({ data }) => {
  return (
    <div className="w-full h-24 mt-2 bg-black/20 rounded-lg overflow-hidden border border-purple-500/10">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorConfidence" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.5}/>
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis dataKey="time" hide />
          <YAxis domain={[0, 100]} hide />
          <Tooltip 
            cursor={{ stroke: 'rgba(168, 85, 247, 0.4)', strokeWidth: 1 }}
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#8b5cf6', color: '#fff', fontSize: '10px' }}
            itemStyle={{ color: '#d8b4fe' }}
            labelStyle={{ display: 'none' }}
            formatter={(value: number) => [`${value}%`, 'Confidence']}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke="#a855f7" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorConfidence)" 
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};