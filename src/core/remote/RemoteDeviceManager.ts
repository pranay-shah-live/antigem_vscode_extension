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

}
