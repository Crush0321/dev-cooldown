import * as vscode from 'vscode';
import { CodingStats } from '../tracker';

export interface DailyStats {
    date: string;
    totalMinutes: number;
    breakCount: number;
    maxContinuousMinutes: number;
}

export class StatsPanel implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private context: vscode.ExtensionContext;
    private disposables: vscode.Disposable[] = [];

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    show(currentStats: CodingStats) {
        if (this.panel) {
            this.panel.reveal();
            this.update(currentStats);
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'codeChillStats',
            '📊 健康数据面板',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.webview.html = this.getHtml(currentStats);
        
        this.panel.onDidDispose(() => {
            this.panel = undefined;
        }, null, this.disposables);
    }

    update(stats: CodingStats) {
        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'updateStats',
                stats: stats
            });
        }
    }

    private getHtml(stats: CodingStats): string {
        const rating = this.getRating(stats.totalMinutes);
        const title = this.getTitle(stats.totalMinutes, stats.breakCount);
        
        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>健康数据面板</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: #f5f5f5;
            padding: 20px;
            color: #333;
        }
        
        .container { max-width: 800px; margin: 0 auto; }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 15px;
            margin-bottom: 20px;
            text-align: center;
        }
        
        .header h1 { font-size: 24px; margin-bottom: 10px; }
        .header .title {
            font-size: 32px;
            font-weight: bold;
            margin: 15px 0;
            text-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .header .subtitle { opacity: 0.9; }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }
        
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
            text-align: center;
            transition: transform 0.2s;
        }
        
        .stat-card:hover { transform: translateY(-3px); }
        
        .stat-icon { font-size: 32px; margin-bottom: 10px; }
        .stat-value { font-size: 28px; font-weight: bold; color: #667eea; }
        .stat-label { font-size: 12px; color: #888; margin-top: 5px; }
        
        .section {
            background: white;
            padding: 25px;
            border-radius: 12px;
            margin-bottom: 20px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
        }
        
        .section h2 {
            font-size: 18px;
            margin-bottom: 15px;
            color: #444;
        }
        
        .progress-bar {
            width: 100%;
            height: 20px;
            background: #e0e0e0;
            border-radius: 10px;
            overflow: hidden;
            margin: 10px 0;
        }
        
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #00ff88, #00cc6a);
            border-radius: 10px;
            transition: width 0.5s ease;
        }
        
        .progress-fill.warning {
            background: linear-gradient(90deg, #ffd93d, #ff8c42);
        }
        
        .progress-fill.danger {
            background: linear-gradient(90deg, #ff6b6b, #ee5a24);
        }
        
        .rating-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 10px;
        }
        
        .rating-item {
            padding: 15px;
            border-radius: 10px;
            text-align: center;
            font-size: 14px;
        }
        
        .rating-item.current {
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            transform: scale(1.05);
        }
        
        .rating-item.locked {
            opacity: 0.4;
            background: #f0f0f0;
        }
        
        .rating-item.unlocked {
            background: #e8f5e9;
            color: #2e7d32;
        }
        
        .tips-list {
            list-style: none;
        }
        
        .tips-list li {
            padding: 12px;
            background: #f8f9fa;
            border-radius: 8px;
            margin-bottom: 10px;
            border-left: 4px solid #667eea;
        }
        
        .tips-list li strong { color: #667eea; }
        
        .chart-container {
            height: 200px;
            background: #f8f9fa;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #888;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📊 今日健康报告</h1>
            <div class="title" id="userTitle">${title}</div>
            <div class="subtitle">保持良好的编码习惯，健康最重要！</div>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon">⏱️</div>
                <div class="stat-value" id="totalTime">${Math.floor(stats.totalMinutes)}</div>
                <div class="stat-label">分钟编码</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">☕</div>
                <div class="stat-value" id="breakCount">${stats.breakCount}</div>
                <div class="stat-label">次休息</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">🔥</div>
                <div class="stat-value" id="continuousTime">${Math.floor(stats.continuousMinutes)}</div>
                <div class="stat-label">连续工作</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">💯</div>
                <div class="stat-value" id="healthScore">${rating.score}</div>
                <div class="stat-label">健康指数</div>
            </div>
        </div>
        
        <div class="section">
            <h2>📈 连续工作时长</h2>
            <div class="progress-bar">
                <div class="progress-fill ${rating.progressClass}" id="progressBar" style="width: ${rating.progress}%"></div>
            </div>
            <p style="text-align: center; color: #666; margin-top: 10px;">
                已连续工作 <strong id="continuousText">${Math.floor(stats.continuousMinutes)}</strong> 分钟 / 建议每 45 分钟休息
            </p>
        </div>
        
        <div class="section">
            <h2>🏆 称号等级</h2>
            <div class="rating-grid">
                <div class="rating-item ${rating.level >= 1 ? 'unlocked' : 'locked'} ${rating.level === 1 ? 'current' : ''}">
                    🌱 萌新程序员<br><small>0-30分钟</small>
                </div>
                <div class="rating-item ${rating.level >= 2 ? 'unlocked' : 'locked'} ${rating.level === 2 ? 'current' : ''}">
                    💻 码农<br><small>30-120分钟</small>
                </div>
                <div class="rating-item ${rating.level >= 3 ? 'unlocked' : 'locked'} ${rating.level === 3 ? 'current' : ''}">
                    ⚡ 代码高手<br><small>2-4小时</small>
                </div>
                <div class="rating-item ${rating.level >= 4 ? 'unlocked' : 'locked'} ${rating.level === 4 ? 'current' : ''}">
                    👑 代码大神<br><small>4-8小时</small>
                </div>
                <div class="rating-item ${rating.level >= 5 ? 'unlocked' : 'locked'} ${rating.level === 5 ? 'current' : ''}">
                    🧙‍♂️ 编程仙人<br><small>8小时以上</small>
                </div>
            </div>
        </div>
        
        <div class="section">
            <h2>💡 健康小贴士</h2>
            <ul class="tips-list">
                <li><strong>20-20-20 法则：</strong>每20分钟看20英尺外20秒</li>
                <li><strong>颈椎保护：</strong>每小时做一次颈部环绕运动</li>
                <li><strong>手腕健康：</strong>每30分钟活动手腕，预防鼠标手</li>
                <li><strong>保持水分：</strong>每天饮用至少8杯水</li>
                <li><strong>正确坐姿：</strong>显示器顶部与眼睛平齐</li>
            </ul>
        </div>
        
        <div class="section">
            <h2>📊 本周趋势 (即将推出)</h2>
            <div class="chart-container">
                📈 数据统计图表功能开发中...
            </div>
        </div>
    </div>
    
    <script>
        const vscode = acquireVsCodeApi();
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.command === 'updateStats') {
                const stats = message.stats;
                document.getElementById('totalTime').textContent = Math.floor(stats.totalMinutes);
                document.getElementById('breakCount').textContent = stats.breakCount;
                document.getElementById('continuousTime').textContent = Math.floor(stats.continuousMinutes);
            }
        });
    </script>
</body>
</html>`;
    }

    private getRating(totalMinutes: number): { level: number; score: number; progress: number; progressClass: string } {
        // 计算健康指数 (0-100)
        // 假设4小时是理想工作时间
        const idealMinutes = 240;
        let score = Math.min(100, Math.round((totalMinutes / idealMinutes) * 100));
        
        let level = 1;
        if (totalMinutes >= 480) level = 5;
        else if (totalMinutes >= 240) level = 4;
        else if (totalMinutes >= 120) level = 3;
        else if (totalMinutes >= 30) level = 2;
        
        // 连续工作进度条
        const threshold = 45;
        const continuousMinutes = totalMinutes % threshold; // 简化计算
        const progress = Math.min(100, (continuousMinutes / threshold) * 100);
        
        let progressClass = '';
        if (progress < 60) progressClass = '';
        else if (progress < 85) progressClass = 'warning';
        else progressClass = 'danger';
        
        return { level, score, progress, progressClass };
    }

    private getTitle(totalMinutes: number, breakCount: number): string {
        if (totalMinutes < 30) return '🌱 萌新程序员';
        if (breakCount === 0 && totalMinutes > 60) return '⚠️ 代码狂魔 (记得休息!)';
        if (totalMinutes < 120) return '💻 勤奋码农';
        if (totalMinutes < 240) return '⚡ 代码高手';
        if (totalMinutes < 480) return '👑 代码大神';
        return '🧙‍♂️ 编程仙人';
    }

    dispose() {
        if (this.panel) {
            this.panel.dispose();
        }
        this.disposables.forEach(d => d.dispose());
    }
}
