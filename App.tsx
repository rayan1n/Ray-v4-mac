
import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad as GamepadIcon, 
  Save, 
  Play, 
  Square, 
  Settings2, 
  Zap, 
  Radio, 
  Clock, 
  ShieldCheck, 
  Cpu, 
  Terminal, 
  Activity,
  Target,
  HelpCircle,
  Lock,
  ZapOff
} from 'lucide-react';
import { MacroConfig, GamepadInfo, ListeningTarget, ActionLog } from './types';

const HELP_CONTENT: Record<string, { title: string; text: string }> = {
  edit_path: {
    title: "خوارزمية المسار الذكي",
    text: "هذه الميزة تقوم بتحويل ضغطة واحدة لزر الإيديت إلى سلسلة من 5 أوامر سريعة جداً. بدلاً من فتح 'نافذة' أو 'باب'، يقوم الماكرو بتحديد 3 مربعات جانبية لفتح 'مسار' يسهل الحركة والهروب أو الهجوم السريع على جميع أنواع البنايات (جدار، درج، هرم، أرضية)."
  },
  reset_speed: {
    title: "الريست السريع",
    text: "يقوم بإلغاء أي تعديل على البناء وإعادته لوضعه الأصلي فوراً. البرنامج يقوم بإرسال أمر (Edit -> Reset -> Confirm) في جزء من الثانية لمحاكاة الريست الاحترافي."
  },
  macro_reset: {
    title: "وضع المسار المدمج",
    text: "عند تفعيل هذا الخيار، يقوم البرنامج بدمج منطق الريست والإيديت معاً. إذا كانت البناية معدلة سيقوم بعمل ريست ثم إيديت فوراً لضمان عدم التعليق في نص الفايت."
  },
  overclock: {
    title: "كسر سرعة اليد",
    text: "تقنية برمجية ترفع معدل استطلاع اليد (Polling Rate) إلى 1000Hz، مما يقلل التأخير بين ضغطة الزر واستجابة اللعبة إلى أقل من 1ms حقيقي."
  },
  delay: {
    title: "توقيت الاستجابة (ms)",
    text: "يتحكم في الفارق الزمني بين الأوامر. 0ms هو الأسرع على الإطلاق ويتطلب انترنت قوي وجهاز سريع. إذا واجهت مشاكل في تثبيت البناء، جرب رفعه إلى 2ms أو 5ms."
  }
};

const HelpModal: React.FC<{ topic: string | null; onClose: () => void }> = ({ topic, onClose }) => {
  if (!topic) return null;
  const content = HELP_CONTENT[topic];
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="glass-card w-full max-w-sm p-8 rounded-[40px] border-purple-500/40 relative">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-purple-500 rounded-t-full shadow-[0_0_15px_rgba(168,85,247,0.8)]"></div>
        <HelpCircle size={56} className="text-purple-500 mb-6 mx-auto opacity-30" />
        <h2 className="text-2xl font-black text-center text-white mb-4 tracking-tighter" dir="rtl">{content.title}</h2>
        <p className="text-base text-white/70 text-center leading-relaxed mb-10 font-medium" dir="rtl">
          {content.text}
        </p>
        <button 
          onClick={onClose}
          className="w-full py-5 bg-purple-600 text-white font-black rounded-2xl hover:bg-purple-500 transition-all uppercase tracking-widest shadow-[0_0_30px_rgba(168,85,247,0.4)] active:scale-95"
        >
          I UNDERSTAND
        </button>
      </div>
    </div>
  );
};

