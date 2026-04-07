import * as vscode from 'vscode';
import * as path from 'path';
import { CodingStats } from '../tracker';

// 宠物状态
export enum PetState {
    ENERGETIC = 'energetic',
    NORMAL = 'normal',
    TIRED = 'tired',
    EXHAUSTED = 'exhausted',
    SLEEPING = 'sleeping'
}

export class PetMode implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private currentState: PetState = PetState.ENERGETIC;
    private thresholdMinutes: number = 45;
    private disposables: vscode.Disposable[] = [];

    constructor(private context: vscode.ExtensionContext) {}

    show() {
        if (this.panel) {
            this.panel.reveal();
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'codeChillPet',
            '🐱 代码小助手',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: []
            }
        );

        this.panel.webview.html = this.getHtml();
        
        this.panel.webview.onDidReceiveMessage(
            message => {
                if (message.command === 'pet') {
                    vscode.window.showInformationMessage(message.text);
                }
            },
            undefined,
            this.disposables
        );

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        }, null, this.disposables);
    }

    hide() {
        if (this.panel) {
            this.panel.dispose();
            this.panel = undefined;
        }
    }

    toggle() {
        if (this.panel) {
            this.hide();
        } else {
            this.show();
        }
    }

    update(stats: CodingStats) {
        this.thresholdMinutes = vscode.workspace.getConfiguration('codeChill').get<number>('thresholdMinutes', 45);
        
        const ratio = stats.continuousMinutes / this.thresholdMinutes;
        
        if (stats.continuousMinutes === 0) {
            this.currentState = PetState.ENERGETIC;
        } else if (ratio < 0.3) {
            this.currentState = PetState.ENERGETIC;
        } else if (ratio < 0.6) {
            this.currentState = PetState.NORMAL;
        } else if (ratio < 0.85) {
            this.currentState = PetState.TIRED;
        } else if (ratio < 1.0) {
            this.currentState = PetState.EXHAUSTED;
        } else {
            this.currentState = PetState.SLEEPING;
        }

        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'updateState',
                state: this.currentState,
                continuousMinutes: Math.floor(stats.continuousMinutes),
                threshold: this.thresholdMinutes
            });
        }
    }

    private getHtml(): string {
        // 读取 HTML 文件内容
        const fs = require('fs');
        const htmlPath = path.join(this.context.extensionPath, 'src', 'modes', 'pet.html');
        try {
            return fs.readFileSync(htmlPath, 'utf-8');
        } catch {
            return this.getFallbackHtml();
        }
    }

    private getFallbackHtml(): string {
        return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Pet</title></head>
<body style="display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#667eea;">
    <div style="color:white;font-size:24px;">🐱 宠物加载中...</div>
</body>
</html>`;
    }

    dispose() {
        this.hide();
        this.disposables.forEach(d => d.dispose());
    }
}
