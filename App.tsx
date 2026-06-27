import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, Zap, AlertTriangle, CheckCircle, Settings, PlusCircle, 
  Wind, Server, Play, Pause, ShieldAlert, Navigation, RotateCcw, Thermometer,
  Gauge, TrendingUp, TrendingDown, Minus, AlertOctagon, Download, ScanLine, ArrowUpRight, Cpu, Wifi, Battery,
  BrainCircuit, Layers, Save, Terminal, Sun, CloudRain, CloudFog, Moon, FileWarning, Flame
} from 'lucide-react';
import { Vehicle3D } from './components/Vehicle3D';
import { EnergyChart } from './components/EnergyChart';
import { AiConfidenceChart } from './components/AiConfidenceChart';
import { HarvestData, MaintenanceTask } from './types';

const INITIAL_TASKS: MaintenanceTask[] = [
  { 
    id: '1', 
    component: 'Piezo Sensor FL', 
    issue: 'Calibration Drift', 
    category: 'Electrical',
    riskLevel: 'Warning',
    dtc: 'C1045', 
    priority: 'Low', 
    status: 'Pending', 
    predictedFailureTime: '48h', 
    costEstimate: 120 
  },
  { 
    id: '2', 
    component: 'Inverter Module', 
    issue: 'Thermal Runaway Risk', 
    category: 'Thermal',
    riskLevel: 'Critical',
    dtc: 'P0A3C', 
    priority: 'High', 
    status: 'Pending', 
    predictedFailureTime: 'IMMEDIATE', 
    costEstimate: 2400 
  },
  { 
    id: '3', 
    component: 'LiDAR Unit', 
    issue: 'Optical Obstruction', 
    category: 'Software',
    riskLevel: 'Warning',
    dtc: 'U1101', 
    priority: 'Medium', 
    status: 'Pending', 
    predictedFailureTime: '12h', 
    costEstimate: 850 
  },
  { 
    id: '4', 
    component: 'Brake Actuator', 
    issue: 'Pressure Loss', 
    category: 'Mechanical',
    riskLevel: 'Critical',
    dtc: 'C0034', 
    priority: 'High', 
    status: 'Pending', 
    predictedFailureTime: '2h', 
    costEstimate: 1500 
  },
];

// Alert Component
const AlertBanner = ({ message, type, onClose }: { message: string, type: 'warning' | 'critical', onClose: () => void }) => (
  <div className={`fixed top-24 right-4 z-50 p-4 rounded-lg shadow-2xl border-l-4 backdrop-blur-md animate-float ${
    type === 'critical' ? 'bg-red-950/80 border-red-500 text-white' : 'bg-yellow-950/80 border-yellow-500 text-white'
  } max-w-sm`}>
    <div className="flex items-start gap-3">
      {type === 'critical' ? <AlertOctagon className="w-6 h-6 text-red-500 shrink-0" /> : <AlertTriangle className="w-6 h-6 text-yellow-500 shrink-0" />}
      <div>
        <h4 className="font-mono font-bold text-lg uppercase">{type === 'critical' ? 'CRITICAL ALERT' : 'SYSTEM WARNING'}</h4>
        <p className="text-sm opacity-90">{message}</p>
        <button 
          onClick={onClose} 
          className="mt-2 text-xs border border-white/20 px-3 py-1 rounded bg-black/20 hover:bg-white/10 transition-all hover:scale-105 active:scale-95"
        >
          Dismiss
        </button>
      </div>
    </div>
  </div>
);

// Status Badge Component
const StatusBadge = ({ label, status, icon: Icon }: { label: string, status: 'optimal' | 'warning' | 'critical', icon: any }) => {
  const colors = {
    optimal: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    warning: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    critical: 'text-red-400 bg-red-500/10 border-red-500/20'
  };
  return (
    <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded border ${colors[status]} backdrop-blur-sm transition-all duration-300 hover:scale-105 active:scale-95 hover:shadow-[0_0_10px_currentColor] cursor-default`}>
      <Icon className="w-3 h-3" />
      <span className="text-[10px] font-mono font-bold tracking-wider">{label}</span>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'optimal' ? 'bg-emerald-400' : status === 'warning' ? 'bg-yellow-400 animate-pulse' : 'bg-red-400 animate-pulse'}`}></span>
    </div>
  );
};

type Trend = 'up' | 'down' | 'stable';

