import { RemoteLogger } from './RemoteLogger';

export interface RemoteDeviceTarget {
  id: string;
  name: string;
  addresses: string[];
  bridgePort: number;
  hubPort: number;
  token: string;
  lastConnectedAt?: number;
}

export class RemoteDeviceManager {
  private static instance: RemoteDeviceManager | null = null;
  private currentTarget: RemoteDeviceTarget | null = null;
  private mode: 'local' | 'remote' = 'local';
  private logger = RemoteLogger.get();

  static get(): RemoteDeviceManager {
    if (!RemoteDeviceManager.instance) {
      RemoteDeviceManager.instance = new RemoteDeviceManager();
    }
    return RemoteDeviceManager.instance;
  }

  getMode(): 'local' | 'remote' {
    return this.mode;
  }

  setMode(m: 'local' | 'remote') {
    this.mode = m;
    this.logger.info('RemoteDeviceManager', `Mode set to: ${m}`);
  }

  getTarget(): RemoteDeviceTarget | null {
    return this.currentTarget;
  }

  setTarget(target: RemoteDeviceTarget | null) {
    this.currentTarget = target;
    if (target) {
      this.logger.info('RemoteDeviceManager', `Target set: ${target.name} (${target.addresses.join(', ')}:${target.bridgePort})`);
    } else {
      this.logger.info('RemoteDeviceManager', 'Target cleared');
    }
  }

  /** Parses a QR code payload or JSON string for remote device connection */
  parsePayload(raw: string): RemoteDeviceTarget | null {
    try {
      const data = JSON.parse(raw.trim());
      if (data && (data.bridgePort || data.port)) {
        const addresses: string[] = Array.isArray(data.addresses)
          ? data.addresses
          : data.address
          ? [data.address]
          : [];
        const bridgePort = Number(data.bridgePort || data.port || 1238);
        const hubPort = Number(data.hubPort || 1239);
        const token = data.token !== undefined && data.token !== null ? String(data.token).trim() : '';
        if (!addresses.length || addresses.some((address) => typeof address !== 'string' || !address.trim()) ||
          !Number.isInteger(bridgePort) || bridgePort < 1 || bridgePort > 65535 ||
          !Number.isInteger(hubPort) || hubPort < 1 || hubPort > 65535 || !token) return null;

        return {
          id: data.id || 'remote-phone',
          name: data.name || 'AntiGem Phone',
          addresses,
          bridgePort,
          hubPort,
          token,
        };
      }
    } catch (e: any) {
      this.logger.error('RemoteDeviceManager', `Failed to parse payload: ${e?.message}`);
    }
    return null;
  }

  /** Serializes current host info for QR code generation */
  serializePayload(target: RemoteDeviceTarget): string {
    return JSON.stringify({
      v: 1,
      id: target.id,
      name: target.name,
      addresses: target.addresses,
      bridgePort: target.bridgePort,
      hubPort: target.hubPort,
      token: target.token,
    });
  }
}
