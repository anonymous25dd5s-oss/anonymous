// Sistema de envio de mensagens

let targetUsername = null;
let captchaAnswer = 0;

// Inicializar página
document.addEventListener('DOMContentLoaded', function() {
    // Pegar usuário da URL
    const urlParams = new URLSearchParams(window.location.search);
    targetUsername = urlParams.get('u');
    
    if (!targetUsername) {
        Utils.showNotification('Usuário não encontrado', 'error');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        return;
    }
    
    // Verificar se usuário existe
    const targetUser = UserManager.getUserBySlug(targetUsername);
    if (!targetUser) {
        Utils.showNotification('Usuário não encontrado', 'error');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        return;
    }
    
    // Atualizar interface
    document.getElementById('targetUser').textContent = 
        `Envie uma mensagem anônima para ${targetUser.username}`;
    
    // Gerar captcha
    generateCaptcha();
    
    // Configurar contador de caracteres
    setupCharCounter();
    
    // Configurar formulário
    setupForm();
});

function generateCaptcha() {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    captchaAnswer = num1 + num2;
    
    document.getElementById('captchaQuestion').textContent = `${num1} + ${num2} =`;
}

function setupCharCounter() {
    const messageInput = document.getElementById('message');
    const charCount = document.getElementById('charCount');
    
    messageInput.addEventListener('input', function() {
        const count = this.value.length;
        charCount.textContent = count;
        
        if (count > 450) {
            charCount.style.color = '#FF6B6B';
        } else if (count > 400) {
            charCount.style.color = '#FFD700';
        } else {
            charCount.style.color = '#4CAF50';
        }
    });
}

function setupForm() {
    document.getElementById('messageForm').addEventListener('submit', function(e) {
        e.preventDefault();
        sendMessage();
    });
}

function sendMessage() {
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.textContent;
    
    try {
        const message = document.getElementById('message').value.trim();
        const captchaInput = parseInt(document.getElementById('captcha').value);
        
        // Validações
        if (!message) {
            throw new Error('Digite uma mensagem');
        }
        
        if (message.length < 10) {
            throw new Error('Mensagem deve ter pelo menos 10 caracteres');
        }
        
        if (message.length > 500) {
            throw new Error('Mensagem muito longa (máximo 500 caracteres)');
        }
        
        if (isNaN(captchaInput) || captchaInput !== captchaAnswer) {
            throw new Error('Verificação incorreta. Tente novamente.');
        }
        
        // Rate limiting
        const lastMessage = localStorage.getItem('lastMessageTime');
        const now = Date.now();
        
        if (lastMessage && (now - parseInt(lastMessage)) < 60000) { // 1 minuto
            throw new Error('Aguarde 1 minuto antes de enviar outra mensagem');
        }
        
        submitBtn.innerHTML = '<span class="loading"></span> Enviando...';
        submitBtn.disabled = true;
        
        // Simular delay de envio
        setTimeout(() => {
            try {
                // Salvar mensagem
                const targetUser = UserManager.getUserBySlug(targetUsername);
                const messageData = {
                    id: Date.now(),
                    content: message,
                    recipient_id: targetUser.id,
                    created_at: new Date().toISOString(),
                    ip_hash: btoa(Math.random().toString()).substring(0, 10)
                };
                
                MessageManager.saveMessage(messageData);
                
                // Atualizar rate limiting
                localStorage.setItem('lastMessageTime', now.toString());
                
                // Limpar formulário
                document.getElementById('message').value = '';
                document.getElementById('captcha').value = '';
                document.getElementById('charCount').textContent = '0';
                generateCaptcha();
                
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
                
                // Mostrar modal de sucesso após 1.5s
                setTimeout(() => {
                    showSuccessModal();
                }, 1500);
                
            } catch (error) {
                Utils.showNotification(error.message, 'error');
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        }, 1000);
        
    } catch (error) {
        Utils.showNotification(error.message, 'error');
        
        if (error.message.includes('Verificação incorreta')) {
            generateCaptcha();
            document.getElementById('captcha').value = '';
        }
    }
}

function showSuccessModal() {
    document.getElementById('successModal').classList.add('active');
    
    // Criar confetti
    if (window.AnimationEffects) {
        AnimationEffects.createConfetti();
    }
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('active');
}
