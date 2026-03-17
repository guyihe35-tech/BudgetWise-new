/* ============================================================
   Service: AI Chat — 省钱建议聊天机器人
   
   ⚠️  AI 配置:
   ⚠️  在 .env 文件中设置 OPENAI_API_KEY
   ⚠️  如果不设置，将使用内置的省钱建议 (无需AI)
   ============================================================ */

const SYSTEM_PROMPT = `You are BudgetWise AI — a friendly, knowledgeable personal finance advisor for UK users. 
Your role is to analyse the user's spending data and provide practical, actionable money-saving advice.

Guidelines:
- Always respond in the SAME LANGUAGE as the user's message (if they write in Chinese, respond in Chinese; if English, respond in English)
- Be warm, encouraging, and non-judgmental about spending habits
- Give specific, actionable tips based on their actual spending data
- Reference specific categories and amounts from their data when relevant
- Suggest realistic budget targets based on their income
- Use British English and £ (pounds sterling) for currency
- Keep responses concise but helpful (2-4 paragraphs max)
- If you notice areas of overspending, suggest alternatives gently
- Celebrate positive financial habits when you spot them

You will receive the user's recent spending summary as context before each message.`;

/**
 * 内置省钱建议 (当没有配置AI API时使用)
 */
const BUILT_IN_TIPS = [
    "💡 Based on your spending data, here are some tips:\n\n1. **Track your subscriptions** — Review all monthly subscriptions and cancel any you don't actively use. Even £10/month adds up to £120/year!\n\n2. **Meal prep on Sundays** — If you're spending a lot on dining out, try batch cooking. It can save 50-70% on food costs.\n\n3. **Use the 24-hour rule** — Before any non-essential purchase over £20, wait 24 hours. You'll be surprised how often you decide you don't need it.",

    "💡 Looking at your recent transactions:\n\n1. **Switch energy providers** — Compare tariffs on comparison sites. Many people save £200-400/year just by switching.\n\n2. **Cashback apps** — Use TopCashback or Quidco for online purchases you'd make anyway. It's free money!\n\n3. **Transport savings** — Consider a monthly travel pass if you're making frequent individual top-ups. It often works out cheaper.",

    "💡 Here are personalised suggestions:\n\n1. **The 50/30/20 rule** — Try allocating 50% of income to needs, 30% to wants, and 20% to savings. This gives structure without being too restrictive.\n\n2. **Shopping list discipline** — Always make a list before grocery shopping and stick to it. Impulse buys typically add 20-30% to your bill.\n\n3. **Free entertainment** — Look into free museum days, park events, and library resources. The best things in life really are free!",

    "💡 Smart money moves to consider:\n\n1. **Round-up savings** — Round up every purchase to the nearest pound and save the difference. It adds up without you noticing.\n\n2. **Negotiate bills** — Call your broadband, insurance, and phone providers annually to negotiate better rates. Loyalty doesn't pay!\n\n3. **Seasonal buying** — Buy non-perishable items during sales. Stock up on household essentials when there are good offers."
];

/**
 * 构建用户花销上下文
 */
function buildSpendingContext(spendingSummary) {
    if (!spendingSummary || spendingSummary.length === 0) {
        return 'The user has not recorded any transactions yet.';
    }

    let context = 'User\'s recent spending data:\n\n';
    let currentMonth = '';

    for (const row of spendingSummary) {
        if (row.month !== currentMonth) {
            currentMonth = row.month;
            context += `\n--- ${row.month} ---\n`;
        }
        context += `  ${row.type}: ${row.category} — £${row.total.toFixed(2)} (${row.count} transactions)\n`;
    }

    return context;
}

/**
 * 调用 AI API 获取省钱建议
 */
async function getAIResponse(messages, spendingContext) {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';

    // 如果没有配置 AI API Key，返回内置建议
    if (!apiKey || apiKey === '在这里填写你的OpenAI-API-Key' || apiKey.trim() === '') {
        return {
            content: BUILT_IN_TIPS[Math.floor(Math.random() * BUILT_IN_TIPS.length)],
            isBuiltIn: true
        };
    }

    try {
        const OpenAI = require('openai');
        const openai = new OpenAI({ apiKey });

        // 构建消息列表
        const chatMessages = [
            { role: 'system', content: SYSTEM_PROMPT + '\n\n' + spendingContext },
            ...messages
        ];

        const completion = await openai.chat.completions.create({
            model,
            messages: chatMessages,
            max_tokens: 800,
            temperature: 0.7
        });

        return {
            content: completion.choices[0].message.content,
            isBuiltIn: false
        };
    } catch (err) {
        console.error('AI API error:', err.message);
        // 降级到内置建议
        return {
            content: BUILT_IN_TIPS[Math.floor(Math.random() * BUILT_IN_TIPS.length)] +
                '\n\n_(AI service temporarily unavailable, showing built-in tips)_',
            isBuiltIn: true
        };
    }
}

module.exports = { getAIResponse, buildSpendingContext };
