import * as vscode from 'vscode';
import { CodingStats } from './tracker';

export class StatusBarManager implements vscode.Disposable {
    private statusBarItem: vscode.StatusBarItem;
    private disposables: vscode.Disposable[] = [];

    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );
        this.statusBarItem.command = 'codeChill.showStats';
    }

    show() {
        const config = vscode.workspace.getConfiguration('codeChill');
        if (config.get<boolean>('showStatusBar', true)) {
            this.statusBarItem.show();
        }
    }

    update(stats: CodingStats) {
        const config = vscode.workspace.getConfiguration('codeChill');
        if (!config.get<boolean>('showStatusBar', true)) {
            this.statusBarItem.hide();
            return;
        }

        const continuous = Math.floor(stats.continuousMinutes);
        const threshold = config.get<number>('thresholdMinutes', 45);
        const remaining = Math.max(0, threshold - continuous);
        
        // 根据连续工作时间选择图标
        let icon = "🟢"; // 健康
        let tooltip = "Code Chill - 状态良好，继续加油！";
        
        if (continuous > threshold * 0.8) {
            icon = "🔴"; // 警告
            tooltip = `Code Chill - 已连续工作 ${continuous} 分钟，建议休息！`;
        } else if (continuous > threshold * 0.5) {
            icon = "🟡"; // 注意
            tooltip = `Code Chill - 已连续工作 ${continuous} 分钟，注意劳逸结合`;
        }

        // 格式化显示文本
        const timeText = this.formatTime(continuous);
        this.statusBarItem.text = `${icon} ${timeText}`;
        this.statusBarItem.tooltip = tooltip;
        
        // 颜色提示
        if (continuous > threshold * 0.8) {
            this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        } else {
            this.statusBarItem.backgroundColor = undefined;
        }

        this.statusBarItem.show();
    }

    private formatTime(minutes: number): string {
        if (minutes < 60) {
            return `${minutes}m`;
        } else {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;
            return `${hours}h${mins}m`;
        }
    }

    dispose() {
        this.statusBarItem.dispose();
        this.disposables.forEach(d => d.dispose());
    }
}
