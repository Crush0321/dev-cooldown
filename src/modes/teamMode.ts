import * as vscode from 'vscode';

interface TeamMember {
    id: string;
    name: string;
    avatar: string;
    todayMinutes: number;
    status: 'working' | 'resting' | 'offline';
    lastActive: string;
}

export class TeamMode implements vscode.Disposable {
    private panel: vscode.WebviewPanel | undefined;
    private disposables: vscode.Disposable[] = [];
    private mockMembers: TeamMember[] = [
        { id: '1', name: '前端小王', avatar: '👨‍💻', todayMinutes: 245, status: 'working', lastActive: '刚刚' },
        { id: '2', name: '后端老李', avatar: '👨‍💼', todayMinutes: 380, status: 'resting', lastActive: '5分钟前' },
        { id: '3', name: '产品阿花', avatar: '👩‍🎨', todayMinutes: 120, status: 'working', lastActive: '刚刚' },
        { id: '4', name: '测试小张', avatar: '🐛', todayMinutes: 180, status: 'working', lastActive: '10分钟前' },
        { id: '5', name: '运维大刘', avatar: '⚙️', todayMinutes: 420, status: 'resting', lastActive: '15分钟前' }
    ];

    show() {
        if (this.panel) {
            this.panel.reveal();
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'codeChillTeam',
            '👥 团队健康榜 (演示版)',
            { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
            { enableScripts: true }
        );

        this.panel.webview.html = this.getHtml();

        this.panel.onDidDispose(() => {
            this.panel = undefined;
        }, null, this.disposables);
    }

    private getHtml(): string {
        // 按今日工作时间排序
        const sortedMembers = [...this.mockMembers].sort((a, b) => b.todayMinutes - a.todayMinutes);
        const totalMinutes = this.mockMembers.reduce((sum, m) => sum + m.todayMinutes, 0);
        const workingCount = this.mockMembers.filter(m => m.status === 'working').length;
        const restingCount = this.mockMembers.filter(m => m.status === 'resting').length;

        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>团队健康榜</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
            color: #333;
        }
        
        .container { max-width: 600px; margin: 0 auto; }
        
        .header {
            text-align: center;
            color: white;
            padding: 30px 0;
        }
        
        .header h1 { font-size: 28px; margin-bottom: 10px; }
        .header p { opacity: 0.9; }
        
        .summary {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin-bottom: 20px;
        }
        
        .summary-card {
            background: rgba(255,255,255,0.95);
            padding: 20px;
            border-radius: 15px;
            text-align: center;
        }
        
        .summary-value { font-size: 32px; font-weight: bold; color: #667eea; }
        .summary-label { font-size: 12px; color: #888; margin-top: 5px; }
        
        .leaderboard {
            background: white;
            border-radius: 15px;
            overflow: hidden;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        
        .leaderboard-header {
            background: #f8f9fa;
            padding: 15px 20px;
            font-weight: bold;
            color: #444;
            display: flex;
            justify-content: space-between;
        }
        
        .member-item {
            display: flex;
            align-items: center;
            padding: 15px 20px;
            border-bottom: 1px solid #f0f0f0;
            transition: background 0.2s;
        }
        
        .member-item:hover { background: #f8f9fa; }
        .member-item:last-child { border-bottom: none; }
        
        .rank {
            width: 40px;
            font-size: 24px;
            font-weight: bold;
            text-align: center;
        }
        
        .rank.gold { color: #ffd700; }
        .rank.silver { color: #c0c0c0; }
        .rank.bronze { color: #cd7f32; }
        
        .avatar {
            width: 45px;
            height: 45px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            margin-right: 15px;
            background: linear-gradient(135deg, #667eea, #764ba2);
        }
        
        .member-info { flex: 1; }
        .member-name { font-weight: 600; margin-bottom: 3px; }
        .member-time { font-size: 12px; color: #888; }
        
        .status {
            padding: 5px 12px;
            border-radius: 15px;
            font-size: 11px;
            font-weight: 600;
        }
        
        .status.working {
            background: #e3f2fd;
            color: #1976d2;
        }
        
        .status.resting {
            background: #e8f5e9;
            color: #388e3c;
        }
        
        .alert {
            margin-top: 20px;
            padding: 15px 20px;
            background: #fff3e0;
            border-radius: 10px;
            border-left: 4px solid #ff9800;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .alert-icon { font-size: 24px; }
        .alert-text { flex: 1; }
        .alert-title { font-weight: 600; color: #e65100; }
        .alert-desc { font-size: 12px; color: #666; margin-top: 3px; }
        
        .demo-badge {
            display: inline-block;
            padding: 5px 15px;
            background: rgba(255,255,255,0.2);
            border-radius: 20px;
            font-size: 12px;
            margin-top: 10px;
        }
        
        .footer {
            text-align: center;
            margin-top: 20px;
            color: rgba(255,255,255,0.7);
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>👥 团队健康榜</h1>
            <p>关心团队，从关心健康开始</p>
            <span class="demo-badge">🚧 演示数据</span>
        </div>
        
        <div class="summary">
            <div class="summary-card">
                <div class="summary-value">${this.mockMembers.length}</div>
                <div class="summary-label">团队成员</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">${Math.floor(totalMinutes / this.mockMembers.length / 60 * 10) / 10}h</div>
                <div class="summary-label">人均工作</div>
            </div>
            <div class="summary-card">
                <div class="summary-value">${workingCount}</div>
                <div class="summary-label">工作中</div>
            </div>
        </div>
        
        <div class="leaderboard">
            <div class="leaderboard-header">
                <span>🏆 今日工作时长排行</span>
                <span style="font-size: 12px; color: #888;">实时更新</span>
            </div>
            ${sortedMembers.map((member, index) => `
                <div class="member-item">
                    <div class="rank ${index < 3 ? ['gold', 'silver', 'bronze'][index] : ''}">${index + 1}</div>
                    <div class="avatar">${member.avatar}</div>
                    <div class="member-info">
                        <div class="member-name">${member.name}</div>
                        <div class="member-time">${Math.floor(member.todayMinutes / 60)}小时${member.todayMinutes % 60}分钟 | ${member.lastActive}</div>
                    </div>
                    <div class="status ${member.status}">
                        ${member.status === 'working' ? '💻 工作中' : '☕ 休息中'}
                    </div>
                </div>
            `).join('')}
        </div>
        
        ${workingCount >= 3 ? `
        <div class="alert">
            <div class="alert-icon">⚠️</div>
            <div class="alert-text">
                <div class="alert-title">集体加班预警</div>
                <div class="alert-desc">当前有 ${workingCount} 位成员持续工作，建议组织一次集体休息！</div>
            </div>
        </div>
        ` : ''}
        
        <div class="footer">
            💡 完整团队功能将在后续版本中推出<br>
            支持数据同步、团队挑战、健康竞赛等功能
        </div>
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