export default function App() {
  // State for Simulation
  const [isPlaying, setIsPlaying] = useState(true);
  const [mode, setMode] = useState<'ECO' | 'SPORT' | 'OFFROAD'>('SPORT');
  const [speed, setSpeed] = useState(60); 
  const [vibrationIntensity, setVibrationIntensity] = useState(40); 
  const [batteryLevel, setBatteryLevel] = useState(78);
  
  // Energy States
  const [harvestRate, setHarvestRate] = useState(0);
  const [kineticInput, setKineticInput] = useState(0);
  const [solarInput, setSolarInput] = useState(0);
  const [thermalInput, setThermalInput] = useState(0);

  const [aiConfidence, setAiConfidence] = useState(98);
  const [tasks, setTasks] = useState<MaintenanceTask[]>(INITIAL_TASKS);
  
  // Environment State
  const [weather, setWeather] = useState<'CLEAR' | 'RAIN' | 'FOG'>('CLEAR');
  const [timeOfDay, setTimeOfDay] = useState<'DAY' | 'NIGHT'>('NIGHT');

  // Debug Overlay State
  const [showDebug, setShowDebug] = useState(false);
  
  // Confirmation Dialog State
  const [confirmationDialog, setConfirmationDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'warning'
  });

  const closeConfirmation = () => setConfirmationDialog(prev => ({ ...prev, isOpen: false }));
  
  // Charts
  const [chartData, setChartData] = useState<HarvestData[]>(
    Array.from({ length: 20 }, (_, i) => ({ time: '', energy: 30 + Math.random() * 10 }))
  );
  const [confidenceData, setConfidenceData] = useState<{time: string, value: number}[]>(
    Array.from({ length: 20 }, (_, i) => ({ time: '', value: 95 + Math.random() * 5 }))
  );

  const [alert, setAlert] = useState<{message: string, type: 'warning' | 'critical'} | null>(null);
  
  // Sensor State
  const [temperature, setTemperature] = useState(35);
  const [pressure, setPressure] = useState(2.1);
  const [isScanning, setIsScanning] = useState(false);

  // Trends
  const [tempTrend, setTempTrend] = useState<Trend>('stable');
  const [pressureTrend, setPressureTrend] = useState<Trend>('stable');
  const [energyTrend, setEnergyTrend] = useState<Trend>('stable');
  
  // Refs for tracking previous values to calculate trends
  const prevValues = useRef({ temp: 35, pressure: 2.1, energy: 0 });
  
  // Ref for external debug display
  const physicsDebugRef = useRef<HTMLDivElement>(null);

  // Custom Issue Injection State
  const [customIssueComponent, setCustomIssueComponent] = useState('Suspension');
  const [customIssueType, setCustomIssueType] = useState('Wear Detected');

  // Helper to generate realistic DTCs based on component
  const getRealisticDTC = (component: string) => {
    const mappings: Record<string, string> = {
      'Brake': 'C0034', // RF Wheel Speed Sensor
      'LiDAR': 'U1101', // Lost Comm with Distance Sensing
      'Axle': 'P0500',  // Vehicle Speed Sensor
      'Battery': 'P0A80', // Replace Hybrid Battery Pack
      'Piezo': 'C1045', // Smart Sensor Fail
      'AI': 'U0401',    // Invalid Data Received
      'Suspension': 'C1041', // Level Control
      'Motor': 'P0A3C', // Drive Motor Inverter Over Temp
      'Inverter': 'P0A78', // Drive Motor Inverter Perf
      'Steering': 'C1555', // Chassis Control
      'Radar': 'C1A67', // Forward Looking Sensor
      'Camera': 'U023A', // Image Processing Module
      'Thermal': 'P0115', // Engine Coolant Temp
      'Cooling': 'P0A01', // Motor Electronics Coolant Temp
    };
    
    // Check specific mappings
    for (const key of Object.keys(mappings)) {
      if (component.includes(key)) return mappings[key];
    }

    // Fallback based on system type
    let prefix = 'U'; // Network/Undefined
    if (component.includes('Sensor') || component.includes('Actuator')) prefix = 'C'; // Chassis
    if (component.includes('Engine') || component.includes('Powertrain') || component.includes('Cell')) prefix = 'P'; // Powertrain
    if (component.includes('Body') || component.includes('Door') || component.includes('Window')) prefix = 'B'; // Body
    
    const code = Math.floor(Math.random() * 8999) + 1000;
    return `${prefix}${code}`;
  };

  // Predictive Failure Alert Logic & Task Injection
  useEffect(() => {
    // Automatic Task Injection for Low Confidence
    if (aiConfidence < 60) {
        const hasAiTask = tasks.some(t => t.component === 'AI Prediction Model');
        if (!hasAiTask) {
             const newTask: MaintenanceTask = {
                id: `ai-${Date.now()}`,
                component: 'AI Prediction Model',
                issue: 'Confidence Drift > 40%',
                category: 'Software',
                riskLevel: 'Critical',
                dtc: 'U0401', // Invalid Data Received from ECM/PCM
                priority: 'High',
                status: 'Pending',
                predictedFailureTime: 'IMMEDIATE',
                costEstimate: 2500
            };
            setTasks(prev => [newTask, ...prev]);
            setAlert({
                message: 'CRITICAL: AI Model Confidence Critical. Auto-recalibration required.',
                type: 'critical'
            });
        }
    }
  }, [aiConfidence, tasks]);

  // Simulation Loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPlaying) return;

      // 1. KINETIC Energy Harvesting (Piezo/Regen)
      // Simulating 4 active suspension dampers + regenerative braking trickle
      // Typical piezo damper ~15W on rough road. 4x15 = 60W.
      const baseKinetic = (speed * 0.5) + (vibrationIntensity * 0.8);
      const kineticVariance = Math.random() * 6 - 3;
      const currentKinetic = Math.max(0, Math.floor(baseKinetic + kineticVariance));
      setKineticInput(currentKinetic);

      // 2. SOLAR Energy Harvesting (REALISTIC VIPV MODEL)
      let currentSolar = 0;
      if (timeOfDay === 'DAY') {
         // A. Irradiance (G) Calculation [W/m²]
         // Standard Test Conditions (STC) = 1000 W/m²
         let G = 1000; 
         if (weather === 'RAIN') G = 150 + (Math.random() * 50); // Heavy overcast
         else if (weather === 'FOG') G = 400 + (Math.random() * 100); // Diffuse light
         else G = 950 + (Math.random() * 50); // Clear sky variations

         // B. Temperature Degradation
         // Panels heat up. Efficiency drops ~0.4% per °C above 25°C.
         // Est. Cell Temp = Ambient (25) + Solar Heating factor
         const cellTemp = 25 + (G / 800) * 25; 
         const tempLoss = 1 + (-0.004 * (cellTemp - 25)); // ~0.9 factor typically

         // C. System Efficiency (Inverter, wiring, dust)
         const sysEff = 0.85; 

         // D. Dynamic Sun Angle (Cosine Loss)
         // Simulates sun moving or vehicle turning relative to light source
         const timeFactor = Date.now() / 15000;
         const angleFactor = Math.abs(Math.sin(timeFactor)) * 0.3 + 0.7; // 70-100% exposure

         // E. Calculation
         // Array: 1.8 m² (Large Roof)
         // Efficiency: 22% (High-end Auto Grade)
         // P = Area * Eff * Irradiance * Derating
         const peakPower = 1.8 * 0.22 * G;
         const realPower = peakPower * tempLoss * sysEff * angleFactor;

         // F. Shading (Trees/Buildings)
         let shade = 1.0;
         if (speed > 5 && Math.random() > 0.85) shade = 0.3; // Passing shadows

         currentSolar = Math.max(0, Math.floor(realPower * shade));
      }
      setSolarInput(currentSolar);

      // 3. THERMAL Energy Harvesting (REALISTIC TEG MODEL)
      // Simulating a Thermoelectric Generator (TEG) on the cooling loop.
      // Output is proportional to Square of Delta T (Seebeck effect power curve approximation).
      const t_source = prevValues.current.temp; // Core system temp (state)
      const t_sink = 20; // Ambient / Radiator return
      const deltaT = Math.max(0, t_source - t_sink);
      
      // Automotive TEG typically produces ~40-50W at DeltaT=70°C
      // P = k * dT^2
      // 45 = k * 4900 => k ~= 0.009
      const tegK = 0.009;
      const rawThermal = tegK * Math.pow(deltaT, 2);
      const thermalVariance = (Math.random() * 1.5) - 0.75;
      
      const currentThermal = Math.max(0, Math.floor(rawThermal + thermalVariance));
      setThermalInput(currentThermal);

      // --- TOTAL HARVEST ---
      const totalEnergy = currentKinetic + currentSolar + currentThermal;
      setHarvestRate(totalEnergy);
      
      // Calculate Energy Trend (Total)
      const energyDiff = totalEnergy - prevValues.current.energy;
      if (Math.abs(energyDiff) > 2) {
          setEnergyTrend(energyDiff > 0 ? 'up' : 'down');
      } else {
          setEnergyTrend('stable');
      }

      // Battery Logic
      setBatteryLevel(prev => {
        const charge = totalEnergy * 0.001; // Charging from all sources
        const discharge = speed * 0.0005; 
        return Math.min(100, Math.max(0, prev + charge - discharge));
      });

      // Sensor Real-time Logic (Temp & Pressure)
      let newTemp = 35;
      setTemperature(prev => {
        const targetTemp = 30 + (speed * 0.4) + (vibrationIntensity * 0.1); 
        const diff = targetTemp - prev;
        newTemp = Number((prev + diff * 0.1 + (Math.random() - 0.5)).toFixed(1));
        
        const tempDiff = newTemp - prevValues.current.temp;
         if (Math.abs(tempDiff) > 0.1) {
            setTempTrend(tempDiff > 0 ? 'up' : 'down');
        } else {
            setTempTrend('stable');
        }
        return newTemp;
      });

      let newPressure = 2.1;
      setPressure(prev => {
         const targetPressure = 2.0 + (vibrationIntensity * 0.015);
         const diff = targetPressure - prev;
         newPressure = Number((prev + diff * 0.1 + (Math.random() * 0.05 - 0.025)).toFixed(2));
         
         const pressDiff = newPressure - prevValues.current.pressure;
         if (Math.abs(pressDiff) > 0.02) {
            setPressureTrend(pressDiff > 0 ? 'up' : 'down');
        } else {
            setPressureTrend('stable');
        }
         return newPressure;
      });
      
      prevValues.current = { temp: newTemp, pressure: newPressure, energy: totalEnergy };

      const now = new Date();
      const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;

      setChartData(prev => {
        const newData = [...prev, { time: timeStr, energy: totalEnergy }];
        if (newData.length > 20) return newData.slice(newData.length - 20);
        return newData;
      });

      setConfidenceData(prev => {
        const noise = (Math.random() - 0.5) * 2;
        const val = Math.min(100, Math.max(0, aiConfidence + noise));
        const newData = [...prev, { time: timeStr, value: val }];
        if (newData.length > 20) return newData.slice(newData.length - 20);
        return newData;
      });

    }, 1000);

    return () => clearInterval(interval);
  }, [speed, vibrationIntensity, isPlaying, aiConfidence, timeOfDay, weather]);

  // AI Diagnostic Scan
  const handleAiScan = () => {
    setIsScanning(true);
    setTimeout(() => {
        setIsScanning(false);
        const failureProb = (100 - aiConfidence) / 100;
        
        if (Math.random() < failureProb + 0.2) { 
            const potentialComponents = ['Brake Actuator', 'LiDAR Sensor', 'Rear Axle', 'Battery Cell 4'];
            const comp = potentialComponents[Math.floor(Math.random() * potentialComponents.length)];
            
            const newIssue: MaintenanceTask = {
                id: Date.now().toString(),
                component: comp,
                issue: 'Wear Pattern Identified',
                category: 'Mechanical',
                riskLevel: 'Warning',
                dtc: getRealisticDTC(comp),
                priority: 'Medium',
                status: 'Pending',
                predictedFailureTime: '14 Days',
                costEstimate: 450
            };
            setTasks(prev => [newIssue, ...prev]);
            setAlert({ message: `Predictive Maintenance: Early wear pattern identified in ${comp}.`, type: 'warning' });
        } else {
             setAlert({ message: 'Diagnostic Complete: System signatures nominal.', type: 'warning' });
        }
    }, 2000);
  };

  const handleInjectIssue = () => {
    const isCritical = Math.random() > 0.5;
    const newTask: MaintenanceTask = {
      id: Date.now().toString(),
      component: customIssueComponent,
      issue: customIssueType,
      category: customIssueComponent.includes('Sensor') || customIssueComponent.includes('AI') ? 'Software' : 'Mechanical',
      riskLevel: isCritical ? 'Critical' : 'Warning',
      dtc: getRealisticDTC(customIssueComponent),
      priority: isCritical ? 'High' : 'Medium',
      status: 'Pending',
      predictedFailureTime: isCritical ? 'IMMEDIATE' : '72h',
      costEstimate: Math.floor(Math.random() * 500) + 100
    };
    
    setTasks(prev => [newTask, ...prev]);
    setAlert({
      message: `Predictive AI detected ${isCritical ? 'CRITICAL' : 'potential'} failure in ${customIssueComponent}.`,
      type: isCritical ? 'critical' : 'warning'
    });
  };

  // Wrapper for Confirmation Actions
  const handleConfirmInject = () => {
    setConfirmationDialog({
      isOpen: true,
      title: 'CONFIRM FAULT INJECTION',
      message: `You are about to inject a '${customIssueType}' fault into the '${customIssueComponent}' system. This may destabilize the active simulation. Proceed?`,
      type: 'warning',
      onConfirm: () => {
        handleInjectIssue();
        closeConfirmation();
      }
    });
  };

  const handleEStop = () => {
    setConfirmationDialog({
      isOpen: true,
      title: 'EMERGENCY STOP',
      message: 'Are you sure you want to trigger the Emergency Stop sequence? This will immediately halt all drive systems and reset velocity to zero.',
      type: 'danger',
      onConfirm: () => {
        setSpeed(0);
        setVibrationIntensity(0);
        setAlert({ message: 'EMERGENCY STOP TRIGGERED. SYSTEMS HALTED.', type: 'critical' });
        closeConfirmation();
      }
    });
  };

  const resolveTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: 'Resolved' } : t));
    const remainingCritical = tasks.filter(t => t.id !== id && t.status !== 'Resolved' && t.priority === 'High');
    if (remainingCritical.length === 0) setAlert(null);
  };
  
  const handleExportData = () => {
      const csvContent = "data:text/csv;charset=utf-8," 
          + "Time,TotalEnergy(W),Kinetic(W),Solar(W),Thermal(W),Battery(%),Temperature(C)\n"
          + chartData.map((d, i) => {
              // Note: ChartData only stores total energy in state history for simplicity, 
              // but ideally we'd store the breakdown. For CSV export we'll use current values for the last row
              // or just generic structure. Using current values for simplicity.
              return `${d.time},${d.energy},${kineticInput},${solarInput},${thermalInput},${batteryLevel.toFixed(1)},${temperature}`;
          }).join("\n");
          
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", "ecomove_telemetry.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleSaveState = () => {
    const state = {
      speed,
      vibrationIntensity,
      batteryLevel,
      aiConfidence,
      weather,
      timeOfDay
    };
    localStorage.setItem('ecoMoveSimState', JSON.stringify(state));
    setAlert({ message: 'Simulation state successfully saved to storage.', type: 'warning' });
  };

  const activeIssuesCount = tasks.filter(t => t.status !== 'Resolved').length;
  const criticalIssuesCount = tasks.filter(t => t.status !== 'Resolved' && t.priority === 'High').length;

  const priorityOrder = { 'High': 0, 'Medium': 1, 'Low': 2 };
  const sortedTasks = [...tasks].sort((a, b) => {
      if (a.status === 'Resolved' && b.status !== 'Resolved') return 1;
      if (a.status !== 'Resolved' && b.status === 'Resolved') return -1;
      return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  const handleModeChange = (newMode: 'ECO' | 'SPORT' | 'OFFROAD') => {
    setMode(newMode);
    if (newMode === 'ECO') {
      setSpeed(45);
      setVibrationIntensity(20);
    } else if (newMode === 'SPORT') {
      setSpeed(110);
      setVibrationIntensity(40);
    } else {
      setSpeed(30);
      setVibrationIntensity(90);
    }
  };
  
  const getTempStatus = (t: number) => {
      if (t > 80) return { color: 'text-red-500', label: 'CRITICAL', border: 'border-red-500', bg: 'bg-red-500/10', pulse: 'animate-pulse' };
      if (t > 60) return { color: 'text-yellow-500', label: 'WARNING', border: 'border-yellow-500', bg: 'bg-yellow-500/10', pulse: '' };
      return { color: 'text-emerald-400', label: 'OPTIMAL', border: 'border-emerald-500/20', bg: 'bg-tech-900/50', pulse: '' };
  };

  const getPressureStatus = (p: number) => {
      if (p > 3.2) return { color: 'text-red-500', label: 'CRITICAL', border: 'border-red-500', bg: 'bg-red-500/10', pulse: 'animate-pulse' };
      if (p > 2.8) return { color: 'text-yellow-500', label: 'WARNING', border: 'border-yellow-500', bg: 'bg-yellow-500/10', pulse: '' };
      return { color: 'text-emerald-400', label: 'OPTIMAL', border: 'border-emerald-500/20', bg: 'bg-tech-900/50', pulse: '' };
  };

  const TrendIcon = ({ trend }: { trend: Trend }) => {
      if (trend === 'up') return <TrendingUp className="w-3 h-3" />;
      if (trend === 'down') return <TrendingDown className="w-3 h-3" />;
      return <Minus className="w-3 h-3" />;
  };

  const tempStatus = getTempStatus(temperature);
  const pressStatus = getPressureStatus(pressure);

  return (
    <div className="min-h-screen bg-tech-950 text-slate-200 font-sans selection:bg-cyber-blue selection:text-black pb-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-tech-900 via-tech-950 to-black">
      
      {/* HUD Header */}
      <header className="bg-tech-950/80 border-b border-white/5 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-6 py-2 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-cyber-blue blur-lg opacity-20"></div>
              <Wind className="text-cyber-blue w-8 h-8 relative z-10" />
            </div>
            <div>
              <h1 className="text-2xl font-mono font-bold tracking-widest text-white uppercase">EcoMove <span className="text-cyber-blue">OS</span></h1>
              <div className="flex items-center gap-2 text-[10px] text-cyber-blue/60 uppercase tracking-[0.2em]">
                 <span>Connected</span>
                 <span className="w-1.5 h-1.5 bg-cyber-blue rounded-full animate-pulse shadow-[0_0_8px_#00f0ff]"></span>
                 <span>Sync: 4ms</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
             {/* System Status Badges */}
             <div className="hidden md:flex gap-2">
               <StatusBadge 
                  label="AI_CORE" 
                  icon={Cpu} 
                  status={aiConfidence > 80 ? 'optimal' : aiConfidence > 60 ? 'warning' : 'critical'} 
               />
               <StatusBadge 
                  label="NET_LINK" 
                  icon={Wifi} 
                  status="optimal" 
               />
               <StatusBadge 
                  label="PWR_GRID" 
                  icon={Battery} 
                  status={batteryLevel > 20 ? 'optimal' : 'critical'} 
               />
             </div>

             <div className="hidden md:flex gap-1 border-l border-white/10 pl-6">
                <button 
                  onClick={() => handleModeChange('ECO')} 
                  className={`px-4 py-1 text-xs font-mono border border-cyber-blue/30 rounded-l transition-all duration-300 hover:scale-105 active:scale-95 ${mode === 'ECO' ? 'bg-cyber-blue text-black font-bold shadow-[0_0_10px_rgba(0,240,255,0.4)]' : 'text-cyber-blue hover:bg-cyber-blue/10'}`}
                >
                  ECO
                </button>
                <button 
                  onClick={() => handleModeChange('SPORT')} 
                  className={`px-4 py-1 text-xs font-mono border-t border-b border-cyber-blue/30 transition-all duration-300 hover:scale-105 active:scale-95 ${mode === 'SPORT' ? 'bg-cyber-blue text-black font-bold shadow-[0_0_10px_rgba(0,240,255,0.4)]' : 'text-cyber-blue hover:bg-cyber-blue/10'}`}
                >
                  SPORT
                </button>
                <button 
                  onClick={() => handleModeChange('OFFROAD')} 
                  className={`px-4 py-1 text-xs font-mono border border-cyber-blue/30 rounded-r transition-all duration-300 hover:scale-105 active:scale-95 ${mode === 'OFFROAD' ? 'bg-cyber-blue text-black font-bold shadow-[0_0_10px_rgba(0,240,255,0.4)]' : 'text-cyber-blue hover:bg-cyber-blue/10'}`}
                >
                  OFF-ROAD
                </button>
             </div>
             
             <div className="text-right">
                <div className="text-xs text-slate-500 font-mono">SYSTEM INTEGRITY</div>
                <div className="flex items-center justify-end gap-2">
                   <div className={`text-xl font-bold font-mono ${criticalIssuesCount > 0 ? 'text-cyber-pink animate-pulse' : 'text-emerald-400'}`}>
                      {criticalIssuesCount > 0 ? 'WARNING' : 'NOMINAL'}
                   </div>
                   <Activity className={`w-4 h-4 ${criticalIssuesCount > 0 ? 'text-cyber-pink' : 'text-emerald-400'}`} />
                </div>
             </div>
          </div>
        </div>
      </header>

      {alert && <AlertBanner message={alert.message} type={alert.type} onClose={() => setAlert(null)} />}

      <main className="max-w-[1600px] mx-auto px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* LEFT COLUMN: CONTROL & INPUT */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-2">
             <div className="bg-tech-900/50 border border-white/5 p-3 rounded-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:border-emerald-500/30">
                <div className="text-slate-500 text-[10px] font-mono mb-1">BATTERY</div>
                <div className="text-xl font-mono text-white flex items-end gap-1">
                   {batteryLevel.toFixed(0)}<span className="text-sm text-slate-500 mb-1">%</span>
                </div>
                <div className="w-full h-1 bg-slate-800 mt-1 rounded-full overflow-hidden">
                   <div className="h-full bg-emerald-500" style={{width: `${batteryLevel}%`}}></div>
                </div>
             </div>
             <div className="bg-tech-900/50 border border-white/5 p-3 rounded-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:border-cyan-500/30">
                <div className="text-slate-500 text-[10px] font-mono mb-1">RANGE</div>
                <div className="text-xl font-mono text-white flex items-end gap-1">
                   {(batteryLevel * 3.5).toFixed(0)}<span className="text-sm text-slate-500 mb-1">km</span>
                </div>
                <div className="w-full h-1 bg-slate-800 mt-1 rounded-full overflow-hidden">
                   <div className="h-full bg-cyan-500" style={{width: `${batteryLevel}%`}}></div>
                </div>
             </div>
          </div>

          {/* Controls */}
          <section className="bg-tech-900/40 rounded-xl border border-white/10 p-4 backdrop-blur-md relative overflow-hidden group hover:shadow-[0_0_20px_rgba(0,240,255,0.05)] transition-all duration-300">
            <div className="absolute inset-0 bg-gradient-to-br from-cyber-blue/5 to-transparent pointer-events-none"></div>
            
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-cyber-blue font-mono font-bold flex items-center gap-2">
                <Settings className="w-4 h-4" /> PARAMETER CONTROL
              </h2>
              {/* Play/Pause Button */}
              <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className={`flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-200 hover:scale-110 active:scale-90 ${isPlaying ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-500/30 hover:shadow-[0_0_15px_rgba(52,211,153,0.4)]' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50 hover:bg-yellow-500/30 hover:shadow-[0_0_15px_rgba(250,204,21,0.4)]'}`}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
            </div>
            
            <div className="space-y-4 relative z-10">
              
              {/* Environment Controls (NEW) */}
              <div className="bg-black/30 p-2 rounded-lg border border-white/5 space-y-2">
                  <div className="text-xs text-slate-400 font-mono tracking-wider flex items-center gap-2">
                      <span>ENVIRONMENT SIMULATION</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                      <button onClick={() => setWeather('CLEAR')} className={`text-[10px] py-1.5 rounded border flex flex-col items-center gap-1 ${weather === 'CLEAR' ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}>
                          <Sun className="w-3 h-3" /> CLEAR
                      </button>
                      <button onClick={() => setWeather('RAIN')} className={`text-[10px] py-1.5 rounded border flex flex-col items-center gap-1 ${weather === 'RAIN' ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}>
                          <CloudRain className="w-3 h-3" /> RAIN
                      </button>
                      <button onClick={() => setWeather('FOG')} className={`text-[10px] py-1.5 rounded border flex flex-col items-center gap-1 ${weather === 'FOG' ? 'bg-slate-500/20 border-slate-500/50 text-slate-300' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}>
                          <CloudFog className="w-3 h-3" /> FOG
                      </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1 mt-2">
                      <button onClick={() => setTimeOfDay('DAY')} className={`text-[10px] py-1.5 rounded border flex items-center justify-center gap-2 ${timeOfDay === 'DAY' ? 'bg-sky-500/20 border-sky-500/50 text-sky-300' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}>
                          <Sun className="w-3 h-3" /> DAY
                      </button>
                      <button onClick={() => setTimeOfDay('NIGHT')} className={`text-[10px] py-1.5 rounded border flex items-center justify-center gap-2 ${timeOfDay === 'NIGHT' ? 'bg-indigo-900/40 border-indigo-500/50 text-indigo-300' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}>
                          <Moon className="w-3 h-3" /> NIGHT
                      </button>
                  </div>
              </div>

              {/* Speed Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <label className="text-xs text-slate-400 font-mono tracking-wider">VELOCITY</label>
                  <span className="font-mono text-lg text-white font-bold">{speed} <span className="text-xs text-slate-500">KM/H</span></span>
                </div>
                <input 
                  type="range" 
                  min="0" max="180" 
                  value={speed} 
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* Vibration Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <label className="text-xs text-slate-400 font-mono tracking-wider">ROAD FEEDBACK</label>
                  <span className="font-mono text-lg text-white font-bold">{vibrationIntensity} <span className="text-xs text-slate-500">%</span></span>
                </div>
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={vibrationIntensity} 
                  onChange={(e) => setVibrationIntensity(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              {/* AI Confidence Slider */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex justify-between items-end">
                  <label className="text-xs text-purple-400 font-mono tracking-wider flex items-center gap-1"><Cpu className="w-3 h-3" /> AI CONFIDENCE SIM</label>
                  <span className={`font-mono text-lg font-bold ${aiConfidence > 80 ? 'text-white' : 'text-red-400'}`}>{aiConfidence.toFixed(0)} <span className="text-xs text-slate-500">%</span></span>
                </div>
                <input 
                  type="range" 
                  min="0" max="100" 
                  value={aiConfidence} 
                  onChange={(e) => setAiConfidence(Number(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>
            </div>

             <div className="mt-4 pt-4 border-t border-white/5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={handleEStop} className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 py-1.5 rounded text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 hover:shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                     <ShieldAlert className="w-3 h-3" /> E-STOP
                  </button>
                  <button onClick={() => {setSpeed(60); setVibrationIntensity(20); setTasks([]); setAlert(null); setAiConfidence(98); setWeather('CLEAR'); setTimeOfDay('NIGHT'); }} className="bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 py-1.5 rounded text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                     <RotateCcw className="w-3 h-3" /> RESET
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-2">
                   <button 
                     onClick={() => setShowDebug(!showDebug)} 
                     className={`col-span-1 rounded flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 border ${showDebug ? 'bg-white/20 border-white/50 text-white' : 'bg-slate-800/50 border-white/10 text-slate-400'}`}
                     title="Toggle Physics Debug"
                   >
                     <Terminal className="w-3 h-3" />
                   </button>
                   <button onClick={handleSaveState} className="col-span-4 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 py-2 rounded text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                      <Save className="w-3 h-3" /> SAVE STATE
                   </button>
                </div>
             </div>
          </section>

          {/* Fault Injection */}
          <section className="bg-tech-900/40 rounded-xl border border-white/10 p-4 backdrop-blur-md hover:border-yellow-500/20 transition-all duration-300">
            <h2 className="text-yellow-500 font-mono font-bold mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> SIMULATE ANOMALY
            </h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                 <input 
                  type="text" 
                  value={customIssueComponent}
                  onChange={(e) => setCustomIssueComponent(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white font-mono focus:border-yellow-500 focus:outline-none focus:shadow-[0_0_10px_rgba(234,179,8,0.2)] transition-all"
                  placeholder="System"
                />
                 <input 
                  type="text" 
                  value={customIssueType}
                  onChange={(e) => setCustomIssueType(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white font-mono focus:border-yellow-500 focus:outline-none focus:shadow-[0_0_10px_rgba(234,179,8,0.2)] transition-all"
                  placeholder="Error Code"
                />
              </div>
              <button 
                onClick={handleConfirmInject}
                className="w-full py-2 bg-gradient-to-r from-yellow-600/20 to-orange-600/20 hover:from-yellow-600/30 hover:to-orange-600/30 text-yellow-500 border border-yellow-500/30 rounded flex items-center justify-center gap-2 transition-all font-mono text-sm font-bold uppercase tracking-wider hover:scale-[1.02] active:scale-[0.98] hover:shadow-[0_0_15px_rgba(234,179,8,0.3)]"
              >
                <PlusCircle className="w-4 h-4" /> Trigger Fault
              </button>
            </div>
          </section>
        </div>

        {/* CENTER COLUMN: MAIN VISUALIZATION */}
        <div className="lg:col-span-6 space-y-4">
          
          {/* 3D Viewer with Integrated HUD */}
          <section className="relative h-[500px] rounded-xl overflow-hidden border border-white/10 bg-tech-950/50 shadow-2xl group">
             {/* Live Feed Indicator (Top Left) */}
             <div className="absolute top-4 left-4 z-30 flex items-center gap-2 pointer-events-none bg-black/40 px-3 py-1 rounded-full border border-white/5 backdrop-blur-sm">
                <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-cyber-blue animate-pulse' : 'bg-yellow-500'}`}></span>
                <span className={`text-xs font-mono tracking-widest uppercase ${isPlaying ? 'text-cyber-blue' : 'text-yellow-500'}`}>
                   {isPlaying ? 'Live Twin Feed' : 'Simulation Paused'}
                </span>
             </div>

             {/* 3D Component */}
             <Vehicle3D 
                hasIssues={criticalIssuesCount > 0} 
                speed={speed} 
                isPlaying={isPlaying} 
                vibrationIntensity={vibrationIntensity} 
                mode={mode} 
                showDebug={showDebug} 
                weather={weather}
                timeOfDay={timeOfDay}
                debugContainerRef={physicsDebugRef}
             />
             
             {/* Integrated Energy Graph HUD (Bottom Overlay) */}
             <div className="absolute bottom-0 left-0 right-0 h-36 bg-gradient-to-t from-black/95 via-black/80 to-transparent p-4 flex flex-col justify-end z-20 pointer-events-none">
                 {/* Inner Content with pointer events enabled for interaction */}
                 <div className="pointer-events-auto w-full">
                     <div className="flex justify-between items-end mb-2">
                         <div>
                            <h2 className="text-emerald-400 font-mono font-bold flex items-center gap-2 text-sm mb-1">
                                <Zap className="w-4 h-4" /> MULTI-SOURCE REGENERATION
                            </h2>
                            {/* Energy Breakdown Pills */}
                            <div className="flex gap-2 mt-2">
                                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-blue-500/10 border border-blue-500/30">
                                   <Activity className="w-3 h-3 text-blue-400" />
                                   <div className="flex flex-col leading-none">
                                      <span className="text-[9px] text-slate-400 font-mono">KINETIC</span>
                                      <span className="text-xs text-blue-300 font-bold font-mono">{kineticInput}W</span>
                                   </div>
                                </div>
                                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30">
                                   <Sun className="w-3 h-3 text-amber-400" />
                                   <div className="flex flex-col leading-none">
                                      <span className="text-[9px] text-slate-400 font-mono">SOLAR</span>
                                      <span className="text-xs text-amber-300 font-bold font-mono">{solarInput}W</span>
                                   </div>
                                </div>
                                <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/10 border border-red-500/30">
                                   <Flame className="w-3 h-3 text-red-400" />
                                   <div className="flex flex-col leading-none">
                                      <span className="text-[9px] text-slate-400 font-mono">THERMAL</span>
                                      <span className="text-xs text-red-300 font-bold font-mono">{thermalInput}W</span>
                                   </div>
                                </div>
                            </div>
                         </div>
                         <div className="flex items-end gap-6">
                             <div className="text-right">
                                <div className="flex items-center justify-end gap-2 mb-1">
                                   <span className="text-xs font-mono text-slate-400 uppercase">{energyTrend === 'up' ? 'Input Rising' : 'Input Stable'}</span>
                                   <div className={`flex items-center justify-center w-5 h-5 rounded-full ${energyTrend === 'up' ? 'bg-emerald-500/20 text-emerald-400' : energyTrend === 'down' ? 'bg-red-500/20 text-red-400' : 'bg-slate-800 text-slate-400'}`}>
                                      <TrendIcon trend={energyTrend} />
                                   </div>
                                </div>
                                <div className="text-3xl font-mono font-bold text-white leading-none tracking-tighter">
                                      {harvestRate} <span className="text-sm text-slate-500 font-normal">W</span>
                                </div>
                                <div className="text-[10px] text-emerald-400 font-mono uppercase tracking-wider mt-1 opacity-80">Total Harvest Rate</div>
                             </div>
                             <button 
                                onClick={handleExportData} 
                                className="text-xs font-mono text-slate-400 hover:text-white flex items-center gap-1 border border-white/10 rounded px-2 py-2 hover:border-white/30 transition-all hover:scale-105 active:scale-95 hover:shadow-[0_0_10px_rgba(255,255,255,0.1)] bg-black/40 backdrop-blur-sm"
                                title="Export Data"
                             >
                                <Download className="w-4 h-4" />
                             </button>
                         </div>
                     </div>
                     
                     {/* Minimized Chart */}
                     <div className="h-16 w-full opacity-70 hover:opacity-100 transition-opacity duration-300 border-t border-white/5 pt-2">
                        <EnergyChart data={chartData} />
                     </div>
                 </div>
             </div>
          </section>

        </div>

        {/* RIGHT COLUMN: MAINTENANCE & AI */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          
          {/* AI Confidence Gauge */}
          <section className="bg-tech-900/40 rounded-xl border border-white/10 p-4 backdrop-blur-md">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-purple-400 font-mono font-bold flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4" /> PREDICTIVE AI MODEL
                </h2>
                <div className={`px-2 py-0.5 rounded text-[10px] font-bold border ${aiConfidence > 80 ? 'text-purple-400 border-purple-500/30 bg-purple-500/10' : 'text-red-400 border-red-500/30 bg-red-500/10'}`}>
                   v2.4.1
                </div>
             </div>

             <div className="relative pt-2 pb-2">
                <div className="flex justify-between text-xs font-mono text-slate-400 mb-2">
                   <span>CONFIDENCE SCORE</span>
                   <span className={aiConfidence > 80 ? 'text-white' : 'text-red-400'}>{aiConfidence.toFixed(1)}%</span>
                </div>
                {/* Confidence Bar */}
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden relative">
                   <div className="absolute inset-0 bg-slate-800 z-0"></div>
                   <div 
                      className={`h-full relative z-10 transition-all duration-1000 ${aiConfidence > 80 ? 'bg-gradient-to-r from-purple-600 to-indigo-400' : 'bg-red-500'}`} 
                      style={{ width: `${aiConfidence}%` }}
                   ></div>
                </div>
                
                {/* AI Confidence History Chart */}
                <AiConfidenceChart data={confidenceData} />
                
                {/* Run Diagnostic Button */}
                <button 
                  onClick={handleAiScan}
                  disabled={isScanning || !isPlaying}
                  className={`mt-3 w-full py-2 rounded text-xs font-mono font-bold flex items-center justify-center gap-2 border transition-all duration-200 uppercase tracking-wider hover:scale-[1.02] active:scale-[0.98] ${isScanning ? 'bg-purple-500/20 border-purple-500 text-purple-300 animate-pulse' : 'bg-slate-800 hover:bg-slate-700 border-white/10 text-white disabled:opacity-50 hover:shadow-[0_0_15px_rgba(168,85,247,0.3)]'}`}
                >
                    {isScanning ? <><ScanLine className="w-4 h-4 animate-spin" /> ANALYZING...</> : <><Layers className="w-4 h-4" /> TRIGGER PREDICTIVE SCAN</>}
                </button>
             </div>
          </section>

          {/* Maintenance Feed */}
          <section className="bg-tech-900/40 rounded-xl border border-white/10 flex-1 shadow-xl flex flex-col backdrop-blur-md overflow-hidden min-h-[200px]">
            <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
              <h2 className="text-blue-400 font-mono font-bold flex items-center gap-2">
                <Activity className="w-4 h-4" /> MAINTENANCE LOG
              </h2>
              <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-1 rounded border border-blue-500/20">{activeIssuesCount} ACTIVE</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {sortedTasks.length === 0 ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-600 opacity-50">
                    <CheckCircle className="w-12 h-12 mb-2" />
                    <p className="font-mono text-sm">SYSTEM OPTIMAL</p>
                 </div>
               ) : (
                 sortedTasks.map((task) => (
                    <div key={task.id} className={`group p-2 rounded-lg border transition-all duration-300 hover:translate-x-1 ${
                      task.status === 'Resolved' 
                        ? 'bg-transparent border-white/5 opacity-50 order-last' 
                        : task.priority === 'High' 
                          ? 'bg-red-950/30 border-red-500/50 hover:bg-red-950/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]' 
                          : 'bg-tech-800/50 border-white/10 hover:bg-tech-800 hover:border-white/20'
                    }`}>
                       <div className="flex justify-between items-start">
                          <div className="flex flex-col gap-1 w-full">
                            <span className={`font-mono text-sm font-bold ${task.priority === 'High' ? 'text-red-400' : 'text-white'}`}>{task.component}</span>
                            
                            {/* Updated DTC Display */}
                            {task.dtc && (
                                <div className="flex items-center gap-1.5 mt-1.5">
                                <FileWarning className={`w-3 h-3 ${task.priority === 'High' ? 'text-red-500' : 'text-slate-500'}`} />
                                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border flex items-center gap-1.5 ${
                                    task.priority === 'High' 
                                    ? 'text-red-200 bg-red-500/10 border-red-500/30' 
                                    : 'text-slate-400 bg-slate-900/60 border-white/5'
                                }`}>
                                    <span className="opacity-60 font-semibold tracking-wider">DTC</span>
                                    <span className={`${task.priority === 'High' ? 'text-white font-bold' : 'text-slate-300'}`}>{task.dtc}</span>
                                </span>
                                </div>
                            )}

                          </div>
                          <span className="text-[10px] text-slate-500 whitespace-nowrap ml-2">{task.predictedFailureTime}</span>
                       </div>
                       <div className="text-[10px] text-slate-400 mt-1 mb-2 leading-tight">{task.issue}</div>
                       
                       <div className="flex flex-wrap gap-1.5 mb-2">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-bold flex items-center gap-1 ${
                             task.priority === 'High' ? 'border-red-500 text-red-500 bg-red-500/10' : 
                             task.priority === 'Medium' ? 'border-orange-500 text-orange-500 bg-orange-500/10' :
                             'border-blue-500 text-blue-500 bg-blue-500/10'
                          }`}>
                            {task.priority} PRIORITY
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-bold flex items-center gap-1 ${
                             task.riskLevel === 'Critical' ? 'border-red-600 text-red-400 bg-red-900/20' : 
                             task.riskLevel === 'Warning' ? 'border-yellow-600 text-yellow-400 bg-yellow-900/20' :
                             'border-blue-600 text-blue-400 bg-blue-900/20'
                          }`}>
                            {task.riskLevel}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded border border-white/10 bg-white/5 text-slate-300 uppercase font-bold flex items-center gap-1">
                            {task.category === 'Electrical' && <Zap className="w-2.5 h-2.5" />}
                            {task.category === 'Mechanical' && <Settings className="w-2.5 h-2.5" />}
                            {task.category === 'Software' && <Cpu className="w-2.5 h-2.5" />}
                            {task.category === 'Thermal' && <Flame className="w-2.5 h-2.5" />}
                            {task.category}
                          </span>
                       </div>
                       
                       <div className="flex justify-between items-center">
                          {task.status !== 'Resolved' && (
                            <button 
                              onClick={() => resolveTask(task.id)}
                              className="text-[10px] bg-white/5 hover:bg-white/10 text-white px-2 py-1 rounded border border-white/10 transition-all hover:border-emerald-500 hover:text-emerald-400 hover:scale-105 active:scale-95 hover:shadow-[0_0_10px_rgba(52,211,153,0.3)]"
                            >
                              INITIATE REPAIR
                            </button>
                          )}
                       </div>
                    </div>
                 ))
               )}
            </div>
          </section>

          {/* Physics Debug Panel (Moved from Overlay) */}
          {showDebug && (
            <section className="bg-tech-900/40 rounded-xl border border-white/10 p-4 backdrop-blur-md animate-in fade-in slide-in-from-top-4">
                 <div className="flex justify-between items-center mb-2 border-b border-white/10 pb-2">
                    <h2 className="text-slate-300 font-mono font-bold flex items-center gap-2 text-xs tracking-wider">
                      <Terminal className="w-3 h-3" /> PHYSICS TELEMETRY
                    </h2>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                 </div>
                 <div ref={physicsDebugRef} className="font-mono text-xs text-slate-400 space-y-1">
                     Initializing Stream...
                 </div>
            </section>
          )}

          {/* Sensor Grid - Real-time Visualization */}
          <div className="grid grid-cols-2 gap-2">
             {/* Thermal Sensor */}
             <div className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 group transition-all duration-300 relative overflow-hidden hover:-translate-y-1 hover:shadow-lg ${tempStatus.bg} ${tempStatus.border} hover:border-opacity-50`}>
                {/* Glow Effect for Critical Status */}
                {temperature > 80 && <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none"></div>}
                
                <div className="w-full flex justify-between items-start relative z-10">
                   <Thermometer className={`w-4 h-4 ${tempStatus.color} ${tempStatus.pulse}`} />
                   <div className={`text-[9px] font-bold px-1 rounded uppercase tracking-wider ${tempStatus.color} bg-black/40`}>{tempStatus.label}</div>
                </div>
                <div className="flex items-end gap-1 relative z-10">
                   <span className={`text-2xl font-mono font-bold ${tempStatus.color}`}>{temperature.toFixed(1)}°</span>
                   <TrendIcon trend={tempTrend} />
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative z-10">
                   <div className={`h-full transition-all duration-500 ${temperature > 80 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (temperature/100)*100)}%`}}></div>
                </div>
                <div className="text-[10px] text-slate-500 font-mono relative z-10">CORE TEMP (C)</div>
             </div>

             {/* Pressure Sensor */}
             <div className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 group transition-all duration-300 relative overflow-hidden hover:-translate-y-1 hover:shadow-lg ${pressStatus.bg} ${pressStatus.border} hover:border-opacity-50`}>
                {/* Glow Effect for Critical Status */}
                {pressure > 3.2 && <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none"></div>}

                <div className="w-full flex justify-between items-start relative z-10">
                   <Gauge className={`w-4 h-4 ${pressStatus.color} ${pressStatus.pulse}`} />
                   <div className={`text-[9px] font-bold px-1 rounded uppercase tracking-wider ${pressStatus.color} bg-black/40`}>{pressStatus.label}</div>
                </div>
                <div className="flex items-end gap-1 relative z-10">
                   <span className={`text-2xl font-mono font-bold ${pressStatus.color}`}>{pressure.toFixed(2)}</span>
                   <TrendIcon trend={pressureTrend} />
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden relative z-10">
                   <div className={`h-full transition-all duration-500 ${pressure > 3.0 ? 'bg-red-500' : 'bg-yellow-500'}`} style={{ width: `${Math.min(100, (pressure/4)*100)}%`}}></div>
                </div>
                <div className="text-[10px] text-slate-500 font-mono relative z-10">HYDRAULIC (BAR)</div>
             </div>
          </div>

        </div>
      </main>

      {/* Confirmation Dialog */}
      {confirmationDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
           <div className={`w-full max-w-md bg-tech-950 border ${confirmationDialog.type === 'danger' ? 'border-red-500 shadow-[0_0_50px_rgba(239,68,68,0.2)]' : 'border-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.2)]'} rounded-xl overflow-hidden scale-100 animate-in zoom-in-95 duration-200`}>
              <div className={`p-4 border-b ${confirmationDialog.type === 'danger' ? 'bg-red-500/10 border-red-500/30' : 'bg-yellow-500/10 border-yellow-500/30'} flex items-center gap-3`}>
                  {confirmationDialog.type === 'danger' ? <AlertOctagon className="w-6 h-6 text-red-500" /> : <AlertTriangle className="w-6 h-6 text-yellow-500" />}
                  <h3 className={`font-mono font-bold text-lg tracking-wider ${confirmationDialog.type === 'danger' ? 'text-red-400' : 'text-yellow-400'}`}>{confirmationDialog.title}</h3>
              </div>
              <div className="p-6 bg-tech-900/50">
                  <p className="text-slate-300 text-sm leading-relaxed font-sans">{confirmationDialog.message}</p>
              </div>
              <div className="p-4 border-t border-white/5 bg-black/40 flex justify-end gap-3">
                  <button 
                      onClick={closeConfirmation}
                      className="px-4 py-2 rounded text-xs font-mono font-bold text-slate-400 hover:text-white hover:bg-white/10 transition-colors border border-transparent hover:border-white/10"
                  >
                      CANCEL
                  </button>
                  <button 
                      onClick={confirmationDialog.onConfirm}
                      className={`px-6 py-2 rounded text-xs font-mono font-bold text-black transition-all hover:scale-105 active:scale-95 shadow-lg ${confirmationDialog.type === 'danger' ? 'bg-red-500 hover:bg-red-400 shadow-red-500/20' : 'bg-yellow-500 hover:bg-yellow-400 shadow-yellow-500/20'}`}
                  >
                      CONFIRM ACTION
                  </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}