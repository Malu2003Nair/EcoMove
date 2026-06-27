import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { HarvestData } from '../types';

interface EnergyChartProps {
  data: HarvestData[];
}

export const EnergyChart: React.FC<EnergyChartProps> = ({ data }) => {
  return (
    <div className="w-full h-full"> {/* Ensure container fills parent height which is h-64 in App.tsx */}
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorEnergy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="time" hide />
          <YAxis 
            stroke="#64748b" 
            fontSize={10} 
            tickFormatter={(value) => `${value}W`} 
            domain={[0, 'auto']} // Ensures chart always starts at 0 but scales up
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff', fontSize: '12px' }}
            itemStyle={{ color: '#34d399' }}
            labelStyle={{ color: '#94a3b8' }}
          />
          <ReferenceLine y={200} stroke="#fcee0a" strokeDasharray="3 3" label={{ value: 'TARGET', position: 'insideTopRight', fill: '#fcee0a', fontSize: 10, fontWeight: 'bold' }} />
          <Area 
            type="monotone" 
            dataKey="energy" 
            stroke="#10b981" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorEnergy)" 
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};