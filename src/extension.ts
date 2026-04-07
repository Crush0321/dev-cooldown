import * as vscode from 'vscode';
import { CodingTracker } from './tracker';
import { ReminderManager } from './reminder';
import { StatusBarManager } from './statusBar';
import { PetMode } from './modes/petMode';
import { EyeCareMode } from './modes/eyeCareMode';
import { ChallengeMode } from './modes/challengeMode';
import { GameMode } from './modes/gameMode';
import { StatsPanel } from './modes/statsPanel';
import { TeamMode } from './modes/teamMode';

let tracker: CodingTracker;
let reminder: ReminderManager;
let statusBar: StatusBarManager;
let petMode: PetMode;
let eyeCareMode: EyeCareMode;
let challengeMode: ChallengeMode;
let gameMode: GameMode;
let statsPanel: StatsPanel;
let teamMode: TeamMode;

export function activate(context: vscode.ExtensionContext) {
    console.log('🎮 Code Chill 第三阶段已激活！');

    // 初始化各模块
    statusBar = new StatusBarManager();
    reminder = new ReminderManager();
    petMode = new PetMode(context);
    eyeCareMode = new EyeCareMode();
    challengeMode = new ChallengeMode();
    gameMode = new GameMode(context);
    statsPanel = new StatsPanel(context);
    teamMode = new TeamMode();
    tracker = new CodingTracker(reminder, statusBar, petMode, eyeCareMode, statsPanel);

    // 注册命令
    const disposables = [
        // ===== 第一阶段：基础功能 =====
        vscode.commands.registerCommand('codeChill.resetTimer', () => {
            tracker.reset();
            vscode.window.showInformationMessage('⏱️ 计时器已重置，新的开始！');
        }),

        vscode.commands.registerCommand('codeChill.showStats', () => {
            const stats = tracker.getStats();
            statsPanel.show(stats);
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
        }),

        // ===== 第二阶段：趣味功能 =====
        vscode.commands.registerCommand('codeChill.togglePet', () => {
            petMode.toggle();
        }),

        vscode.commands.registerCommand('codeChill.toggleEyeCare', () => {
            eyeCareMode.toggle();
        }),

        vscode.commands.registerCommand('codeChill.randomChallenge', async () => {
            await challengeMode.showRandomChallenge();
        }),

        // ===== 第三阶段：游戏与数据 =====
        vscode.commands.registerCommand('codeChill.openGameMenu', () => {
            gameMode.showGameMenu();
        }),

        vscode.commands.registerCommand('codeChill.quickGame', () => {
            gameMode.quickGame();
        }),

        vscode.commands.registerCommand('codeChill.openStatsPanel', () => {
            const stats = tracker.getStats();
            statsPanel.show(stats);
        }),

        vscode.commands.registerCommand('codeChill.openTeamPanel', () => {
            teamMode.show();
        }),

        vscode.commands.registerCommand('codeChill.openSettings', () => {
            vscode.commands.executeCommand('workbench.action.openSettings', 'codeChill');
        })
    ];

    context.subscriptions.push(
        ...disposables, 
        tracker, 
        reminder, 
        statusBar, 
        petMode, 
        eyeCareMode,
        gameMode,
        statsPanel,
        teamMode
    );
    
    // 启动追踪
    tracker.start();
    
    // 显示欢迎消息
    showWelcomeMessage();
}

function showWelcomeMessage() {
    const config = vscode.workspace.getConfiguration('codeChill');
    const showWelcome = config.get<boolean>('showWelcomeMessage', true);
    
    if (showWelcome) {
        vscode.window.showInformationMessage(
            '🎮 Code Chill 已就绪！第三阶段功能已上线 🎮📊👥',
            '查看新功能',
            '我知道了'
        ).then(selection => {
            if (selection === '查看新功能') {
                vscode.window.showQuickPick([
                    { label: '🎮 休息小游戏', description: 'Bug接龙、代码消消乐、打字练习' },
                    { label: '📊 健康数据面板', description: '查看今日健康报告和称号' },
                    { label: '👥 团队健康榜', description: '团队编码健康排行榜' }
                ], {
                    placeHolder: '选择要体验的新功能'
                }).then(item => {
                    if (item?.label.includes('游戏')) {
                        vscode.commands.executeCommand('codeChill.openGameMenu');
                    } else if (item?.label.includes('数据')) {
                        vscode.commands.executeCommand('codeChill.openStatsPanel');
                    } else if (item?.label.includes('团队')) {
                        vscode.commands.executeCommand('codeChill.openTeamPanel');
                    }
                });
            }
        });
    }
}

export function deactivate() {
    tracker?.dispose();
    reminder?.dispose();
    statusBar?.dispose();
    petMode?.dispose();
    eyeCareMode?.dispose();
    gameMode?.dispose();
    statsPanel?.dispose();
    teamMode?.dispose();
}
