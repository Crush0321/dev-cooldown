import * as vscode from 'vscode';
import { CodingTracker } from './tracker';
import { ReminderManager } from './reminder';
import { StatusBarManager } from './statusBar';

let tracker: CodingTracker;
let reminder: ReminderManager;
let statusBar: StatusBarManager;

export function activate(context: vscode.ExtensionContext) {
    console.log('Code Chill 已激活！记得保护眼睛哦 👀');

    // 初始化各模块
    statusBar = new StatusBarManager();
    reminder = new ReminderManager();
    tracker = new CodingTracker(reminder, statusBar);

    // 注册命令
    const disposables = [
        vscode.commands.registerCommand('codeChill.resetTimer', () => {
            tracker.reset();
            vscode.window.showInformationMessage('⏱️ 计时器已重置，新的开始！');
        }),

        vscode.commands.registerCommand('codeChill.showStats', () => {
            const stats = tracker.getStats();
            const minutes = Math.floor(stats.totalMinutes);
            const seconds = Math.floor((stats.totalMinutes - minutes) * 60);
            const continuous = Math.floor(stats.continuousMinutes);
            
            vscode.window.showInformationMessage(
                `📊 今日编码：${minutes}分${seconds}秒 | 连续${continuous}分钟 | 休息${stats.breakCount}次`
            );
        }),

        vscode.commands.registerCommand('codeChill.takeBreak', () => {
            tracker.takeBreak();
            const messages = [
                '😌 休息是为了走更长远的路~',
                '🌟 做得很好！眼睛感谢你的休息',
                '☕ 来杯咖啡，放松一下',
                '🧘 深呼吸，伸个懒腰',
                '🎉 恭喜获得"懂得休息"成就！'
            ];
            const msg = messages[Math.floor(Math.random() * messages.length)];
            vscode.window.showInformationMessage(msg);
        }),

        vscode.commands.registerCommand('codeChill.setThreshold', async () => {
            const input = await vscode.window.showInputBox({
                prompt: '设置提醒间隔（分钟）',
                value: '45',
                validateInput: (value) => {
                    const num = parseInt(value);
                    if (isNaN(num) || num < 5 || num > 180) {
                        return '请输入 5-180 之间的数字';
                    }
                    return null;
                }
            });
            
            if (input) {
                const config = vscode.workspace.getConfiguration('codeChill');
                await config.update('thresholdMinutes', parseInt(input), true);
                vscode.window.showInformationMessage(`✅ 提醒间隔已设置为 ${input} 分钟`);
            }
        })
    ];

    context.subscriptions.push(...disposables, tracker, reminder, statusBar);
    
    // 启动追踪
    tracker.start();
}

export function deactivate() {
    tracker?.dispose();
    reminder?.dispose();
    statusBar?.dispose();
}
