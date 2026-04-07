import * as vscode from 'vscode';
import { ReminderManager } from './reminder';
import { StatusBarManager } from './statusBar';
import { PetMode } from './modes/petMode';
import { EyeCareMode } from './modes/eyeCareMode';
import { StatsPanel } from './modes/statsPanel';

export interface CodingStats {
    totalMinutes: number;
    continuousMinutes: number;
    breakCount: number;
    lastActivityTime: number;
}

export class CodingTracker implements vscode.Disposable {
    private readonly IDLE_THRESHOLD = 5 * 60 * 1000;
    private readonly CHECK_INTERVAL = 1000;
    
    private stats: CodingStats = {
        totalMinutes: 0,
        continuousMinutes: 0,
        breakCount: 0,
        lastActivityTime: Date.now()
    };
    
    private isActive = false;
    private hasReminded = false;
    private disposables: vscode.Disposable[] = [];
    private timer: NodeJS.Timeout | null = null;

    constructor(
        private reminder: ReminderManager,
        private statusBar: StatusBarManager,
        private petMode?: PetMode,
        private eyeCareMode?: EyeCareMode,
        private statsPanel?: StatsPanel
    ) {}

    start() {
        this.disposables.push(
            vscode.workspace.onDidChangeTextDocument(() => this.onActivity())
        );
        
        this.disposables.push(
            vscode.window.onDidChangeTextEditorSelection(() => this.onActivity())
        );
        
        this.disposables.push(
            vscode.workspace.onDidSaveTextDocument(() => this.onActivity())
        );

        this.timer = setInterval(() => this.check(), this.CHECK_INTERVAL);
        
        this.isActive = true;
        this.statusBar.show();
    }

    private onActivity() {
        if (!this.isActive) return;
        
        const now = Date.now();
        const idleTime = now - this.stats.lastActivityTime;
        
        if (idleTime > this.IDLE_THRESHOLD) {
            if (this.stats.continuousMinutes > 0) {
                this.stats.breakCount++;
            }
            this.stats.continuousMinutes = 0;
            this.hasReminded = false;
        }
        
        this.stats.lastActivityTime = now;
    }

    private check() {
        if (!this.isActive) return;
        
        const config = vscode.workspace.getConfiguration('codeChill');
        if (!config.get<boolean>('enabled', true)) return;

        const now = Date.now();
        const idleTime = now - this.stats.lastActivityTime;
        
        if (idleTime < this.IDLE_THRESHOLD) {
            this.stats.totalMinutes += this.CHECK_INTERVAL / 60000;
            this.stats.continuousMinutes += this.CHECK_INTERVAL / 60000;
            
            const threshold = config.get<number>('thresholdMinutes', 45);
            if (this.stats.continuousMinutes >= threshold && !this.hasReminded) {
                this.reminder.trigger();
                this.hasReminded = true;
            }
        }
        
        // 更新所有模块
        this.statusBar.update(this.stats);
        this.petMode?.update(this.stats);
        this.eyeCareMode?.update(this.stats);
        this.statsPanel?.update(this.stats);
    }

    reset() {
        this.stats.continuousMinutes = 0;
        this.stats.lastActivityTime = Date.now();
        this.hasReminded = false;
        this.updateAll();
    }

    takeBreak() {
        this.stats.breakCount++;
        this.reset();
    }

    getStats(): CodingStats {
        return { ...this.stats };
    }

    private updateAll() {
        this.statusBar.update(this.stats);
        this.petMode?.update(this.stats);
        this.eyeCareMode?.update(this.stats);
        this.statsPanel?.update(this.stats);
    }

    dispose() {
        this.isActive = false;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }
}
