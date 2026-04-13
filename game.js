/**
 * 经典贪吃蛇游戏 - 完整实现
 * 使用 ES6 Class 组织代码，支持丰富的游戏玩法
 * 无需任何编译步骤，直接双击 HTML 即可运行
 */

// ==================== 游戏配置常量 ====================
const CONFIG = {
    GRID_SIZE: 20,              // 网格大小（像素）
    GRID_COUNT: 25,             // 网格数量（25x25）
    INITIAL_SPEED: 150,         // 初始移动间隔（毫秒）
    MIN_SPEED: 60,              // 最快移动间隔
    SPEED_DECREASE: 12,         // 每升一级速度减少量
    LEVEL_UP_SCORE: 100,        // 每多少分升一级
    NORMAL_FOOD_SCORE: 10,      // 普通食物分数
    BONUS_FOOD_SCORE: 50,       // 大奖食物分数
    BONUS_FOOD_DURATION: 5000,  // 大奖食物存在时间（毫秒）
    BONUS_FOOD_CHANCE: 0.015,   // 大奖食物出现概率（每帧）
    STORAGE_KEY: 'snake_game_high_score'  // localStorage 存储键
};

// ==================== 食物类 ====================
class Food {
    /**
     * 食物类 - 管理普通食物和限时大奖的生成与渲染
     */
    constructor() {
        this.position = null;           // 普通食物位置
        this.bonusPosition = null;      // 限时大奖位置
        this.bonusTimer = null;         // 大奖消失计时器
        this.bonusBlinkState = true;    // 大奖闪烁状态
        this.blinkInterval = null;      // 闪烁定时器
    }

    /**
     * 生成普通食物，避免与蛇身重叠
     * @param {Array} snakeBody - 蛇身体数组
     */
    spawn(snakeBody) {
        let newPosition;
        let attempts = 0;
        const maxAttempts = 1000;
        
        do {
            newPosition = {
                x: Math.floor(Math.random() * CONFIG.GRID_COUNT),
                y: Math.floor(Math.random() * CONFIG.GRID_COUNT)
            };
            attempts++;
        } while (this.isOnSnake(newPosition, snakeBody) && attempts < maxAttempts);
        
        this.position = newPosition;
    }

    /**
     * 生成限时大奖食物
     * @param {Array} snakeBody - 蛇身体数组
     * @param {Object} normalFood - 普通食物位置，避免重叠
     */
    spawnBonus(snakeBody, normalFood) {
        // 先清除已存在的大奖
        this.clearBonus();
        
        let newPosition;
        let attempts = 0;
        const maxAttempts = 1000;
        
        do {
            newPosition = {
                x: Math.floor(Math.random() * CONFIG.GRID_COUNT),
                y: Math.floor(Math.random() * CONFIG.GRID_COUNT)
            };
            attempts++;
        } while (
            (this.isOnSnake(newPosition, snakeBody) ||
            (normalFood && newPosition.x === normalFood.x && newPosition.y === normalFood.y)) &&
            attempts < maxAttempts
        );
        
        this.bonusPosition = newPosition;
        
        // 设置闪烁效果定时器
        this.blinkInterval = setInterval(() => {
            this.bonusBlinkState = !this.bonusBlinkState;
        }, 150);
        
        // 设置自动消失定时器
        this.bonusTimer = setTimeout(() => {
            this.clearBonus();
        }, CONFIG.BONUS_FOOD_DURATION);
    }

    /**
     * 清除限时大奖及相关定时器
     */
    clearBonus() {
        if (this.bonusTimer) {
            clearTimeout(this.bonusTimer);
            this.bonusTimer = null;
        }
        if (this.blinkInterval) {
            clearInterval(this.blinkInterval);
            this.blinkInterval = null;
        }
        this.bonusPosition = null;
        this.bonusBlinkState = true;
    }

    /**
     * 检查指定位置是否在蛇身上
     * @param {Object} pos - 待检查位置 {x, y}
     * @param {Array} snakeBody - 蛇身体数组
     * @returns {boolean}
     */
    isOnSnake(pos, snakeBody) {
        return snakeBody.some(segment => segment.x === pos.x && segment.y === pos.y);
    }

