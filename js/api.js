/* ============================================================
   BudgetWise — API Client
   Handles all communication with the backend server
   ============================================================ */

const BudgetWiseAPI = (function () {
    'use strict';

    const BASE = window.location.origin + '/api';

    function getToken() {
        return localStorage.getItem('budgetwise_token');
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem('budgetwise_user'));
        } catch (e) { return null; }
    }

    function logout() {
        localStorage.removeItem('budgetwise_token');
        localStorage.removeItem('budgetwise_user');
        window.location.href = 'login.html';
    }

    function isLoggedIn() {
        return !!getToken();
    }

    async function request(method, path, body) {
        const token = getToken();
        const opts = {
            method,
            headers: {
                'Content-Type': 'application/json'
            }
        };
        if (token) opts.headers['Authorization'] = 'Bearer ' + token;
        if (body) opts.body = JSON.stringify(body);

        const res = await fetch(BASE + path, opts);

        if (res.status === 401) {
            logout();
            throw new Error('Session expired');
        }

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    }

    return {
        getToken, getUser, logout, isLoggedIn,

        // Transactions
        getTransactions: (month) => request('GET', '/transactions?month=' + month),
        getSummary: (month) => request('GET', '/transactions/summary?month=' + month),
        createTransaction: (data) => request('POST', '/transactions', data),
        updateTransaction: (id, data) => request('PUT', '/transactions/' + id, data),
        deleteTransaction: (id) => request('DELETE', '/transactions/' + id),
        importTransactions: (transactions) => request('POST', '/transactions/import', { transactions }),

        // Budgets
        getBudgets: (month) => request('GET', '/budgets?month=' + month),
        saveBudgets: (data) => request('PUT', '/budgets', data),
        removeCategoryBudget: (month, category) => request('DELETE', '/budgets/category', { month, category }),

        // Categories
        getCategories: () => request('GET', '/categories'),
        createCategory: (name, type) => request('POST', '/categories', { name, type }),
        deleteCategory: (id) => request('DELETE', '/categories/' + id),

        // Challenge
        getChallenge: () => request('GET', '/challenge'),
        startChallenge: () => request('POST', '/challenge/start'),
        markDay: (day) => request('POST', '/challenge/mark-day', { day }),
        resetChallenge: () => request('POST', '/challenge/reset'),
        withdrawChallenge: () => request('POST', '/challenge/withdraw'),

        // Settings
        getSettings: () => request('GET', '/settings'),
        saveSettings: (data) => request('PUT', '/settings', data),

        // Chat
        sendChat: (message) => request('POST', '/chat', { message }),
        getChatHistory: () => request('GET', '/chat/history'),
        clearChatHistory: () => request('DELETE', '/chat/history')
    };
})();
