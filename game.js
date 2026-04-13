/**
 * ============================================
 * 经典贪吃蛇游戏 - 完整实现
 * 使用原生 JavaScript (ES6+) + HTML5 Canvas
 * 无需任何编译步骤，直接双击 index.html 即可运行
 * ============================================
 */

// ============================================
// 配置常量
// ============================================
const CONFIG = {
    // 画布设置
    CANVAS_WIDTH: 600,
    CANVAS_HEIGHT: 600,
    GRID_SIZE: 20,           // 每个格子的大小
    
    // 游戏速度设置（毫秒/帧）
    INITIAL_SPEED: 150,      // 初始速度
    MIN_SPEED: 60,           // 最快速度限制
    SPEED_DECREMENT: 10,     // 每升一级减少的速度
    
    // 等级设置
    POINTS_PER_LEVEL: 50,    // 每50分升一级
    
    // 特殊食物设置
    BONUS_FOOD_CHANCE: 0.3,  // 30%概率生成特殊食物
    BONUS_FOOD_DURATION: 5000, // 特殊食物存在时间（毫秒）
    BONUS_FOOD_BLINK_TIME: 2000, // 最后2秒开始闪烁
    
    // 分数设置
    NORMAL_FOOD_POINTS: 10,  // 普通食物分数
    BONUS_FOOD_POINTS: 50,   // 特殊食物分数
    
    // 颜色配置
    COLORS: {
        BACKGROUND: '#0d1b2a',
        GRID_LINE: '#1b263b',
        SNAKE_HEAD: '#00ff88',
        SNAKE_BODY: '#00cc6a',
        SNAKE_BORDER: '#00994d',
        NORMAL_FOOD: '#ffd700',
        BONUS_FOOD: '#ff4757',
        TEXT: '#ffffff'
    }
};

// ============================================
// 方向枚举
// ============================================
const DIRECTION = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

// ============================================
// 蛇类 - 管理蛇的状态和行为
// ============================================
class Snake {
    /**
     * 构造函数 - 初始化蛇的状态
     * @param {number} gridWidth - 网格宽度（格子数）
     * @param {number} gridHeight - 网格高度（格子数）
     */
    constructor(gridWidth, gridHeight) {
        this.gridWidth = gridWidth;
        this.gridHeight = gridHeight;
        this.reset();
    }
    
    /**
     * 重置蛇到初始状态
     */
    reset() {
        // 初始位置在画布中央
        const startX = Math.floor(this.gridWidth / 2);
        const startY = Math.floor(this.gridHeight / 2);
        
        // 蛇身由多个节点组成，每个节点是一个坐标对象
        this.body = [
            { x: startX, y: startY },       // 蛇头
            { x: startX - 1, y: startY },   // 第一节身体
            { x: startX - 2, y: startY }    // 第二节身体
        ];
        
        // 初始方向向右
        this.direction = DIRECTION.RIGHT;
        // 下一个方向（用于防止在一帧内多次转向）
        this.nextDirection = DIRECTION.RIGHT;
        // 是否需要增长（吃到食物时设为true）
        this.growPending = false;
    }
    
    /**
     * 获取蛇头位置
     * @returns {Object} 蛇头坐标 {x, y}
     */
    getHead() {
        return this.body[0];
    }
    
    /**
     * 改变蛇的移动方向
     * @param {Object} newDirection - 新方向 {x, y}
     */
    changeDirection(newDirection) {
        // 防止180度转向（不能直接反向移动）
        // 如果新方向与当前方向相反，则忽略
        if (this.direction.x + newDirection.x === 0 && 
            this.direction.y + newDirection.y === 0) {
            return;
        }
        this.nextDirection = newDirection;
    }
    
    /**
     * 移动蛇
     * @returns {boolean} 是否移动成功（撞墙或撞自己返回false）
     */
    move() {
        // 更新方向
        this.direction = this.nextDirection;
        
        // 计算新蛇头位置
        const head = this.getHead();
        const newHead = {
            x: head.x + this.direction.x,
            y: head.y + this.direction.y
        };
        
        // 撞墙检测
        if (this.isWallCollision(newHead)) {
            return false;
        }
        
        // 撞自己检测
        if (this.isSelfCollision(newHead)) {
            return false;
        }
        
        // 将新头部添加到身体最前面
        this.body.unshift(newHead);
        
        // 如果没有增长需求，移除尾部
        if (!this.growPending) {
            this.body.pop();
        } else {
            this.growPending = false;
        }
        
        return true;
    }
    
