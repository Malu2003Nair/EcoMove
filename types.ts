export enum ComponentStatus {
  OPTIMAL = 'Optimal',
  WARNING = 'Warning',
  CRITICAL = 'Critical',
}

export interface MaintenanceTask {
  id: string;
  component: string;
  issue: string;
  category: 'Electrical' | 'Mechanical' | 'Software' | 'Thermal';
  riskLevel: 'Critical' | 'Warning' | 'Info';
  dtc?: string; // Diagnostic Trouble Code
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'In Progress' | 'Resolved';
  predictedFailureTime: string;
  costEstimate: number;
}

export interface SensorData {
  vibration: number; // 0-100
  temperature: number; // Celsius
  efficiency: number; // 0-100%
  status: ComponentStatus;
}

export interface HarvestData {
  time: string;
  energy: number; // Watts
}

export interface SystemState {
  batteryLevel: number; // 0-100
  speed: number; // km/h
  aiConfidence: number; // 0-100%
  energyHarvestingRate: number; // Watts
  activeIssues: MaintenanceTask[];
}