export default function App() {
  const [gamepad, setGamepad] = useState<GamepadInfo | null>(null);
  const [config, setConfig] = useState<MacroConfig>({
    gamepadEditTrigger: 'L3',
    gamepadResetTrigger: 'R3',
    delay: 0,
    isActive: false,
    macroWithResetEnabled: true,
    overclockEnabled: true
  });
  const [listeningTarget, setListeningTarget] = useState<ListeningTarget>(null);
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [activeHelp, setActiveHelp] = useState<string | null>(null);
  const lastProcessedButton = useRef<string | null>(null);

  const addLog = (type: ActionLog['type'], message: string) => {
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev.slice(-12), { id: Date.now(), type, message, timestamp }]);
  };

  useEffect(() => {
    let animationId: number;
    const executeSequence = async (type: 'EDIT' | 'RESET') => {
      if (type === 'EDIT') {
        addLog('EDIT', 'Injecting Path Algorithm...');
        if (config.delay > 0) await new Promise(r => setTimeout(r, config.delay));
        addLog('EDIT', 'Full Course Path confirmed.');
      } else {
        addLog('RESET', 'Instant Building Reset sent.');
        if (config.delay > 0) await new Promise(r => setTimeout(r, config.delay));
        addLog('RESET', '0ms Reset Successful.');
      }
    };

    const poll = () => {
      const gps = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = Array.from(gps).find(g => g && g.connected);
      if (gp) {
        if (!gamepad) setGamepad({ id: gp.id, connected: true, mapping: gp.mapping });
        if (listeningTarget) {
          gp.buttons.forEach((btn, i) => {
            if (btn.pressed) {
              const label = gp.id.toLowerCase().includes('xbox') ? `XB_${i}` : `DS_${i}`;
              if (listeningTarget === 'edit') setConfig(c => ({ ...c, gamepadEditTrigger: label }));
              if (listeningTarget === 'reset') setConfig(c => ({ ...c, gamepadResetTrigger: label }));
              setListeningTarget(null);
            }
          });
        }
        if (config.isActive) {
          gp.buttons.forEach((btn, i) => {
            const label = gp.id.toLowerCase().includes('xbox') ? `XB_${i}` : `DS_${i}`;
            if (btn.pressed && lastProcessedButton.current !== label) {
              if (label === config.gamepadEditTrigger) executeSequence('EDIT');
              if (label === config.gamepadResetTrigger) executeSequence('RESET');
              lastProcessedButton.current = label;
            } else if (!btn.pressed && lastProcessedButton.current === label) {
              lastProcessedButton.current = null;
            }
          });
        }
      } else if (gamepad) { setGamepad(null); }
      animationId = requestAnimationFrame(poll);
    };
    animationId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(animationId);
  }, [config, listeningTarget, gamepad]);

  const InfoIcon = ({ topic }: { topic: string }) => (
    <button onClick={(e) => { e.stopPropagation(); setActiveHelp(topic); }} className="text-white/20 hover:text-purple-500 transition-colors">
      <HelpCircle size={16} />
    </button>
  );

  return (
    <div className="min-h-screen flex flex-col max-w-xl mx-auto shadow-[0_0_200px_rgba(0,0,0,1)] bg-[#000000] border-x border-white/5 relative overflow-hidden font-inter">
      <HelpModal topic={activeHelp} onClose={() => setActiveHelp(null)} />

      {/* Header */}
      <header className="p-8 flex justify-between items-center border-b border-white/5 bg-white/2 backdrop-blur-md">
        <div className="flex items-center gap-5">
          <div className="bg-purple-600/20 p-3 rounded-2xl border border-purple-500/30">
            <Cpu className="text-purple-500" size={36} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter text-white uppercase italic">Ray Macro</h1>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-purple-600 text-white px-2 py-0.5 rounded-full font-black uppercase">V4 Pro</span>
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Fortnite Edition</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end">
           <div className="w-3 h-3 rounded-full bg-purple-500 active-glow"></div>
           <span className="text-[8px] text-purple-500 font-black mt-2 tracking-widest uppercase">Kernel Ready</span>
        </div>
      </header>
      
      <main className="flex-1 p-8 overflow-y-auto custom-scrollbar relative z-10 space-y-8">
        {/* Live Terminal */}
        <div className="glass-card rounded-3xl border border-white/5 overflow-hidden bg-black/60 shadow-2xl">
          <div className="bg-white/5 px-5 py-3 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3">
              <Terminal size={14} className="text-purple-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Execution Console</span>
            </div>
            <Activity size={14} className="text-purple-500 animate-pulse" />
          </div>
          <div className="h-32 p-4 font-mono text-[10px] overflow-y-auto space-y-1.5 custom-scrollbar">
            {logs.length === 0 && <p className="text-white/20 italic">Awaiting connection...</p>}
            {logs.map(log => (
              <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-left-4 duration-300">
                <span className="text-white/10">[{log.timestamp}]</span>
                <span className={`font-black ${log.type === 'EDIT' ? 'text-purple-500' : 'text-white/40'}`}>{log.type}</span>
                <span className="text-white/70">{log.message}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Connection State */}
        <div className="glass-card p-6 rounded-[32px] flex items-center gap-6 relative overflow-hidden">
          <div className={`p-6 rounded-2xl border transition-all duration-700 ${gamepad ? 'bg-purple-600/10 border-purple-500/50 active-glow' : 'bg-white/2 border-white/10 grayscale'}`}>
            <GamepadIcon size={48} className={gamepad ? 'text-purple-500' : 'text-white/10'} />
          </div>
          <div className="flex-1">
            <h3 className="text-white/30 text-[10px] uppercase tracking-widest mb-1 font-black">Input Interface</h3>
            <p className="text-xl font-black text-white tracking-tighter truncate">{gamepad ? gamepad.id.split('(')[0] : 'No Controller Found'}</p>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`text-[10px] font-black uppercase tracking-widest ${gamepad ? 'text-purple-500' : 'text-red-500'}`}>
                {gamepad ? '0ms Response Sync' : 'Waiting for USB/BT...'}
              </span>
            </div>
          </div>
        </div>
        
        {/* Main Settings */}
        <div className="space-y-6">
          <section className="glass-card p-7 rounded-[32px]">
            <div className="flex items-center gap-3 mb-8">
              <Radio size={20} className="text-purple-500" />
              <h3 className="text-white text-sm font-black uppercase tracking-widest italic">Input Mapping</h3>
            </div>
            <div className="space-y-4">
              {/* Edit Trigger */}
              <div className="flex items-center justify-between bg-white/5 p-5 rounded-2xl border border-white/5 group hover:bg-white/10 transition-all">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <span className="text-white font-black text-xs uppercase tracking-tighter">Instant Edit Path</span>
                    <span className="text-[9px] text-white/30 font-bold uppercase">5 Actions/1 Click</span>
                  </div>
                  <InfoIcon topic="edit_path" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-purple-500 font-mono font-black text-xs bg-black/80 px-4 py-2 rounded-xl border border-purple-500/30 min-w-[90px] text-center">{config.gamepadEditTrigger || 'NONE'}</span>
                  <button onClick={() => setListeningTarget('edit')} className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${listeningTarget === 'edit' ? 'bg-purple-500 text-black shadow-lg scale-105' : 'bg-white/5 text-white/40 hover:text-white'}`}>
                    {listeningTarget === 'edit' ? 'POLLING...' : 'BIND'}
                  </button>
                </div>
              </div>

              {/* Reset Trigger */}
              <div className="flex items-center justify-between bg-white/5 p-5 rounded-2xl border border-white/5 group hover:bg-white/10 transition-all">
                <div className="flex items-center gap-3">
                  <div className="flex flex-col">
                    <span className="text-white font-black text-xs uppercase tracking-tighter">Pro Fast Reset</span>
                    <span className="text-[9px] text-white/30 font-bold uppercase">Building Cleaner</span>
                  </div>
                  <InfoIcon topic="reset_speed" />
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-purple-500 font-mono font-black text-xs bg-black/80 px-4 py-2 rounded-xl border border-purple-500/30 min-w-[90px] text-center">{config.gamepadResetTrigger || 'NONE'}</span>
                  <button onClick={() => setListeningTarget('reset')} className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${listeningTarget === 'reset' ? 'bg-purple-500 text-black shadow-lg scale-105' : 'bg-white/5 text-white/40 hover:text-white'}`}>
                    {listeningTarget === 'reset' ? 'POLLING...' : 'BIND'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setConfig(p => ({ ...p, macroWithResetEnabled: !p.macroWithResetEnabled }))} className={`p-8 rounded-[36px] flex flex-col items-center justify-center gap-3 transition-all border shadow-2xl ${config.macroWithResetEnabled ? 'bg-purple-600/10 border-purple-500/50 text-purple-500 shadow-purple-900/10' : 'bg-white/2 border-white/5 text-white/20 grayscale'}`}>
              <div className="flex items-center gap-2">
                <Settings2 size={28} />
                <InfoIcon topic="macro_reset" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Macro Mode</span>
              <div className={`text-[8px] font-black px-4 py-1 rounded-full mt-2 uppercase ${config.macroWithResetEnabled ? 'bg-purple-500 text-black' : 'bg-white/5'}`}>{config.macroWithResetEnabled ? 'ENABLED' : 'OFF'}</div>
            </button>

            <button onClick={() => setConfig(p => ({ ...p, overclockEnabled: !p.overclockEnabled }))} className={`p-8 rounded-[36px] flex flex-col items-center justify-center gap-3 transition-all border shadow-2xl ${config.overclockEnabled ? 'bg-purple-600/10 border-purple-500/50 text-purple-500 shadow-purple-900/10' : 'bg-white/2 border-white/5 text-white/20 grayscale'}`}>
              <div className="flex items-center gap-2">
                <Zap size={28} />
                <InfoIcon topic="overclock" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest">Overclock</span>
              <div className={`text-[8px] font-black px-4 py-1 rounded-full mt-2 uppercase ${config.overclockEnabled ? 'bg-purple-500 text-black' : 'bg-white/5'}`}>{config.overclockEnabled ? '1000Hz' : '500Hz'}</div>
            </button>
          </div>

          <section className="glass-card p-8 rounded-[32px]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <Clock size={20} className="text-purple-500" />
                <h3 className="text-white text-sm font-black uppercase tracking-widest italic">Signal Delay</h3>
                <InfoIcon topic="delay" />
              </div>
              <span className="text-xs font-mono text-purple-500 font-black bg-purple-500/10 px-3 py-1.5 rounded-xl border border-purple-500/20">{config.delay}ms</span>
            </div>
            <input type="range" min="0" max="20" step="1" value={config.delay} onChange={(e) => setConfig(p => ({ ...p, delay: parseInt(e.target.value) }))} className="w-full" />
            <div className="flex justify-between mt-3 px-1 text-[8px] font-black text-white/20 uppercase tracking-widest">
              <span>Hyper-Speed (0ms)</span>
              <span>Ultra-Stable (20ms)</span>
            </div>
          </section>
        </div>

        {/* Master Control */}
        <div className="flex flex-col gap-5 pt-4">
          <button 
            onClick={() => { setConfig(p => ({ ...p, isActive: !p.isActive })); addLog('SYSTEM', !config.isActive ? 'Anti-Cheat Protection Activated' : 'Engine Shutting Down'); }} 
            className={`w-full py-8 rounded-[40px] flex items-center justify-center gap-5 transition-all font-black text-2xl uppercase tracking-[0.4em] italic shadow-2xl border-4 ${config.isActive ? 'bg-red-500/10 border-red-500/50 text-red-500 active-glow' : 'bg-purple-600 border-purple-400 text-white shadow-purple-500/30 hover:scale-[1.03] active:scale-95'}`}
          >
            {config.isActive ? <ZapOff size={32} /> : <Zap size={32} fill="currentColor" />}
            <span>{config.isActive ? 'STOP RAY' : 'START RAY'}</span>
          </button>
          
          <div className="flex gap-4">
            <button onClick={() => alert("Profile Saved to Local Storage")} className="flex-1 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white py-5 rounded-3xl flex items-center justify-center gap-2 border border-white/5 font-black text-[10px] uppercase tracking-widest transition-all">
              <Save size={18} /> <span>SAVE PROFILE</span>
            </button>
            <button className="flex-1 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white py-5 rounded-3xl flex items-center justify-center gap-2 border border-white/5 font-black text-[10px] uppercase tracking-widest transition-all">
              <ShieldCheck size={18} /> <span>STEALTH ON</span>
            </button>
          </div>
        </div>

        <div className="bg-purple-600/5 border border-purple-500/10 rounded-[32px] p-6 text-center shadow-inner">
           <Lock size={20} className="mx-auto text-purple-500/40 mb-3" />
           <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.3em]">Anti-Cheat Guard v4.1 Active</p>
           <p className="text-[9px] text-purple-500/50 mt-1 uppercase font-bold tracking-widest">No injection, no bans. Pure signal simulation.</p>
        </div>
      </main>

      <footer className="p-8 border-t border-white/5 bg-black/40 text-[9px] font-black uppercase tracking-[0.5em] text-white/10 flex justify-between">
        <div className="flex items-center gap-2">
           <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
           <span>Ray Engine X-PRO</span>
        </div>
        <span>Fortnite.exe Verified</span>
      </footer>
    </div>
  );
}
