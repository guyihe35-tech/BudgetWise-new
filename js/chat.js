/* ============================================================
   BudgetWise — AI Chat Panel Logic
   ============================================================ */

const BudgetWiseChat = (function () {
    'use strict';

    let chatOpen = false;

    function init() {
        const toggle = document.getElementById('chatToggleBtn');
        const panel = document.getElementById('chatPanel');
        const close = document.getElementById('chatCloseBtn');
        const form = document.getElementById('chatForm');
        const input = document.getElementById('chatInput');
        const clear = document.getElementById('chatClearBtn');

        if (!toggle || !panel) return;

        toggle.addEventListener('click', () => {
            chatOpen = !chatOpen;
            panel.classList.toggle('open', chatOpen);
            if (chatOpen) {
                loadHistory();
                input.focus();
            }
        });

        close.addEventListener('click', () => {
            chatOpen = false;
            panel.classList.remove('open');
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const msg = input.value.trim();
            if (!msg) return;

            input.value = '';
            appendMessage('user', msg);
            appendTyping();

            try {
                const data = await BudgetWiseAPI.sendChat(msg);
                removeTyping();
                appendMessage('assistant', data.reply);
            } catch (err) {
                removeTyping();
                appendMessage('assistant', 'Sorry, something went wrong. Please try again.');
            }
        });

        if (clear) {
            clear.addEventListener('click', async () => {
                if (!confirm('Clear all chat history?')) return;
                try {
                    await BudgetWiseAPI.clearChatHistory();
                    document.getElementById('chatMessages').innerHTML = getWelcomeMessage();
                } catch (e) { }
            });
        }
    }

    async function loadHistory() {
        const container = document.getElementById('chatMessages');
        try {
            const data = await BudgetWiseAPI.getChatHistory();
            if (data.messages && data.messages.length > 0) {
                container.innerHTML = '';
                data.messages.forEach(m => {
                    if (m.role === 'user' || m.role === 'assistant') {
                        appendMessage(m.role, m.content, false);
                    }
                });
            } else {
                container.innerHTML = getWelcomeMessage();
            }
            scrollToBottom();
        } catch (e) {
            container.innerHTML = getWelcomeMessage();
        }
    }

    function appendMessage(role, content, scroll = true) {
        const container = document.getElementById('chatMessages');
        const div = document.createElement('div');
        div.className = 'chat-msg ' + role;

        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        bubble.innerHTML = formatMarkdown(content);
        div.appendChild(bubble);
        container.appendChild(div);

        if (scroll) scrollToBottom();
    }

    function appendTyping() {
        const container = document.getElementById('chatMessages');
        const div = document.createElement('div');
        div.className = 'chat-msg assistant typing-indicator';
        div.innerHTML = '<div class="chat-bubble"><span></span><span></span><span></span></div>';
        container.appendChild(div);
        scrollToBottom();
    }

    function removeTyping() {
        const el = document.querySelector('.typing-indicator');
        if (el) el.remove();
    }

    function scrollToBottom() {
        const container = document.getElementById('chatMessages');
        container.scrollTop = container.scrollHeight;
    }

    function formatMarkdown(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    }

    function getWelcomeMessage() {
        return `<div class="chat-msg assistant"><div class="chat-bubble">
      👋 Hi! I'm your <strong>BudgetWise AI Advisor</strong>.<br><br>
      I can analyse your spending and give you personalised money-saving tips. Try asking:<br><br>
      • "How can I save money this month?"<br>
      • "我这个月花了很多钱在外卖上"<br>
      • "What's my biggest expense category?"
    </div></div>`;
    }

    return { init };
})();
