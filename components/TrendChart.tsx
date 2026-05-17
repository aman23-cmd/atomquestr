'use client'

import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts'

const data = [
  { quarter: 'Q1', Sales: 72, Engineering: 85, HR: 68 },
  { quarter: 'Q2', Sales: 78, Engineering: 88, HR: 74 },
  { quarter: 'Q3', Sales: 82, Engineering: 90, HR: 79 },
  { quarter: 'Q4', Sales: 88, Engineering: 93, HR: 85 },
]

export default function TrendChart() {
  return (
    <div className="w-full h-[300px] bg-zinc-950 p-4 rounded-2xl border border-zinc-900">
      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">
        Quarterly Achievement Trends (Planned vs Actual)
      </h3>
      
      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
          <XAxis 
            dataKey="quarter" 
            stroke="#52525b" 
            fontSize={11}
            tickLine={false}
          />
          <YAxis 
            domain={[0, 100]} 
            unit="%" 
            stroke="#52525b" 
            fontSize={11}
            tickLine={false}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#09090b', 
              borderColor: '#27272a',
              borderRadius: '12px',
              fontSize: '11px',
              color: '#fff'
            }}
          />
          <Legend 
            wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
          />
          <Line 
            type="monotone" 
            dataKey="Sales" 
            stroke="#3B8BD4" 
            strokeWidth={3}
            activeDot={{ r: 6 }} 
          />
          <Line 
            type="monotone" 
            dataKey="Engineering" 
            stroke="#1D9E75" 
            strokeWidth={3}
            activeDot={{ r: 6 }} 
          />
          <Line 
            type="monotone" 
            dataKey="HR" 
            stroke="#D85A30" 
            strokeWidth={3}
            activeDot={{ r: 6 }} 
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
