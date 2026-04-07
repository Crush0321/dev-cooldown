import * as vscode from 'vscode';
import { ReminderManager } from './reminder';
import { StatusBarManager } from './statusBar';

export interface CodingStats {
    totalMinutes: number;
    continuousMinutes: number;
    breakCount: number;
    lastActivityTime: number;
}

export class CodingTracker implements vscode.Disposable {
    private readonly IDLE_THRESHOLD = 5 * 60 * 1000; // 5分钟无操作视为离开
    private readonly CHECK_INTERVAL = 1000; // 每秒检查一次
    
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
        private statusBar: StatusBarManager
    ) {}

    start() {
        // 监听文档编辑事件
        this.disposables.push(
            vscode.workspace.onDidChangeTextDocument(() => this.onActivity())
        );
        
        // 监听光标移动
        this.disposables.push(
            vscode.window.onDidChangeTextEditorSelection(() => this.onActivity())
        );
        
        // 监听文档保存
        this.disposables.push(
            vscode.workspace.onDidSaveTextDocument(() => this.onActivity())
        );

        // 启动定时检查
        this.timer = setInterval(() => this.check(), this.CHECK_INTERVAL);
        
        this.isActive = true;
        this.statusBar.show();
    }

    private onActivity() {
        if (!this.isActive) return;
        
        const now = Date.now();
        const idleTime = now - this.stats.lastActivityTime;
        
        // 如果空闲时间超过阈值，视为休息过，重置连续计时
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
        
        // 只有在活跃状态下才累计时间
        if (idleTime < this.IDLE_THRESHOLD) {
            this.stats.totalMinutes += this.CHECK_INTERVAL / 60000;
            this.stats.continuousMinutes += this.CHECK_INTERVAL / 60000;
            
            // 检查是否达到提醒阈值
            const threshold = config.get<number>('thresholdMinutes', 45);
            if (this.stats.continuousMinutes >= threshold && !this.hasReminded) {
                this.reminder.trigger();
                this.hasReminded = true;
            }
        }
        
        // 更新状态栏
        this.statusBar.update(this.stats);
    }

    reset() {
        this.stats.continuousMinutes = 0;
        this.stats.lastActivityTime = Date.now();
        this.hasReminded = false;
        this.statusBar.update(this.stats);
    }

    takeBreak() {
        this.stats.breakCount++;
        this.reset();
    }

    getStats(): CodingStats {
        return { ...this.stats };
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