    /**
     * 检测是否撞墙
     * @param {Object} position - 位置坐标 {x, y}
     * @returns {boolean} 是否撞墙
     */
    isWallCollision(position) {
        return position.x < 0 || 
               position.x >= this.gridWidth || 
               position.y < 0 || 
               position.y >= this.gridHeight;
    }
    
    /**
     * 检测是否撞到自己
     * @param {Object} position - 位置坐标 {x, y}
     * @returns {boolean} 是否撞到自己
     */
    isSelfCollision(position) {
        // 检查新位置是否与身体任何部分重合
        return this.body.some(segment => 
            segment.x === position.x && segment.y === position.y
        );
    }
    
    /**
     * 检测是否与给定位置重合（用于吃食物检测）
     * @param {Object} position - 位置坐标 {x, y}
     * @returns {boolean} 是否重合
     */
    isAtPosition(position) {
        return this.getHead().x === position.x && this.getHead().y === position.y;
    }
    
    /**
     * 增长蛇身
     */
    grow() {
        this.growPending = true;
    }
    
    /**
     * 获取蛇身所有位置（用于生成食物时避免与蛇重叠）
     * @returns {Array} 蛇身坐标数组
     */
    getAllPositions() {
        return this.body.map(segment => ({ ...segment }));
    }
    
    /**
     * 绘制蛇
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D上下文
     * @param {number} gridSize - 格子大小
     */
    draw(ctx, gridSize) {
        this.body.forEach((segment, index) => {
            const x = segment.x * gridSize;
            const y = segment.y * gridSize;
            
            // 蛇头用更亮的颜色
            if (index === 0) {
                // 绘制蛇头
                ctx.fillStyle = CONFIG.COLORS.SNAKE_HEAD;
                ctx.shadowColor = CONFIG.COLORS.SNAKE_HEAD;
                ctx.shadowBlur = 10;
            } else {
                // 绘制蛇身
                ctx.fillStyle = CONFIG.COLORS.SNAKE_BODY;
                ctx.shadowBlur = 0;
            }
            
            // 绘制圆角矩形
            this.drawRoundedRect(ctx, x + 1, y + 1, gridSize - 2, gridSize - 2, 4);
            ctx.fill();
            
            // 绘制边框
            ctx.strokeStyle = CONFIG.COLORS.SNAKE_BORDER;
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // 蛇头绘制眼睛
            if (index === 0) {
                this.drawEyes(ctx, x, y, gridSize);
            }
        });
        
        // 重置阴影
        ctx.shadowBlur = 0;
    }
    
    /**
     * 绘制圆角矩形
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D上下文
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @param {number} width - 宽度
     * @param {number} height - 高度
     * @param {number} radius - 圆角半径
     */
    drawRoundedRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
    
