import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type * as vscode from 'vscode';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';

export class RemoteLogger {
  private static instance: RemoteLogger | null = null;
  private logDir: string;
  private logFilePath: string;
  private channel?: vscode.OutputChannel;

  private constructor(channel?: vscode.OutputChannel) {
    this.channel = channel;
    this.logDir = path.join(os.homedir(), '.antigem', 'logs', 'remote');
    this.logFilePath = path.join(this.logDir, 'remote_connect.log');
    this.ensureDir();
  }

  static get(channel?: vscode.OutputChannel): RemoteLogger {
    if (!RemoteLogger.instance) {
      RemoteLogger.instance = new RemoteLogger(channel);
    } else if (channel && !RemoteLogger.instance.channel) {
      RemoteLogger.instance.channel = channel;
    }
    return RemoteLogger.instance;
  }

  private ensureDir() {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
    } catch (e) {
      // Ignore directory creation failure fallback
    }
  }

  log(level: LogLevel, tag: string, message: string, meta?: Record<string, unknown>) {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
    const line = `[${timestamp}] [${level}] [${tag}] ${message}${metaStr}\n`;

    if (this.channel) {
      this.channel.append(line);
    }

    try {
      this.ensureDir();
      // Rotate if log file grows larger than 5MB
      if (fs.existsSync(this.logFilePath)) {
        const stat = fs.statSync(this.logFilePath);
        if (stat.size > 5 * 1024 * 1024) {
          const oldPath = path.join(this.logDir, 'remote_connect.1.log');
          try {
            if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            fs.renameSync(this.logFilePath, oldPath);
          } catch {
            // Ignore rotation errors
          }
        }
      }
      fs.appendFileSync(this.logFilePath, line, 'utf8');
    } catch {
      // Silent catch to prevent crashing execution
    }
  }

  info(tag: string, message: string, meta?: Record<string, unknown>) {
    this.log('INFO', tag, message, meta);
  }

  warn(tag: string, message: string, meta?: Record<string, unknown>) {
    this.log('WARN', tag, message, meta);
  }

  error(tag: string, message: string, meta?: Record<string, unknown>) {
    this.log('ERROR', tag, message, meta);
  }

  debug(tag: string, message: string, meta?: Record<string, unknown>) {
    this.log('DEBUG', tag, message, meta);
  }

  getPath(): string {
    return this.logFilePath;
  }

  readRecentLines(maxLines = 100): string[] {
    try {
      if (!fs.existsSync(this.logFilePath)) return [];
      const content = fs.readFileSync(this.logFilePath, 'utf8');
      const lines = content.split('\n').filter(Boolean);
      return lines.slice(-maxLines);
    } catch {
      return [];
    }
  }
}
