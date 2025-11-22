import { NativeModules } from 'react-native';

interface POSLinkInterface {
  init(mode?: string, ipAddress?: string, port?: string): Promise<{ 
    success: boolean;
    mode?: string;
    ip?: string;
    port?: string;
  }>;
  charge(amountCents: number, currency: string): Promise<{
    success: boolean;
    code?: string;
    message?: string;
    [key: string]: any;
  }>;
  chargeContactless(amountCents: number, currency: string): Promise<{
    success: boolean;
    code?: string;
    message?: string;
    [key: string]: any;
  }>;
  testConnection(): Promise<{
    initialized: boolean;
    posLinkNotNull: boolean;
    commType?: string;
    destIP?: string;
    destPort?: string;
    [key: string]: any;
  }>;
  getTerminalInfo(): Promise<{
    serialNumber: string;
    mid: string;
  }>;
}

const { POSLinkModule } = NativeModules;

if (!POSLinkModule) {
  console.warn('POSLink native module not found');
}

export const POSLink: POSLinkInterface = POSLinkModule || {
  init: () => Promise.resolve({ success: false, mode: 'unavailable' }),
  charge: () => Promise.resolve({ success: false, message: 'POSLink not available' }),
  chargeContactless: () => Promise.resolve({ success: false, message: 'POSLink not available' }),
  testConnection: () => Promise.resolve({ initialized: false, posLinkNotNull: false }),
  getTerminalInfo: () => Promise.resolve({ serialNumber: '', mid: '' }),
};

export default POSLink;