    /**
     * 绘制蛇的眼睛
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D上下文
     * @param {number} x - x坐标
     * @param {number} y - y坐标
     * @param {number} gridSize - 格子大小
     */
    drawEyes(ctx, x, y, gridSize) {
        ctx.fillStyle = '#000';
        const eyeSize = 3;
        const eyeOffset = 5;
        
        let eye1X, eye1Y, eye2X, eye2Y;
        
        // 根据方向确定眼睛位置
        if (this.direction === DIRECTION.RIGHT) {
            eye1X = x + gridSize - eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + gridSize - eyeOffset;
            eye2Y = y + gridSize - eyeOffset;
        } else if (this.direction === DIRECTION.LEFT) {
            eye1X = x + eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + eyeOffset;
            eye2Y = y + gridSize - eyeOffset;
        } else if (this.direction === DIRECTION.UP) {
            eye1X = x + eyeOffset;
            eye1Y = y + eyeOffset;
            eye2X = x + gridSize - eyeOffset;
            eye2Y = y + eyeOffset;
        } else { // DOWN
            eye1X = x + eyeOffset;
            eye1Y = y + gridSize - eyeOffset;
            eye2X = x + gridSize - eyeOffset;
            eye2Y = y + gridSize - eyeOffset;
        }
        
        ctx.beginPath();
        ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ============================================
// 食物类 - 管理普通食物和特殊食物
// ============================================
class Food {
    /**
     * 构造函数
     * @param {number} gridWidth - 网格宽度
     * @param {number} gridHeight - 网格高度
     */
    constructor(gridWidth, gridHeight) {
        this.gridWidth = gridWidth;
        this.gridHeight = gridHeight;
        this.position = null;
        this.isBonus = false;
        this.bonusStartTime = null;
        this.bonusTimer = null;
    }
    
    /**
     * 生成新食物
     * @param {Array} snakePositions - 蛇身所有位置，用于避免重叠
     */
    generate(snakePositions) {
        // 清除之前的特殊食物计时器
        if (this.bonusTimer) {
            clearTimeout(this.bonusTimer);
            this.bonusTimer = null;
        }
        
        // 随机决定是否为特殊食物
        this.isBonus = Math.random() < CONFIG.BONUS_FOOD_CHANCE;
        
        // 生成不重叠的位置
        let newPosition;
        let attempts = 0;
        const maxAttempts = this.gridWidth * this.gridHeight;
        
        do {
            newPosition = {
                x: Math.floor(Math.random() * this.gridWidth),
                y: Math.floor(Math.random() * this.gridHeight)
            };
            attempts++;
        } while (
            attempts < maxAttempts &&
            snakePositions.some(pos => pos.x === newPosition.x && pos.y === newPosition.y)
        );
        
        this.position = newPosition;
        
        // 如果是特殊食物，设置计时器
        if (this.isBonus) {
            this.bonusStartTime = Date.now();
            this.bonusTimer = setTimeout(() => {
                this.isBonus = false;
            }, CONFIG.BONUS_FOOD_DURATION);
        }
    }
    
    /**
     * 获取当前分数值
     * @returns {number} 分数值
     */
    getPoints() {
        return this.isBonus ? CONFIG.BONUS_FOOD_POINTS : CONFIG.NORMAL_FOOD_POINTS;
    }
    
    /**
     * 检查特殊食物是否即将消失（用于闪烁效果）
     * @returns {boolean} 是否应该闪烁
     */
    shouldBlink() {
        if (!this.isBonus) return false;
        const elapsed = Date.now() - this.bonusStartTime;
        return elapsed > CONFIG.BONUS_FOOD_BLINK_TIME;
    }
    
    /**
     * 绘制食物
     * @param {CanvasRenderingContext2D} ctx - Canvas 2D上下文
     * @param {number} gridSize - 格子大小
     */
    draw(ctx, gridSize) {
        if (!this.position) return;
        
        const x = this.position.x * gridSize;
        const y = this.position.y * gridSize;
        const centerX = x + gridSize / 2;
        const centerY = y + gridSize / 2;
        
        if (this.isBonus) {
            // 特殊食物 - 红色闪烁方块
            const shouldShow = !this.shouldBlink() || Math.floor(Date.now() / 100) % 2 === 0;
            
            if (shouldShow) {
                ctx.fillStyle = CONFIG.COLORS.BONUS_FOOD;
                ctx.shadowColor = CONFIG.COLORS.BONUS_FOOD;
                ctx.shadowBlur = 15;
                
                // 绘制星形或方形
                const size = gridSize * 0.7;
                ctx.fillRect(
                    centerX - size / 2,
                    centerY - size / 2,
                    size,
                    size
                );
            }
        } else {
            // 普通食物 - 金色圆形
            ctx.fillStyle = CONFIG.COLORS.NORMAL_FOOD;
            ctx.shadowColor = CONFIG.COLORS.NORMAL_FOOD;
            ctx.shadowBlur = 10;
            
            ctx.beginPath();
            ctx.arc(centerX, centerY, gridSize * 0.35, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 重置阴影
        ctx.shadowBlur = 0;
    }
    
    /**
     * 清理资源
     */
    cleanup() {
        if (this.bonusTimer) {
            clearTimeout(this.bonusTimer);
            this.bonusTimer = null;
        }
    }
}

// ============================================
// 游戏主类 - 管理游戏状态和主循环
// ============================================
class Game {
    /**
     * 构造函数
     */
    constructor() {
        // 获取Canvas元素和上下文
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 计算网格数量
        this.gridWidth = CONFIG.CANVAS_WIDTH / CONFIG.GRID_SIZE;
        this.gridHeight = CONFIG.CANVAS_HEIGHT / CONFIG.GRID_SIZE;
        
        // 创建游戏对象
        this.snake = new Snake(this.gridWidth, this.gridHeight);
        this.food = new Food(this.gridWidth, this.gridHeight);
        
        // 游戏状态
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.level = 1;
        this.gameSpeed = CONFIG.INITIAL_SPEED;
        this.isRunning = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.hasStarted = false;
        
        // 游戏循环相关
        this.lastUpdateTime = 0;
        this.animationId = null;
        
        // UI元素引用
        this.ui = {
            currentScore: document.getElementById('currentScore'),
            highScore: document.getElementById('highScore'),
            currentLevel: document.getElementById('currentLevel'),
            finalScore: document.getElementById('finalScore'),
            pauseOverlay: document.getElementById('pauseOverlay'),
            gameOverOverlay: document.getElementById('gameOverOverlay'),
            startOverlay: document.getElementById('startOverlay'),
            restartBtn: document.getElementById('restartBtn')
        };
        
        // 初始化
        this.init();
    }
    
    /**
     * 初始化游戏
     */
    init() {
        // 显示最高分
        this.updateUI();
        
        // 绑定键盘事件
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        
        // 绑定重新开始按钮
        this.ui.restartBtn.addEventListener('click', this.restart.bind(this));
        
        // 生成第一个食物
        this.food.generate(this.snake.getAllPositions());
        
        // 开始渲染循环
        this.draw();
    }
    
    /**
     * 处理键盘输入
     * @param {KeyboardEvent} event - 键盘事件
     */
    handleKeyDown(event) {
        // 防止方向键滚动页面
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
            event.preventDefault();
        }
        
        // 空格键暂停/继续
        if (event.key === ' ') {
            if (this.isGameOver) return;
            
            if (!this.hasStarted) {
                this.start();
            } else {
                this.togglePause();
            }
            return;
        }
        
        // 方向键控制
        if (!this.isRunning || this.isPaused) return;
        
        switch (event.key) {
            case 'ArrowUp':
                this.snake.changeDirection(DIRECTION.UP);
                break;
            case 'ArrowDown':
                this.snake.changeDirection(DIRECTION.DOWN);
                break;
            case 'ArrowLeft':
                this.snake.changeDirection(DIRECTION.LEFT);
                break;
            case 'ArrowRight':
                this.snake.changeDirection(DIRECTION.RIGHT);
                break;
        }
    }
    
    /**
     * 开始游戏
     */
    start() {
        this.hasStarted = true;
        this.isRunning = true;
        this.ui.startOverlay.classList.add('hidden');
        this.gameLoop();
    }
    
    /**
     * 切换暂停状态
     */
    togglePause() {
        this.isPaused = !this.isPaused;
        
        if (this.isPaused) {
            this.ui.pauseOverlay.classList.remove('hidden');
        } else {
            this.ui.pauseOverlay.classList.add('hidden');
            this.lastUpdateTime = performance.now();
            this.gameLoop();
        }
    }
    
    /**
     * 游戏主循环
     */
    gameLoop() {
        if (!this.isRunning || this.isPaused) return;
        
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastUpdateTime;
        
        // 根据游戏速度更新
        if (deltaTime >= this.gameSpeed) {
            this.update();
            this.lastUpdateTime = currentTime;
        }
        
        // 绘制
        this.draw();
        
        // 继续循环
        this.animationId = requestAnimationFrame(this.gameLoop.bind(this));
    }
    
    /**
     * 更新游戏状态
     */
    update() {
        // 移动蛇
        const moveSuccess = this.snake.move();
        
        // 检测碰撞
        if (!moveSuccess) {
            this.gameOver();
            return;
        }
        
        // 检测是否吃到食物
        if (this.snake.isAtPosition(this.food.position)) {
            // 增加分数
            this.score += this.food.getPoints();
            
            // 增长蛇身
            this.snake.grow();
            
            // 检查升级
            this.checkLevelUp();
            
            // 生成新食物
            this.food.generate(this.snake.getAllPositions());
            
            // 更新UI
            this.updateUI();
        }
    }
    
    /**
     * 检查是否升级
     */
    checkLevelUp() {
        const newLevel = Math.floor(this.score / CONFIG.POINTS_PER_LEVEL) + 1;
        
        if (newLevel > this.level) {
            this.level = newLevel;
            // 增加速度（减少间隔时间）
            this.gameSpeed = Math.max(
                CONFIG.MIN_SPEED,
                CONFIG.INITIAL_SPEED - (this.level - 1) * CONFIG.SPEED_DECREMENT
            );
        }
    }
    
    /**
     * 游戏结束
     */
    gameOver() {
        this.isRunning = false;
        this.isGameOver = true;
        
        // 保存最高分
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
        
        // 显示游戏结束界面
        this.ui.finalScore.textContent = this.score;
        this.ui.gameOverOverlay.classList.remove('hidden');
        this.updateUI();
    }
    
    /**
     * 重新开始游戏
     */
    restart() {
        // 清理资源
        this.food.cleanup();
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        // 重置状态
        this.score = 0;
        this.level = 1;
        this.gameSpeed = CONFIG.INITIAL_SPEED;
        this.isRunning = true;
        this.isPaused = false;
        this.isGameOver = false;
        
        // 重置游戏对象
        this.snake.reset();
        this.food = new Food(this.gridWidth, this.gridHeight);
        this.food.generate(this.snake.getAllPositions());
        
        // 隐藏遮罩
        this.ui.gameOverOverlay.classList.add('hidden');
        this.ui.pauseOverlay.classList.add('hidden');
        
        // 更新UI
        this.updateUI();
        
        // 重新开始循环
        this.lastUpdateTime = performance.now();
        this.gameLoop();
    }
    
    /**
     * 绘制游戏画面
     */
    draw() {
        // 清空画布
        this.ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
        
        // 绘制网格
        this.drawGrid();
        
        // 绘制食物
        this.food.draw(this.ctx, CONFIG.GRID_SIZE);
        
        // 绘制蛇
        this.snake.draw(this.ctx, CONFIG.GRID_SIZE);
    }
    
    /**
     * 绘制网格背景
     */
    drawGrid() {
        this.ctx.strokeStyle = CONFIG.COLORS.GRID_LINE;
        this.ctx.lineWidth = 0.5;
        
        // 垂直线
        for (let x = 0; x <= CONFIG.CANVAS_WIDTH; x += CONFIG.GRID_SIZE) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, CONFIG.CANVAS_HEIGHT);
            this.ctx.stroke();
        }
        
        // 水平线
        for (let y = 0; y <= CONFIG.CANVAS_HEIGHT; y += CONFIG.GRID_SIZE) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(CONFIG.CANVAS_WIDTH, y);
            this.ctx.stroke();
        }
    }
    
    /**
     * 更新UI显示
     */
    updateUI() {
        this.ui.currentScore.textContent = this.score;
        this.ui.highScore.textContent = this.highScore;
        this.ui.currentLevel.textContent = this.level;
    }
    
    /**
     * 从localStorage加载最高分
     * @returns {number} 最高分
     */
    loadHighScore() {
        try {
            const saved = localStorage.getItem('snakeHighScore');
            return saved ? parseInt(saved, 10) : 0;
        } catch (e) {
            // 如果localStorage不可用，返回0
            return 0;
        }
    }
    
    /**
     * 保存最高分到localStorage
     */
    saveHighScore() {
        try {
            localStorage.setItem('snakeHighScore', this.highScore.toString());
        } catch (e) {
            // 忽略localStorage错误
        }
    }
}

// ============================================
// 游戏启动
// ============================================

// 等待DOM加载完成
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.game = new Game();
    });
} else {
    window.game = new Game();
}
