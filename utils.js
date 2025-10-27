// 安全的 localStorage 操作函数
function safeLocalStorageGetItem(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        console.error('localStorage getItem error:', error);
        return null;
    }
}

function safeLocalStorageSetItem(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (error) {
        console.error('localStorage setItem error:', error);
        return false;
    }
}

function safeLocalStorageRemoveItem(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch (error) {
        console.error('localStorage removeItem error:', error);
        return false;
    }
}

// 初始化本地存储数据
function initLocalStorage() {
    // 初始化用户数据
    if (!safeLocalStorageGetItem('users')) {
        const defaultUsers = [
            { username: 'student', password: 'test123', role: 'student', name: '测试学生', balance: 100 },
            { username: 'admin', password: 'admin123', role: 'admin', name: '系统管理员' }
        ];
        safeLocalStorageSetItem('users', JSON.stringify(defaultUsers));
    }
    
    // 初始化水票库存
    if (!safeLocalStorageGetItem('inventory')) {
        const defaultInventory = {
            totalWaterTickets: 1000,
            availableWaterTickets: 800,
            soldWaterTickets: 200
        };
        safeLocalStorageSetItem('inventory', JSON.stringify(defaultInventory));
    }
    
    // 初始化水票交易记录
    if (!safeLocalStorageGetItem('transactions')) {
        const defaultTransactions = [];
        safeLocalStorageSetItem('transactions', JSON.stringify(defaultTransactions));
    }
    
    // 初始化通知
    if (!safeLocalStorageGetItem('notifications')) {
        const defaultNotifications = [];
        safeLocalStorageSetItem('notifications', JSON.stringify(defaultNotifications));
    }
}

// 检查用户是否登录
function isLoggedIn() {
    const userData = safeLocalStorageGetItem('currentUser');
    return !!userData;
}

// 获取当前登录用户
function getCurrentUser() {
    try {
        const userData = safeLocalStorageGetItem('currentUser');
        return userData ? JSON.parse(userData) : null;
    } catch (error) {
        console.error('解析用户数据失败:', error);
        return null;
    }
}

// 用户登录函数
function login(username, password, role) {
    try {
        const usersJson = safeLocalStorageGetItem('users');
        if (!usersJson) {
            return null;
        }
        
        const users = JSON.parse(usersJson);
        const user = users.find(u => u.username === username && u.password === password && u.role === role);
        
        if (user) {
            safeLocalStorageSetItem('currentUser', JSON.stringify(user));
            return user;
        }
        return null;
    } catch (error) {
        console.error('登录过程出错:', error);
        return null;
    }
}

// 用户登出
function logout() {
    safeLocalStorageRemoveItem('currentUser');
    // 根据环境使用正确的路径
    if (window.location.protocol === 'file:') {
        // 本地文件系统环境，使用相对路径
        window.location.href = 'index.html';
    } else {
        // Web服务器环境 - 使用正确的仓库名
        const repoName = 'qwer';
        window.location.href = `/${repoName}/index.html`;
    }
}

// 获取仓库基础路径 - 适配本地文件系统和Web服务器环境
function getRepoBasePath() {
    // 检查是否是本地文件系统环境
    if (window.location.protocol === 'file:') {
        // 本地文件系统环境，使用相对路径
        return '';
    }
    
    // Web服务器环境（如GitHub Pages）- 使用正确的仓库名
    const repoName = 'qwer';
    return `/${repoName}`;
}

