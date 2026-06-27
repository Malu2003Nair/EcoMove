import React, { useRef, useEffect, useState } from 'react';

interface Vehicle3DProps {
  hasIssues: boolean;
  speed: number;
  isPlaying: boolean;
  vibrationIntensity: number;
  mode: 'ECO' | 'SPORT' | 'OFFROAD';
  showDebug: boolean;
  weather: 'CLEAR' | 'RAIN' | 'FOG';
  timeOfDay: 'DAY' | 'NIGHT';
}

// Mode Configuration: Defines physics constants for different driving modes
const PHYSICS_CONFIG = {
  ECO: {
    accelFactor: 0.02,
    dragFactor: 0.005,
    suspensionStiffness: 0.12, 
    suspensionTravel: 0.8, 
    damping: 0.2, 
    grip: 0.9,
    rollFactor: 0.6,
    rideHeight: 0,
    springK: 0.05
  },
  SPORT: {
    accelFactor: 0.15,
    dragFactor: 0.02,
    suspensionStiffness: 0.02,
    suspensionTravel: 0.3,
    damping: 0.4,
    grip: 1.8,
    rollFactor: 0.25,
    rideHeight: -12, // Lower ride height
    springK: 0.15 // Stiffer suspension
  },
  OFFROAD: {
    accelFactor: 0.05,
    dragFactor: 0.08,
    suspensionStiffness: 0.4,
    suspensionTravel: 3.0,
    damping: 0.1,
    grip: 0.65,
    rollFactor: 1.4,
    rideHeight: 12, // Higher ride height
    springK: 0.02
  }
};

const MODE_COLORS = {
  ECO: { r: 34, g: 211, b: 238 }, // Cyan
  SPORT: { r: 244, g: 63, b: 94 }, // Rose
  OFFROAD: { r: 245, g: 158, b: 11 } // Amber
};

const ALERT_COLOR = { r: 239, g: 68, b: 68 }; // Red

// Linear Interpolation Helper
const lerp = (start: number, end: number, t: number) => start * (1 - t) + end * t;