    /**
     * 绘制所有食物到 Canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D 上下文
     */
    draw(ctx) {
        const size = CONFIG.GRID_SIZE;
        
        // 绘制普通食物（绿色圆形）
        if (this.position) {
            ctx.fillStyle = '#4ade80';
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(
                this.position.x * size + size / 2,
                this.position.y * size + size / 2,
                size / 2 - 3,
                0,
                Math.PI * 2
            );
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        
        // 绘制限时大奖（红色闪烁星形）
        if (this.bonusPosition && this.bonusBlinkState) {
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 18;
            
            const cx = this.bonusPosition.x * size + size / 2;
            const cy = this.bonusPosition.y * size + size / 2;
            const spikes = 4;
            const outerRadius = size / 2 - 2;
            const innerRadius = size / 4;
            
            // 绘制四角星形状
            ctx.beginPath();
            for (let i = 0; i < spikes * 2; i++) {
                const radius = i % 2 === 0 ? outerRadius : innerRadius;
                const angle = (i * Math.PI) / spikes - Math.PI / 2;
                const x = cx + Math.cos(angle) * radius;
                const y = cy + Math.sin(angle) * radius;
                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
}

// ==================== 蛇类 ====================
class Snake {
    /**
     * 蛇类 - 管理蛇的状态、移动逻辑和渲染
     */
    constructor() {
        this.reset();
    }

    /**
     * 重置蛇到初始状态
     */
    reset() {
        // 初始位置在画布中央
        const centerX = Math.floor(CONFIG.GRID_COUNT / 2);
        const centerY = Math.floor(CONFIG.GRID_COUNT / 2);
        
        // 初始蛇身长度为 3 节
        this.body = [
            { x: centerX, y: centerY },
            { x: centerX - 1, y: centerY },
            { x: centerX - 2, y: centerY }
        ];
        
        this.direction = { x: 1, y: 0 };      // 初始向右移动
        this.nextDirection = { x: 1, y: 0 };  // 下一帧的方向
        this.growing = false;                  // 是否正在生长
    }

    /**
     * 设置移动方向（防止直接掉头）
     * @param {string} dir - 方向字符串 ('up', 'down', 'left', 'right')
     */
    setDirection(dir) {
        const directions = {
            'up': { x: 0, y: -1 },
            'down': { x: 0, y: 1 },
            'left': { x: -1, y: 0 },
            'right': { x: 1, y: 0 }
        };
        
        const newDir = directions[dir];
        if (!newDir) return;
        
        // 防止反向移动（不能直接掉头）
        if (this.direction.x + newDir.x !== 0 || this.direction.y + newDir.y !== 0) {
            this.nextDirection = newDir;
        }
    }

    /**
     * 执行蛇的移动
     * @returns {boolean} 移动是否成功（false 表示撞墙或撞自己）
     */
    move() {
        // 更新当前方向
        this.direction = this.nextDirection;
        
        // 计算新头部位置
        const head = this.body[0];
        const newHead = {
            x: head.x + this.direction.x,
            y: head.y + this.direction.y
        };
        
        // 检查是否撞墙
        if (this.checkWallCollision(newHead)) {
            return false;
        }
        
        // 检查是否撞到自己（排除尾部，因为尾部会移动）
        if (this.checkSelfCollision(newHead)) {
            return false;
        }
        
        // 在头部添加新位置
        this.body.unshift(newHead);
        
        // 如果没有在生长，移除尾部
        if (!this.growing) {
            this.body.pop();
        } else {
            this.growing = false;
        }
        
        return true;
    }

    /**
     * 检查是否撞墙
     * @param {Object} head - 蛇头位置
     * @returns {boolean}
     */
    checkWallCollision(head) {
        return head.x < 0 || head.x >= CONFIG.GRID_COUNT ||
               head.y < 0 || head.y >= CONFIG.GRID_COUNT;
    }

    /**
     * 检查是否撞到自己
     * @param {Object} head - 蛇头位置
     * @returns {boolean}
     */
    checkSelfCollision(head) {
        // 检查是否与身体任何部分重叠
        return this.body.some(segment => segment.x === head.x && segment.y === head.y);
    }

    /**
     * 让蛇生长（吃到食物后调用）
     */
    grow() {
        this.growing = true;
    }

    /**
     * 获取蛇头位置
     * @returns {Object} 蛇头位置 {x, y}
     */
    getHead() {
        return this.body[0];
    }

    /**
     * 绘制蛇到 Canvas
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D 上下文
     */
    draw(ctx) {
        const size = CONFIG.GRID_SIZE;
        
        this.body.forEach((segment, index) => {
            const x = segment.x * size;
            const y = segment.y * size;
            
            if (index === 0) {
                // 蛇头 - 使用更亮的青色
                ctx.fillStyle = '#22d3ee';
                ctx.shadowColor = '#22d3ee';
                ctx.shadowBlur = 15;
            } else {
                // 蛇身 - 渐变透明度
                const alpha = 1 - (index / this.body.length) * 0.5;
                ctx.fillStyle = `rgba(34, 211, 238, ${alpha})`;
                ctx.shadowBlur = 0;
            }
            
            // 绘制圆角矩形
            const padding = 1;
            const radius = 5;
            ctx.beginPath();
            ctx.roundRect(
                x + padding,
                y + padding,
                size - padding * 2,
                size - padding * 2,
                radius
            );
            ctx.fill();
            
            // 为蛇头添加眼睛
            if (index === 0) {
                this.drawEyes(ctx, x, y, size);
            }
        });
        
        ctx.shadowBlur = 0;
    }

    /**
     * 绘制蛇的眼睛
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x - 蛇头 x 坐标
     * @param {number} y - 蛇头 y 坐标
     * @param {number} size - 网格大小
     */
    drawEyes(ctx, x, y, size) {
        ctx.fillStyle = '#0a0a15';
        ctx.shadowBlur = 0;
        
        const eyeSize = 3;
        const eyeOffset = 6;
        let eye1X, eye1Y, eye2X, eye2Y;
        
        // 根据移动方向调整眼睛位置
        if (this.direction.x === 1) {      // 向右
            eye1X = x + size - eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + size - eyeOffset;
        } else if (this.direction.x === -1) {  // 向左
            eye1X = x + eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + eyeOffset;
            eye2Y = y + size - eyeOffset;
        } else if (this.direction.y === -1) {  // 向上
            eye1X = x + eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + eyeOffset;
        } else {  // 向下
            eye1X = x + eyeOffset;
            eye1Y = y + size - eyeOffset;
            eye2X = x + size - eyeOffset;
            eye2Y = y + size - eyeOffset;
        }
        
        // 绘制两只眼睛
        ctx.beginPath();
        ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ==================== 游戏主类 ====================
class Game {
    /**
     * 游戏主类 - 管理游戏状态、主循环和用户交互
     */
    constructor() {
        // 获取 DOM 元素引用
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('currentScore');
        this.highScoreElement = document.getElementById('highScore');
        this.levelElement = document.getElementById('currentLevel');
        this.overlay = document.getElementById('gameOverlay');
        this.overlayTitle = document.getElementById('overlayTitle');
        this.overlayMessage = document.getElementById('overlayMessage');
        
        // 设置画布尺寸
        this.canvas.width = CONFIG.GRID_SIZE * CONFIG.GRID_COUNT;
        this.canvas.height = CONFIG.GRID_SIZE * CONFIG.GRID_COUNT;
        
        // 初始化游戏对象
        this.snake = new Snake();
        this.food = new Food();
        
        // 游戏状态变量
        this.score = 0;
        this.level = 1;
        this.highScore = this.loadHighScore();
        this.gameState = 'idle';  // idle | playing | paused | gameover
        this.gameLoop = null;
        this.currentSpeed = CONFIG.INITIAL_SPEED;
        
        // 初始化显示
        this.updateDisplay();
        
        // 绑定键盘事件
        this.bindEvents();
        
        // 绘制初始画面
        this.draw();
    }

    /**
     * 从 localStorage 加载历史最高分
     * @returns {number} 最高分
     */
    loadHighScore() {
        const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
        return saved ? parseInt(saved, 10) : 0;
    }

    /**
     * 保存最高分到 localStorage
     */
    saveHighScore() {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem(CONFIG.STORAGE_KEY, this.highScore.toString());
        }
    }

    /**
     * 绑定键盘事件监听器
     */
    bindEvents() {
        document.addEventListener('keydown', (e) => {
            // 阻止方向键和空格键的默认滚动行为
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            
            // 空格键 - 暂停/继续
            if (e.key === ' ') {
                this.togglePause();
                return;
            }
            
            // 方向键控制
            const keyMap = {
                'ArrowUp': 'up',
                'ArrowDown': 'down',
                'ArrowLeft': 'left',
                'ArrowRight': 'right'
            };
            
            if (keyMap[e.key]) {
                // 待机状态按方向键开始游戏
                if (this.gameState === 'idle') {
                    this.start();
                }
                // 游戏结束状态按方向键重新开始
                if (this.gameState === 'gameover') {
                    this.restart();
                }
                // 游戏进行中设置方向
                if (this.gameState === 'playing') {
                    this.snake.setDirection(keyMap[e.key]);
                }
            }
        });
    }

    /**
     * 开始游戏
     */
    start() {
        this.gameState = 'playing';
        this.hideOverlay();
        this.food.spawn(this.snake.body);
        this.runGameLoop();
    }

    /**
     * 切换暂停状态
     */
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.stopGameLoop();
            this.showOverlay('游戏暂停', '按空格键继续');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hideOverlay();
            this.runGameLoop();
        }
    }

    /**
     * 游戏结束处理
     */
    gameOver() {
        this.gameState = 'gameover';
        this.stopGameLoop();
        this.saveHighScore();
        this.updateDisplay();
        this.showOverlay('游戏结束', `最终得分: ${this.score}\n按方向键重新开始`);
    }

    /**
     * 重新开始游戏
     */
    restart() {
        this.snake.reset();
        this.food.clearBonus();
        this.score = 0;
        this.level = 1;
        this.currentSpeed = CONFIG.INITIAL_SPEED;
        this.updateDisplay();
        this.start();
    }

    /**
     * 启动游戏主循环
     */
    runGameLoop() {
        this.stopGameLoop();
        this.gameLoop = setInterval(() => {
            this.update();
            this.draw();
        }, this.currentSpeed);
    }

    /**
     * 停止游戏主循环
     */
    stopGameLoop() {
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
            this.gameLoop = null;
        }
    }

    /**
     * 更新游戏状态（每帧调用）
     */
    update() {
        // 移动蛇
        const moveSuccess = this.snake.move();
        
        if (!moveSuccess) {
            this.gameOver();
            return;
        }
        
        const head = this.snake.getHead();
        
        // 检查是否吃到普通食物
        if (this.food.position && 
            head.x === this.food.position.x && 
            head.y === this.food.position.y) {
            this.eatFood('normal');
        }
        
        // 检查是否吃到限时大奖
        if (this.food.bonusPosition && 
            head.x === this.food.bonusPosition.x && 
            head.y === this.food.bonusPosition.y) {
            this.eatFood('bonus');
        }
        
        // 随机生成限时大奖
        if (!this.food.bonusPosition && Math.random() < CONFIG.BONUS_FOOD_CHANCE) {
            this.food.spawnBonus(this.snake.body, this.food.position);
        }
    }

    /**
     * 处理吃到食物
     * @param {string} type - 食物类型 ('normal' | 'bonus')
     */
    eatFood(type) {
        this.snake.grow();
        
        if (type === 'normal') {
            this.score += CONFIG.NORMAL_FOOD_SCORE;
            this.food.spawn(this.snake.body);
        } else {
            this.score += CONFIG.BONUS_FOOD_SCORE;
            this.food.clearBonus();
        }
        
        // 检查是否升级
        this.checkLevelUp();
        
        // 更新界面显示
        this.updateDisplay();
    }

    /**
     * 检查并处理等级提升
     */
    checkLevelUp() {
        const newLevel = Math.floor(this.score / CONFIG.LEVEL_UP_SCORE) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            
            // 加快移动速度
            this.currentSpeed = Math.max(
                CONFIG.MIN_SPEED,
                CONFIG.INITIAL_SPEED - (this.level - 1) * CONFIG.SPEED_DECREASE
            );
            
            // 重新设置游戏循环以应用新速度
            if (this.gameState === 'playing') {
                this.runGameLoop();
            }
        }
    }

    /**
     * 更新界面显示
     */
    updateDisplay() {
        this.scoreElement.textContent = this.score;
        this.highScoreElement.textContent = this.highScore;
        this.levelElement.textContent = this.level;
    }

    /**
     * 显示遮罩层
     * @param {string} title - 标题文本
     * @param {string} message - 消息文本
     */
    showOverlay(title, message) {
        this.overlayTitle.textContent = title;
        this.overlayMessage.textContent = message;
        this.overlay.classList.remove('hidden');
    }

    /**
     * 隐藏遮罩层
     */
    hideOverlay() {
        this.overlay.classList.add('hidden');
    }

    /**
     * 绘制游戏画面（每帧调用）
     */
    draw() {
        const ctx = this.ctx;
        const size = CONFIG.GRID_SIZE;
        
        // 清空画布
        ctx.fillStyle = '#0a0a15';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制网格线背景
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= CONFIG.GRID_COUNT; i++) {
            // 垂直线
            ctx.beginPath();
            ctx.moveTo(i * size, 0);
            ctx.lineTo(i * size, this.canvas.height);
            ctx.stroke();
            
            // 水平线
            ctx.beginPath();
            ctx.moveTo(0, i * size);
            ctx.lineTo(this.canvas.width, i * size);
            ctx.stroke();
        }
        
        // 绘制食物
        this.food.draw(ctx);
        
        // 绘制蛇
        this.snake.draw(ctx);
    }
}

// ==================== 初始化游戏 ====================
document.addEventListener('DOMContentLoaded', () => {
    new Game();
});
