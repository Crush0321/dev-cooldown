import * as vscode from 'vscode';
import { ChallengeMode } from './modes/challengeMode';

// 基础提醒文案（当挑战模式禁用时使用）
const REMINDER_MESSAGES = [
    {
        message: "👀 你的眼睛已经持续工作很久了，看看窗外吧！",
        detail: "远处眺望20秒，让眼睛放松一下~"
    },
    {
        message: "🧘 起来活动活动吧，程序员也需要伸展筋骨！",
        detail: "扭扭脖子，转转肩膀，喝口水"
    },
    {
        message: "⏰ 连续编码时间已达标，休息是为了更好的代码！",
        detail: "研究表明：适度休息能提升代码质量"
    },
    {
        message: "🌟 你的代码很棒，但你的颈椎需要拯救！",
        detail: "做个颈椎操，保护你的程序员生命线"
    },
    {
        message: "☕ 休息提醒：来杯咖啡，让大脑重启一下！",
        detail: "5分钟的休息，换来接下来1小时的高效"
    }
];

export class ReminderManager implements vscode.Disposable {
    private lastReminderIndex = -1;
    private challengeMode: ChallengeMode;

    constructor() {
        this.challengeMode = new ChallengeMode();
    }

    async trigger() {
        const config = vscode.workspace.getConfiguration('codeChill');
        if (!config.get<boolean>('enabled', true)) return;

        // 优先使用挑战模式
        const useChallenge = config.get<boolean>('challengeMode.enabled', true);
        if (useChallenge) {
            const shown = await this.challengeMode.showRandomChallenge();
            if (shown) return;
        }

        // 回退到基础提醒
        this.showBasicReminder();
    }

    private showBasicReminder() {
        let index;
        do {
            index = Math.floor(Math.random() * REMINDER_MESSAGES.length);
        } while (index === this.lastReminderIndex && REMINDER_MESSAGES.length > 1);
        
        this.lastReminderIndex = index;
        const reminder = REMINDER_MESSAGES[index];

        vscode.window.showInformationMessage(
            reminder.message,
            { modal: false, detail: reminder.detail },
            "我知道了",
            "休息5分钟",
            "稍后提醒"
        ).then(selection => {
            switch (selection) {
                case "休息5分钟":
                    this.startBreakTimer();
                    break;
                case "稍后提醒":
                    this.snooze();
                    break;
            }
        });
    }

    private startBreakTimer() {
        vscode.window.showInformationMessage("⏱️ 5分钟休息计时开始！");
        
        setTimeout(() => {
            vscode.window.showInformationMessage(
                "🎉 休息结束！准备好继续写代码了吗？",
                "继续工作"
            );
        }, 5 * 60 * 1000);
    }

    private snooze() {
        setTimeout(() => {
            this.trigger();
        }, 10 * 60 * 1000);
        
        vscode.window.showInformationMessage("⏰ 好的，10分钟后再提醒你~");
    }

    dispose() {
        // 清理资源
    }
}
