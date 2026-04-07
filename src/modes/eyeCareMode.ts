import * as vscode from 'vscode';
import { CodingStats } from '../tracker';

export class EyeCareMode implements vscode.Disposable {
    private decorationType: vscode.TextEditorDecorationType | undefined;
    private currentColor: string = '';
    private isEnabled: boolean = false;
    private disposables: vscode.Disposable[] = [];

    constructor() {
        this.loadConfig();
        
        this.disposables.push(
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('codeChill.eyeCare')) {
                    this.loadConfig();
                }
            })
        );
    }

    private loadConfig() {
        const config = vscode.workspace.getConfiguration('codeChill');
        this.isEnabled = config.get<boolean>('eyeCare.enabled', false);
        
        if (!this.isEnabled) {
            this.clear();
        }
    }

    update(stats: CodingStats) {
        if (!this.isEnabled) return;

        const threshold = vscode.workspace.getConfiguration('codeChill').get<number>('thresholdMinutes', 45);
        const ratio = stats.continuousMinutes / threshold;

        // 根据时间比例计算颜色
        let color: string;
        if (ratio < 0.3) {
            color = ''; // 正常
        } else if (ratio < 0.5) {
            color = 'rgba(255, 248, 220, 0.05)'; // 微暖
        } else if (ratio < 0.7) {
            color = 'rgba(255, 235, 180, 0.08)'; // 暖黄
        } else if (ratio < 0.9) {
            color = 'rgba(255, 220, 150, 0.10)'; // 更暖
        } else {
            color = 'rgba(144, 238, 144, 0.10)'; // 护眼绿
        }

        if (color !== this.currentColor) {
            this.currentColor = color;
            this.applyColor(color);
        }
    }

    private applyColor(color: string) {
        this.clear();
        
        if (!color) return;

        this.decorationType = vscode.window.createTextEditorDecorationType({
            backgroundColor: color,
            isWholeLine: true
        });

        // 应用到所有可见编辑器
        vscode.window.visibleTextEditors.forEach(editor => {
            const lineCount = editor.document.lineCount;
            const ranges: vscode.Range[] = [];
            for (let i = 0; i < lineCount; i++) {
                ranges.push(new vscode.Range(i, 0, i, 999));
            }
            editor.setDecorations(this.decorationType!, ranges);
        });
    }

    clear() {
        if (this.decorationType) {
            vscode.window.visibleTextEditors.forEach(editor => {
                editor.setDecorations(this.decorationType!, []);
            });
            this.decorationType.dispose();
            this.decorationType = undefined;
        }
        this.currentColor = '';
    }

    toggle() {
        this.isEnabled = !this.isEnabled;
        const config = vscode.workspace.getConfiguration('codeChill');
        config.update('eyeCare.enabled', this.isEnabled, true);
        
        if (!this.isEnabled) {
            this.clear();
        }
        
        vscode.window.showInformationMessage(
            this.isEnabled ? '🎨 护眼模式已开启' : '🎨 护眼模式已关闭'
        );
    }

    dispose() {
        this.clear();
        this.disposables.forEach(d => d.dispose());
    }
}