// 显示消息提示
function showMessage(message, type = 'info') {
    const messageBox = document.getElementById('message-box');
    
    // 创建消息元素
    const alertClass = `alert alert-${type}`;
    const alertHtml = `
        <div class="${alertClass} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    
    messageBox.innerHTML = alertHtml;
    messageBox.style.display = 'block';
    
    // 自动关闭消息（如果没有用户交互）
    setTimeout(() => {
        const alertElement = messageBox.querySelector('.alert');
        if (alertElement) {
            const alert = bootstrap.Alert.getInstance(alertElement) || new bootstrap.Alert(alertElement);
            alert.close();
        }
    }, 3000);
    
    // 监听关闭事件
    messageBox.addEventListener('closed.bs.alert', function() {
        messageBox.style.display = 'none';
    });
}

// 购买水票
function purchaseWaterTickets(userId, quantity) {
    try {
        // 获取当前库存
        const inventoryJson = safeLocalStorageGetItem('inventory');
        if (!inventoryJson) return { success: false, message: '库存数据错误' };
        
        const inventory = JSON.parse(inventoryJson);
        
        // 检查库存是否充足
        if (inventory.availableWaterTickets < quantity) {
            return { success: false, message: '水票库存不足' };
        }
        
        // 获取用户数据
        const usersJson = safeLocalStorageGetItem('users');
        if (!usersJson) return { success: false, message: '用户数据错误' };
        
        const users = JSON.parse(usersJson);
        const userIndex = users.findIndex(u => u.username === userId);
        
        if (userIndex === -1) {
            return { success: false, message: '用户不存在' };
        }
        
        // 计算总价（假设每张水票1元）
        const totalPrice = quantity * 1;
        
        // 检查余额
        if (users[userIndex].balance < totalPrice) {
            return { success: false, message: '余额不足' };
        }
        
        // 更新用户余额
        users[userIndex].balance -= totalPrice;
        
        // 更新当前登录用户的余额
        const currentUser = getCurrentUser();
        if (currentUser && currentUser.username === userId) {
            currentUser.balance = users[userIndex].balance;
            safeLocalStorageSetItem('currentUser', JSON.stringify(currentUser));
        }
        
        // 更新库存
        inventory.availableWaterTickets -= quantity;
        inventory.soldWaterTickets += quantity;
        
        // 添加交易记录
        const transactionsJson = safeLocalStorageGetItem('transactions');
        let transactions = transactionsJson ? JSON.parse(transactionsJson) : [];
        
        const transaction = {
            id: Date.now(),
            userId: userId,
            userName: users[userIndex].name,
            quantity: quantity,
            totalPrice: totalPrice,
            date: new Date().toLocaleString(),
            status: 'success'
        };
        
        transactions.push(transaction);
        
        // 保存更新后的数据
        safeLocalStorageSetItem('users', JSON.stringify(users));
        safeLocalStorageSetItem('inventory', JSON.stringify(inventory));
        safeLocalStorageSetItem('transactions', JSON.stringify(transactions));
        
        return { success: true, message: '购买成功' };
    } catch (error) {
        console.error('购买水票出错:', error);
        return { success: false, message: '购买过程中发生错误' };
    }
}

// 获取用户交易记录
function getUserTransactions(userId) {
    try {
        const transactionsJson = safeLocalStorageGetItem('transactions');
        if (!transactionsJson) return [];
        
        const transactions = JSON.parse(transactionsJson);
        return transactions.filter(t => t.userId === userId);
    } catch (error) {
        console.error('获取交易记录出错:', error);
        return [];
    }
}

// 获取所有交易记录（管理员用）
function getAllTransactions() {
    try {
        const transactionsJson = safeLocalStorageGetItem('transactions');
        return transactionsJson ? JSON.parse(transactionsJson) : [];
    } catch (error) {
        console.error('获取所有交易记录出错:', error);
        return [];
    }
}

// 获取所有用户（管理员用）
function getAllUsers() {
    try {
        const usersJson = safeLocalStorageGetItem('users');
        if (!usersJson) return [];
        
        const users = JSON.parse(usersJson);
        return users.filter(u => u.role === 'student');
    } catch (error) {
        console.error('获取用户列表出错:', error);
        return [];
    }
}

// 更新库存（管理员用）
function updateInventory(addQuantity) {
    try {
        const inventoryJson = safeLocalStorageGetItem('inventory');
        if (!inventoryJson) return false;
        
        const inventory = JSON.parse(inventoryJson);
        inventory.totalWaterTickets += addQuantity;
        inventory.availableWaterTickets += addQuantity;
        
        safeLocalStorageSetItem('inventory', JSON.stringify(inventory));
        return true;
    } catch (error) {
        console.error('更新库存出错:', error);
        return false;
    }
}

// 发送通知
function sendNotification(title, content, targetRole = 'student', type = 'info') {
    try {
        const notificationsJson = safeLocalStorageGetItem('notifications');
        let notifications = notificationsJson ? JSON.parse(notificationsJson) : [];
        
        const notification = {
            id: Date.now(),
            title: title,
            content: content,
            date: new Date().toLocaleString(),
            targetRole: targetRole,
            type: type,
            isRead: false
        };
        
        notifications.push(notification);
        safeLocalStorageSetItem('notifications', JSON.stringify(notifications));
        return true;
    } catch (error) {
        console.error('发送通知出错:', error);
        return false;
    }
}

// 获取用户通知
function getUserNotifications(role) {
    try {
        const notificationsJson = safeLocalStorageGetItem('notifications');
        if (!notificationsJson) return [];
        
        const notifications = JSON.parse(notificationsJson);
        return notifications.filter(n => n.targetRole === role || n.targetRole === 'all');
    } catch (error) {
        console.error('获取通知出错:', error);
        return [];
    }
}

// 添加用户通知（兼容旧代码）
function addNotification(username, title, content, type = 'info') {
    try {
        // 根据用户名获取用户信息，然后获取角色
        const usersJson = safeLocalStorageGetItem('users');
        if (!usersJson) return false;
        
        const users = JSON.parse(usersJson);
        const user = users.find(u => u.username === username);
        const role = user ? user.role : 'student'; // 默认使用student角色
        
        // 调用更新后的sendNotification函数
        return sendNotification(title, content, role, type);
    } catch (error) {
        console.error('添加通知出错:', error);
        return false;
    }
}

// 代码结束