import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export type GameType = 'bugCatcher' | 'codeMatch' | 'typeRacer';

interface GameInfo {
    id: GameType;
    name: string;
    description: string;
    duration: string;
    icon: string;
}

const GAMES: GameInfo[] = [
    {
        id: 'bugCatcher',
        name: '🐛 Bug 接龙',
        description: '移动挡板接住下落的 Bug，30秒挑战！',
        duration: '30秒',
        icon: '🐛'
    },
    {
        id: 'codeMatch',
        name: '{ Code Match }',
        description: '翻牌配对，找出相同的代码符号',
        duration: '2-5分钟',
        icon: '⚡'
    },
    {
        id: 'typeRacer',
        name: '⌨️ Type Racer',
        description: '练习打字速度，输入代码片段',
        duration: '60秒',
        icon: '💻'
    }
];

export class GameMode implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private context: vscode.ExtensionContext;
    private disposables: vscode.Disposable[] = [];

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    // 显示游戏选择菜单
    async showGameMenu() {
        const config = vscode.workspace.getConfiguration('codeChill');
        if (!config.get<boolean>('gameMode.enabled', true)) {
            vscode.window.showInformationMessage('🎮 游戏模式已禁用，请在设置中开启');
            return;
        }

        const items = GAMES.map(game => ({
            label: `${game.icon} ${game.name}`,
            description: game.duration,
            detail: game.description,
            id: game.id
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: '选择一个休息小游戏',
            ignoreFocusOut: true
        });

        if (selected) {
            this.launchGame(selected.id as GameType);
        }
    }

    // 启动指定游戏
    launchGame(gameType: GameType) {
        const game = GAMES.find(g => g.id === gameType);
        if (!game) return;

        // 如果已有面板，先关闭
        if (this.panel) {
            this.panel.dispose();
        }

        this.panel = vscode.window.createWebviewPanel(
            'codeChillGame',
            `🎮 ${game.name}`,
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false },
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [vscode.Uri.file(path.join(this.context.extensionPath, 'src', 'modes', 'games'))]
            }
        );

        // 加载游戏HTML
        const htmlPath = path.join(this.context.extensionPath, 'src', 'modes', 'games', `${gameType}.html`);
        let htmlContent: string;
        
        try {
            htmlContent = fs.readFileSync(htmlPath, 'utf-8');
        } catch {
            htmlContent = this.getErrorHtml(`无法加载游戏: ${game.name}`);
        }

        this.panel.webview.html = htmlContent;

        // 监听消息
        this.panel.webview.onDidReceiveMessage(
            message => {
                switch (message.command) {
                    case 'gameComplete':
                        this.handleGameComplete(message.data);
                        return;
                    case 'close':
                        this.panel?.dispose();
                        return;
                }
            },
            undefined,
            this.disposables
        );

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        }, null, this.disposables);
    }

    // 快速开始随机游戏
    quickGame() {
        const randomGame = GAMES[Math.floor(Math.random() * GAMES.length)];
        this.launchGame(randomGame.id);
    }

    private handleGameComplete(data: any) {
        // 可以在这里保存游戏成绩、解锁成就等
        vscode.window.showInformationMessage(
            `🎉 游戏完成！${data.score ? `得分: ${data.score}` : ''}`,
            '再玩一次',
            '关闭'
        ).then(selection => {
            if (selection === '再玩一次') {
                // 重新加载当前游戏
                if (this.panel) {
                    this.panel.webview.postMessage({ command: 'restart' });
                }
            }
        });
    }

    private getErrorHtml(message: string): string {
        return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Error</title></head>
<body style="display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#1e1e1e;color:#f44747;font-family:sans-serif;">
    <div style="text-align:center;">
        <h2>😅 ${message}</h2>
        <p style="color:#888;">请检查游戏文件是否存在</p>
    </div>
</body>
</html>`;
    }

    dispose() {
        if (this.panel) {
            this.panel.dispose();
        }
        this.disposables.forEach(d => d.dispose());
    }
}