export const Vehicle3D: React.FC<Vehicle3DProps> = ({ hasIssues, speed, isPlaying, vibrationIntensity, mode, showDebug, weather, timeOfDay }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debugRef = useRef<HTMLDivElement>(null);
  
  const [rotation, setRotation] = useState({ x: -15, y: 35 });
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);
  
  // Physics & Visual State Refs for Blending
  // Initialize with current mode to start settled
  const physicsRef = useRef({ ...PHYSICS_CONFIG[mode] });
  const colorRef = useRef({ ...MODE_COLORS[mode] });

  // Physics Simulation Refs
  const currentSpeedRef = useRef(0);
  const driftAngleRef = useRef(0);
  const verticalVelocityRef = useRef(0); 
  const chassisYRef = useRef(0); 
  
  // Transition Impulse Ref (Pitch/Roll shake on mode change)
  const transitionImpulseRef = useRef({ pitch: 0, roll: 0 });
  
  const [steerAngle, setSteerAngle] = useState(0);

  // Visual Feedback State
  const [modeChangeAnim, setModeChangeAnim] = useState<{ active: boolean, mode: string } | null>(null);

  // Rain particles
  const [raindrops] = useState(() => Array.from({ length: 50 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 2,
    duration: 0.5 + Math.random() * 0.5
  })));

  // Trigger animations and impulses on Mode Change
  useEffect(() => {
    setModeChangeAnim({ active: true, mode });
    
    // 1. Vertical Impulse: Simulate suspension height adjustment mechanics
    // Pop up significantly for offroad, hunker down for sport
    if (mode === 'OFFROAD') {
       verticalVelocityRef.current += 4; 
    } else if (mode === 'SPORT') {
       verticalVelocityRef.current -= 2;
    } else {
       verticalVelocityRef.current += 1;
    }

    // 2. Rotational Impulse: Add a slight "shudder" to the chassis to show mechanical change
    transitionImpulseRef.current = {
        pitch: (Math.random() - 0.5) * 4,
        roll: (Math.random() - 0.5) * 4
    };

    const timer = setTimeout(() => {
        setModeChangeAnim(prev => prev ? { ...prev, active: false } : null);
    }, 2000);
    return () => clearTimeout(timer);
  }, [mode]);
  
  useEffect(() => {
    let animationId: number;
    
    const animate = () => {
      if (isPlaying) {
        timeRef.current += 1;
        
        // --- 1. BLENDING LOGIC ---
        const targetPhysics = PHYSICS_CONFIG[mode];
        const targetColor = hasIssues ? ALERT_COLOR : MODE_COLORS[mode];
        const blend = 0.04; // 4% blend per frame for smooth but responsive transition

        // Blend Physics Parameters
        const p = physicsRef.current;
        p.accelFactor = lerp(p.accelFactor, targetPhysics.accelFactor, blend);
        p.dragFactor = lerp(p.dragFactor, targetPhysics.dragFactor, blend);
        p.suspensionStiffness = lerp(p.suspensionStiffness, targetPhysics.suspensionStiffness, blend);
        p.suspensionTravel = lerp(p.suspensionTravel, targetPhysics.suspensionTravel, blend);
        p.damping = lerp(p.damping, targetPhysics.damping, blend);
        p.grip = lerp(p.grip, targetPhysics.grip, blend);
        p.rollFactor = lerp(p.rollFactor, targetPhysics.rollFactor, blend);
        p.rideHeight = lerp(p.rideHeight, targetPhysics.rideHeight, blend);
        p.springK = lerp(p.springK, targetPhysics.springK, blend);

        // Blend Color (Slower blend for colors for visual effect)
        const c = colorRef.current;
        c.r = lerp(c.r, targetColor.r, blend);
        c.g = lerp(c.g, targetColor.g, blend);
        c.b = lerp(c.b, targetColor.b, blend);

        // Update CSS Variable for dynamic coloring
        if (wrapperRef.current) {
           wrapperRef.current.style.setProperty('--vehicle-rgb', `${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}`);
        }

        // --- 2. PHYSICS ENGINE ---
        let currentGrip = p.grip;
        let environmentDrag = p.dragFactor;

        if (weather === 'RAIN') {
            currentGrip *= 0.6;
            environmentDrag *= 1.1;
        }

        // A. Speed & Drag
        const targetSpeed = speed;
        const prevSpeed = currentSpeedRef.current;
        const speedDiff = targetSpeed - prevSpeed;
        const dragForce = (prevSpeed * environmentDrag) * 0.1;
        const accelerationForce = speedDiff * p.accelFactor;
        const netAccel = accelerationForce - dragForce;
        currentSpeedRef.current += netAccel;
        
        // B. Suspension Physics (Vertical)
        // Road Noise Calculation
        const roadNoise = (Math.sin(timeRef.current * 0.6) * Math.cos(timeRef.current * 0.2)) * (Math.random() * 0.5 + 0.5);
        const intensityMult = vibrationIntensity / 20;
        const roadSurfaceY = roadNoise * intensityMult * p.suspensionTravel;
        
        let bumpOffset = 0;
        if (mode === 'OFFROAD' && Math.random() > 0.985) {
           bumpOffset = Math.random() * 10;
        }

        // Target Chassis Height (interpolated p.rideHeight changes smoothly)
        const targetY = -(p.rideHeight) + roadSurfaceY + bumpOffset;
        
        // Spring-Damper System
        const displacement = chassisYRef.current - targetY;
        const springForce = -p.springK * displacement;
        const dampingForce = -p.damping * verticalVelocityRef.current;
        
        verticalVelocityRef.current += springForce + dampingForce;
        chassisYRef.current += verticalVelocityRef.current;
        
        // C. Pitch (Acceleration Tilt + Transition Impulse)
        let pitch = -(netAccel * 15) * (1 + p.suspensionStiffness);
        pitch += (Math.random() - 0.5) * (vibrationIntensity / 30);
        
        // Decay transition impulses
        transitionImpulseRef.current.pitch *= 0.92;
        transitionImpulseRef.current.roll *= 0.92;
        
        pitch += transitionImpulseRef.current.pitch;

        // D. Steering & Roll
        const steerInput = Math.cos(timeRef.current * 0.05);
        setSteerAngle(steerInput * 15);
        
        const centrifugalForce = (currentSpeedRef.current / 50) * steerInput; 
        let roll = centrifugalForce * 12 * p.rollFactor;
        roll += transitionImpulseRef.current.roll;
        
        // E. Slip Dynamics
        let slipAngle = 0;
        if (Math.abs(centrifugalForce) > currentGrip) {
             const slip = (Math.abs(centrifugalForce) - currentGrip) * 3;
             driftAngleRef.current += (steerInput > 0 ? slip : -slip) * 0.5;
             slipAngle = slip;
        }
        driftAngleRef.current *= 0.9;
        const visualYaw = driftAngleRef.current;

        // F. Issue Simulation (Rattle)
        if (hasIssues) {
           const rattleX = (Math.random() - 0.5) * 1.5;
           const rattleZ = (Math.random() - 0.5) * 1.5;
           pitch += rattleX;
           roll += rattleZ;

           // Brake failure simulation sequence
           const brakeCycle = timeRef.current % 180;
           if (brakeCycle < 15) {
              const t = brakeCycle / 15;
              pitch += -8 * (1 - Math.pow(1 - t, 3)); 
           } else if (brakeCycle < 35) {
              const t = (brakeCycle - 15) / 20;
              pitch += -8 + (10 * Math.sin(t * Math.PI));
           } else if (brakeCycle < 50) {
              const t = (brakeCycle - 35) / 15;
              pitch += 2 * (1 - t);
           }
        }

        // Apply Transforms
        if (containerRef.current) {
          containerRef.current.style.transform = `
            rotateX(${rotation.x + pitch}deg) 
            rotateY(${rotation.y + visualYaw}deg) 
            rotateZ(${roll}deg)
            translateY(${chassisYRef.current}px)
          `;
        }

        // Update Debug Display
        if (showDebug && debugRef.current) {
            debugRef.current.innerHTML = `
                <div class="flex justify-between"><span>ACCEL:</span> <span class="${netAccel > 0 ? 'text-emerald-400' : 'text-rose-400'}">${netAccel.toFixed(3)} G</span></div>
                <div class="flex justify-between"><span>GRIP:</span> <span class="${weather === 'RAIN' ? 'text-yellow-400' : 'text-emerald-400'}">${currentGrip.toFixed(2)}</span></div>
                <div class="flex justify-between"><span>RIDE HEIGHT:</span> <span class="text-slate-300">${p.rideHeight.toFixed(1)}</span></div>
                <div class="flex justify-between border-t border-white/10 mt-1 pt-1"><span>SLIP:</span> <span class="${Math.abs(slipAngle) > 0.1 ? 'text-red-400 font-bold blink' : 'text-slate-400'}">${Math.abs(driftAngleRef.current).toFixed(2)}°</span></div>
            `;
        }
      }
      animationId = requestAnimationFrame(animate);
    };
    
    animate();
    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, speed, vibrationIntensity, rotation, hasIssues, mode, showDebug, weather]);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;
    setRotation(prev => ({
      x: Math.max(-45, Math.min(15, prev.x - deltaY * 0.5)),
      y: prev.y + deltaX * 0.5
    }));
    lastMousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  };

  const stateClass = hasIssues ? 'alert-state' : '';
  const isMoving = speed > 0 && isPlaying;
  const roadAnimDuration = isMoving ? `${200 / Math.max(speed, 1)}s` : '0s';
  const particleAnimDuration = isMoving ? `${150 / Math.max(speed, 1)}s` : '0s';
  const wheelAnimDuration = isMoving ? `${50 / Math.max(speed, 1)}s` : '0s';
  const playState = isPlaying ? 'running' : 'paused';

  // Dynamic CSS variables derived from blended colors
  const dynamicColor = 'rgba(var(--vehicle-rgb), 1)';
  const dynamicGlow = 'rgba(var(--vehicle-rgb), 0.5)';
  const dynamicShadow = '0 0 15px rgba(var(--vehicle-rgb), 0.6)';
  
  const shadowScale = Math.max(0.5, 1 - ((chassisYRef.current + physicsRef.current.rideHeight) / 60));

  const isNight = timeOfDay === 'NIGHT';

  return (
    <div 
      ref={wrapperRef}
      className={`relative w-full h-full min-h-[400px] flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing perspective-1000 transition-colors duration-1000 ${
          isNight ? 'bg-slate-950' : 'bg-slate-200'
      }`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ '--vehicle-rgb': '34, 211, 238' } as React.CSSProperties}
    >
      
      {/* HUD Overlays */}
      <div className={`absolute inset-0 pointer-events-none z-20 ${hasIssues ? 'animate-pulse' : ''}`}>
        <div className={`absolute top-0 left-0 w-full h-full transition-colors duration-1000 ${isNight ? 'bg-[radial-gradient(circle_at_center,transparent_30%,#000000_120%)]' : 'bg-[radial-gradient(circle_at_center,transparent_30%,#94a3b8_120%)]'}`}></div>
        <div 
            className="absolute top-4 left-6 font-mono text-xs border px-2 py-1 rounded opacity-70 transition-colors duration-300 backdrop-blur-sm"
            style={{ borderColor: dynamicColor, color: dynamicColor, backgroundColor: isNight ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.8)' }}
        >
          VELOCITY: {speed.toFixed(1)} km/h
        </div>
        <div className="absolute top-4 right-6 flex flex-col items-end gap-1">
           <div className={`font-mono text-[10px] px-2 rounded border border-white/10 ${isNight ? 'text-slate-500 bg-black/50' : 'text-slate-600 bg-white/50'}`}>
              SUSPENSION: {vibrationIntensity > 0 ? 'ACTIVE' : 'LOCKED'}
           </div>
           <div 
              className={`font-mono text-[10px] px-2 rounded border transition-colors duration-300 ${isNight ? 'bg-black/50' : 'bg-white/50'}`}
              style={{ borderColor: dynamicColor, color: dynamicColor }}
           >
              MODE: {mode}
           </div>
        </div>
        
        {/* Scanning Line */}
        <div 
            className="absolute top-0 w-full h-[2px] shadow-[0_0_15px_currentColor] opacity-50" 
            style={{ 
                backgroundColor: dynamicColor, 
                color: dynamicColor, 
                animationName: 'scan',
                animationDuration: '4s',
                animationTimingFunction: 'linear',
                animationIterationCount: 'infinite',
                animationPlayState: playState 
            }}
        ></div>
        
        {/* Issue Glitch Overlay */}
        {hasIssues && (
           <div className="absolute inset-0 bg-red-500/10 mix-blend-overlay animate-pulse pointer-events-none"></div>
        )}
      </div>

      {/* RAIN EFFECT */}
      {weather === 'RAIN' && (
          <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
             {raindrops.map(drop => (
                 <div 
                    key={drop.id}
                    className="absolute top-[-20px] w-[1px] bg-blue-200/40"
                    style={{
                        left: `${drop.left}%`,
                        height: '20px',
                        animationName: 'rain-fall',
                        animationDuration: `${drop.duration}s`,
                        animationTimingFunction: 'linear',
                        animationIterationCount: 'infinite',
                        animationDelay: `-${drop.delay}s`
                    }}
                 ></div>
             ))}
          </div>
      )}

      {/* FOG EFFECT */}
      {weather === 'FOG' && (
          <div className={`absolute inset-0 pointer-events-none z-20 bg-gradient-to-t opacity-40 ${isNight ? 'from-slate-900 via-slate-800' : 'from-slate-300 via-slate-200'} to-transparent`}></div>
      )}

      {/* DEBUG OVERLAY */}
      {showDebug && (
         <div className="absolute top-16 left-6 z-40 bg-black/80 border border-white/10 p-3 rounded font-mono text-[10px] text-slate-300 backdrop-blur-md w-48 shadow-xl pointer-events-none">
            <div className="text-white font-bold border-b border-white/10 mb-2 pb-1 flex justify-between">
                <span>PHYSICS ENGINE</span>
                <span className="animate-pulse" style={{ color: dynamicColor }}>●</span>
            </div>
            <div ref={debugRef} className="space-y-1">
                <span className="text-slate-600">Initializing telemetry...</span>
            </div>
         </div>
      )}

      {/* MODE CHANGE FLASH OVERLAY */}
      {modeChangeAnim && (
        <div className={`absolute inset-0 z-50 flex items-center justify-center pointer-events-none transition-opacity duration-1000 ${modeChangeAnim.active ? 'opacity-100' : 'opacity-0'}`}>
            <div className="relative">
                <div className="absolute inset-0 blur-xl opacity-40" style={{ backgroundColor: dynamicColor }}></div>
                <div 
                    className="relative bg-black/80 border-y-2 px-12 py-4 backdrop-blur-md transform transition-all duration-500"
                    style={{ borderColor: dynamicColor, color: dynamicColor, transform: modeChangeAnim.active ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(1rem)' }}
                >
                    <div className="text-4xl font-mono font-bold tracking-[0.2em] uppercase drop-shadow-[0_0_10px_currentColor]">
                        {modeChangeAnim.mode} ENGAGED
                    </div>
                    <div className="flex justify-between mt-2">
                        <div className="h-1 w-1/3" style={{ backgroundColor: dynamicColor }}></div>
                        <div className="h-1 w-1/3" style={{ backgroundColor: dynamicColor }}></div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Moving Grid Floor */}
      <div 
        className="absolute bottom-[-150px] w-[400%] h-[400%] opacity-30 pointer-events-none"
        style={{
            backgroundImage: `
              linear-gradient(0deg, transparent 24%, ${dynamicGlow} 25%, ${dynamicGlow} 26%, transparent 27%, transparent 74%, ${dynamicGlow} 75%, ${dynamicGlow} 76%, transparent 77%, transparent),
              linear-gradient(90deg, transparent 24%, ${dynamicGlow} 25%, ${dynamicGlow} 26%, transparent 27%, transparent 74%, ${dynamicGlow} 75%, ${dynamicGlow} 76%, transparent 77%, transparent)
            `,
            backgroundSize: '50px 50px',
            transform: 'rotateX(80deg) translateZ(-50px)',
            animationName: 'scroll-road',
            animationDuration: roadAnimDuration,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
            animationPlayState: playState,
            maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 70%)'
        }}
      ></div>

      {/* Speed Particles */}
      {isMoving && weather !== 'FOG' && (
        <div className="scene-3d absolute inset-0 pointer-events-none overflow-hidden" style={{ perspective: '500px' }}>
          {[...Array(10)].map((_, i) => (
             <div 
               key={i}
               className="absolute top-1/2 left-1/2 w-1 h-32 opacity-0"
               style={{
                 backgroundColor: hasIssues ? '#ef4444' : '#ffffff',
                 transform: `rotateY(90deg) translateX(${Math.random() * 400 - 200}px) translateY(${Math.random() * 200 - 100}px)`,
                 animationName: 'pass-particle',
                 animationDuration: particleAnimDuration,
                 animationTimingFunction: 'linear',
                 animationIterationCount: 'infinite',
                 animationPlayState: playState,
                 animationDelay: `${Math.random() * 2}s`,
                 boxShadow: `0 0 10px ${dynamicColor}`
               }}
             ></div>
          ))}
        </div>
      )}

      {/* 3D Scene Container */}
      <div className="scene-3d w-64 h-32 relative z-10 pointer-events-none">
        <div ref={containerRef} className={`object-3d w-full h-full relative ${stateClass}`} style={{ transition: 'none' }}>
          
          {/* == HEADLIGHTS == */}
          {isPlaying && (isNight || weather === 'FOG') && (
            <>
              <div className="absolute w-[300px] h-[50px] blur-md opacity-60"
                   style={{ 
                       background: `linear-gradient(to right, ${dynamicColor}, transparent)`,
                       transform: 'translateZ(120px) translateY(5px) translateX(20px) rotateY(0deg)', 
                       transformOrigin: 'left center' 
                   }}></div>
              <div className="absolute w-[300px] h-[50px] blur-md opacity-60"
                   style={{ 
                       background: `linear-gradient(to right, ${dynamicColor}, transparent)`,
                       transform: 'translateZ(120px) translateY(5px) translateX(-20px) rotateY(0deg)', 
                       transformOrigin: 'left center' 
                   }}></div>
            </>
          )}

          {/* == MAIN CHASSIS == */}
          {/* Bottom plate - shadow */}
          <div className="face w-[120px] h-[220px] border-none" 
               style={{ 
                 transform: 'rotateX(90deg) translateZ(0px)', 
                 background: isNight ? 'rgba(0, 0, 0, 0.9)' : 'rgba(5, 10, 20, 0.9)' 
               }}></div>
          
          {/* Top Deck */}
          <div className="face w-[120px] h-[220px]" 
               style={{ 
                 transform: 'rotateX(90deg) translateZ(30px)',
                 background: isNight ? 'rgba(5, 5, 10, 0.95)' : 'rgba(10, 15, 30, 0.9)' 
               }}>
             <div className="w-full h-full border-2 flex items-center justify-center relative overflow-hidden transition-colors duration-300"
                  style={{ borderColor: `rgba(var(--vehicle-rgb), 0.3)` }}>
                <div className="w-16 h-32 border border-opacity-30" style={{ borderColor: dynamicColor }}></div>
                {/* Tech Lines */}
                <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_45%,rgba(255,255,255,0.05)_50%,transparent_55%)] bg-[length:20px_20px]"></div>
             </div>
          </div>
          
          {/* Front Bumper & Grill */}
          <div className="face w-[120px] h-[30px]" style={{ transform: 'translateY(15px) translateZ(110px)' }}>
             <div className="w-full h-full flex items-center justify-between px-2 bg-black/50">
                <div className="w-10 h-3 rounded-sm transition-all duration-300" 
                     style={{ backgroundColor: isNight ? '#fff' : dynamicColor, boxShadow: isNight ? '0 0 10px white' : dynamicShadow }}></div>
                <div className="w-16 h-2 flex gap-0.5 justify-center">
                   {[1,2,3,4,5].map(i => <div key={i} className="w-1 h-full bg-slate-700"></div>)}
                </div>
                <div className="w-10 h-3 rounded-sm transition-all duration-300" 
                     style={{ backgroundColor: isNight ? '#fff' : dynamicColor, boxShadow: isNight ? '0 0 10px white' : dynamicShadow }}></div>
             </div>
          </div>

          {/* Rear Bumper */}
          <div className="face w-[120px] h-[30px]" style={{ transform: 'rotateY(180deg) translateY(15px) translateZ(110px)' }}>
             <div className="w-full h-full flex items-center justify-center gap-4 bg-black/50">
                <div className={`w-8 h-2 ${hasIssues ? 'bg-red-500 shadow-[0_0_25px_red] animate-pulse-fast' : 'bg-red-700 shadow-[0_0_15px_red]'}`}></div>
                <div className={`w-8 h-2 ${hasIssues ? 'bg-red-500 shadow-[0_0_25px_red] animate-pulse-fast' : 'bg-red-700 shadow-[0_0_15px_red]'}`}></div>
             </div>
          </div>
          
          {/* Sides */}
          <div className="face w-[220px] h-[30px]" style={{ transform: 'rotateY(-90deg) translateY(15px) translateZ(60px)' }}>
             <div className="w-full h-[2px] opacity-50 mt-4 transition-colors duration-300" style={{ backgroundColor: dynamicColor }}></div>
          </div>
          <div className="face w-[220px] h-[30px]" style={{ transform: 'rotateY(90deg) translateY(15px) translateZ(60px)' }}>
             <div className="w-full h-[2px] opacity-50 mt-4 transition-colors duration-300" style={{ backgroundColor: dynamicColor }}></div>
          </div>

          {/* Cabin Glass */}
          <div className="face w-[110px] h-[70px]" 
               style={{ 
                 transform: 'translateY(-20px) translateZ(60px) rotateX(-50deg)', 
                 background: `linear-gradient(180deg, ${hasIssues ? 'rgba(80,0,0,0.7)' : (isNight ? 'rgba(0,5,10,0.9)' : 'rgba(0,20,30,0.7)')}, rgba(0,0,0,0.2))`,
                 border: '1px solid rgba(255,255,255,0.1)',
                 boxShadow: 'inset 0 0 10px rgba(255,255,255,0.1)'
               }}>
          </div>
          <div className="face w-[100px] h-[60px]" style={{ transform: 'translateY(-45px) translateZ(10px) rotateX(0deg)', background: '#0f172a' }}></div>
          
          {/* Rear Window/Panel */}
          <div className="face w-[110px] h-[60px]" 
               style={{ 
                 transform: 'translateY(-20px) translateZ(-40px) rotateX(40deg)',
                 background: '#0f172a'
               }}>
               <div className="w-full h-full border-t-2 border-slate-700 relative">
                  {/* Energy Coil Graphic */}
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-colors duration-300 ${hasIssues ? 'animate-pulse' : ''}`}
                       style={{ borderColor: dynamicColor }}>
                    <div className="w-4 h-4 rounded-full blur-sm transition-colors duration-300" style={{ backgroundColor: dynamicColor }}></div>
                  </div>
               </div>
          </div>
          
          {/* Side Windows */}
          <div className="face w-[100px] h-[30px] border-none" style={{ 
              transform: 'rotateY(-90deg) translateY(-30px) translateZ(50px) skewX(20deg)', 
              background: hasIssues ? 'rgba(100,0,0,0.4)' : (isNight ? 'rgba(0,5,10,0.8)' : 'rgba(0,20,30,0.4)') 
          }}></div>
          <div className="face w-[100px] h-[30px] border-none" style={{ 
              transform: 'rotateY(90deg) translateY(-30px) translateZ(50px) skewX(-20deg)', 
              background: hasIssues ? 'rgba(100,0,0,0.4)' : (isNight ? 'rgba(0,5,10,0.8)' : 'rgba(0,20,30,0.4)') 
          }}></div>


          {/* == WHEELS == */}
          {[
            { x: 65, z: 60, isFront: true },
            { x: -65, z: 60, isFront: true },
            { x: 65, z: -60, isFront: false },
            { x: -65, z: -60, isFront: false },
          ].map((pos, i) => (
            <div key={i} className="absolute w-[50px] h-[50px]"
                 style={{
                   transformStyle: 'preserve-3d',
                   transform: `translateX(${pos.x}px) translateY(30px) translateZ(${pos.z}px) rotateY(${90 + (pos.isFront ? steerAngle : 0)}deg)`
                 }}>
                <div className="w-full h-full relative" 
                     style={{ 
                       transformStyle: 'preserve-3d',
                       animationName: 'spin-wheel',
                       animationDuration: wheelAnimDuration,
                       animationTimingFunction: 'linear',
                       animationIterationCount: 'infinite',
                       animationPlayState: playState
                     }}>
                    {/* Wheel Rim */}
                    <div className="face wheel-face w-[50px] h-[50px]" style={{ transform: 'translateZ(10px)' }}>
                       <div className="w-8 h-1 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_5px_currentColor] transition-colors duration-300"
                            style={{ backgroundColor: dynamicColor, color: dynamicColor }}></div>
                       <div className="w-1 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_5px_currentColor] transition-colors duration-300"
                            style={{ backgroundColor: dynamicColor, color: dynamicColor }}></div>
                       <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
                    </div>
                    <div className="face wheel-face w-[50px] h-[50px]" style={{ transform: 'translateZ(-10px)' }}></div>
                    {/* Tire Tread */}
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                       <div key={deg} className="face w-[20px] h-[25px] border-none bg-slate-800"
                            style={{
                                transform: `rotateX(${deg}deg) translateZ(24px)`,
                                width: '50px',
                                height: '16px',
                                opacity: 1,
                                borderLeft: '1px solid #334155',
                                borderRight: '1px solid #334155'
                            }}></div>
                    ))}
                </div>
            </div>
          ))}

          {/* Underbody Glow / Shadow */}
          <div className="absolute top-0 left-0 w-[150px] h-[250px] rounded-full blur-[40px] opacity-40 transition-colors duration-300"
               style={{ 
                   backgroundColor: dynamicColor,
                   transform: `rotateX(90deg) translateZ(-50px) translateX(-15px) translateY(-15px) scale(${shadowScale})`, 
                   transition: 'transform 0.1s ease-out' 
               }}></div>

        </div>
      </div>

       {/* CSS for Rain Animation */}
       <style dangerouslySetInnerHTML={{__html: `
        @keyframes rain-fall {
            0% { transform: translateY(0); opacity: 0; }
            10% { opacity: 1; }
            90% { opacity: 1; }
            100% { transform: translateY(500px); opacity: 0; }
        }
      `}} />
    </div>
  );
};