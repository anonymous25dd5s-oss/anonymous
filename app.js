// Sistema de gerenciamento de usuários e mensagens

// Configuração do Mercado Pago
const MERCADOPAGO_CONFIG = {
    PUBLIC_KEY: 'APP_USR-1f6fdfa3-4990-4302-9359-e2ff9a501554',
    ACCESS_TOKEN: 'APP_USR-4079706620264262-100307-b7f79d5dd435f093acd8287433f635b3-2382423712',
    CLIENT_ID: '4079706620264262',
    CLIENT_SECRET: 'LDvf5mg0IVogpwcjRVdU0IemkRrZWfK1'
};

// Gerenciador de usuários
const UserManager = {
    createUser(username, email, password) {
        // Verificar se usuário já existe
        const users = this.getAllUsers();
        
        if (users.find(u => u.email === email)) {
            throw new Error('Email já cadastrado');
        }
        
        if (users.find(u => u.username === username)) {
            throw new Error('Nome de usuário já existe');
        }
        
        // Criar novo usuário
        const user = {
            id: Date.now(),
            username: username,
            email: email,
            password: password, // Em produção, usar hash
            slug: username.toLowerCase(),
            credits: 0,
            created_at: new Date().toISOString()
        };
        
        // Salvar usuário
        users.push(user);
        localStorage.setItem('anonymous_users', JSON.stringify(users));
        
        // Fazer login automático
        this.setCurrentUser(user);
        
        return user;
    },
    
    login(email, password) {
        const users = this.getAllUsers();
        const user = users.find(u => u.email === email && u.password === password);
        
        if (!user) {
            throw new Error('Email ou senha incorretos');
        }
        
        this.setCurrentUser(user);
        return user;
    },
    
    logout() {
        localStorage.removeItem('anonymous_current_user');
    },
    
    getCurrentUser() {
        const userData = localStorage.getItem('anonymous_current_user');
        return userData ? JSON.parse(userData) : null;
    },
    
    setCurrentUser(user) {
        localStorage.setItem('anonymous_current_user', JSON.stringify(user));
    },
    
    getAllUsers() {
        const users = localStorage.getItem('anonymous_users');
        return users ? JSON.parse(users) : [];
    },
    
    getUserBySlug(slug) {
        const users = this.getAllUsers();
        return users.find(u => u.slug === slug);
    },
    
    updateCredits(userId, amount) {
        const users = this.getAllUsers();
        const userIndex = users.findIndex(u => u.id === userId);
        
        if (userIndex !== -1) {
            users[userIndex].credits += amount;
            if (users[userIndex].credits < 0) {
                users[userIndex].credits = 0;
            }
            
            localStorage.setItem('anonymous_users', JSON.stringify(users));
            
            // Atualizar usuário atual se for o mesmo
            const currentUser = this.getCurrentUser();
            if (currentUser && currentUser.id === userId) {
                currentUser.credits = users[userIndex].credits;
                this.setCurrentUser(currentUser);
            }
        }
    }
};

// Gerenciador de mensagens
const MessageManager = {
    saveMessage(messageData) {
        const messages = this.getAllMessages();
        messages.push(messageData);
        localStorage.setItem('anonymous_messages', JSON.stringify(messages));
    },
    
    getAllMessages() {
        const messages = localStorage.getItem('anonymous_messages');
        return messages ? JSON.parse(messages) : [];
    },
    
    getUserMessages(userId) {
        const messages = this.getAllMessages();
        return messages
            .filter(m => m.recipient_id === userId)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
};

// Utilitários
const Utils = {
    showNotification(message, type = 'info') {
        // Remover notificação anterior
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }
        
        // Criar nova notificação
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">
                    ${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}
                </span>
                <span class="notification-message">${message}</span>
            </div>
        `;
        
        // Adicionar estilos
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            animation: slideIn 0.3s ease;
            max-width: 300px;
            font-size: 14px;
        `;
        
        document.body.appendChild(notification);
        
        // Remover após 3 segundos
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 3000);
    },
    
    copyToClipboard(text) {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                this.showNotification('Link copiado!', 'success');
            });
        } else {
            // Fallback para navegadores antigos
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            this.showNotification('Link copiado!', 'success');
        }
    },
    
    formatDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        // Se foi hoje
        if (diff < 24 * 60 * 60 * 1000 && date.getDate() === now.getDate()) {
            return `Hoje às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        }
        
        // Se foi ontem
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        if (date.getDate() === yesterday.getDate()) {
            return `Ontem às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        }
        
        // Caso contrário, mostrar data completa
        return date.toLocaleDateString('pt-BR') + ' às ' + 
               date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
};

// Adicionar estilos para notificações
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-icon {
        font-size: 16px;
    }
    
    .notification-message {
        flex: 1;
    }
`;
document.head.appendChild(notificationStyles);
