import * as vscode from 'vscode';

// 挑战类型
export interface Challenge {
    type: 'riddle' | 'exercise' | 'breathing' | 'fact';
    title: string;
    content: string;
    detail?: string;
    answer?: string;
    duration?: number; // 秒
}

// 挑战题库
const CHALLENGES: Challenge[] = [
    // 谜语
    { type: 'riddle', title: '🎯 谜语时间', content: '什么东西越洗越脏？', answer: '水' },
    { type: 'riddle', title: '🎯 谜语时间', content: '有面无口，有脚无手，虽然四只脚，自己不会走。', answer: '桌子' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么门永远关不上？', answer: '球门' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么东西有头无脚？', answer: '硬币' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么布剪不断？', answer: '瀑布' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么海不产鱼？', answer: '辞海' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么桥不能走？', answer: '立交桥' },
    { type: 'riddle', title: '🎯 谜语时间', content: '什么书不能看？', answer: '秘书' },
    
    // 颈椎操/运动
    { type: 'exercise', title: '🧘 颈椎放松', content: '轻轻将头向右转，保持5秒', detail: '然后向左转，保持5秒。重复3次', duration: 30 },
    { type: 'exercise', title: '🧘 肩颈放松', content: '双肩向上耸起，保持3秒', detail: '然后放松下沉。重复5次', duration: 30 },
    { type: 'exercise', title: '🧘 眼部运动', content: '眼睛顺时针转3圈', detail: '然后逆时针转3圈', duration: 20 },
    { type: 'exercise', title: '🧘 腰部放松', content: '站起来，双手举过头顶', detail: '轻轻向左右侧弯，各保持5秒', duration: 30 },
    { type: 'exercise', title: '🧘 手腕放松', content: '双手握拳，然后张开', detail: '重复10次，预防鼠标手', duration: 20 },
    { type: 'exercise', title: '🧘 全身舒展', content: '站起来伸个大懒腰！', detail: '双臂向上伸展，踮起脚尖', duration: 15 },
    
    // 呼吸
    { type: 'breathing', title: '🌬️ 深呼吸', content: '闭上眼睛，深呼吸...', detail: '吸气4秒 → 屏息4秒 → 呼气6秒', duration: 60 },
    { type: 'breathing', title: '🌬️ 4-7-8 呼吸法', content: '吸气4秒，屏息7秒，呼气8秒', detail: '重复3次，帮助放松', duration: 60 },
    
    // 趣味知识
    { type: 'fact', title: '💡 趣味冷知识', content: '人类每天眨眼约 20,000 次。', detail: '但你刚才眨眼了吗？眨一下~' },
    { type: 'fact', title: '💡 健康小贴士', content: '每坐 1 小时，会消耗 1% 的寿命...', detail: '开玩笑的！但确实该起来走走了 😄' },
    { type: 'fact', title: '💡 程序员定律', content: '代码能跑就不要动。', detail: '但你现在的状态需要动一动了！' },
    { type: 'fact', title: '💡 眼睛健康', content: '20-20-20 法则：每20分钟看20英尺外20秒。', detail: '现在正是时候！' },
    { type: 'fact', title: '💡 咖啡时间', content: '咖啡因需要 20-30 分钟才能起效。', detail: '如果你刚喝了咖啡，现在休息正好！' },
    { type: 'fact', title: '💡 大脑秘密', content: '大脑在休息时反而更活跃。', detail: '休息不是偷懒，是在整理思路！' },
];

export class ChallengeMode {
    private lastChallengeIndex = -1;

    async showRandomChallenge(): Promise<boolean> {
        const config = vscode.workspace.getConfiguration('codeChill');
        if (!config.get<boolean>('challengeMode.enabled', true)) {
            return false;
        }

        // 随机选择挑战
        let index: number;
        do {
            index = Math.floor(Math.random() * CHALLENGES.length);
        } while (index === this.lastChallengeIndex && CHALLENGES.length > 1);
        
        this.lastChallengeIndex = index;
        const challenge = CHALLENGES[index];

        // 根据挑战类型显示不同的交互
        switch (challenge.type) {
            case 'riddle':
                return await this.showRiddle(challenge);
            case 'exercise':
            case 'breathing':
                return await this.showExercise(challenge);
            case 'fact':
                return await this.showFact(challenge);
            default:
                return false;
        }
    }

    private async showRiddle(challenge: Challenge): Promise<boolean> {
        const result = await vscode.window.showInformationMessage(
            `${challenge.title}\n\n${challenge.content}`,
            { modal: false },
            '揭晓答案',
            '跳过'
        );

        if (result === '揭晓答案') {
            await vscode.window.showInformationMessage(
                `🎉 答案是：${challenge.answer}!`,
                '哈哈，有趣',
                '下一个'
            );
            return true;
        }
        return false;
    }

    private async showExercise(challenge: Challenge): Promise<boolean> {
        const result = await vscode.window.showInformationMessage(
            `${challenge.title}\n\n${challenge.content}`,
            { modal: false, detail: challenge.detail },
            '开始练习',
            '跳过'
        );

        if (result === '开始练习') {
            // 显示倒计时
            if (challenge.duration) {
                await this.showCountdown(challenge.title, challenge.duration);
            }
            return true;
        }
        return false;
    }

    private async showFact(challenge: Challenge): Promise<boolean> {
        await vscode.window.showInformationMessage(
            `${challenge.title}\n\n${challenge.content}`,
            { modal: false, detail: challenge.detail },
            '学到了',
            '已阅'
        );
        return true;
    }

    private async showCountdown(title: string, seconds: number): Promise<void> {
        // 使用进度条显示倒计时
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `${title} - 倒计时`,
            cancellable: true
        }, async (progress, token) => {
            const increment = 100 / seconds;
            
            for (let i = 0; i < seconds; i++) {
                if (token.isCancellationRequested) {
                    break;
                }
                
                progress.report({ 
                    increment: increment,
                    message: `${seconds - i} 秒`
                });
                
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        });

        vscode.window.showInformationMessage('✅ 完成！感觉好多了吧？');
    }
}
