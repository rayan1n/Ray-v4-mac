
export interface MacroConfig {
  gamepadEditTrigger: string | null;
  gamepadResetTrigger: string | null;
  delay: number;
  isActive: boolean;
  macroWithResetEnabled: boolean;
  overclockEnabled: boolean;
}

export interface GamepadInfo {
  id: string;
  connected: boolean;
  mapping: string;
}

export interface ActionLog {
  id: number;
  type: 'EDIT' | 'RESET' | 'SYSTEM';
  message: string;
  timestamp: string;
}

export type ListeningTarget = 'edit' | 'reset' | null;
